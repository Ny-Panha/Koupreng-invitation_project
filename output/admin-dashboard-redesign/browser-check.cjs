const { chromium } = require('../../apps/frontend-user/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const stage = process.argv[2] || 'before';
const summary = {
  totalUsers: 248, activeUsers: 226, totalTemplates: 12, premiumTemplates: 8,
  totalInvitations: 186, publishedInvitations: 142, totalGuests: 8640,
  totalPayments: 96, failedPayments: 3, totalRevenue: null,
  revenueComparable: false, revenueByCurrency: { USD: 1840, KHR: 920000 },
  recentInvitations: [
    { id: 186, title: 'ដារ៉ា និង សុភា', templateName: 'Khmer Celestial', ownerName: 'Dara Sok', eventType: 'WEDDING', status: 'PUBLISHED', eventDate: '2026-12-12' },
    { id: 185, title: 'Sokha & Sreyleak', templateName: 'Silk Heritage', ownerName: 'Sokha Chan', eventType: 'WEDDING', status: 'DRAFT', eventDate: '2026-12-18' },
    { id: 184, title: 'Vichea & Chenda', templateName: 'Khmer Floral Gold', ownerName: 'Vichea Lim', eventType: 'WEDDING', status: 'PUBLISHED', eventDate: '2027-01-08' },
    { id: 183, title: 'ពិធីមង្គលការរបស់ វណ្ណា និង ស្រីនាង', templateName: 'Khmer Celestial', ownerName: 'Vanna Keo', eventType: 'WEDDING', status: 'DRAFT', eventDate: '2027-01-16' },
  ],
  recentUsers: [
    { id: 248, fullName: 'ស្រីនាង កែវ', email: 'sreyneang@example.test', role: 'USER', status: 'ACTIVE' },
    { id: 247, fullName: 'Dara Sok', email: 'dara@example.test', role: 'USER', status: 'ACTIVE' },
    { id: 246, fullName: 'Sophea Lim', email: 'sophea@example.test', role: 'STAFF', status: 'ACTIVE' },
    { id: 245, fullName: 'Sokha Chan', email: 'sokha@example.test', role: 'USER', status: 'SUSPENDED' },
  ],
  recentPayments: [
    { id: 96, orderCode: 'KP-20261125-0096', currency: 'USD', paidAmount: 25, status: 'PAID', paidAt: '2026-11-25T07:30:00Z' },
    { id: 95, orderCode: 'KP-20261125-0095', currency: 'KHR', amount: 100000, status: 'PAID_PENDING_REVIEW', paidAt: null },
    { id: 94, orderCode: 'KP-20261124-0094', currency: 'USD', amount: 15, status: 'FAILED', paidAt: null },
    { id: 93, orderCode: 'KP-20261124-0093', currency: 'KHR', paidAmount: 60000, status: 'PAID', paidAt: '2026-11-24T08:15:00Z' },
  ],
};
const analytics = {
  revenue: { summary: { paidRevenueByCurrency: { USD: 1840, KHR: 920000 } }, generatedAt: '2026-11-25T09:00:00Z' },
  rsvp: { summary: { totalRsvps: 4260, attending: 3812 } },
  'check-in': { summary: { checkedIn: 1248 } },
  delivery: { summary: { sent: 6120, opened: 4874 } },
};
const session = { accessToken: `e30.${Buffer.from(JSON.stringify({ exp: 4102444800 })).toString('base64url')}.fixture`, user: { id: 1, fullName: 'Koupreng Administrator', email: 'admin@example.test', role: 'ADMIN' } };

async function runViews() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const theme of stage === 'before' ? ['light'] : ['light', 'dark']) {
      for (const lang of ['en', 'km']) {
        const context = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce' });
        await context.addInitScript(({ session, lang, theme }) => {
          localStorage.setItem('koupreng.admin.auth', JSON.stringify(session));
          localStorage.setItem('koupreng.admin.lang', lang);
          localStorage.setItem('theme', theme);
        }, { session, lang, theme });
        await context.route('http://127.0.0.1:5174/api/**', route => {
          const url = new URL(route.request().url());
          const key = url.pathname.split('/').pop();
          const data = key === 'summary' ? summary : key === 'system-health' ? { summary: { status: 'WARN' } } : analytics[key] || {};
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        for (const [width, height] of stage === 'before' ? [[1440, 1000], [390, 844]] : [[1440, 1000], [1024, 900], [768, 1024], [390, 844], [320, 740], [844, 390]]) {
          await page.setViewportSize({ width, height });
          await page.goto('http://127.0.0.1:5174/dashboard');
          await page.getByText('KP-20261125-0096', { exact: true }).waitFor();
          await page.getByText('WARN', { exact: true }).waitFor();
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({ path: path.join(__dirname, `${stage}-${theme}-${lang}-${width}.png`), fullPage: true });
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
          if (stage !== 'before') assert.equal(overflow, false, `overflow ${theme}/${lang}/${width}`);
          results.push({ theme, lang, width, height, overflow });
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(__dirname, `${stage}-views.json`), JSON.stringify(results, null, 2));
  }
  console.log(JSON.stringify({ stage, views: results.length, fixtures: true, status: 'PASS' }));
}
module.exports = { summary, analytics, session };
if (require.main === module) runViews().catch(error => { console.error(error); process.exit(1); });
