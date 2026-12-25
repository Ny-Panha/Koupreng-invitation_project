import { api, resolveApiBaseUrl } from "@/shared/api/httpClient";
import { unwrap } from "@/shared/api/helpers";

function resolveMusicFileUrl(fileUrl) {
    if (!fileUrl || typeof fileUrl !== "string") return "";
    if (!fileUrl.startsWith("/uploads/")) return fileUrl;
    const apiBase = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
    if (/^https?:\/\//i.test(apiBase)) {
        try {
            return `${new URL(apiBase).origin}${fileUrl}`;
        } catch {
            return fileUrl;
        }
    }
    return fileUrl;
}

const NONE_TRACK = {
    id: "none",
    name: "មិនប្រើតន្ត្រី",
    nameEn: "No background music",
    artist: "បិទសំឡេង",
    duration: "",
    description: "គ្មានតន្ត្រី Background",
    coverClass: "cover-none",
    url: null,
};

const STORAGE_KEY = "koupreng.musicCatalog.version";
const CHANNEL_NAME = "koupreng-music-catalog";
const TTL_MS = 15_000;

let cache = null;
let pendingRequest = null;
const listeners = new Set();

function notifyListeners() {
    for (const listener of listeners) {
        try {
            listener();
        } catch {
            // Isolate listener errors.
        }
    }
}

if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
        if (event.key === STORAGE_KEY) {
            cache = null;
            notifyListeners();
        }
    });
    if (typeof BroadcastChannel !== "undefined") {
        try {
            const channel = new BroadcastChannel(CHANNEL_NAME);
            channel.addEventListener("message", (event) => {
                if (event?.data?.type === "MUSIC_CATALOG_INVALIDATED") {
                    cache = null;
                    notifyListeners();
                }
            });
        } catch {
            // Ignore restricted environments.
        }
    }
}

function normalizeServerTrack(item) {
    return {
        id: item.trackCode || String(item.id),
        backendId: item.id,
        name: item.title || item.trackCode || "Untitled",
        nameEn: item.titleEn || item.title || "",
        artist: item.artist || "Koupreng",
        duration: item.duration || "",
        description: item.description || "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: item.coverClass || "cover-1",
        url: resolveMusicFileUrl(item.fileUrl || ""),
    };
}

export const musicCatalogService = {
    peek: () => (cache && Array.isArray(cache.items) ? cache.items : null),

    subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    },

    invalidate: () => {
        cache = null;
        notifyListeners();
    },

    list: ({ force = false } = {}) => {
        if (!force && cache && cache.expiresAt > Date.now()) {
            return Promise.resolve(cache.items);
        }
        if (pendingRequest && !force) {
            return pendingRequest;
        }
        const request = api
            .get("/v1/public/music", {
                skipAuth: true,
                headers: { "Cache-Control": "no-cache" },
            })
            .then(unwrap)
            .then((payload) => {
                const raw = Array.isArray(payload)
                    ? payload
                    : Array.isArray(payload?.data)
                        ? payload.data
                        : null;
                if (!raw) throw new Error("Invalid music catalog response");
                const items = [...raw.map(normalizeServerTrack), NONE_TRACK];
                cache = { items, expiresAt: Date.now() + TTL_MS };
                return items;
            })
            .finally(() => {
                if (pendingRequest === request) {
                    pendingRequest = null;
                }
            });
        pendingRequest = request;
        return request;
    },
};

export default musicCatalogService;
