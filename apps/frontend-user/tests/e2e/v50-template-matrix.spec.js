import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fixtures } from './support/studioFixtures.js';

const output = fileURLToPath(new URL('../../../../output/v50-runs/template-matrix/', import.meta.url));
const templates = [
  'khmer-floral-gold', 'royal-garden-cinematic', 'khmer-celestial', 'silk-heritage',
  'the-digital-yes-wedding', 'emerald-canva-luxe-wedding', 'withjoy-modern-portal',
  'bliss-editorial-wedding', 'khmer-golden-canva-inspired-wedding', 'template-boilerplate',
  'event-essential', 'koupreng-demo-wedding',
];

for (const language of ['km', 'en']) for (const theme of ['light', 'dark']) {
  test(`canonical Studio templates have clean forms in ${language} ${theme}`, async ({ page }) => {
    test.setTimeout(220000);
    await page.addInitScript(mode => localStorage.setItem('koupreng.colorMode', mode), theme);
    const results = [];
    for (const code of templates) {
      await page.unrouteAll({ behavior: 'wait' });
      await fixtures(page, language, {
        template: { id: 10, code, name: code, status: 'ACTIVE', supportedEventTypes: ['WEDDING'] },
        event: { venueAddress: 'Phnom Penh' },
      });
      await page.goto('/app/events/101/invitation?mode=guided', { waitUntil: 'domcontentloaded' });
      await expect(page, code).toHaveURL(/invitation$/, { timeout: 20000 });
      const editor = page.locator('.invitation-studio[role="main"], .event-settings--studio');
      const title = editor.locator('input[name="title"]');
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(title).toBeVisible();
        await expect(editor.locator('.studio-guide-modes, .studio-field-state, .event-required, .studio-field-error:visible')).toHaveCount(0);
        const labels = await title.evaluate(input => Array.from(input.labels || []).length);
        expect(labels, code).toBe(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), code).toBeLessThanOrEqual(width + 1);
        results.push({ code, language, theme, width });
      }
    }
    await mkdir(output, { recursive: true });
    await writeFile(`${output}${language}-${theme}.json`, JSON.stringify(results, null, 2));
  });
}
