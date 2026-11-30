// This is a composition of loaded response ledger rows, not a count of people.
export function responseDistribution(records = []) {
  const counts = { ATTENDING: 0, DECLINED: 0, MAYBE: 0, PENDING: 0, UNKNOWN: 0 };
  for (const row of records) {
    const raw = String(row.responseStatus || row.status || '').toUpperCase();
    const status = raw === 'ACCEPTED' ? 'ATTENDING' : raw === 'NOT_ATTENDING' ? 'DECLINED' : raw;
    counts[Object.hasOwn(counts, status) ? status : 'UNKNOWN'] += 1;
  }
  return counts;
}
