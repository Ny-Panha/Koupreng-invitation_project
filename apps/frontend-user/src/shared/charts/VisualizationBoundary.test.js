import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import process from 'node:process';
import path from 'node:path';

const source = path.resolve(process.cwd(), 'src');
function files(root) { return readdirSync(root, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(root, entry.name)) : [path.join(root, entry.name)]); }
describe('dashboard-only visualization boundary', () => {
  it('allows chart components only within the Event Dashboard and their shared lazy renderer', () => {
    const importers = files(source).filter(file => /\.[jt]sx?$/.test(file) && !/\.test\./.test(file))
      .filter(file => /(?:from\s*|import\s*\()['"][^'"]*(?:DataChart|ChartRenderer|echarts)/.test(readFileSync(file, 'utf8')))
      .map(file => path.relative(source, file).replaceAll('\\', '/'));
    expect(importers.sort()).toEqual(['features/dashboard/DashboardAnalytics.jsx', 'features/dashboard/RsvpComposition.jsx', 'shared/charts/ChartRenderer.jsx', 'shared/charts/DataChart.jsx']);
    expect(readFileSync(path.join(source, 'shared/charts/DataChart.jsx'), 'utf8')).toMatch(/lazy\(\(\) => import\(['"]\.\/ChartRenderer['"]\)/);
  });
});
