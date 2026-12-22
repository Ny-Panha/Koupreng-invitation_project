import { USER_APP_URL } from "../../shared/config/runtime";

const USER_HOSTED_ASSET_PREFIX = /^\/(creative-assets|uploads|images|templates|invitations|facebook)\//i;
const PREVIEW_MANIFEST_URL = `${USER_APP_URL}/images/marketing/previews/manifest.json`;
const SAFE_DATA_IMAGE_URL = /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i;
const EMPTY_MANIFEST = new Map();

let manifestCache = null;
let manifestPromise = null;

function getOrigin(value) {
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

export function thumbnailSource(value) {
  if (typeof value !== "string") return "";
  const source = value.trim();
  if (!source || source.includes("\\") || source.startsWith("//")) return "";
  if (SAFE_DATA_IMAGE_URL.test(source)) return source;
  try {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const userOrigin = getOrigin(USER_APP_URL);
    const url = new URL(source, origin || USER_APP_URL);
    if (url.username || url.password || !["http:", "https:"].includes(url.protocol)) return "";
    return (origin && url.origin === origin) || (userOrigin && url.origin === userOrigin) || url.protocol === "https:"
      ? url.href
      : "";
  } catch {
    return "";
  }
}

export function resolveThumbnailUrl(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("\\") || trimmed.startsWith("//")) return "";
  if (USER_HOSTED_ASSET_PREFIX.test(trimmed)) {
    if (/(^|\/)\.\.(\/|$)/.test(trimmed)) return "";
    try {
      const userOrigin = getOrigin(USER_APP_URL);
      const url = new URL(trimmed, `${USER_APP_URL}/`);
      if (url.username || url.password || (userOrigin && url.origin !== userOrigin)) return "";
      return url.href;
    } catch {
      return "";
    }
  }
  return thumbnailSource(trimmed);
}

function buildManifestIndex(payload) {
  const index = new Map();
  const entries = Array.isArray(payload?.entries) ? payload.entries : [];

  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const rawPoster = entry.files?.["390w"] || entry.files?.["780w"] || "";
    const posterUrl = resolveThumbnailUrl(rawPoster);
    if (!posterUrl) continue;

    const locale = entry.locale === "en" ? "en" : entry.locale === "km" ? "km" : "any";
    const keys = [entry.templateIdentity, ...(Array.isArray(entry.aliases) ? entry.aliases : [])]
      .filter((item) => typeof item === "string" && item.trim())
      .flatMap((item) => {
        const trimmed = item.trim();
        const lower = trimmed.toLowerCase();
        return trimmed === lower ? [trimmed] : [trimmed, lower];
      });

    for (const key of keys) {
      const bucket = index.get(key) || {};
      if (!bucket[locale]) bucket[locale] = posterUrl;
      index.set(key, bucket);
    }
  }

  return index;
}

export function getCachedPreviewManifest() {
  return manifestCache;
}

export function loadPreviewManifest() {
  if (manifestCache) return Promise.resolve(manifestCache);
  if (manifestPromise) return manifestPromise;
  if (typeof fetch !== "function") {
    manifestCache = EMPTY_MANIFEST;
    return Promise.resolve(manifestCache);
  }

  manifestPromise = fetch(PREVIEW_MANIFEST_URL, { headers: { Accept: "application/json" } })
    .then((response) => (response.ok ? response.json() : null))
    .then((payload) => {
      manifestCache = payload ? buildManifestIndex(payload) : EMPTY_MANIFEST;
      return manifestCache;
    })
    .catch(() => {
      manifestCache = EMPTY_MANIFEST;
      return manifestCache;
    })
    .finally(() => {
      manifestPromise = null;
    });

  return manifestPromise;
}

export function lookupManifestPoster(index, { templateCode = "", slug = "", lang = "km" } = {}) {
  if (!index || index.size === 0) return "";
  const preferredLocale = String(lang || "").toLowerCase() === "en" ? "en" : "km";
  const keys = [templateCode, slug]
    .filter((item) => typeof item === "string" && item.trim())
    .flatMap((item) => {
      const trimmed = item.trim();
      const lower = trimmed.toLowerCase();
      return trimmed === lower ? [trimmed] : [trimmed, lower];
    });

  for (const key of keys) {
    const bucket = index.get(key);
    if (!bucket) continue;
    return bucket[preferredLocale] || bucket.km || bucket.en || bucket.any || "";
  }
  return "";
}

export function resetPreviewManifestCache() {
  manifestCache = null;
  manifestPromise = null;
}
