import { writeFile } from 'node:fs/promises';
import { chromium } from '../../../../apps/frontend-user/node_modules/playwright/index.mjs';
import { AxeBuilder } from '../../../../apps/frontend-user/node_modules/@axe-core/playwright/dist/index.mjs';
import { fixtures } from '../../../../apps/frontend-user/tests/e2e/support/studioFixtures.js';
import { installAdminV8Fixtures } from '../../../../apps/frontend-user/tests/e2e/support/adminPwaFixtures.js';

const [label, user, admin] = process.argv.slice(2);
if (!['baseline', 'candidate'].includes(label) || !user || !admin) throw new Error('Pass label and both local origins');
const dimensions = [[320,700],[360,800],[375,812],[390,844],[414,896],[430,932],[768,1024],[820,1180],[1024,768],[1280,800],[1440,900],[1920,1080]];
const routes = [
  ['home', user, '/app/events', '.events-page-header'],
  ['event', user, '/app/events/101', '.event-workspace h1'],
  ['create', user, '/app/events/new', '.event-create h1'],
  ['studio', user, '/app/events/101/invitation', '.studio-toolbar'],
  ['activity', user, '/app/notifications', '.notif-header h1'],
  ['admin', admin, '/dashboard', '.admin-dashboard h1'],
  ['customers', admin, '/users', '#admin-main h1'],
  ['payments', admin, '/payments', '#admin-main h1'],
];
const browser = await chromium.launch();
const results = [];
try {
  for (const [lang, colorScheme] of [['km', 'light'], ['en', 'dark']]) {
    for (const [name, origin, path, ready] of routes) {
      const context = await browser.newContext({ colorScheme, serviceWorkers: 'block' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      if (origin === admin) await installAdminV8Fixtures(page, { lang, dark: colorScheme === 'dark' });
      else {
        await page.addInitScript(mode => localStorage.setItem('koupreng.colorMode', mode), colorScheme);
        await fixtures(page, lang, { event: { eventDate: '2099-12-20' } });
      }
      await page.setViewportSize({ width: 320, height: 700 });
      try {
        await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
        await page.locator(ready).first().waitFor({ timeout: 8000 });
        await page.evaluate(() => document.fonts.ready);
        for (const [width, height] of dimensions) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          const geometry = await page.evaluate(() => {
            const overlaps = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
            const headerBounds = [...document.querySelectorAll('.host-user-actions > *, .host-nav-link, .host-logo-box')]
              .map(node => node.getBoundingClientRect()).filter(bounds => bounds.width > 0 && bounds.height > 0);
            return {
            overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
              headerCollisions: headerBounds.some((bounds, index) => headerBounds.slice(0, index).some(other => overlaps(bounds, other))),
            };
          });
          const row = { name, lang, colorScheme, width, height, ...geometry };
          if ((width === 320 && lang === 'km') || (width === 1440 && lang === 'en')) {
            await page.screenshot({ path: new URL('./' + [label,name,width,lang].join('-') + '.jpg', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), quality: 78, animations: 'disabled' });
            row.axe = (await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()).violations
              .map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
          }
          results.push(row);
        }
      } catch (error) {
        results.push({ name, lang, error: error.message, url: page.url(), errors });
      } finally {
        await context.close();
      }
      console.log(label, name, lang, 'checked');
    }
  }
} finally {
  await browser.close();
  await writeFile(new URL('./' + label + '-responsive.json', import.meta.url), JSON.stringify(results, null, 2) + '\n');
}
