import { describe, expect, it } from 'vitest';
import {
  cambodiaDay,
  chartCompact,
  chartDayLabel,
  chartPercent,
  chartRows,
  chartValue,
  escapeHtml,
  normalizeSeriesData,
  validateGauge,
} from './chartFormat';

describe('chartFormat utilities', () => {
  it('uses Cambodia calendar days without guessing timezone-less timestamps', () => {
    expect(cambodiaDay('2026-11-29T20:00:00Z')).toBe('2026-11-30');
    expect(cambodiaDay('2026-11-29')).toBe('2026-11-29');
    expect(cambodiaDay('2026-11-29T20:00:00')).toBe(null);
    expect(cambodiaDay('2026-02-30')).toBe(null);
  });

  it('retains KHR decimals and excludes undefined or negative donut values', () => {
    expect(chartValue(10000.25, 'KHR', 'en')).toContain('10,000.25');
    expect(chartValue(NaN, 'USD')).toBe('—');
    expect(chartRows([{ value: undefined }, { value: 0 }, { value: -1 }], 'donut')).toEqual([{ value: 0 }]);
  });

  it('validates denominators for percentages and gauges without producing NaN or Infinity', () => {
    expect(chartPercent(18, 25, 'en')).toBe('72%');
    expect(chartPercent(1, 0, 'en')).toBe('—');
    expect(chartPercent(NaN, 10, 'en')).toBe('—');

    expect(validateGauge({ value: 115, total: 100 })).toEqual({
      valid: true,
      value: 115,
      total: 100,
      percent: 115,
      clampedPercent: 100,
    });
    expect(validateGauge({ value: 10, total: 0 }).valid).toBe(false);
    expect(validateGauge({ value: null, total: 8 }).valid).toBe(false);
    expect(validateGauge(null).valid).toBe(false);
  });

  it('escapes HTML tooltip strings and normalizes multi-series data', () => {
    expect(escapeHtml('<script>"test"&\'x\'</script>')).toBe('&lt;script&gt;&quot;test&quot;&amp;&#39;x&#39;&lt;/script&gt;');
    expect(chartCompact(1500, 'en')).toBe('1.5K');
    expect(chartDayLabel('2026-11-30', 'en')).toContain('30');

    const normalized = normalizeSeriesData(
      [{ key: 'a', label: 'A', data: [2, 'bad', undefined] }],
      [{ key: 'd1' }, { key: 'd2' }, { key: 'd3' }],
    );
    expect(normalized.invalidCount).toBe(2);
    expect(normalized.validSeries[0].data).toEqual([2, null, null]);
  });
});
