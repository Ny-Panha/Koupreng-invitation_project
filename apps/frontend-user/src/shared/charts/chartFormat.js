export function chartValue(value, currency, locale = 'en') {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'km-KH', currency ? {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'USD' ? 2 : 0,
    maximumFractionDigits: 2,
  } : { maximumFractionDigits: 2 }).format(value);
}

export function chartRows(rows, kind) {
  if (!Array.isArray(rows)) return [];
  return rows.filter((row) => row
    && Number.isFinite(row.value)
    && (kind !== 'donut' || row.value >= 0)
    && (kind !== 'line' || cambodiaDay(row.date || row.key)));
}

// Date-only records keep their calendar day. Timestamped records use Cambodia's day.
export function cambodiaDay(value) {
  const text = String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = new Date(`${text}T12:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === text ? text : null;
  }
  if (!text || !/T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) return null;
  const date = new Date(text);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
    : null;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function isFiniteNonNegativeInt(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function chartPercent(numerator, denominator, locale = 'en') {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return '—';
  }
  const pct = (numerator / denominator) * 100;
  const formatted = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'km-KH', {
    maximumFractionDigits: pct > 0 && pct < 10 ? 1 : 0,
  }).format(pct);
  return `${formatted}%`;
}

export function chartCompact(value, locale = 'en') {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'km-KH', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function chartDayLabel(dayKey, locale = 'en') {
  const normalized = cambodiaDay(dayKey);
  if (!normalized) return String(dayKey ?? '');
  const date = new Date(`${normalized}T12:00:00+07:00`);
  if (!Number.isFinite(date.getTime())) return normalized;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'km-KH', {
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Phnom_Penh',
  }).format(date);
}

export function normalizeSeriesData(series = [], categories = []) {
  if (!Array.isArray(series) || !Array.isArray(categories) || !categories.length) {
    return { validSeries: [], invalidCount: 0 };
  }
  let invalidCount = 0;
  const validSeries = series
    .filter((entry) => entry && entry.key && Array.isArray(entry.data))
    .map((entry) => {
      const normalizedData = categories.map((_, index) => {
        const raw = entry.data[index];
        if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return raw;
        invalidCount += 1;
        return null;
      });
      return {
        ...entry,
        data: normalizedData,
      };
    });
  return { validSeries, invalidCount };
}

export function validateGauge(gauge) {
  if (!gauge || typeof gauge !== 'object') {
    return { valid: false, value: null, total: null, percent: null, clampedPercent: 0 };
  }
  const { value, total } = gauge;
  const valid = Number.isFinite(value) && value >= 0 && Number.isFinite(total) && total > 0;
  if (!valid) {
    return { valid: false, value: Number.isFinite(value) ? value : null, total: Number.isFinite(total) ? total : null, percent: null, clampedPercent: 0 };
  }
  const rawPercent = value * 100 / total;
  return {
    valid: true,
    value,
    total,
    percent: rawPercent,
    clampedPercent: Math.max(0, Math.min(100, rawPercent)),
  };
}
