const { chromium } = require('../../apps/frontend-user/node_modules/playwright');
const AxeBuilder = require('../admin-login-redesign/dependencies/node_modules/@axe-core/playwright').default;
const { summary, analytics, session } = require('./browser-check.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = { accessibility: [], states: [], fixtures: true, browser: 'Chromium' };
  try {
    for (const theme of ['light', 'dark']) {
      for (const lang of ['en', 'km']) {
        const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: theme });
        await context.addInitScript(({ session, lang, theme }) => {
          localStorage.setItem('koupreng.admin.auth', JSON.stringify(session));
          localStorage.setItem('koupreng.admin.lang', lang);
          localStorage.setItem('theme', theme);
        }, { session, lang, theme });
        await context.route('http://127.0.0.1:5174/api/**', route => {
          const key = new URL(route.request().url()).pathname.split('/').pop();
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(
            key === 'summary' ? summary : key === 'system-health' ? { summary: { status: 'WARN' } } : analytics[key] || {}
          ) });
        });
        const page = await context.newPage();
        for (const width of [1440, 320]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto('http://127.0.0.1:5174/dashboard');
          await page.getByText('WARN', { exact: true }).waitFor();
          const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
          const violations = audit.violations.map(v => ({ id: v.id, nodes: v.nodes.map(node => ({ target: node.target, failure: node.failureSummary })) }));
          results.accessibility.push({ theme, lang, width, violations });
          assert.equal(violations.length, 0, JSON.stringify(violations));
          const targets = await page.locator('.admin-dashboard :is(a,button,summary)').evaluateAll(elements => elements.map(el => ({ text: el.textContent, width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height })));
          assert(targets.every(target => target.width >= 44 && target.height >= 44), JSON.stringify(targets));
          assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);
        }
        await context.close();
      }
    }

    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(session => {
      localStorage.setItem('koupreng.admin.auth', JSON.stringify(session));
      localStorage.setItem('koupreng.admin.lang', 'en');
      localStorage.setItem('theme', 'light');
    }, session);
    let mode = 'normal';
    let releaseSummary;
    let summaryCalls = 0;
    await context.route('http://127.0.0.1:5174/api/**', async route => {
      const key = new URL(route.request().url()).pathname.split('/').pop();
      if (key === 'summary') {
        summaryCalls++;
        if (mode === 'pending') await new Promise(resolve => { releaseSummary = resolve; });
        if (mode === 'failed' || mode === 'denied') return route.fulfill({ status: mode === 'denied' ? 403 : 503, contentType: 'application/json', body: JSON.stringify({ message: 'Fixture request failed' }) });
      }
      if (key === 'revenue' && mode === 'partial') return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
      const payload = key === 'summary' ? mode === 'empty' ? { ...summary, recentUsers: [], recentPayments: [], recentInvitations: [] } : summary : key === 'system-health' ? { summary: { status: 'WARN' } } : analytics[key] || {};
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(payload) });
    });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:5174/dashboard');
    const refresh = page.getByRole('button', { name: 'Refresh', exact: true });
    await refresh.waitFor();
    await page.waitForFunction(() => !document.querySelector('.dashboard-heading button').disabled);
    const about = page.getByText('About these totals', { exact: true });
    await about.focus();
    assert.equal(await about.evaluate(el => getComputedStyle(el).outlineWidth), '3px');
    await page.keyboard.press('Enter');
    assert.equal(await about.evaluate(el => el.parentElement.open), true);
    await page.keyboard.press('Enter');
    results.states.push({ state: 'Keyboard details and visible focus', result: 'PASS' });

    mode = 'pending';
    const beforeCalls = summaryCalls;
    await refresh.click();
    await page.waitForFunction(() => document.querySelector('.dashboard-heading button').disabled);
    assert.equal(await page.getByText('248', { exact: true }).count(), 1);
    assert.equal(await page.getByText('KP-20261125-0096', { exact: true }).count(), 1);
    await page.waitForTimeout(100);
    assert.equal(summaryCalls, beforeCalls + 1);
    await page.screenshot({ path: path.join(__dirname, 'refresh-pending.png'), fullPage: true });
    mode = 'normal'; releaseSummary();
    await page.waitForFunction(() => !document.querySelector('.dashboard-heading button').disabled);
    results.states.push({ state: 'Refresh keeps existing records and disables duplicate action', result: 'PASS' });

    mode = 'failed'; await refresh.click();
    await page.getByRole('alert').filter({ hasText: 'Refresh failed' }).waitFor();
    assert.equal(await page.getByText('248', { exact: true }).count(), 1);
    await page.screenshot({ path: path.join(__dirname, 'refresh-failed.png'), fullPage: true });
    mode = 'normal'; await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await page.getByRole('alert').waitFor({ state: 'hidden' });
    results.states.push({ state: 'Refresh error retains verified records and retry recovers', result: 'PASS' });

    mode = 'partial'; await page.goto('http://127.0.0.1:5174/dashboard');
    await page.getByText(/Receipt report unavailable/).waitFor();
    assert.equal(await page.getByText('248', { exact: true }).count(), 1);
    assert.equal(await page.getByText('$0.00', { exact: true }).count(), 0);
    await page.screenshot({ path: path.join(__dirname, 'partial-report-failure.png'), fullPage: true });
    results.states.push({ state: 'Partial report failure leaves other data available without fictional revenue', result: 'PASS' });

    mode = 'empty'; await page.goto('http://127.0.0.1:5174/dashboard');
    await page.getByText('No recent invitations to display.').waitFor();
    assert.equal(await page.locator('.dashboard-user-list').count(), 0);
    assert.equal(await page.locator('.dashboard-payments').count(), 0);
    await page.screenshot({ path: path.join(__dirname, 'empty-activity.png'), fullPage: true });
    results.states.push({ state: 'Empty recent activity', result: 'PASS' });

    mode = 'failed'; await page.goto('http://127.0.0.1:5174/dashboard');
    await page.getByRole('button', { name: 'Retry', exact: true }).waitFor();
    assert.equal(await page.getByText('248', { exact: true }).count(), 0);
    mode = 'normal'; await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await page.getByText('248', { exact: true }).waitFor();
    results.states.push({ state: 'Initial failure and retry', result: 'PASS' });

    await page.waitForFunction(() => !document.querySelector('.dashboard-heading button').disabled);
    mode = 'denied'; await refresh.click();
    await page.getByRole('button', { name: 'Retry', exact: true }).waitFor();
    assert.equal(await page.getByText('248', { exact: true }).count(), 0);
    assert.equal(await page.getByText('KP-20261125-0096', { exact: true }).count(), 0);
    results.states.push({ state: 'Authorization loss removes protected records', result: 'PASS' });
    await context.close();

    const unauthenticated = await browser.newContext();
    const anonymousPage = await unauthenticated.newPage();
    await anonymousPage.goto('http://127.0.0.1:5174/dashboard');
    await anonymousPage.waitForURL('**/login?next=%2Fdashboard');
    results.states.push({ state: 'Unauthenticated redirect retained', result: 'PASS' });
    await unauthenticated.close();
  } finally {
    fs.writeFileSync(path.join(__dirname, 'states-and-accessibility.json'), JSON.stringify(results, null, 2));
    await browser.close();
  }
  console.log(JSON.stringify({ accessibility: results.accessibility.length, states: results.states.length, status: 'PASS' }));
})().catch(error => { console.error(error); process.exit(1); });
