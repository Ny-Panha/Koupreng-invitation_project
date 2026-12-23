/* Synced from scripts/pwa/pwaRuntime.js. Run node scripts/sync-pwa-assets.cjs to update. */
import { useCallback, useEffect, useState } from 'react';
import { setUnreadBadge } from './pushBinding.mjs';

const INSTALL_DISMISS_COOLDOWN_MS = 7 * 86400 * 1000;
const INSTALLED_DISPLAY = '(display-mode: standalone), (display-mode: minimal-ui)';

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.(INSTALLED_DISPLAY).matches ||
    window.navigator?.standalone === true
  );
}

export function isPwaSurface(pathname, search) {
  return !new URLSearchParams(search).has('embed') &&
    !/^\/(?:telegram|i|w|welcome|photographer|tickets?)(?:\/|$)/i.test(pathname) &&
    !/^\/templates\/creative-canvas\/preview\/?$/i.test(pathname);
}

function isIosSafari() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isThirdPartyIosBrowser = /crios|fxios|edgios|opios/i.test(ua);
  return /safari/i.test(ua) && !isThirdPartyIosBrowser;
}

export function useVisualViewportKeyboard() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    let layoutWidth = window.innerWidth;
    let unobstructedHeight = window.innerHeight;
    let pendingFocusUpdate = 0;
    let lastOpen = null;
    let lastOffset = null;
    const isTextEntry = (el) => {
      if (!el || el.nodeType !== 1) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA') return !el.readOnly;
      if (el.isContentEditable) return true;
      if (tag === 'INPUT') {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        return !el.readOnly && ['text', 'search', 'email', 'password', 'tel', 'url', 'number'].includes(type);
      }
      return false;
    };

    const update = () => {
      const vv = window.visualViewport;
      const activeIsText = isTextEntry(document.activeElement);
      if (!activeIsText || Math.abs(layoutWidth - window.innerWidth) > 40) {
        layoutWidth = window.innerWidth;
        unobstructedHeight = window.innerHeight;
      }
      const heightDelta = vv ? Math.max(0, window.innerHeight - vv.height - (vv.offsetTop || 0)) : 0;
      const keyboardHeight = navigator.virtualKeyboard?.boundingRect?.height || 0;
      const layoutDelta = Math.max(0, unobstructedHeight - window.innerHeight);
      const touch = navigator.maxTouchPoints > 0;
      const keyboardVisible = keyboardHeight > 0 || (touch && Math.abs((vv?.scale || 1) - 1) < 0.05
        && Math.max(heightDelta, layoutDelta) >= 120);
      const nextOpen = Boolean(keyboardVisible && activeIsText);
      const nextOffset = nextOpen ? `${Math.round(Math.max(heightDelta, keyboardHeight))}px` : '0px';
      if (nextOpen !== lastOpen) {
        lastOpen = nextOpen;
        if (nextOpen) root.dataset.keyboardOpen = 'true';
        else delete root.dataset.keyboardOpen;
      }
      if (nextOffset !== lastOffset) {
        lastOffset = nextOffset;
        root.style.setProperty('--ui-keyboard-offset', nextOffset);
      }
    };

    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    navigator.virtualKeyboard?.addEventListener('geometrychange', update);
    window.addEventListener('orientationchange', update);
    document.addEventListener('focusin', update);
    const onBlur = () => {
      window.cancelAnimationFrame(pendingFocusUpdate);
      pendingFocusUpdate = window.requestAnimationFrame(update);
    };
    document.addEventListener('focusout', onBlur);
    update();

    return () => {
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      navigator.virtualKeyboard?.removeEventListener('geometrychange', update);
      window.removeEventListener('orientationchange', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', onBlur);
      window.cancelAnimationFrame(pendingFocusUpdate);
      delete root.dataset.keyboardOpen;
      root.style.setProperty('--ui-keyboard-offset', '0px');
    };
  }, []);
}

export function createPwaController({ appId, swUrl, scope = '/' }) {
  const dismissKey = `koupreng.${appId}.pwaInstallDismissedAt`;
  let registration = null;
  let initialized = false;
  let waitingWorker = null;
  let reloadAvailable = false;
  let deferredPrompt = null;
  const listeners = new Set();
  let reloading = false;
  let updateRequestedByUser = false;
  let recoveryTimer;

  const state = {
    isOnline: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    lastOnlineAt: typeof navigator !== 'undefined' && navigator.onLine !== false ? Date.now() : null,
    connectionRestored: false,
    connectionChecked: false,
    isStandalone: isStandaloneMode(),
    iosEligible: isIosSafari(),
    installPromptReady: false,
    updateReady: false,
    installing: false,
    installedThisSession: false,
    installFailed: false,
    dismissed: false,
    swReady: false,
    checkingUpdate: false,
    closeOtherTabs: false,
  };

  try {
    const dismissedAt = Number(localStorage.getItem(dismissKey) || 0);
    if (dismissedAt && Date.now() - dismissedAt < INSTALL_DISMISS_COOLDOWN_MS) {
      state.dismissed = true;
    }
  } catch {
    // Ignore storage read errors.
  }

  const emit = () => listeners.forEach((cb) => cb({ ...state }));

  const attachWaiting = (worker) => {
    if (!worker) return;
    waitingWorker = worker;
    state.updateReady = true;
    emit();
  };

  async function init() {
    if (typeof window === 'undefined' || initialized) return;
    if (!isPwaSurface(window.location.pathname, window.location.search)) return;
    initialized = true;

    const handleOnline = () => {
      if (state.isOnline) return;
      state.isOnline = true;
      state.lastOnlineAt = Date.now();
      state.connectionRestored = true;
      recoveryTimer = window.setTimeout(() => {
        state.connectionRestored = false;
        emit();
      }, 4500);
      emit();
    };
    const handleOffline = () => {
      window.clearTimeout(recoveryTimer);
      state.isOnline = false;
      state.connectionRestored = false;
      state.connectionChecked = false;
      emit();
    };
    const handleBeforeInstall = (event) => {
      if (state.isStandalone || state.installedThisSession) return;
      event.preventDefault();
      deferredPrompt = event;
      state.installPromptReady = true;
      state.installFailed = false;
      emit();
    };
    const handleInstalled = () => {
      deferredPrompt = null;
      state.installPromptReady = false;
      state.installedThisSession = true;
      state.installFailed = false;
      state.isStandalone = isStandaloneMode();
      emit();
    };
    const handleDisplayModeChange = () => {
      state.isStandalone = isStandaloneMode();
      if (state.isStandalone) {
        deferredPrompt = null;
        state.installPromptReady = false;
      }
      emit();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    const mq = window.matchMedia?.(INSTALLED_DISPLAY);
    mq?.addEventListener?.('change', handleDisplayModeChange);

    if (navigator.onLine === false) handleOffline();
    else if (!state.isOnline) handleOnline();

    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      (!import.meta.env.DEV || window.__KOUPRENG_ENABLE_DEV_SW__)
    ) {
      try {
        let previousController = navigator.serviceWorker.controller;
        const existing = await navigator.serviceWorker.getRegistration(scope);
        const expected = new URL(swUrl, window.location.origin).href;
        if (existing && [existing.active, existing.waiting, existing.installing]
          .some((worker) => worker && worker.scriptURL !== expected)) return;
        registration = await navigator.serviceWorker.register(swUrl, { scope, updateViaCache: 'none' });
        state.swReady = registration.active?.state === 'activated';
        emit();
        if (registration.waiting && navigator.serviceWorker.controller) {
          attachWaiting(registration.waiting);
        }
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;
          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              attachWaiting(registration.waiting || installingWorker);
            }
          });
        });
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          const controller = navigator.serviceWorker.controller;
          if (controller?.scriptURL !== expected) return;
          state.swReady = true;
          if ((previousController && previousController !== controller) || updateRequestedByUser) {
            waitingWorker = null;
            reloadAvailable = true;
            state.updateReady = true;
            if (updateRequestedByUser) reload();
          }
          previousController = controller;
          emit();
        });
      } catch {
        // Non-fatal registration failure in unsupported or sandboxed contexts.
      }
    }
  }

  function reload() {
    if (reloading) return;
    if (!window.dispatchEvent(new Event('koupreng:pwa-reload', { cancelable: true }))) {
      updateRequestedByUser = false;
      return;
    }
    reloading = true;
    window.location.reload();
  }

  function applyUpdate() {
    if (reloadAvailable && !waitingWorker) {
      reload();
      return true;
    }
    if (!waitingWorker || waitingWorker.state !== 'installed') return false;
    if (!window.dispatchEvent(new Event('koupreng:pwa-reload', { cancelable: true }))) return false;
    try {
      updateRequestedByUser = true;
      const channel = new MessageChannel();
      channel.port1.onmessage = (event) => {
        channel.port1.close();
        if (event.data?.closeOtherTabs) {
          updateRequestedByUser = false;
          state.closeOtherTabs = true;
          emit();
        }
      };
      navigator.serviceWorker.addEventListener('controllerchange', () => channel.port1.close(), { once: true });
      waitingWorker.postMessage({ type: 'SKIP_WAITING' }, [channel.port2]);
      return true;
    } catch {
      updateRequestedByUser = false;
      return false;
    }
  }

  function dismissUpdate() {
    state.updateReady = false;
    emit();
  }

  async function promptInstall() {
    if (!deferredPrompt || state.installing || state.isStandalone || state.installedThisSession || !state.isOnline) {
      return { outcome: 'unavailable' };
    }
    const prompt = deferredPrompt;
    deferredPrompt = null;
    state.installing = true;
    state.installFailed = false;
    emit();
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result?.outcome === 'accepted') state.installedThisSession = true;
      else dismissInstall();
      return result || { outcome: 'dismissed' };
    } catch {
      state.installFailed = !state.installedThisSession;
      return { outcome: 'error' };
    } finally {
      state.installPromptReady = Boolean(deferredPrompt) && !state.installedThisSession;
      state.installing = false;
      emit();
    }
  }

  function dismissInstall() {
    state.dismissed = true;
    try {
      localStorage.setItem(dismissKey, String(Date.now()));
    } catch {
      // Ignore storage write errors.
    }
    emit();
  }

  function subscribe(cb) {
    listeners.add(cb);
    cb({ ...state });
    return () => listeners.delete(cb);
  }

  async function checkForUpdates() {
    if (!registration || !state.isOnline || state.checkingUpdate) return false;
    state.checkingUpdate = true;
    emit();
    try {
      await registration.update();
      state.checkingUpdate = false;
      if (registration.waiting && navigator.serviceWorker?.controller) {
        attachWaiting(registration.waiting);
      } else {
        if (reloadAvailable) state.updateReady = true;
        emit();
      }
      return true;
    } catch {
      state.checkingUpdate = false;
      emit();
      return false;
    }
  }

  function recheckConnection() {
    if (navigator.onLine === false) {
      state.connectionChecked = true;
      emit();
      return false;
    }
    if (!state.isOnline) window.dispatchEvent(new Event('online'));
    return true;
  }

  return { init, subscribe, applyUpdate, dismissUpdate, promptInstall, dismissInstall, checkForUpdates, recheckConnection };
}

export function usePwaController(controller, enabled = true) {
  const [snapshot, setSnapshot] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    controller.init();
    return controller.subscribe(setSnapshot);
  }, [controller, enabled]);

  const applyUpdate = useCallback(() => controller.applyUpdate(), [controller]);
  const dismissUpdate = useCallback(() => controller.dismissUpdate(), [controller]);
  const promptInstall = useCallback(() => controller.promptInstall(), [controller]);
  const dismissInstall = useCallback(() => controller.dismissInstall(), [controller]);
  const checkForUpdates = useCallback(() => controller.checkForUpdates(), [controller]);
  const recheckConnection = useCallback(() => controller.recheckConnection(), [controller]);

  return {
    ...(snapshot || {
      isOnline: true,
      lastOnlineAt: null,
      connectionRestored: false,
      connectionChecked: false,
      isStandalone: false,
      iosEligible: false,
      installPromptReady: false,
      updateReady: false,
      installing: false,
      installedThisSession: false,
      installFailed: false,
      dismissed: false,
      swReady: false,
      checkingUpdate: false,
      closeOtherTabs: false,
    }),
    applyUpdate,
    dismissUpdate,
    promptInstall,
    dismissInstall,
    checkForUpdates,
    recheckConnection,
  };
}

export function useNotificationBadge({ audience, accountId, api }) {
  useEffect(() => {
    if (!accountId || typeof navigator.setAppBadge !== 'function' || !navigator.serviceWorker) return undefined;
    let current = true;
    let pending = false;
    async function refresh() {
      if (pending || document.hidden || navigator.onLine === false) return;
      pending = true;
      try {
        const response = await api.get('/v1/notifications/summary');
        if (current) await setUnreadBadge((response.data || response)?.unread);
      } catch {
        // Preserve the last confirmed count until a foreground request succeeds.
      } finally {
        pending = false;
      }
    }
    function message(event) {
      if (event.source === navigator.serviceWorker.controller && event.data?.type === 'NOTIFICATION_RECEIVED'
          && event.data.appId === audience) void refresh();
    }
    void refresh();
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    navigator.serviceWorker.addEventListener('message', message);
    return () => {
      current = false;
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
      navigator.serviceWorker.removeEventListener('message', message);
    };
  }, [accountId, api, audience]);
}
