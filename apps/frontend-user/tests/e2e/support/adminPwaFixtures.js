import { fixtureToken } from './fixtureToken.js';

export async function installAdminV8Fixtures(page, { lang = 'km', dark = false } = {}) {
  await page.addInitScript(
    ({ token, lang, dark }) => {
      localStorage.setItem(
        'koupreng.admin.auth',
        JSON.stringify({
          accessToken: token,
          user: { id: 1, fullName: 'V8 Admin', email: 'admin@koupreng.test', role: 'ADMIN' },
        })
      );
      localStorage.setItem('koupreng.admin.lang', lang);
      if (!localStorage.getItem('theme')) localStorage.setItem('theme', dark ? 'dark' : 'light');
    },
    { token: fixtureToken, lang, dark }
  );

  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const ok = (data) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data }),
      });

    if (pathname.endsWith('/i18n/messages')) return ok({ messages: {} });
    if (pathname.endsWith('/admin/dashboard') || pathname.includes('/dashboard/summary')) {
      return ok({
        totalUsers: 184,
        totalInvitations: 412,
        pendingPayments: 4,
        totalRevenueUsd: 3890,
        totalRevenueKhr: 12400000,
        recentPayments: [
          { id: 1, orderCode: 'ORD-V8-001', status: 'PAID', paidAmount: 29, currency: 'USD', paidAt: '2026-12-10T08:00:00Z' },
          { id: 2, orderCode: 'ORD-V8-002', status: 'PENDING', amount: 120000, currency: 'KHR', paidAt: '2026-12-10T09:15:00Z' },
        ],
        recentUsers: [
          { id: 11, fullName: 'សុខា ចាន់ · Sokha Chan', email: 'sokha@example.test', role: 'USER', active: true, createdAt: '2026-12-10T07:00:00Z' },
        ],
      });
    }
    if (pathname.endsWith('/admin/users') || pathname.endsWith('/admin/customers')) {
      return ok([
        { id: 11, fullName: 'សុខា ចាន់', email: 'sokha@example.test', phone: '012345678', role: 'USER', active: true, invitationCount: 3, packageName: 'Premium', subscriptionStatus: 'ACTIVE', createdAt: '2026-12-10T07:00:00Z' },
        { id: 12, fullName: 'Dara Kem', email: 'dara@example.test', phone: '098765432', role: 'USER', active: false, invitationCount: 1, packageName: 'Basic', subscriptionStatus: 'EXPIRED', createdAt: '2026-12-08T07:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/payments')) {
      return ok([
        { id: 1, orderCode: 'ORD-V8-001', customerEmail: 'sokha@example.test', itemType: 'TEMPLATE', templateName: 'Khmer Celestial', amount: 29, paidAmount: 29, currency: 'USD', status: 'PAID', provider: 'ABA_PAYWAY', createdAt: '2026-12-10T08:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/invitations')) {
      return ok([
        { id: 101, title: 'ពិធីមង្គលការ តារា & សុខា', slug: 'dara-sokha', ownerEmail: 'sokha@example.test', status: 'PUBLISHED', eventType: 'WEDDING', createdAt: '2026-12-09T08:00:00Z' },
      ]);
    }
    if (pathname.endsWith('/admin/templates')) {
      return ok([
        { id: 10, code: 'khmer-celestial', name: 'Khmer Celestial', category: 'TRADITIONAL', status: 'ACTIVE', premium: true, featured: true, activeVersionNumber: 3, createdAt: '2026-12-01T08:00:00Z' },
      ]);
    }
    if (pathname.includes('/alerts')) return ok([]);
    return ok({});
  });
}
