import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, CalendarDays, Check, ChevronRight, CircleHelp, CreditCard, ExternalLink, Globe2, Heart, Home, LayoutGrid, LoaderCircle, RefreshCw, Search, Settings, ShieldCheck, Users, X } from 'lucide-react';
import catalog from './catalog.generated.json';
import { apiRequest, attachRuntime, clientNonce, displayDate, displayTime, loadTelegramSdk } from './runtime';
import './mini-app.css';

const ICONS = { home: Home, dashboard: LayoutGrid, events: CalendarDays, templates: Heart, guests: Users, rsvp: Check, stats: LayoutGrid, reports: LayoutGrid, subscription: ShieldCheck, subscriptions: ShieldCheck, payments: CreditCard, pending: CreditCard, review: ShieldCheck, transactions: CreditCard, users: Users, notifications: Bell, alerts: Bell, settings: Settings, language: Globe2, help: CircleHelp, profile: Users, support: CircleHelp, health: ShieldCheck, security: ShieldCheck };
const FILTERS = {
  events: ['DRAFT', 'PUBLISHED'], templates: ['FREE', 'PREMIUM', 'MODERN', 'TRADITIONAL', 'MINIMALIST', 'FLORAL', 'LUXURY', 'OTHER'], guests: ['ATTENDING', 'NOT_ATTENDING', 'MAYBE', 'PENDING'],
  rsvp: ['ATTENDING', 'NOT_ATTENDING', 'MAYBE', 'PENDING'], payments: ['PENDING', 'PAID_PENDING_REVIEW', 'PAID', 'FAILED', 'EXPIRED'],
  transactions: ['REVIEW_REQUIRED', 'MATCHED_UNVERIFIED', 'PAID', 'REJECTED'],
};
const DEFAULT_QUERY = { screen: 'home', page: 0, eventId: 0, ref: '', search: '', filter: '', range: 'last7' };
const NAV_GROUPS = { USER: ['home', 'events', 'guests', 'notifications', 'settings'], ADMIN: ['dashboard', 'payments', 'review', 'reports', 'settings'] };
function initialQuery(admin) {
  const params = new URLSearchParams(window.location.search);
  const actions = admin ? catalog.adminActions : catalog.userActions;
  const screen = params.get('screen');
  return { ...DEFAULT_QUERY, screen: [...actions, 'event', 'template', 'payment'].includes(screen) ? screen : admin ? 'dashboard' : 'home', eventId: /^\d{1,15}$/.test(params.get('eventId') || '') ? Number(params.get('eventId')) : 0, ref: (params.get('ref') || '').slice(0, 100) };
}

function Icon({ name, ...props }) { const Component = ICONS[name] || LayoutGrid; return <Component size={20} strokeWidth={1.7} aria-hidden="true" {...props} />; }

export default function MiniApp({ context = 'USER', onLocale }) {
  const admin = context === 'ADMIN';
  const root = useRef(null);
  const heading = useRef(null);
  const sdk = useRef(null);
  const token = useRef(null);
  const history = useRef([]);
  const first = useRef(true);
  const [locale, setLocale] = useState(() => { try { return localStorage.getItem(admin ? 'koupreng.admin.lang' : 'koupreng.lang') === 'en' ? 'en' : 'km'; } catch { return 'km'; } });
  const [mode, setMode] = useState('loading');
  const [query, setQuery] = useState(() => initialQuery(admin));
  const queryRef = useRef(query);
  const [depth, setDepth] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(null);
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState('');
  const [loginUrl, setLoginUrl] = useState('');
  const [bootRevision, setBootRevision] = useState(0);
  const t = useCallback((key, args = {}) => Object.entries(args).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), catalog.locales[locale][key] || catalog.locales[locale]['status.unknown']), [locale]);
  const status = value => t(`status.${catalog.statusMap[value] || 'unknown'}`);
  const navText = action => catalog.locales[locale][`nav.${action}`] || t(action);
  const dirty = draft && data?.preferences && JSON.stringify(draft) !== JSON.stringify(data.preferences);
  const dirtyRef = useRef(false);
  useEffect(() => { dirtyRef.current = Boolean(dirty); }, [dirty]);
  const syncLocale = useCallback((value) => {
    if (!['km', 'en'].includes(value)) return;
    setLocale(value);
    try { localStorage.setItem(admin ? 'koupreng.admin.lang' : 'koupreng.lang', value); } catch { /* Storage is optional. */ }
    onLocale?.(value);
    document.documentElement.lang = value;
  }, [admin, onLocale]);
  const navigate = useCallback((next, replace = false) => {
    if (dirtyRef.current) { setNotice('settings.unsaved'); return; }
    if (!replace) history.current.push(queryRef.current);
    const target = { ...DEFAULT_QUERY, ...next };
    queryRef.current = target;
    setQuery(target);
    setDepth(history.current.length);
    setSearch(next.search || '');
    setNotice('');
    sdk.current?.HapticFeedback?.selectionChanged?.();
  }, []);
  const goBack = useCallback(() => {
    if (dirtyRef.current) { setNotice('settings.unsaved'); return; }
    const previous = history.current.pop();
    if (previous) { queryRef.current = previous; setQuery(previous); setSearch(previous.search); setDepth(history.current.length); }
  }, []);
  useEffect(() => {
    let cancelled = false;
    let detach = () => {};
    const abort = new AbortController();
    async function boot() {
      const app = await loadTelegramSdk();
      if (cancelled) return;
      sdk.current = app;
      detach = attachRuntime(app, root.current, goBack);
      try {
        const configuration = await apiRequest(context, 'config', { signal: abort.signal });
        if (cancelled) return;
        const login = new URL(configuration.loginUrl);
        if (login.protocol === 'https:' || login.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(login.hostname)) setLoginUrl(login.href);
        if (app?.initData) {
          const result = await apiRequest(context, 'session', { method: 'POST', body: JSON.stringify({ initData: app.initData, nonce: clientNonce(context) }), signal: abort.signal });
          if (cancelled) return;
          token.current = result.accessToken;
          syncLocale(result.locale);
          setMode('telegram');
        } else setMode('browser');
      } catch (failure) {
        if (!cancelled) { setMode('denied'); setError(failure.status === 404 ? 'feature.disabled' : failure.status === 403 ? context === 'ADMIN' ? 'account.adminRequired' : 'account.unlinked' : 'account.sessionExpired'); }
      }
      app?.ready?.();
    }
    boot();
    return () => { cancelled = true; abort.abort(); detach(); token.current = null; };
  }, [context, goBack, syncLocale, bootRevision]);
  useEffect(() => {
    if (!['telegram', 'browser'].includes(mode)) return;
    const abort = new AbortController();
    setBusy(true); setError('');
    apiRequest(context, `screen?${new URLSearchParams(query)}`, { token: token.current, signal: abort.signal })
      .then(result => {
        setData(result); setDraft(result.preferences); syncLocale(result.locale);
        if (!first.current) requestAnimationFrame(() => heading.current?.focus());
        first.current = false;
      }).catch(failure => {
        if (abort.signal.aborted) return;
        if (failure.status === 401 && mode === 'browser') { setMode('fallback'); return; }
        setError(failure.status === 404 ? 'feature.disabled' : failure.status === 401 ? 'account.sessionExpired' : failure.status === 403 ? 'error.forbidden' : 'error.unavailable');
      }).finally(() => { if (!abort.signal.aborted) setBusy(false); });
    return () => abort.abort();
  }, [context, mode, query, refresh, syncLocale]);
  useEffect(() => {
    if (!sdk.current) return;
    if (depth) sdk.current.BackButton?.show?.(); else sdk.current.BackButton?.hide?.();
  }, [depth]);
  useEffect(() => {
    if (dirty) sdk.current?.enableClosingConfirmation?.(); else sdk.current?.disableClosingConfirmation?.();
    const guard = event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [dirty]);
  useEffect(() => { document.title = t(admin ? 'brand.admin' : 'brand.user'); }, [t, admin]);
  async function savePreferences(value) {
    setSaving(true); setNotice(''); setError('');
    try {
      const result = await apiRequest(context, 'preferences', { token: token.current, method: 'PUT', body: JSON.stringify(value) });
      setData(current => ({ ...current, preferences: result, locale: result.locale })); setDraft(result); syncLocale(result.locale);
      setNotice('saved'); sdk.current?.HapticFeedback?.notificationOccurred?.('success');
    } catch { setError('error.unavailable'); } finally { setSaving(false); }
  }
  function changeLanguage(value) {
    if (data?.preferences) savePreferences({ ...data.preferences, locale: value });
    else syncLocale(value);
  }
  async function disconnect() {
    const allowed = sdk.current?.showConfirm
      ? await new Promise(resolve => sdk.current.showConfirm(t('account.disconnectConfirm'), resolve))
      : window.confirm(t('account.disconnectConfirm'));
    if (!allowed) return;
    setSaving(true);
    try {
      await apiRequest(context, 'disconnect', { token: token.current, method: 'POST', body: '{}' });
      token.current = null; setData(null); setDraft(null); setMode('fallback'); setNotice('account.disconnected');
    } catch { setError('error.unavailable'); } finally { setSaving(false); }
  }
  const actions = data?.actions || (admin ? ['help', 'language'] : ['templates', 'help', 'language', 'support']);
  const authenticated = Boolean(data?.linked);
  const home = query.screen === (admin ? 'dashboard' : 'home');
  const publicFallback = mode === 'fallback' || mode === 'denied';
  function displayField(key, value) {
    if (['field.date', 'field.expires'].includes(key) && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      return displayDate(value, locale, data?.preferences?.timezone);
    }
    if (key === 'field.amount' && /^[A-Z]{3} \d+(\.\d{1,2})?$/.test(value)) {
      const [currency, amount] = value.split(' ');
      return new Intl.NumberFormat(locale === 'km' ? 'km-KH' : 'en-GB', { style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: (amount.split('.')[1] || '').length, maximumFractionDigits: 2 }).format(Number(amount));
    }
    return value;
  }
  return <div ref={root} className={`tg-experience ${admin ? 'tg-admin' : 'tg-concierge'}`} lang={locale}>
    <a className="tg-skip" href="#tg-main">{t('a11y.skip')}</a>
    <header className="tg-topbar">
      <a className="tg-brand" href={admin ? '/telegram/admin' : '/telegram'} aria-label={t(admin ? 'brand.admin' : 'brand.user')}><span className="tg-seal" aria-hidden="true">K</span><span><strong>KOUPRENG</strong><small>{t(admin ? 'dashboard' : 'brand.concierge')}</small></span></a>
      <div className="tg-top-actions"><button type="button" aria-label={t('a11y.language')} onClick={() => navigate({ screen: 'language' })}><Globe2 size={20} aria-hidden="true" /><span>{locale === 'km' ? 'ខ្មែរ' : 'EN'}</span></button>{authenticated && <button type="button" aria-label={t('refresh')} disabled={busy} onClick={() => setRefresh(value => value + 1)}><RefreshCw size={19} className={busy ? 'tg-spin' : ''} aria-hidden="true" /></button>}</div>
    </header>
    <div className="tg-layout">
      {authenticated && <nav className="tg-sidebar" aria-label={t('a11y.navigation')}>{actions.map(action => <button key={action} type="button" className={query.screen === action ? 'is-current' : ''} aria-current={query.screen === action ? 'page' : undefined} onClick={() => navigate({ screen: action })}><Icon name={action} /><span>{t(action)}</span></button>)}</nav>}
      <main id="tg-main" className="tg-main" aria-busy={busy || mode === 'loading'}>
        {depth > 0 && <button type="button" className="tg-back" onClick={goBack}><ArrowLeft size={17} aria-hidden="true" />{t('back')}</button>}
        <section className={`tg-intro ${home ? 'tg-intro-home' : ''}`}>
          <div className="tg-eyebrow"><span aria-hidden="true" />{t(admin ? 'brand.operations' : 'brand.concierge')}</div>
          <h1 ref={heading} tabIndex={-1}>{publicFallback ? t(admin ? 'account.adminTitle' : 'welcome.title') : data?.title || t(query.screen)}</h1>
          <p>{publicFallback ? t(admin ? 'account.adminRequired' : 'account.openTelegram') : data?.description || t(admin ? 'welcome.admin' : 'welcome.user')}</p>
          {home && <div className="tg-ornament" aria-hidden="true"><span />{admin ? <ShieldCheck size={23} /> : <Heart size={23} />}<span /></div>}
        </section>
        {mode === 'browser' && <p className="tg-browser-note"><ShieldCheck size={17} aria-hidden="true" />{t('account.browser')}</p>}
        <div className="tg-announcements" aria-live="polite" aria-atomic="true">{notice && <div className="tg-notice"><Check size={19} aria-hidden="true" />{t(notice)}<button type="button" aria-label={t('a11y.dismiss')} onClick={() => setNotice('')}><X size={18} /></button></div>}</div>
        {error && <div className="tg-error" role="alert"><p>{t(error)}</p><button type="button" onClick={() => { setError(''); if (mode === 'denied') { setMode('loading'); setBootRevision(value => value + 1); } else setRefresh(value => value + 1); }}>{t('retry')}</button></div>}
        {mode === 'loading' && <div className="tg-loading" role="status"><LoaderCircle className="tg-spin" aria-hidden="true" />{t('loading')}</div>}
        {publicFallback && <div className="tg-connect-card"><span className="tg-connect-icon"><ShieldCheck size={30} aria-hidden="true" /></span><h2>{t(admin ? 'account.adminSignIn' : 'connect')}</h2><p>{t(admin ? 'account.adminRequired' : 'account.unlinked')}</p>{loginUrl && <a className="tg-primary" href={loginUrl} target="_blank" rel="noreferrer">{t('account.signIn')}<ArrowRight size={18} aria-hidden="true" /></a>}<p className="tg-muted">{t(admin ? 'payment.bankReview' : 'payment.supportOnly')}</p></div>}
        {query.screen === 'language' && <section className="tg-panel"><h2>{t('language.choose')}</h2><div className="tg-language-options">{['km', 'en'].map(value => <button type="button" key={value} disabled={saving} aria-pressed={locale === value} onClick={() => changeLanguage(value)}><span lang={value}>{t(`language.${value}`)}</span>{locale === value && <Check size={20} aria-hidden="true" />}</button>)}</div></section>}
        {data && !publicFallback && <>
          {Object.keys(data.metrics).length > 0 && <dl className="tg-metrics">{Object.entries(data.metrics).map(([key, value]) => <div key={key}><dt>{t(key)}</dt><dd>{value || '—'}</dd></div>)}</dl>}
          {(home || !authenticated) && <section className="tg-quick-actions" aria-label={t('a11y.navigation')}>{actions.filter(action => !['home', 'dashboard', 'language', 'help', 'support', 'profile'].includes(action)).map(action => <button type="button" key={action} onClick={() => navigate({ screen: action })}><span className="tg-action-icon"><Icon name={action} /></span><span>{navText(action)}</span><ChevronRight size={17} aria-hidden="true" /></button>)}</section>}
          {['events', 'templates', 'guests', 'rsvp', 'payments', 'pending', 'review', 'transactions', 'users', 'subscriptions', 'notifications', 'alerts'].includes(query.screen) && <form className="tg-tools" onSubmit={event => { event.preventDefault(); navigate({ ...query, page: 0, search }, true); }}>
            <label className="tg-search"><Search size={18} aria-hidden="true" /><span className="tg-sr">{t('search')}</span><input type="search" value={search} maxLength={100} placeholder={t('searchHint')} onChange={event => setSearch(event.target.value)} /><button type="submit">{t('search')}</button></label>
            {FILTERS[query.screen] && <label className="tg-filter"><span>{t('filter')}</span><select value={query.filter} onChange={event => navigate({ ...query, page: 0, filter: event.target.value }, true)}><option value="">{t('all')}</option>{FILTERS[query.screen].map(value => <option key={value} value={value}>{catalog.locales[locale][`category.${value}`] || status(value)}</option>)}</select></label>}
          </form>}
          {admin && ['reports', 'dashboard'].includes(query.screen) && <div className="tg-range" role="group" aria-label={t('reports')}>{['today', 'yesterday', 'last7', 'last30'].map(value => <button type="button" key={value} aria-pressed={query.range === value} onClick={() => navigate({ ...query, range: value }, true)}>{t(value)}</button>)}</div>}
          {['rsvp', 'guests'].includes(query.screen) && query.eventId > 0 && <section className="tg-panel tg-chart" aria-label={t('a11y.chart')}>{['attending', 'declined', 'maybe', 'pending'].map(value => { const count = Number(data.metrics[`metric.${value}`]) || 0; const total = Number(data.metrics['metric.guests']) || 1; return <div key={value}><span>{t(`metric.${value}`)}</span><meter min={0} max={Math.max(total, count)} value={count} aria-label={t(`metric.${value}`)} /><strong>{count}</strong></div>; })}</section>}
          {query.screen === 'settings' && draft && <form className="tg-panel tg-settings" onSubmit={event => { event.preventDefault(); savePreferences(draft); }}><h2>{t('notifications')}</h2>{['publication', 'rsvp', 'payment', 'countdown', 'daily'].map(key => <label className="tg-switch-row" key={key}><span>{t(`settings.${key}`)}</span><input type="checkbox" role="switch" checked={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.checked })} /></label>)}<p className="tg-muted">{t('settings.consent')}</p><label>{t('field.timezone')}<select value={draft.timezone} onChange={event => setDraft({ ...draft, timezone: event.target.value })}>{[...new Set([draft.timezone, 'Asia/Phnom_Penh', 'Asia/Bangkok', 'Asia/Tokyo', 'Europe/Paris', 'America/New_York', 'UTC'])].map(zone => <option key={zone}>{zone}</option>)}</select></label><fieldset><legend>{t('settings.quiet')}</legend><label>{t('settings.quietStart')}<input type="time" value={draft.quietStart?.slice(0, 5) || ''} onChange={event => setDraft({ ...draft, quietStart: event.target.value || null })} /></label><label>{t('settings.quietEnd')}<input type="time" value={draft.quietEnd?.slice(0, 5) || ''} onChange={event => setDraft({ ...draft, quietEnd: event.target.value || null })} /></label></fieldset><div className="tg-form-actions"><button type="submit" className="tg-primary" disabled={saving || !dirty}>{saving ? t('saving') : t('save')}</button><button type="button" disabled={!dirty || saving} onClick={() => { setDraft(data.preferences); setNotice(''); }}>{t('cancel')}</button></div></form>}
          <div className="tg-records">{data.rows.map(row => <article className={`tg-record ${row.image ? 'tg-template-record' : ''}`} key={row.id}>{row.image && <img src={row.image} alt="" loading="lazy" decoding="async" />}<div className="tg-record-content"><div className="tg-record-heading"><h2>{row.title}</h2><span className={`tg-status tg-status-${catalog.statusMap[row.status] || 'unknown'}`}>{status(row.status)}</span></div><dl>{Object.entries(row.fields).map(([key, value]) => <div key={key}><dt>{t(key)}</dt><dd>{displayField(key, value)}</dd></div>)}</dl>{(row.action || row.url) && <div className="tg-record-actions">{row.action && <button type="button" onClick={() => navigate({ screen: row.action, eventId: row.eventId, ref: ['payment', 'template'].includes(row.action) ? row.id : '' })}>{t('view')}<ChevronRight size={16} aria-hidden="true" /></button>}{row.url && <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(row.url); setNotice('copied'); } catch { setError('error.copy'); } }}>{t('copy')}</button>}</div>}</div></article>)}</div>
          {data.rows.length === 0 && ['events', 'templates', 'guests', 'rsvp', 'payments', 'pending', 'review', 'transactions', 'users', 'subscriptions', 'notifications', 'alerts', 'subscription'].includes(query.screen) && !busy && <section className="tg-empty"><Icon name={query.screen} size={30} /><h2>{t('empty.title')}</h2><p>{t(query.search || query.filter ? 'empty.search' : 'empty.body')}</p></section>}
          {query.screen === 'event' && <div className="tg-inline-actions">{['guests', 'rsvp'].map(action => <button type="button" key={action} onClick={() => navigate({ screen: action, eventId: query.eventId })}><Icon name={action} />{t(action)}</button>)}</div>}
          {(query.page > 0 || data.hasNext) && <nav className="tg-pagination" aria-label={t('page', { page: query.page + 1 })}><button type="button" disabled={query.page === 0} onClick={() => navigate({ ...query, page: query.page - 1 }, true)}><ArrowLeft size={17} aria-hidden="true" />{t('previous')}</button><span>{t('page', { page: query.page + 1 })}</span><button type="button" disabled={!data.hasNext} onClick={() => navigate({ ...query, page: query.page + 1 }, true)}>{t('next')}<ArrowRight size={17} aria-hidden="true" /></button></nav>}
          {query.screen === 'settings' && !admin && <button type="button" className="tg-handoff" disabled={saving} onClick={disconnect}>{t('disconnect')}</button>}
          {data.handoff && <a className="tg-handoff" href={data.handoff} target="_blank" rel="noreferrer">{t(data.linked ? 'manage' : 'connect')}<ExternalLink size={16} aria-hidden="true" /></a>}
          <p className="tg-refreshed">{busy ? t('loading') : t('updated', { time: displayTime(data.refreshedAt, locale, data.preferences.timezone) })}</p>
        </>}
        <footer className="tg-footer"><div className="tg-footer-links">{actions.filter(action => ['help', 'support', 'profile'].includes(action)).map(action => <button type="button" key={action} onClick={() => navigate({ screen: action })}><Icon name={action} />{t(action)}</button>)}</div><span className="tg-footer-mark" aria-hidden="true">✧</span><span>KOUPRENG</span><p>{t(admin ? 'payment.bankReview' : 'settings.consent')}</p></footer>
      </main>
    </div>
    {authenticated && <nav className="tg-bottom-nav" aria-label={t('a11y.navigation')}>{NAV_GROUPS[context].map(action => <button type="button" key={action} aria-current={query.screen === action ? 'page' : undefined} onClick={() => navigate({ screen: action })}><Icon name={action} /><span>{t(action)}</span></button>)}</nav>}
  </div>;
}
