const { chromium } = require('../../apps/frontend-user/node_modules/playwright');
const AxeBuilder = require('../admin-login-redesign/dependencies/node_modules/@axe-core/playwright').default;
const { summary, analytics, session } = require('../admin-dashboard-redesign/browser-check.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const results = [];

(async () => {
  const browser = await chromium.launch();
  try {
    for (const theme of ['light', 'dark']) {
      for (const lang of ['en', 'km']) {
        const context = await browser.newContext();
        await context.addInitScript(({ session, theme, lang }) => {
          localStorage.setItem('koupreng.admin.auth', JSON.stringify(session));
          localStorage.setItem('koupreng.admin.lang', lang);
          localStorage.setItem('theme', theme);
        }, { session, theme, lang });
        await context.route('http://127.0.0.1:5174/api/**', route => {
          const key = new URL(route.request().url()).pathname.split('/').pop();
          const payload = key === 'summary' ? summary : key === 'system-health' ? { summary: { status: 'WARN' } } : key === 'packages' ? [] : analytics[key] || {};
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(payload) });
        });
        const page = await context.newPage({ viewport: { width: 1440, height: 900 } });
        await page.goto('http://127.0.0.1:5174/dashboard');
        const reference = page.locator('.dashboard-heading-actions a');
        await reference.waitFor();
        const referenceStyle = await reference.evaluate(el => ({ background: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }));
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto('http://127.0.0.1:5174/packages');
          const button = page.getByRole('button', { name: /New Package|បង្កើតកញ្ចប់ថ្មី/ });
          await button.waitFor();
          const style = await button.evaluate(el => {
            const computed = getComputedStyle(el);
            return { background: computed.backgroundColor, color: computed.color, image: computed.backgroundImage, shadow: computed.boxShadow };
          });
          assert.equal(style.background, referenceStyle.background);
          assert.equal(style.color, referenceStyle.color);
          assert.equal(style.image, 'none');
          assert.equal(style.shadow, 'none');
          await page.screenshot({ path: `${__dirname}/after-${theme}-${lang}-${width}.png` });
          await button.click();
          await page.getByRole('dialog').waitFor();
          const audit = await new AxeBuilder({ page }).include('.btn-primary').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
          assert.equal(audit.violations.length, 0, JSON.stringify(audit.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))));
          const dangerColor = await page.evaluate(() => {
            const probe = document.createElement('button');
            probe.className = 'btn btn-danger';
            document.body.append(probe);
            const color = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return color;
          });
          assert.notEqual(dangerColor, referenceStyle.background);
          await page.screenshot({ path: `${__dirname}/drawer-${theme}-${lang}-${width}.png` });
          results.push({ theme, lang, width, ...style, matchedReference: true, primaryActionAxeViolations: 0, dangerPreserved: true });
        }
        await context.close();
      }
    }
  } finally {
    fs.writeFileSync(`${__dirname}/results.json`, JSON.stringify(results, null, 2));
    await browser.close();
  }
  console.log(`PASS: ${results.length} locale/theme/viewport checks; primary actions match View reports, no gradient/glow, zero scoped axe violations`);
})().catch(error => { console.error(error); process.exit(1); });
