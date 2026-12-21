import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import { isTrustedPreviewMessage, postPreviewMessage } from '@/shared/preview/previewMessaging';
import {
  findPreviewTargetElement,
  focusPreviewElement,
  getPreviewFollowMeta,
} from './previewFollowRegistry';

export function usePreviewFocusListener(messageChannel, onEnsureGateState) {
  const reducedMotion = usePrefersReducedMotion();
  const programmaticScrollUntilRef = useRef(0);
  const lastNotifyRef = useRef(0);
  const gateCallbackRef = useRef(onEnsureGateState);

  useEffect(() => {
    gateCallbackRef.current = onEnsureGateState;
  }, [onEnsureGateState]);

  useEffect(() => {
    if (!messageChannel || typeof window === 'undefined') return undefined;
    let pendingFocus;

    const tryFocus = ({ sectionKey, itemId, blockId, fieldKey }, attempt = 0) => {
      const target = findPreviewTargetElement(document, sectionKey, itemId, blockId, fieldKey);
      if (target) {
        programmaticScrollUntilRef.current = Date.now() + 900;
        focusPreviewElement(target, reducedMotion);
        return;
      }
      if (attempt < 6) {
        pendingFocus = window.setTimeout(() => tryFocus({ sectionKey, itemId, blockId, fieldKey }, attempt + 1), 90);
      }
    };

    const handleMessage = (event) => {
      if (!isTrustedPreviewMessage(event, messageChannel)) return;
      if (event.data?.type !== 'PREVIEW_FOCUS_SECTION') return;

      const { sectionKey, itemId, blockId, fieldKey, open } = event.data;
      const meta = getPreviewFollowMeta(sectionKey, fieldKey);
      const shouldOpen = typeof open === 'boolean' ? open : meta.requiresOpenGate;

      if (typeof gateCallbackRef.current === 'function') {
        gateCallbackRef.current(shouldOpen);
      }

      window.clearTimeout(pendingFocus);
      pendingFocus = window.setTimeout(() => tryFocus({ sectionKey, itemId, blockId, fieldKey }), 60);
    };

    const notifyManualScroll = () => {
      if (Date.now() < programmaticScrollUntilRef.current) return;
      const now = Date.now();
      if (now - lastNotifyRef.current < 400) return;
      lastNotifyRef.current = now;
      postPreviewMessage({ type: 'PREVIEW_USER_SCROLL' }, messageChannel);
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('wheel', notifyManualScroll, { passive: true });
    window.addEventListener('touchmove', notifyManualScroll, { passive: true });

    return () => {
      window.clearTimeout(pendingFocus);
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('wheel', notifyManualScroll);
      window.removeEventListener('touchmove', notifyManualScroll);
    };
  }, [messageChannel, reducedMotion]);
}
