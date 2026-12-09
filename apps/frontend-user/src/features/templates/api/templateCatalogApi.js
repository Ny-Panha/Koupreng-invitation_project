import { api } from "@/shared/api/httpClient";
import { getStoredLang, unwrap } from "@/shared/api/helpers";
import { isPublicCatalogTemplate, requiresTemplateAccess } from "../model/catalogPolicy";

const catalogCache = new Map();
const TTL_MS = 30_000;
const CATALOG_EVENT = "koupreng:template-catalog-invalidated";
const STORAGE_KEY = "koupreng.templateCatalog.version";
let lastSeenServerVersion = null;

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
            notifyListeners();
        }
    });
    if (typeof BroadcastChannel !== "undefined") {
        try {
            const channel = new BroadcastChannel("koupreng-template-catalog");
            channel.addEventListener("message", (event) => {
                if (event?.data?.type === "CATALOG_INVALIDATED") {
                    catalogCache.clear();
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
        lastSeenServerVersion = null;
        notifyListeners();
    },

    subscribe: subscribeCatalogInvalidation,
};

export default templateCatalogService;
