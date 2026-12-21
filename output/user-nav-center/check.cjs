const { chromium } = require('../../apps/frontend-user/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const results = [];
(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ['en', 'km']) {
      const context = await browser.newContext();
      await context.addInitScript(lang => {
        const accessToken = ['fixture', btoa(JSON.stringify({ exp: 4102444800 })), 'unsigned'].join('.');
        const session = JSON.stringify({ accessToken, user: { id: 1, role: 'USER', fullName: 'Sokha Chan with a long display name' } });
        localStorage.setItem('koupreng.auth', session);
        sessionStorage.setItem('koupreng.auth', session);
        localStorage.setItem('koupreng.lang', lang);
      }, lang);
      await context.route('http://127.0.0.1:5173/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(
        route.request().url().includes('/auth/me') ? { id: 1, role: 'USER', fullName: 'Sokha Chan with a long display name' } : route.request().url().includes('messages') ? {} : []
      ) }));
      const page = await context.newPage();
      for (const width of [1920, 1440, 1280, 1201, 1200, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('http://127.0.0.1:5173/app/events');
        await page.locator('.host-header-container').waitFor();
        await page.evaluate(() => document.fonts.ready);
        const geometry = await page.locator('.host-header-container').evaluate(header => {
          const [logo, nav, actions] = [...header.children].map(element => element.getBoundingClientRect());
          const navElement = header.querySelector('nav');
          return { centered: Math.abs((nav.left + nav.right) / 2 - innerWidth / 2), visible: getComputedStyle(navElement).display !== 'none', leftGap: nav.left - logo.right, rightGap: actions.left - nav.right, overflow: document.documentElement.scrollWidth > innerWidth };
        });
        assert.equal(geometry.overflow, false, `overflow at ${width}/${lang}`);
        if (width > 1200) {
          assert(geometry.visible);
          assert(geometry.centered <= 1, JSON.stringify({ width, lang, geometry }));
          assert(geometry.leftGap >= 8 && geometry.rightGap >= 8, JSON.stringify({ width, lang, geometry }));
        } else assert.equal(geometry.visible, false);
        await page.screenshot({ path: `${__dirname}/after-${lang}-${width}.png` });
        results.push({ width, lang, ...geometry });
      }
      await context.close();
    }
  } finally {
    fs.writeFileSync(`${__dirname}/results.json`, JSON.stringify(results, null, 2));
    await browser.close();
  }
  console.log(`PASS: ${results.length} language/viewport combinations; desktop navigation centered without overlap, mobile menu retained`);
})().catch(error => { console.error(error); process.exit(1); });
