const TIMESTAMP_KEYS = [
  'respondedAt',
  'submittedAt',
  'updatedAt',
  'createdAt',
  'timestamp',
  'date',
];

function parseWishTimestamp(wish) {
  if (!wish || typeof wish !== 'object') return Number.NaN;
  for (const key of TIMESTAMP_KEYS) {
    const value = wish[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      if (!/[a-zA-Z]|[-T:]/.test(value)) continue;
      const parsed = Date.parse(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return Number.NaN;
}

/**
 * Sorts wishes so the most recent wish appears at the top.
 * Preserves existing order when timestamps are non-ISO relative strings or absent,
 * unless items have ascending numeric IDs (e.g. oldest-first fixture arrays).
 */
export function sortWishesLatestFirst(items) {
  if (!Array.isArray(items) || items.length <= 1) {
    return Array.isArray(items) ? items : [];
  }
  const annotated = items.map((item, idx) => ({
    item,
    idx,
    ts: parseWishTimestamp(item),
  }));
  const validTsCount = annotated.filter((entry) => Number.isFinite(entry.ts)).length;
  if (validTsCount >= 2) {
    return [...annotated]
      .sort((a, b) => {
        const aValid = Number.isFinite(a.ts);
        const bValid = Number.isFinite(b.ts);
        if (aValid && bValid && b.ts !== a.ts) return b.ts - a.ts;
        if (aValid !== bValid) return aValid ? 1 : -1;
        return a.idx - b.idx;
      })
      .map((entry) => entry.item);
  }
  const numericIds = annotated.map((entry) => {
    const raw = entry.item?.rsvpId ?? entry.item?.id;
    return typeof raw === 'number' && Number.isFinite(raw) ? raw : Number.NaN;
  });
  if (numericIds.every((n) => Number.isFinite(n)) && numericIds[0] < numericIds[numericIds.length - 1]) {
    return [...annotated]
      .sort((a, b) => (b.item.rsvpId ?? b.item.id) - (a.item.rsvpId ?? a.item.id))
      .map((entry) => entry.item);
  }
  return items;
}
