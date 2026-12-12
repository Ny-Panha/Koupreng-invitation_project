/* Synced from scripts/pwa/pwaRuntime.js. Run node scripts/sync-pwa-assets.cjs to update. */
import { useCallback, useEffect, useRef, useState } from 'react';

const INSTALL_DISMISS_COOLDOWN_MS = 7 * 86400 * 1000;

export function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.navigator?.standalone === true
  );
}

export function isIosSafari() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isThirdPartyIosBrowser = /crios|fxios|edgios|opios/i.test(ua);
  return /safari/i.test(ua) && !isThirdPartyIosBrowser;
}

export function getDeviceCapabilities() {
  if (typeof window === 'undefined') {
    return {
      standalone: false,
      iosSafari: false,
      notificationSupported: false,
      pushSupported: false,
      notificationPermission: 'unsupported',
      serviceWorkerSupported: false,
      shareSupported: false,
    };
  }
  const notificationSupported = typeof Notification !== 'undefined';
  const serviceWorkerSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const pushSupported = serviceWorkerSupported && 'PushManager' in window && notificationSupported;
  return {
    standalone: isStandaloneMode(),
    iosSafari: isIosSafari(),
    notificationSupported,
    pushSupported,
    notificationPermission: notificationSupported ? Notification.permission : 'unsupported',
    serviceWorkerSupported,
    shareSupported: typeof navigator !== 'undefined' && typeof navigator.share === 'function',
  };
}

export function useVisualViewportKeyboard() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    const isTextEntry = (el) => {
      if (!el || el.nodeType !== 1) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA') return true;
      if (el.isContentEditable) return true;
      if (tag === 'INPUT') {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        return !['checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'range', 'color', 'hidden'].includes(type);
      }
      return false;
    };

    const update = () => {
      const vv = window.visualViewport;
      const coarse = Boolean(
        window.matchMedia?.('(pointer: coarse)')?.matches ||
        window.matchMedia?.('(any-pointer: coarse)')?.matches ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth <= 900)
      );
      const activeIsText = isTextEntry(document.activeElement);
      const heightDelta = vv ? Math.max(0, window.innerHeight - vv.height - (vv.offsetTop || 0)) : 0;
      // Treat as virtual keyboard when viewport meaningfully shrinks OR a touch-viewport text field is focused.
      const keyboardVisible = heightDelta >= 120 || (coarse && activeIsText);
      if (keyboardVisible && activeIsText) {
        root.dataset.keyboardOpen = 'true';
        root.style.setProperty('--ui-keyboard-offset', `${Math.round(heightDelta)}px`);
      } else {
        delete root.dataset.keyboardOpen;
        root.style.setProperty('--ui-keyboard-offset', '0px');
      }
    };

    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    window.addEventListener('orientationchange', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    update();

    return () => {
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
      window.removeEventListener('orientationchange', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
      delete root.dataset.keyboardOpen;
      root.style.setProperty('--ui-keyboard-offset', '0px');
    };
  }, []);
}

export function createPwaController({ appId, swUrl, scope = '/' }) {
  const dismissKey = `koupreng.${appId}.pwaInstallDismissedAt`;
  let registration = null;
  let waitingWorker = null;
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
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (
      params.has('embed') ||
      window.location.pathname.startsWith('/telegram') ||
      window.location.pathname === '/templates/creative-canvas/preview'
    ) {
      return;
    }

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
      state.isStandalone = true;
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
        const hadController = Boolean(navigator.serviceWorker.controller);
        registration = await navigator.serviceWorker.register(swUrl, { scope, updateViaCache: 'none' });
        state.swReady = Boolean(registration.active || registration.installing || registration.waiting);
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
          // Never interrupt a first-time visit when clients.claim() attaches an initial worker.
          if (!hadController && !updateRequestedByUser) return;
          if (reloading) return;
          reloading = true;
          window.location.reload();
        });
      } catch {
        // Non-fatal registration failure in unsupported or sandboxed contexts.
      }
    }
  }

  function applyUpdate() {
    if (!waitingWorker) return false;
    try {
      updateRequestedByUser = true;
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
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
      if (result?.outcome === 'accepted') {
        state.isStandalone = true;
      } else {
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
    }),
    applyUpdate,
    dismissUpdate,
    promptInstall,
    dismissInstall,
    checkForUpdates,
  };
}
