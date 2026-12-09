import { useCallback, useEffect, useRef, useState } from "react";
import { studioApi } from "./creativeApi";

const snapshot = ({ draftName, document }) => ({ name: draftName, document });

export function useCreativeDraft(initial, enabled) {
  const [server, setServer] = useState(initial);
  const [history, setHistory] = useState({ past: [], current: snapshot(initial), future: [] });
  const [status, setStatus] = useState({ phase: "saved" });
  const live = useRef(null);
  const operation = useRef(null);
  const serialized = JSON.stringify(history.current);
  const dirty = serialized !== JSON.stringify(snapshot(server));
  useEffect(() => { live.current = { server, history }; }, [server, history]);

  const change = useCallback(transform => {
    setHistory(current => {
      const next = transform(current.current);
      if (next === current.current) return current;
      return { past: [...current.past.slice(-59), current.current], current: next, future: [] };
    });
  }, []);
  const undo = useCallback(() => setHistory(state => {
    if (!state.past.length) return state;
    return { past: state.past.slice(0, -1), current: state.past.at(-1), future: [state.current, ...state.future] };
  }), []);
  const redo = useCallback(() => setHistory(state => {
    if (!state.future.length) return state;
    return { past: [...state.past, state.current], current: state.future[0], future: state.future.slice(1) };
  }), []);

  const run = useCallback((action, versionId) => {
    if (operation.current) return operation.current;
    const { server: previous, history: local } = live.current;
    const id = previous.template.id;
    const input = { ...local.current, revision: previous.revision };
    setStatus({ phase: action === "save" ? "saving" : "working" });
    const request = (async () => {
      try {
        if (action === "validate") {
          const result = await studioApi.validate(id, input);
          setStatus({ phase: "valid", warnings: result.warnings });
          return;
        }
        let result = previous;
        if (action === "save" || action === "publish") {
          result = await studioApi.save(id, input);
          setServer(result);
          if (action === "publish") {
            result = await studioApi.publish(id, result.revision);
            setServer(result);
          }
        } else {
          result = await studioApi.restore(id, versionId, previous.revision, action === "rollback");
          setServer(result);
          if (action === "restore") setHistory({ past: [...local.past.slice(-59), local.current], current: snapshot(result), future: [] });
        }
        setStatus({ phase: action === "publish" ? "published" : action === "rollback" ? "rolledBack" : "saved" });
        return result;
      } catch (error) {
        setStatus({ phase: error.status === 409 ? "conflict" : "error", error: error.message, attempted: JSON.stringify(local.current),
          path: error.data?.details?.path || error.data?.error?.details?.path });
      } finally {
        operation.current = null;
      }
    })();
    operation.current = request;
    return request;
  }, []);

  useEffect(() => {
    if (!enabled || !dirty || ["saving", "working", "conflict"].includes(status.phase) || serialized === status.attempted) return;
    const timer = setTimeout(() => { void run("save"); }, 1400);
    return () => clearTimeout(timer);
  }, [dirty, serialized, status.phase, status.attempted, enabled, run]);

  useEffect(() => {
    if (!dirty) return;
    const leave = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);

  return { server, history, change, undo, redo, run, dirty, status, busy: ["saving", "working"].includes(status.phase) };
}
