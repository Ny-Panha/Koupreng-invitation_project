const { chromium } = require('../../apps/frontend-user/node_modules/playwright');
const { session } = require('../admin-dashboard-redesign/browser-check.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const results = [];

(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ['en', 'km']) {
      for (const empty of [false, true]) {
        const context = await browser.newContext();
        await context.addInitScript(({ session, lang }) => {
          localStorage.setItem('koupreng.admin.auth', JSON.stringify(session));
          localStorage.setItem('koupreng.admin.lang', lang);
          localStorage.setItem('theme', 'light');
        }, { session, lang });
        let requests = 0;
        await context.route('http://127.0.0.1:5174/api/**', route => {
          if (new URL(route.request().url()).pathname.endsWith('/templates')) requests++;
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(empty ? [] : [
            { id: 1, name: 'Sample invitation template', code: 'sample-fixture', category: 'TRADITIONAL', status: 'ACTIVE', premium: false },
          ]) });
        });
        const page = await context.newPage();
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto('http://127.0.0.1:5174/templates');
          await page.getByText(empty ? 'រកមិនឃើញគំរូសំបុត្រអញ្ជើញឡើយ' : 'Sample invitation template', { exact: true }).waitFor();
          const createButtons = page.getByRole('button', { name: /New Template|បង្កើតគំរូថ្មី/ });
          assert.equal(await createButtons.count(), empty ? 2 : 1);
          for (const button of await createButtons.all()) {
            assert(await button.isDisabled());
            await button.evaluate(el => el.click());
          }
          assert.equal(new URL(page.url()).pathname, '/templates');
          const reload = page.getByRole('button', { name: /^(Reload|ផ្ទុកឡើងវិញ)$/ });
          assert(await reload.isEnabled());
          const beforeReload = requests;
          const response = page.waitForResponse(response => new URL(response.url()).pathname.endsWith('/templates'));
          await reload.click();
          await response;
          assert(requests > beforeReload);
          await page.screenshot({ path: `${__dirname}/${lang}-${empty ? 'empty' : 'populated'}-${width}.png` });
          results.push({ lang, empty, width, createDisabled: true, reloadWorks: true });
        }
        await context.close();
      }
    }
  } finally {
    fs.writeFileSync(`${__dirname}/results.json`, JSON.stringify(results, null, 2));
    await browser.close();
  }
  console.log(`PASS: ${results.length} checks; New Template actions disabled, clicks do not navigate, Reload remains functional`);
})().catch(error => { console.error(error); process.exit(1); });
