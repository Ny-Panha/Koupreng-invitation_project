import { api } from "@/shared/api/httpClient";
import { getStoredLang, unwrap } from "@/shared/api/helpers";
import { isPublicCatalogTemplate, requiresTemplateAccess } from "../model/catalogPolicy";

const catalogCache = new Map();
const TTL_MS = 30_000;
const CATALOG_EVENT = "koupreng:template-catalog-invalidated";
const STORAGE_KEY = "koupreng.templateCatalog.version";
const SNAPSHOT_PREFIX = "koupreng.templateCatalog.snapshot:";
const SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000;
let lastSeenServerVersion = null;

function readStoredSnapshot(lang) {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem(`${SNAPSHOT_PREFIX}${lang}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.items) || !parsed.items.length) return null;
        if (typeof parsed.savedAt !== "number" || Date.now() - parsed.savedAt > SNAPSHOT_TTL_MS) return null;
        const items = parsed.items.filter(isPublicCatalogTemplate).map(normalizeTemplate);
        return items.length ? items : null;
    } catch {
        return null;
    }
}

function writeStoredSnapshot(lang, items) {
    if (typeof window === "undefined" || !Array.isArray(items) || !items.length) return;
    try {
        localStorage.setItem(`${SNAPSHOT_PREFIX}${lang}`, JSON.stringify({ items, savedAt: Date.now() }));
    } catch {
        // Ignore storage quota or private-mode restrictions.
    }
}

function clearStoredSnapshots() {
    if (typeof window === "undefined") return;
    try {
        const keys = [];
        for (let i = 0; i < localStorage.length; i += 1) {
            const key = localStorage.key(i);
            if (key && key.startsWith(SNAPSHOT_PREFIX)) keys.push(key);
        }
        for (const key of keys) localStorage.removeItem(key);
    } catch {
        // Ignore storage restrictions.
    }
}

const listeners = new Set();

function notifyListeners() {
    for (const listener of listeners) {
        try {
            listener();
        } catch {
            // Keep catalog notifications isolated across subscribers.
        }
    }
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(CATALOG_EVENT));
    }
}

if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
        if (event.key === STORAGE_KEY) {
            catalogCache.clear();
            clearStoredSnapshots();
            notifyListeners();
        }
    });
    if (typeof BroadcastChannel !== "undefined") {
        try {
            const channel = new BroadcastChannel("koupreng-template-catalog");
            channel.addEventListener("message", (event) => {
                if (event?.data?.type === "CATALOG_INVALIDATED") {
                    catalogCache.clear();
                    clearStoredSnapshots();
                    notifyListeners();
                }
            });
        } catch {
            // Ignore environments where BroadcastChannel is restricted.
        }
    }
}

function normalizeTemplate(t) {
    const isPrem = requiresTemplateAccess(t);
    return {
        ...t,
        premium: isPrem,
        isPremium: isPrem,
        ...(t?.featured !== undefined ? { featured: Boolean(t.featured) } : {}),
    };
}

export function subscribeCatalogInvalidation(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function broadcastCatalogInvalidation() {
    catalogCache.clear();
    clearStoredSnapshots();
    lastSeenServerVersion = null;
    if (typeof window !== "undefined") {
        try {
            localStorage.setItem(STORAGE_KEY, String(Date.now()));
        } catch {
            // Ignore storage quota restrictions.
        }
    }
    if (typeof BroadcastChannel !== "undefined") {
        try {
            const channel = new BroadcastChannel("koupreng-template-catalog");
            channel.postMessage({ type: "CATALOG_INVALIDATED", at: Date.now() });
            channel.close();
        } catch {
            // Ignore restricted contexts.
        }
    }
    notifyListeners();
}

export const templateCatalogService = {
    peek: (lang = getStoredLang()) => {
        const key = lang || getStoredLang();
        const mem = catalogCache.get(key)?.items;
        if (Array.isArray(mem) && mem.length) return mem;
        return readStoredSnapshot(key);
    },

    list: ({ force = false } = {}) => {
        const key = getStoredLang();
        const cached = catalogCache.get(key);
        if (cached?.pending) return cached.pending;
        if (!force && cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.items);
        const entry = {};
        const pending = api.get("/v1/templates", {
            skipAuth: true,
            headers: {
                "Accept-Language": key,
                ...(force ? { "Cache-Control": "no-cache" } : {}),
            },
        })
            .then(unwrap)
            .then((items) => {
                const list = Array.isArray(items)
                    ? items
                    : Array.isArray(items?.data)
                        ? items.data
                        : Array.isArray(items?.items)
                            ? items.items
                            : Array.isArray(items?.content)
                                ? items.content
                                : null;
                if (!list) throw new Error("Invalid template catalog response");
                return list.filter(isPublicCatalogTemplate).map(normalizeTemplate);
            }).then((items) => {
                entry.items = items;
                entry.expiresAt = Date.now() + TTL_MS;
                entry.pending = null;
                writeStoredSnapshot(key, items);
                return items;
            }).catch((error) => {
                if (catalogCache.get(key) === entry) catalogCache.delete(key);
                throw error;
            });
        entry.pending = pending;
        catalogCache.set(key, entry);
        return pending;
    },

    browse: async ({ q, eventType, category, tier, lang, featured, sort = "curated", page = 0, size = 12 } = {}) => {
        const locale = getStoredLang();
        const params = {
            ...(q ? { q } : {}),
            ...(eventType && eventType !== "ALL" && eventType !== "all" ? { eventType } : {}),
            ...(category && category !== "ALL" && category !== "all" ? { category } : {}),
            ...(tier && tier !== "ALL" && tier !== "all" ? { tier } : {}),
            ...(lang && lang !== "ALL" && lang !== "all" ? { lang } : {}),
            ...(typeof featured === "boolean" ? { featured } : {}),
            sort,
            page,
            size,
        };
        const payload = unwrap(await api.get("/v1/templates/browse", {
            skipAuth: true,
            params,
            headers: { "Accept-Language": locale, "Cache-Control": "no-cache" },
        }));
        if (!payload || !Array.isArray(payload.items)) {
            throw new Error("Invalid template browse response");
        }
        if (payload.catalogVersion != null) {
            lastSeenServerVersion = payload.catalogVersion;
        }
        return {
            ...payload,
            items: payload.items.filter(isPublicCatalogTemplate).map(normalizeTemplate),
        };
    },

    checkVersion: async () => {
        const payload = unwrap(await api.get("/v1/templates/version", {
            skipAuth: true,
            headers: { "Cache-Control": "no-cache" },
        }));
        const nextVersion = payload?.version ?? null;
        if (nextVersion != null && lastSeenServerVersion != null && nextVersion !== lastSeenServerVersion) {
            lastSeenServerVersion = nextVersion;
            catalogCache.clear();
            clearStoredSnapshots();
            notifyListeners();
            return true;
        }
        if (nextVersion != null) {
            lastSeenServerVersion = nextVersion;
        }
        return false;
    },

    invalidate: () => {
        catalogCache.clear();
        clearStoredSnapshots();
        lastSeenServerVersion = null;
        notifyListeners();
    },

    subscribe: subscribeCatalogInvalidation,
};

export default templateCatalogService;
