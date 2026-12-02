import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
  X,
} from "lucide-react";
import "./Toast.css";
import { useUiCopy } from '../i18n/useUiCopy';

export default function ToastContainer() {
  const copy = useUiCopy();
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const activeMessages = useRef(new Map());
  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id)?.timer);
    timers.current.delete(id);
    for (const [message, activeId] of activeMessages.current) if (activeId === id) activeMessages.current.delete(message);
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);
  const resume = useCallback(id => {
    const item = timers.current.get(id);
    if (!item || item.timer || item.remaining <= 0) return;
    item.started = performance.now();
    item.timer = setTimeout(() => dismiss(id), item.remaining);
  }, [dismiss]);
  const pause = useCallback(id => {
    const item = timers.current.get(id);
    if (!item?.timer) return;
    clearTimeout(item.timer);
    item.timer = null;
    item.remaining = Math.max(1, item.remaining - (performance.now()-item.started));
  }, []);

  useEffect(() => {
    const handleToastEvent = (event) => {
      const { message, title, action, retry, type = "success", duration = type === 'error' ? 0 : 3000 } = event.detail || {};
      const key = event.detail?.id || `${type}:${message}`;
      if (!message || activeMessages.current.has(key)) return;

      const id = Date.now() + Math.random().toString(36).slice(2, 6);
      const newToast = { id, message, title, action: action || retry, type };
      activeMessages.current.set(key, id);

      setToasts((current) => {
        if (current.some((item) => item.message === message && item.type === type)) {
          return current;
        }
        return [...current, newToast];
      });

      if (duration > 0) { timers.current.set(id, {remaining:duration,timer:null,started:0});resume(id); }
    };
    const handleLegacyToast = (event) => handleToastEvent({ detail: { message: event.detail, type: "info" } });

    window.addEventListener("koupreng:toast", handleToastEvent);
    window.addEventListener("toast", handleLegacyToast);
    const activeTimers = timers.current;
    const messages = activeMessages.current;

    return () => {
      window.removeEventListener("koupreng:toast", handleToastEvent);
      window.removeEventListener("toast", handleLegacyToast);
      for (const item of activeTimers.values()) clearTimeout(item.timer);
      activeTimers.clear(); messages.clear();
    };
  }, [dismiss,resume]);

  return (
    <div className="k-toast-wrapper" role="region" aria-label={copy('សេចក្ដីជូនដំណឹង','Notifications')}>
      {toasts.map((item) => {
        const Icon =
          item.type === "success"
            ? CheckCircle2
            : item.type === "error"
            ? AlertCircle
            : item.type === "warning"
            ? AlertTriangle
            : Info;

        return (
          <div key={item.id} className={`k-toast k-toast-${item.type}`} role={item.type === 'error' ? 'alert' : 'status'} aria-live={item.type === 'error' ? 'assertive' : 'polite'}
            onPointerEnter={() => pause(item.id)} onPointerLeave={event => {if(!event.currentTarget.contains(document.activeElement)) resume(item.id);}}
            onFocusCapture={() => pause(item.id)} onBlurCapture={event => {if(!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) resume(item.id);}}>
            <div className="k-toast-icon-wrapper">
              <Icon size={20} className="k-toast-icon" aria-hidden="true" />
            </div>
            <div className="k-toast-message">{item.title && item.title !== item.message && <strong>{item.title}</strong>}<span>{item.message}</span>{item.action && <button type="button" onClick={async event => {
              const button = event.currentTarget; if (button.disabled) return; button.disabled = true;
              try { await item.action(); dismiss(item.id); } catch { button.disabled = false; }
            }}>{copy('សាកម្តងទៀត','Try again')}</button>}</div>
            <button
              type="button"
              className="k-toast-close"
              onClick={() => dismiss(item.id)}
              aria-label={copy('បិទសេចក្ដីជូនដំណឹង', 'Dismiss toast')}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
