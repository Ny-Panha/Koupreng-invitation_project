export function chartValue(value, currency, locale = 'en') {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'km-KH', currency ? {
    style:'currency',currency,minimumFractionDigits:currency === 'USD' ? 2 : 0,maximumFractionDigits:2,
  } : {maximumFractionDigits:2}).format(value);
}

export function chartRows(rows, kind) {
  return rows.filter(row => Number.isFinite(row.value) && (kind !== 'donut' || row.value >= 0)
    && (kind !== 'line' || cambodiaDay(row.date || row.key)));
}

// Date-only records keep their calendar day. Timestamped records use Cambodia's day.
export function cambodiaDay(value) {
  const text=String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date=new Date(`${text}T12:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === text ? text : null;
  }
  if (!text || !/T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) return null;
  const date=new Date(text);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Phnom_Penh',year:'numeric',month:'2-digit',day:'2-digit'}).format(date) : null;
}
