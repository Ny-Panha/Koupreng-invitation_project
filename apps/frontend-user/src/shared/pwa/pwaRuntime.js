/* Synced from scripts/pwa/pwaRuntime.js. Run node scripts/sync-pwa-assets.cjs to update. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { setUnreadBadge } from './pushBinding.mjs';

const INSTALL_DISMISS_COOLDOWN_MS = 7 * 86400 * 1000;

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.navigator?.standalone === true
  );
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
      if (keyboardVisible && activeIsText) {
        root.dataset.keyboardOpen = 'true';
        root.style.setProperty('--ui-keyboard-offset', `${Math.round(Math.max(heightDelta, keyboardHeight))}px`);
      } else {
        delete root.dataset.keyboardOpen;
        root.style.setProperty('--ui-keyboard-offset', '0px');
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

  const state = {
    isOnline: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    lastOnlineAt: typeof navigator !== 'undefined' && navigator.onLine !== false ? Date.now() : null,
    isStandalone: isStandaloneMode(),
    iosEligible: isIosSafari(),
    installPromptReady: false,
    updateReady: false,
    installing: false,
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
    const params = new URLSearchParams(window.location.search);
    if (
      params.has('embed') ||
      /^(?:\/telegram(?:\/|$)|\/(?:i|w|welcome|photographer|ticket|tickets)\/)/.test(window.location.pathname) ||
      window.location.pathname === '/templates/creative-canvas/preview'
    ) {
      return;
    }
    initialized = true;

    const handleOnline = () => {
      state.isOnline = true;
      state.lastOnlineAt = Date.now();
      emit();
    };
    const handleOffline = () => {
      state.isOnline = false;
      emit();
    };
    const handleBeforeInstall = (event) => {
      event.preventDefault();
      deferredPrompt = event;
      state.installPromptReady = true;
      emit();
    };
    const handleInstalled = () => {
      deferredPrompt = null;
      state.installPromptReady = false;
      state.isStandalone = isStandaloneMode();
      emit();
    };
    const handleDisplayModeChange = () => {
      state.isStandalone = isStandaloneMode();
      emit();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    const mq = window.matchMedia?.('(display-mode: standalone)');
    mq?.addEventListener?.('change', handleDisplayModeChange);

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
    if (!deferredPrompt) return { outcome: 'unavailable' };
    state.installing = true;
    emit();
    try {
      await deferredPrompt.prompt();
      const result = await deferredPrompt.userChoice;
      deferredPrompt = null;
      state.installPromptReady = false;
      state.installing = false;
      if (result?.outcome !== 'accepted') {
        dismissInstall();
      }
      emit();
      return result || { outcome: 'dismissed' };
    } catch {
      state.installing = false;
      emit();
      return { outcome: 'error' };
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
    if (!registration) return false;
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

  return { init, subscribe, applyUpdate, dismissUpdate, promptInstall, dismissInstall, checkForUpdates };
}

export function usePwaController(controller) {
  const [snapshot, setSnapshot] = useState(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      controller.init();
    }
    return controller.subscribe(setSnapshot);
  }, [controller]);

  const applyUpdate = useCallback(() => controller.applyUpdate(), [controller]);
  const dismissUpdate = useCallback(() => controller.dismissUpdate(), [controller]);
  const promptInstall = useCallback(() => controller.promptInstall(), [controller]);
  const dismissInstall = useCallback(() => controller.dismissInstall(), [controller]);
  const checkForUpdates = useCallback(() => controller.checkForUpdates(), [controller]);

  return {
    ...(snapshot || {
      isOnline: true,
      lastOnlineAt: null,
      isStandalone: false,
      iosEligible: false,
      installPromptReady: false,
      updateReady: false,
      installing: false,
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
