const MAX_BYTES = 512000;
const PRIVATE_RESOURCE = /(?:data:|blob:|\/uploads-private\/|\/image\/authenticated\/|[?&](?:token|signature|sig|proof|auth_key|__cld_token__|x-amz-[^=]+|x-goog-[^=]+)=)/i;
export function recoveryValue(value) {
  const safe = { ...value };
  delete safe.accessPassword;
  return JSON.stringify(safe, (_, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
}
export function studioRecoveryAuthority(invitation) {
  if (invitation.updatedAt) return { id: invitation.id, revision: invitation.updatedAt, media: invitation.media || null };
  // Legacy responses may lack a revision. Compare persisted fields, never generated
  // editor defaults (e.g. calendarUid). Keep media in the comparison so recovery
  // cannot silently replace media uploaded by another editor.
  const persisted = { ...invitation };
  delete persisted.coverUrl;
  return persisted;
}
export function readStudioRecovery(key, base, storage) {
  if (!key) return null;
  try {
    const raw = (storage || globalThis.sessionStorage).getItem(key);
    if (!raw || raw.length > MAX_BYTES) return null;
    const draft = JSON.parse(raw);
    if (draft.version !== 1 || typeof draft.base !== 'string' || typeof draft.value !== 'string'
      || !Number.isFinite(draft.at) || Date.now() - draft.at > 7 * 86400000 || draft.at > Date.now() + 60000) return null;
    const value = JSON.parse(draft.value);
    if (!value || typeof value !== 'object' || Array.isArray(value) || 'accessPassword' in value || PRIVATE_RESOURCE.test(draft.value) || PRIVATE_RESOURCE.test(draft.base)) return null;
    return { ...draft, compatible: draft.base === recoveryValue(base) };
  } catch { return null; }
}
export function writeStudioRecovery(key, base, value, storage) {
  if (!key) return false;
  const area = storage || globalThis.sessionStorage;
  const serialized = recoveryValue(value);
  const authority = recoveryValue(base);
  if (serialized === authority) { area.removeItem(key); return false; }
  if (PRIVATE_RESOURCE.test(serialized) || PRIVATE_RESOURCE.test(authority)) return false;
  const raw = JSON.stringify({ version: 1, base: authority, value: serialized, at: Date.now() });
  if (raw.length > MAX_BYTES) return false;
  area.setItem(key, raw);
  return true;
}

// Keep the recovery schema and authored data. Remove values that cannot be
// safely shared or reopened, including in serialized invitation JSON.
export function recoveryDownloadValue(value) {
  const redact = (key, item) => {
    if (key.toLowerCase() === 'accesspassword') return undefined;
    if (typeof item !== 'string') return item;
    if (key.endsWith('Json')) {
      try { return JSON.stringify(JSON.parse(item), redact); } catch { /* Keep malformed text if it is safe. */ }
    }
    return PRIVATE_RESOURCE.test(item.trim()) ? undefined : item;
  };
  return JSON.stringify(value, redact, 2);
}
