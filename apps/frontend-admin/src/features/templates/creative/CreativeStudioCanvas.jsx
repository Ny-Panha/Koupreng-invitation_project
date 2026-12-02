import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { USER_APP_URL } from "../../../shared/config/runtime";
import { buildPreviewUrl, createPreviewSession, isTrustedPreviewReply, postIframePreview } from "../../../shared/preview/previewMessaging";
import { Insertion } from "./CreativeComponents";
import { DEVICE_SIZES } from "./creativeEditor";

export default function CreativeStudioCanvas({ document, device, zoom, editing, previewLocale, previewKey, replay,
  selected, select, showComponents, dragging, copy }) {
  const ref = useRef(null);
  const container = useRef(null);
  const [session] = useState(createPreviewSession);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState({ width: 500, height: 640 });
  const url = buildPreviewUrl(`${USER_APP_URL}/templates/creative-canvas/preview?embed=true`, session);
  const [width, height] = DEVICE_SIZES[device];
  const scale = zoom === "fit" ? Math.max(.22, Math.min(1, (size.width - 32) / width, (size.height - 32) / height)) : Number(zoom) / 100;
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
        sync();
      }
      if (event.data.type === "SELECT_TARGET_ELEMENT") select(event.data.elementId);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [select, session, sync]);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(sync, 95);
    return () => clearTimeout(timer);
  }, [ready, sync]);
  useEffect(() => {
    if (ready && selected && editing) postIframePreview(ref.current, session, { type: "SCROLL_TO_SECTION", blockId: selected });
  }, [selected, ready, session, editing]);

  return <section className="cs-canvas" aria-label={copy("Invitation canvas", "ផ្ទាំងសំបុត្រអញ្ជើញ")}>
    <div className="cs-canvas-bar"><span>{copy("Invitation canvas", "ផ្ទាំងសំបុត្រអញ្ជើញ")}</span><span>{width} × {height} · {Math.round(scale * 100)}%</span></div>
    <div ref={container} className="cs-canvas-scroll" tabIndex={0}>
      {document.components.length === 0 && <div className="cs-canvas-empty">
        <button type="button" onClick={showComponents}><Plus size={17} />{copy("Add a component", "បន្ថែមធាតុ")}</button>
      </div>}
      {!ready && <span className="cs-canvas-status" role="status">{copy("Connecting live preview…", "កំពុងភ្ជាប់ការមើលផ្ទាល់…")}</span>}
      <div className="cs-paper" style={{ width: width * scale, height: height * scale }}>
        <iframe title={copy("Live invitation preview", "មើលសំបុត្រផ្ទាល់")} ref={ref} src={url}
          style={{ width, height, transform: `scale(${scale})` }} onLoad={sync} />
        {dragging && <Insertion canvas index={document.components.length} active />}
      </div>
    </div>
  </section>;
}
