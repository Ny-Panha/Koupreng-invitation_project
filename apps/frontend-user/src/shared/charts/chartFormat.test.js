import { it,expect } from 'vitest';
import { cambodiaDay,chartValue,chartRows } from './chartFormat';
it('uses Cambodia calendar days without guessing timezone-less timestamps',() => {
  expect(cambodiaDay('2026-11-29T20:00:00Z')).toBe('2026-11-30');
  expect(cambodiaDay('2026-11-29')).toBe('2026-11-29');
  expect(cambodiaDay('2026-11-29T20:00:00')).toBe(null);
  expect(cambodiaDay('2026-02-30')).toBe(null);
});
it('retains KHR decimals and excludes undefined or negative donut values',() => {
  expect(chartValue(10000.25,'KHR','en')).toContain('10,000.25');
  expect(chartValue(NaN,'USD')).toBe('—');
  expect(chartRows([{value:undefined},{value:0},{value:-1}],'donut')).toEqual([{value:0}]);
});
