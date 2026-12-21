async (page) => {
  const user = { id: 7, fullName: 'Dara Sok', email: 'host@example.test', role: 'USER' };
  const event = { id: 42, title: 'Dara & Sophea', eventType: 'WEDDING', status: 'PUBLISHED', slug: 'dara-sophea', templateCode: 'khmer-celestial', eventDate: '2026-12-15', languageMode: 'KH' };
  const guests = [
    { id: 501, guestName: 'Sok Dara', phone: '012345678', guestGroup: 'Groom Side', sideType: 'Family', seatCount: 2, sendStatus: 'PENDING', inviteToken: 'test-guest-501' },
    { id: 502, guestName: 'Heng Thida', phone: '085221144', guestGroup: 'Bride Side', sideType: 'College Friend', seatCount: 1, sendStatus: 'SENT', inviteToken: 'test-guest-502' }
  ];
  await page.addInitScript(({ user }) => {
    const accessToken = ['fixture', btoa(JSON.stringify({ exp: 4102444800 })), 'unsigned'].join('.');
    const auth = JSON.stringify({ accessToken, tokenType: 'Bearer', expiresAt: '2100-01-01T00:00:00Z', user });
    sessionStorage.setItem('koupreng.auth', auth);
    localStorage.setItem('koupreng.auth', auth);
    if (!localStorage.getItem('localization-fixture-seeded')) { localStorage.setItem('koupreng.lang', 'en'); localStorage.setItem('localization-fixture-seeded', 'yes'); }
  }, { user });
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url()), path = url.pathname;
    const json = data => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data }) });
    if (path.endsWith('/auth/me')) return json(user);
    if (path.endsWith('/auth/csrf')) return json({ token: 'fixture-csrf' });
    if (path.endsWith('/i18n/messages')) {
      const ns = url.searchParams.get('namespace'), km = url.searchParams.get('lang') === 'km';
      return json({ locale: km ? 'km' : 'en', messages: ns === 'guests' ? (km ? { kicker: 'Guest Management', title: 'Guests' } : { kicker: 'ការគ្រប់គ្រងភ្ញៀវ' }) : {} });
    }
    if (path.endsWith('/invitations/my')) return json([event]);
    if (path.endsWith('/invitations/42')) return json(event);
    if (path.endsWith('/42/guests')) return json(guests);
    if (path.endsWith('/42/rsvps') || path.endsWith('/42/check-in/list') || path.endsWith('/notifications') || path.endsWith('/payments/history') || path.endsWith('/organizations')) return json([]);
    if (path.endsWith('/notifications/summary')) return json({ unread: 0, sent: 0, delivered: 0, failed: 0 });
    if (path.endsWith('/templates')) return json([]);
    return json({});
  });
}
