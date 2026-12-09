const { chromium } = require('../../apps/frontend-user/node_modules/playwright');
const AxeBuilder = require('./dependencies/node_modules/@axe-core/playwright').default;
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const output = __dirname;
const statesOnly = process.argv.includes('--states-only');
const results = statesOnly
  ? { ...JSON.parse(fs.readFileSync(path.join(output, 'verification.json'), 'utf8')), states: [] }
  : { views: [], states: [], browser: 'Chromium (headless)', fixtures: true };

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const theme of statesOnly ? [] : ['light', 'dark']) {
      for (const lang of ['en', 'km']) {
        const context = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce' });
        await context.addInitScript(({ theme, lang }) => {
          localStorage.setItem('theme', theme);
          localStorage.setItem('koupreng.admin.lang', lang);
          localStorage.setItem('koupreng.lang', lang);
        }, { theme, lang });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        for (const [width, height] of [[320, 740], [390, 844], [768, 1024], [1440, 1000], [844, 390]]) {
          await page.setViewportSize({ width, height });
          await page.goto('http://127.0.0.1:5174/login');
          await page.locator('.admin-login-card').waitFor();
          await page.evaluate(() => document.fonts.ready);
          const layout = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth > innerWidth,
            buttons: [...document.querySelectorAll('button')].map(button => ({
              label: button.getAttribute('aria-label') || button.textContent.trim(),
              width: button.getBoundingClientRect().width,
              height: button.getBoundingClientRect().height,
            })),
          }));
          assert.equal(layout.overflow, false, `overflow ${theme}/${lang}/${width}`);
          assert(layout.buttons.every(button => button.width >= 44 && button.height >= 44), '44px button targets');
          const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
          assert.equal(axe.violations.length, 0, JSON.stringify(axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))));
          await page.screenshot({ path: path.join(output, `after-${theme}-${lang}-${width}.png`), fullPage: true });
          results.views.push({ theme, lang, width, height, overflow: false, axeViolations: 0, targets: 'pass' });
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
    }

    const stateContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await stateContext.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('theme', 'light');
      localStorage.setItem('koupreng.admin.lang', 'en');
    });
    await page.goto('http://127.0.0.1:5174/login');
    await page.locator('.admin-login-card').waitFor();
    const focusOrder = [];
    for (let index = 0; index < 7; index++) {
      await page.keyboard.press('Tab');
      focusOrder.push(await page.evaluate(() => ({
        label: document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim() || document.activeElement.id,
        outline: getComputedStyle(document.activeElement).outlineStyle,
      })));
    }
    assert(focusOrder.every(item => item.outline === 'solid'));
    assert.equal(focusOrder[3].label, 'identifier');
    assert.equal(focusOrder[4].label, 'password');
    assert.equal(focusOrder[5].label, 'Show password');
    results.states.push({ state: 'keyboard order and visible focus', result: 'pass', focusOrder });
    await page.getByRole('button', { name: 'Show password' }).click();
    assert.equal(await page.locator('#password').getAttribute('type'), 'text');
    assert.equal(await page.getByRole('button', { name: 'Hide password' }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Hide password' }).click();
    results.states.push({ state: 'password visibility', result: 'pass' });

    for (const [query, message] of [
      ['expired=true', 'Your session has expired. Please sign in again.'],
      ['error=unauthorized', 'You do not have permission to view that resource. Please sign in as an Admin.'],
    ]) {
      await page.goto(`http://127.0.0.1:5174/login?${query}`);
      await page.getByRole('status').filter({ hasText: message }).waitFor();
      assert.equal(await page.getByRole('status').textContent(), message);
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
      assert.equal(axe.violations.length, 0);
      results.states.push({ state: query, result: 'pass', axeViolations: 0 });
      await page.screenshot({ path: path.join(output, `${query.split('=')[0]}-mobile.png`), fullPage: true });
    }

    await page.goto('http://127.0.0.1:5174/login');
    let authCalls = 0;
    let releaseAuth;
    let requestBody;
    await page.route('**/api/auth/login', async route => {
      authCalls++;
      requestBody = route.request().postDataJSON();
      await new Promise(resolve => { releaseAuth = resolve; });
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Invalid email or password' }) });
    });
    await page.locator('#identifier').fill(' admin@example.test ');
    await page.locator('#password').fill('fixture-password');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.getByRole('button', { name: 'Authenticating...' }).waitFor();
    assert(await page.locator('#identifier').isDisabled());
    assert(await page.locator('#password').isDisabled());
    assert(await page.getByRole('button', { name: 'Authenticating...' }).isDisabled());
    assert.equal(await page.locator('form').getAttribute('aria-busy'), 'true');
    await page.locator('form').dispatchEvent('submit');
    assert.equal(authCalls, 1);
    const animation = await page.locator('.admin-login-spinner').evaluate(el => getComputedStyle(el).animationName);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.admin-login-spinner').evaluate(el => getComputedStyle(el).animationName), 'none');
    await page.screenshot({ path: path.join(output, 'loading-mobile.png'), fullPage: true });
    releaseAuth();
    await page.getByRole('alert').waitFor();
    assert.equal(await page.getByRole('alert').textContent(), 'Invalid email or password');
    assert.equal(await page.locator('#identifier').getAttribute('aria-describedby'), 'admin-login-error');
    assert.equal(await page.locator('#password').getAttribute('aria-invalid'), 'true');
    assert.equal(requestBody.identifier, 'admin@example.test');
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    assert.equal(axe.violations.length, 0);
    await page.screenshot({ path: path.join(output, 'invalid-credentials-mobile.png'), fullPage: true });
    results.states.push({ state: 'loading, duplicate submission, invalid credentials, associated error, retry enabled', result: 'pass', authCalls, animation, axeViolations: 0 });
    assert(await page.getByRole('button', { name: 'Sign In', exact: true }).isEnabled());
    await page.unroute('**/api/auth/login');

    await page.route('**/api/auth/login', route => route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify({ accessToken: 'fixture-only-token', user: { id: 10, role: 'STAFF' } }),
    }));
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Admin' }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/login');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('koupreng.admin.auth')), null);
    results.states.push({ state: 'non-admin role rejected', result: 'pass' });
    await page.unroute('**/api/auth/login');

    await page.goto('http://127.0.0.1:5174/login?next=%2Fusers');
    await page.route('**/api/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }));
    await page.route('**/api/auth/login', route => route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify({ accessToken: 'fixture-only-token', user: { id: 1, email: 'admin@example.test', role: 'ADMIN' } }),
    }));
    await page.locator('#identifier').fill('admin@example.test');
    await page.locator('#password').fill('fixture-password');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.waitForURL('**/users');
    results.states.push({ state: 'admin success and intended destination', result: 'pass' });
    await page.close();
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(output, 'verification.json'), JSON.stringify(results, null, 2));
  }
  console.log(JSON.stringify({ views: results.views.length, states: results.states.length, axeViolations: 0, status: 'PASS' }));
})().catch(error => { console.error(error); process.exit(1); });
