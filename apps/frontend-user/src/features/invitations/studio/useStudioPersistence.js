import { feedback } from "@/shared/feedback/feedback";
import { useContext, useEffect, useRef, useState } from "react";
import { UNSAFE_NavigationContext } from "react-router-dom";
import { registerUnsavedHistoryGuard } from "@/shared/navigation/unsavedHistoryGuard";
import { readStudioRecovery, writeStudioRecovery } from './studioRecovery';

// One writer per mounted editor. A completion only acknowledges the snapshot it sent.
export function useStudioPersistence({ value, onRestore, persist, enabled, initialSaved = true, delay = 1500, english = true, recoveryKey, recoverySource }) {
  const navigation = useContext(UNSAFE_NavigationContext);
  const serialized = JSON.stringify(value);
  const initial = useRef(serialized);
  const acknowledged = useRef(initialSaved ? serialized : null);
  const latest = useRef({ serialized, persist });
  const running = useRef(null);
  const mounted = useRef(true);
  const blocked = useRef(false);
  const copy = useRef(null);
  copy.current = english ? {
    offline: "Offline. Reconnect and retry saving.", failed: "The server has not saved these changes. Retry saving.",
    conflict: "Another editor saved a newer version. Your edits are still here. Reopen the event to review the latest version before applying them.",
    expired: "Your session expired. Keep a copy of your changes, then sign in again.",
    denied: "Access denied. Your edits are still here. Review your event access before saving again.",
    leave: "Changes have not reached the server. Leave this editor?", reset: "Restore the version loaded when this editor opened?",
  } : {
    offline: "គ្មានអ៊ីនធឺណិត។ ភ្ជាប់ឡើងវិញ ហើយរក្សាទុកម្ដងទៀត។", failed: "ម៉ាស៊ីនមេមិនទាន់រក្សាទុកការកែប្រែ។ សូមព្យាយាមម្ដងទៀត។",
    conflict: "មានការរក្សាទុកកំណែថ្មីពីអ្នកកែសម្រួលផ្សេង។ ការកែប្រែរបស់អ្នកនៅទីនេះ។ បើកកម្មវិធីម្ដងទៀត ដើម្បីពិនិត្យកំណែថ្មីមុនបញ្ចូលការកែប្រែ។",
    expired: "វគ្គចូលប្រើបានផុតកំណត់។ ចម្លងការកែប្រែរបស់អ្នក រួចចូលប្រើម្ដងទៀត។",
    denied: "មិនមានសិទ្ធិរក្សាទុក។ ការកែប្រែរបស់អ្នកនៅទីនេះ។ សូមពិនិត្យសិទ្ធិមុនរក្សាទុកម្ដងទៀត។",
    leave: "ការកែប្រែមិនទាន់ទៅដល់ម៉ាស៊ីនមេ។ ចាកចេញពីផ្ទាំងនេះ?", reset: "ស្ដារកំណែដែលបានបើកដំបូងវិញ?",
  };
  const history = useRef({ entries: [serialized], index: 0, restoring: false });
  const [state, setState] = useState({ phase: initialSaved ? "saved" : "unsaved", error: "", version: 0 });
  latest.current = { serialized, persist };
  const dirty = serialized !== acknowledged.current;
  const acknowledgedSource = useRef(recoverySource || value);
  const [recovery, setRecovery] = useState(() => readStudioRecovery(recoveryKey, recoverySource || value));
  const recoveryState = useRef(null);
  recoveryState.current = { recoveryKey, recovery, enabled };
  useEffect(() => {
    if (!recoveryKey || recovery || !enabled) return;
    const timer = setTimeout(() => {
      try {
        if (!dirty) sessionStorage.removeItem(recoveryKey);
        else writeStudioRecovery(recoveryKey, acknowledgedSource.current, JSON.parse(serialized));
      } catch { /* Server saving remains available when browser storage is blocked. */ }
    }, 400);
    return () => clearTimeout(timer);
  }, [serialized, dirty, enabled, recoveryKey, recovery, state.version]);
  const discardRecovery = () => {
    try { if (recoveryKey) sessionStorage.removeItem(recoveryKey); } catch { /* Optional session recovery. */ }
    setRecovery(null);
  };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const h = history.current;
    if (h.entries[h.index] === serialized) return;
    h.entries = [...h.entries.slice(0, h.index + 1), serialized].slice(-25);
    h.index = h.entries.length - 1;
  }, [serialized]);

  async function save(options = {}) {
    if (!mounted.current) return false;
    if (running.current) return running.current;
    if (blocked.current) return false;
    if (globalThis.navigator?.onLine === false) {
      setState(s => ({ ...s, phase: "offline", error: copy.current.offline }));
      return false;
    }
    const snapshot = latest.current.serialized;
    setState(s => ({ ...s, phase: "saving", error: "" }));
    running.current = (async () => {
      try {
        const result = await latest.current.persist(options);
        if (!result?.synced) throw Object.assign(new Error(result?.error || copy.current.failed), result?.failure || {}, { status: result?.status });
        if (!mounted.current) return false;
        const nextAcknowledged = typeof result.acknowledge === "function" ? JSON.stringify(result.acknowledge(JSON.parse(snapshot))) : snapshot;
        acknowledged.current = nextAcknowledged;
        acknowledgedSource.current = result.recoverySource || JSON.parse(nextAcknowledged);
        if (typeof result.acknowledge === "function" && latest.current.serialized === snapshot) {
          latest.current.serialized = nextAcknowledged;
        }
        if (mounted.current) setState(s => ({ phase: "saved", error: "", version: s.version + 1 }));
        return true;
      } catch (error) {
        const phase = error.status === 409 ? "conflict" : error.status === 401 ? "expired" : error.status === 403 ? "denied" : "failed";
        blocked.current = ["conflict", "expired", "denied"].includes(phase);
        if (mounted.current) setState(s => ({ ...s, phase, error: blocked.current ? copy.current[phase] : error.message || copy.current.failed, failure: error }));
        return false;
      } finally {
        running.current = null;
      }
    })();
    return running.current;
  }
  const saveRef = useRef(save);
  saveRef.current = save;

  async function flush(options = {}) {
    let saved = await save(options);
    while (saved && latest.current.serialized !== acknowledged.current) saved = await save(options);
    return saved;
  }

  useEffect(() => {
    if (!enabled || !dirty || ["failed", "offline", "conflict", "expired", "denied"].includes(state.phase)) return;
    const timer = setTimeout(() => { void saveRef.current(); }, delay);
    return () => clearTimeout(timer);
  }, [serialized, dirty, enabled, delay, state.phase, state.version]);

  useEffect(() => {
    const navigator = navigation?.navigator;
    const originals = {};
    const wrappers = {};
    const changed = () => latest.current.serialized !== acknowledged.current;
    const mayLeave = () => !changed() || window.confirm(copy.current.leave);
    const historyGuard = registerUnsavedHistoryGuard(mayLeave);
    // BrowserRouter has no data-router blocker. Guard its shared navigation adapter,
    // including imperative event switching, and restore it when this editor unmounts.
    if (navigator) for (const method of ["push", "replace", "go"]) {
      originals[method] = navigator[method];
      wrappers[method] = function (...args) {
        if (!mayLeave()) return;
        const result = originals[method].apply(navigator, args);
        historyGuard.updateIndex();
        return result;
      };
      navigator[method] = wrappers[method];
    }
    function warn(event) { if (latest.current.serialized !== acknowledged.current) { event.preventDefault(); event.returnValue = ""; } }
    function guardLink(event) {
      if (navigator) return;
      const anchor = event.target.closest?.("a[href]");
      if (!anchor || event.defaultPrevented || anchor.target === "_blank" || latest.current.serialized === acknowledged.current) return;
      if (!window.confirm(copy.current.leave)) { event.preventDefault(); event.stopPropagation(); }
    }
    const offline = () => {
      if (!blocked.current && changed()) setState(s => ({ ...s, phase: "offline", error: copy.current.offline }));
    };
    const online = () => {
      // Resume through the existing revision-checked foreground save path.
      if (!blocked.current && recoveryState.current.enabled) {
        setState(s => s.phase === "offline" ? { ...s, phase: changed() ? "unsaved" : "saved", error: "" } : s);
      }
    };
    const checkpoint = () => {
      const { recoveryKey, recovery, enabled } = recoveryState.current;
      if (!changed()) return true;
      if (!enabled || !recoveryKey || recovery || running.current) return false;
      try {
        const draft = JSON.parse(latest.current.serialized);
        const saved = JSON.parse(acknowledged.current || '{}');
        if (draft.accessPassword !== saved.accessPassword) return false;
        return writeStudioRecovery(recoveryKey, acknowledgedSource.current, draft);
      } catch {
        return false;
      }
    };
    const beforeUpdate = (event) => {
      if (!checkpoint()) event.preventDefault();
    };
    const onHidden = () => { if (document.hidden) checkpoint(); };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("koupreng:pwa-reload", beforeUpdate);
    window.addEventListener("pagehide", checkpoint);
    document.addEventListener("click", guardLink, true);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("beforeunload", warn); historyGuard.release();
      window.removeEventListener("koupreng:pwa-reload", beforeUpdate);
      window.removeEventListener("pagehide", checkpoint);
      document.removeEventListener("click", guardLink, true); window.removeEventListener("offline", offline);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("online", online);
      if (navigator) for (const method of Object.keys(originals)) if (navigator[method] === wrappers[method]) navigator[method] = originals[method];
    };
  }, [navigation]);

  function restore(index) {
    const h = history.current;
    if (running.current || index < 0 || index >= h.entries.length) return;
    h.index = index;
    onRestore(JSON.parse(h.entries[index]));
  }
  return { dirty, recovery, discardRecovery, restoreRecovery: () => {
    if (!recovery?.compatible || !enabled || running.current) return;
    onRestore({ ...JSON.parse(recovery.value), ...(value.accessPassword ? { accessPassword: value.accessPassword } : {}) });
    discardRecovery();
  }, savedValue: acknowledged.current ? JSON.parse(acknowledged.current) : null, version: state.version, phase: state.phase === "saved" && dirty ? "unsaved" : state.phase, error: state.error, failure: state.failure,
    save, flush, undo: () => restore(history.current.index - 1), redo: () => restore(history.current.index + 1),
    canUndo: (history.current.index > 0 || history.current.entries[history.current.index] !== serialized) && state.phase !== "saving",
    canRedo: history.current.index < history.current.entries.length - 1 && state.phase !== "saving",
    reset: async () => { if (state.phase !== "saving" && !running.current && await feedback.confirm({ title: copy.current.reset, destructive: true })) onRestore(JSON.parse(initial.current)); },
  };
}
