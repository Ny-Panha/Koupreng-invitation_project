import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MiniApp from './MiniApp';
import catalog from './catalog.generated.json';
import { apiRequest, attachRuntime, displayDate, displayTime } from './runtime';

const prefs = { locale: 'en', timezone: 'Asia/Phnom_Penh', publication: true, rsvp: true, payment: true, countdown: true, daily: true, quietStart: null, quietEnd: null };
const model = (context, action = 'home', locale = 'en') => ({ context, locale, screen: action, title: catalog.locales[locale][action], description: catalog.locales[locale][context === 'ADMIN' ? 'welcome.admin' : 'welcome.user'], linked: true, metrics: { 'metric.events': '2', 'metric.guests': '8' }, rows: [], actions: catalog[context === 'ADMIN' ? 'adminActions' : 'userActions'], page: 0, hasNext: false, eventId: 0, preferences: { ...prefs, locale }, handoff: '', miniUrl: '', refreshedAt: '2026-11-28T14:00:00Z' });
const response = (value, status = 200) => ({ ok: status < 400, status, json: async () => value });
let app;
let activeLocale;
let calls;
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem('koupreng.lang', 'en'); localStorage.setItem('koupreng.admin.lang', 'en');
  activeLocale = 'en'; calls = [];
  app = { initData: 'SIGNED_TEST_FIXTURE', initDataUnsafe: { user: { id: 9999999 } }, ready: vi.fn(), expand: vi.fn(), colorScheme: 'light', onEvent: vi.fn(), offEvent: vi.fn(), BackButton: { onClick: vi.fn(), offClick: vi.fn(), show: vi.fn(), hide: vi.fn() }, HapticFeedback: { selectionChanged: vi.fn() }, disableClosingConfirmation: vi.fn(), enableClosingConfirmation: vi.fn() };
  window.Telegram = { WebApp: app };
  vi.stubGlobal('fetch', vi.fn(async (url, options = {}) => {
    calls.push({ url, options }); const context = url.includes('/admin/') ? 'ADMIN' : 'USER';
    if (url.endsWith('/config')) return response({ enabled: true, loginUrl: 'http://localhost:5173/login' });
    if (url.endsWith('/session')) return response({ accessToken: 'short-scope-token', locale: activeLocale });
    if (url.endsWith('/preferences')) { const value = JSON.parse(options.body); activeLocale = value.locale; return response(value); }
    const query = new URL(url, 'https://example.test').searchParams;
    return response(model(context, query.get('screen') || 'home', activeLocale));
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); delete window.Telegram; });

it('requests JSON through free ngrok without sending website cookies on exchange', async () => {
  vi.stubGlobal('location', { hostname: 'qa.ngrok-free.dev' });
  await apiRequest('USER', 'config');
  await apiRequest('USER', 'session', { method: 'POST', body: '{}' });
  expect(calls).toHaveLength(2);
  for (const call of calls) {
    expect(call.options.headers['ngrok-skip-browser-warning']).toBe('1');
    expect(call.options.credentials).toBe('omit');
  }
  vi.stubGlobal('location', { hostname: 'koupreng.example' });
  await apiRequest('USER', 'config');
  expect(calls[2].options.headers['ngrok-skip-browser-warning']).toBeUndefined();
});

it('keeps Khmer calendar dates localized even without Khmer browser ICU data', () => {
  expect(displayDate('2026-12-05', 'km', 'America/Los_Angeles')).toBe('\u17e5 ' + catalog.locales.km['date.month.12'] + ' \u17e2\u17e0\u17e2\u17e6');
  expect(displayDate('2026-12-05', 'en', 'America/Los_Angeles')).toBe('5 Dec 2026');
  expect(displayTime('2026-12-05T01:00:00Z', 'km')).toBe('\u17e0\u17e8:\u17e0\u17e0');
  expect(displayDate('legacy-date', 'km')).toBe('legacy-date');
});

describe.each(['USER', 'ADMIN'])('%s Mini App', context => {
  it('exchanges raw signed data using the expected bot context and an unpredictable nonce', async () => {
    render(<MiniApp context={context} />);
    await screen.findByRole('heading', { level: 1, name: context === 'ADMIN' ? 'Operations overview' : 'Home' }).catch(() => screen.findByRole('heading', { level: 1, name: catalog.locales.en[context === 'ADMIN' ? 'dashboard' : 'home'] }));
    const exchange = calls.find(call => call.url.endsWith('/session'));
    expect(exchange.url).toContain(`/${context.toLowerCase()}/session`);
    expect(JSON.parse(exchange.options.body)).toEqual({ initData: 'SIGNED_TEST_FIXTURE', nonce: expect.stringMatching(/^[0-9a-f]{48}$/) });
    expect(exchange.options.body).not.toContain('9999999');
    expect(exchange.options.credentials).toBe('omit');
    await waitFor(() => expect(calls.some(call => call.url.includes('/screen?'))).toBe(true));
    expect(calls.find(call => call.url.includes('/screen?')).options.headers.Authorization).toBe('Bearer short-scope-token');
    expect(app.ready).toHaveBeenCalled();
  });
  it('persists a language change before displaying success', async () => {
    render(<MiniApp context={context} />);
    await waitFor(() => expect(calls.some(call => call.url.includes('/screen?'))).toBe(true));
    await screen.findAllByRole('button', { name: 'Settings' });
    fireEvent.click(screen.getByRole('button', { name: 'Choose language' }));
    const km = await screen.findByRole('button', { name: 'ភាសាខ្មែរ' }); fireEvent.click(km);
    await screen.findByText(catalog.locales.km.saved);
    expect(calls.find(call => call.url.endsWith('/preferences')).options.method).toBe('PUT');
    expect(document.documentElement.lang).toBe('km');
  });
  it('provides browser fallback without manufacturing a Telegram session', async () => {
    app.initData = '';
    vi.stubGlobal('fetch', vi.fn(async url => url.endsWith('/config') ? response({ enabled: true, loginUrl: 'http://localhost:5173/login' }) : response({}, 401)));
    render(<MiniApp context={context} />);
    await screen.findByRole('link', { name: 'Sign in to Koupreng' });
    expect(fetch.mock.calls.every(([url]) => !url.endsWith('/session'))).toBe(true);
    expect(screen.queryByText('2')).toBeNull();
  });
  it('denies failed signature exchange and keeps protected data hidden', async () => {
    vi.stubGlobal('fetch', vi.fn(async url => url.endsWith('/config') ? response({ enabled: true, loginUrl: 'http://localhost:5173/login' }) : response({}, 403)));
    render(<MiniApp context={context} />);
    await screen.findByRole('alert');
    expect(screen.queryByLabelText('Main navigation')).toBeNull();
  });
  it('has complete locale keys and explicit payment states', () => {
    expect(Object.keys(catalog.locales.km).sort()).toEqual(Object.keys(catalog.locales.en).sort());
    expect(catalog.locales.en['status.matched']).toContain('unverified');
    expect(catalog.locales.en['payment.supportOnly']).toContain('not available');
  });
});
it('removes SDK handlers and resets back/closing behavior on unmount', () => {
  const root = document.createElement('div'); const back = vi.fn(); const detach = attachRuntime(app, root, back);
  app.colorScheme = 'dark'; app.contentSafeAreaInset = { top: 12, bottom: 20 };
  app.onEvent.mock.calls.find(([event]) => event === 'themeChanged')[1]();
  expect(root.dataset.theme).toBe('dark'); expect(root.style.getPropertyValue('--tg-safe-bottom')).toBe('20px');
  detach(); expect(app.offEvent).toHaveBeenCalledTimes(4); expect(app.BackButton.offClick).toHaveBeenCalledWith(back);
});
