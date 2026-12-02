import { useCallback, useEffect, useRef, useState } from "react";
import { Focus, Hand, Maximize, Plus, X } from "lucide-react";
import { USER_APP_URL } from "../../../shared/config/runtime";
import { buildPreviewUrl, createPreviewSession, isTrustedPreviewReply, postIframePreview } from "../../../shared/preview/previewMessaging";
import { Insertion } from "./CreativeComponents";
import { DEVICE_SIZES } from "./creativeEditor";

export default function CreativeStudioCanvas({ document, device, zoom, editing, previewLocale, previewKey, replay,
  selected, select, showComponents, dragging, copy, changeZoom, clearSelection }) {
  const ref = useRef(null);
  const container = useRef(null);
  const panOffset = useRef(null);
  const [session, setSession] = useState(createPreviewSession);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pan, setPan] = useState(false);
  const [size, setSize] = useState({ width: 500, height: 640 });
  const url = buildPreviewUrl(`${USER_APP_URL}/templates/creative-canvas/preview?embed=true`, session);
  const [width, height] = DEVICE_SIZES[device];
  const scale = zoom === "fit" ? Math.max(.16, Math.min(1, (size.width - 40) / width, (size.height - 40) / height)) : Number(zoom) / 100;
  useEffect(() => {
    if (!container.current || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const sync = useCallback(() => postIframePreview(ref.current, session, { type: "LIVE_PREVIEW_SYNC", data: {
    creativeDocument: document, creativeEdit: editing, creativeSelected: selected,
    languageMode: previewLocale, creativeReplay: replay, creativePreviewKey: previewKey,
  } }), [document, editing, selected, previewLocale, previewKey, replay, session]);

  useEffect(() => {
    const receive = event => {
      if (!isTrustedPreviewReply(event, ref.current, session)) return;
      if (["PREVIEW_READY", "REQUEST_PREVIEW_SYNC"].includes(event.data.type)) {
        setReady(true);
        setFailed(false);
        sync();
      }
      if (event.data.type === "SELECT_TARGET_ELEMENT") select(event.data.elementId);
      if (event.data.type === "CREATIVE_SELECTION_SIZE" && editing && event.data.elementId === selected) {
        const percent = Math.round(Math.min(1.5, Math.max(.16, Math.min(
          (size.width - 40) / event.data.width, (size.height - 40) / event.data.height,
        ))) * 100);
        changeZoom(String(percent));
        postIframePreview(ref.current, session, { type: "SCROLL_TO_SECTION", blockId: selected });
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [select, session, sync, editing, selected, size, changeZoom]);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setFailed(true), 8000);
    return () => clearTimeout(timer);
  }, [ready, session]);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(sync, 95);
    return () => clearTimeout(timer);
  }, [ready, sync]);
  useEffect(() => {
    if (ready && selected && editing) postIframePreview(ref.current, session, { type: "SCROLL_TO_SECTION", blockId: selected });
  }, [selected, ready, session, editing]);

  const reset = () => {
    changeZoom("fit");
    setPan(false);
    container.current?.scrollTo(0, 0);
  };
  const startPan = event => {
    if (event.button !== 0 || !container.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    panOffset.current = { x: event.clientX + container.current.scrollLeft, y: event.clientY + container.current.scrollTop };
  };
  const movePan = event => {
    if (!panOffset.current || !container.current) return;
    container.current.scrollLeft = panOffset.current.x - event.clientX;
    container.current.scrollTop = panOffset.current.y - event.clientY;
  };
  const retry = () => {
    setReady(false);
    setFailed(false);
    setSession(createPreviewSession());
  };

  return <section className="cs-canvas" aria-label={copy("Invitation canvas", "ផ្ទាំងសំបុត្រអញ្ជើញ")}>
    <div className="cs-canvas-bar"><div className="cs-canvas-mode"><strong>{editing ? copy("Design canvas", "ផ្ទាំងរចនា") : copy("Guest preview", "មើលជាភ្ញៀវ")}</strong>
      <span>{width} × {height} · {Math.round(scale * 100)}%</span></div>
      <div className="cs-canvas-tools">
        <button type="button" aria-label={copy("Pan canvas", "អូសផ្ទាំង")} title={copy("Pan canvas", "អូសផ្ទាំង")} aria-pressed={pan}
          onClick={() => setPan(value => !value)}><Hand size={16} aria-hidden="true" /></button>
        <button type="button" aria-label={copy("Fit canvas", "សមផ្ទាំង")} title={copy("Fit canvas", "សមផ្ទាំង")} onClick={reset}><Maximize size={16} aria-hidden="true" /></button>
        <button type="button" aria-label={copy("Zoom to selection", "ពង្រីកធាតុដែលបានជ្រើស")} title={copy("Zoom to selection", "ពង្រីកធាតុដែលបានជ្រើស")}
          disabled={!ready || !selected || !editing} onClick={() => postIframePreview(ref.current, session, { type: "MEASURE_CREATIVE_SELECTION", elementId: selected })}>
          <Focus size={16} aria-hidden="true" /></button>
        {editing && selected && <button type="button" aria-label={copy("Clear selection", "សម្អាតការជ្រើសរើស")} title={copy("Clear selection", "សម្អាតការជ្រើសរើស")}
          onClick={clearSelection}><X size={16} aria-hidden="true" /></button>}
      </div>
    </div>
    <div ref={container} className="cs-canvas-scroll" tabIndex={0} role="region" aria-label={copy("Scrollable canvas", "ផ្ទាំងអាចរំកិល")} data-panning={pan || undefined}
      onPointerDown={pan ? startPan : undefined} onPointerMove={pan ? movePan : undefined}
      onLostPointerCapture={() => { panOffset.current = null; }}>
      {editing && document.components.length === 0 && ready && !pan && <div className="cs-canvas-empty">
        <div><Plus size={22} aria-hidden="true" /><strong>{copy("Start your composition", "ចាប់ផ្តើមប្លង់រចនា")}</strong>
          <button type="button" onClick={showComponents}>{copy("Add a component", "បន្ថែមធាតុ")}</button></div>
      </div>}
      {!ready && <div className="cs-canvas-status">
        {failed ? <><p role="alert">{copy("The live preview could not connect.", "មិនអាចភ្ជាប់ការមើលផ្ទាល់។")}</p>
          <button type="button" onClick={retry}>{copy("Retry preview", "សាកមើលម្តងទៀត")}</button></>
          : <p role="status">{copy("Connecting live preview…", "កំពុងភ្ជាប់ការមើលផ្ទាល់…")}</p>}
      </div>}
      <div className="cs-paper" style={{ width: width * scale, height: height * scale }}>
        <iframe key={session} title={copy("Live invitation preview", "មើលសំបុត្រផ្ទាល់")} ref={ref} src={url}
          style={{ width, height, transform: `scale(${scale})` }} onLoad={sync} onError={() => setFailed(true)} />
        {pan && <div className="cs-pan-overlay" aria-hidden="true" />}
        {dragging && <Insertion canvas index={document.components.length} active />}
      </div>
    </div>
  </section>;
}
