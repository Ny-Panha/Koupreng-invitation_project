const labels = { ATTENDING: 'attending', DECLINED: 'declined', MAYBE: 'maybe', PENDING: 'pending', UNKNOWN: 'unknownStatus' };

export function rsvpStatus(record) {
  const raw = String(record.responseStatus || record.status || '').toUpperCase();
  const status = raw === 'ACCEPTED' ? 'ATTENDING' : raw === 'NOT_ATTENDING' ? 'DECLINED' : raw;
  return Object.hasOwn(labels, status) ? status : 'UNKNOWN';
}

export function rsvpStatusLabel(status) {
  return labels[status];
}

// This is a composition of loaded response ledger rows, not a count of people.
export function responseDistribution(records = []) {
  const counts = { ATTENDING: 0, DECLINED: 0, MAYBE: 0, PENDING: 0, UNKNOWN: 0 };
  for (const row of records) {
    counts[rsvpStatus(row)] += 1;
  }
  return counts;
}
