import catalog from './catalog.generated.json';

let sdkPromise;

const khmerDigits = value => String(value).replace(/[0-9]/g, digit => String.fromCharCode(0x17e0 + Number(digit)));

export function displayDate(value, locale, timezone = 'Asia/Phnom_Penh') {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(value.includes(' ') ? `${value.replace(' ', 'T')}Z` : value);
  if (Number.isNaN(date.valueOf())) return value;
  const timeZone = dateOnly ? 'UTC' : timezone;
  if (locale !== 'km') return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone }).format(date);
  // Some Telegram Desktop WebViews omit Khmer ICU data and silently use English.
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone }).formatToParts(date).map(part => [part.type, part.value]));
  return `${khmerDigits(Number(parts.day))} ${catalog.locales.km[`date.month.${Number(parts.month)}`]} ${khmerDigits(parts.year)}`;
}

export function displayTime(value, locale, timezone = 'Asia/Phnom_Penh') {
  const text = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: timezone }).format(new Date(value));
  return locale === 'km' ? khmerDigits(text) : text;
}

export function loadTelegramSdk() {
  if (window.Telegram?.WebApp) return Promise.resolve(window.Telegram.WebApp);
  if (!sdkPromise) sdkPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-koupreng-telegram-sdk]');
    const script = existing || document.createElement('script');
    const finish = () => resolve(window.Telegram?.WebApp || null);
    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', finish, { once: true });
    if (!existing) {
      script.src = 'https://telegram.org/js/telegram-web-app.js';
      script.dataset.kouprengTelegramSdk = 'true';
      script.async = true;
      document.head.append(script);
    }
    setTimeout(finish, 4000);
  });
  return sdkPromise;
}

export function attachRuntime(app, root, onBack) {
  if (!app) return () => {};
  const update = () => {
    root.dataset.theme = app.colorScheme === 'dark' ? 'dark' : 'light';
    root.style.setProperty('--tg-safe-top', `${app.contentSafeAreaInset?.top || 0}px`);
    root.style.setProperty('--tg-safe-bottom', `${app.contentSafeAreaInset?.bottom || 0}px`);
    root.style.setProperty('--tg-viewport', `${app.viewportStableHeight || window.innerHeight}px`);
  };
  const events = ['themeChanged', 'viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged'];
  events.forEach(event => app.onEvent?.(event, update));
  app.BackButton?.onClick?.(onBack);
  app.expand?.();
  app.disableClosingConfirmation?.();
  update();
  return () => {
    events.forEach(event => app.offEvent?.(event, update));
    app.BackButton?.offClick?.(onBack);
    app.BackButton?.hide?.();
    app.disableClosingConfirmation?.();
  };
}

export function clientNonce(context) {
  const key = `koupreng.telegram.nonce.${context}`;
  let value;
  try { value = sessionStorage.getItem(key); } catch { /* Private webviews can disable storage. */ }
  if (!/^[a-zA-Z0-9_-]{32,128}$/.test(value || '')) {
    value = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('');
    try { sessionStorage.setItem(key, value); } catch { /* Only this in-memory session can retry. */ }
  }
  return value;
}

export async function apiRequest(context, path, { token, signal, ...options } = {}) {
  const headers = { Accept: 'application/json', ...options.headers };
  // Free ngrok endpoints also return their HTML warning to browser API GETs.
  // Keep session exchange cookie-free and request the documented API response.
  if (/(?:^|\.)ngrok(?:-free)?\.(?:app|dev|io)$/i.test(globalThis.location?.hostname || '')) {
    headers['ngrok-skip-browser-warning'] = '1';
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body) {
    headers['Content-Type'] = 'application/json';
    if (!token) {
      const csrf = document.cookie.split('; ').find(part => part.startsWith('XSRF-TOKEN='))?.split('=')[1];
      if (csrf) headers['X-XSRF-TOKEN'] = decodeURIComponent(csrf);
    }
  }
  const response = await fetch(`/api/v1/telegram/experience/${context.toLowerCase()}/${path}`, {
    ...options, headers, signal, credentials: token || ['session', 'config'].includes(path.split('?')[0]) ? 'omit' : 'include', cache: 'no-store',
  });
  if (!response.ok) {
    const error = new Error('Telegram request failed');
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}
