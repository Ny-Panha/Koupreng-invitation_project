import { useCallback, useEffect, useRef, useState } from "react";
import { Printer, X } from "lucide-react";
import { ActionButton } from "../../../shared/ui/AdminUI";
import { reportText } from "../reportModel";
import { periodLabel } from "../reportWorkspace";
import { trapDialogTab } from "../reportFocus";
export default function ReportPrintPreviewModal({ preview, onClose, lang }) {
  const dialog = useRef(null),
    frame = useRef(null);
  const [url, setUrl] = useState(""),
    [orientation, setOrientation] = useState(
      preview.wide ? "landscape" : "portrait",
    ),
    [zoom, setZoom] = useState(90),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const text = (key) => reportText(key, lang);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  useEffect(() => {
    let alive = true,
      objectUrl;
    preview.blob
      .text()
      .then((html) => {
        const base = `<base href="${window.location.origin}/">`;
        objectUrl = URL.createObjectURL(
          new Blob([html.replace("<head>", `<head>${base}`)], {
            type: "text/html;charset=utf-8",
          }),
        );
        if (alive) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {
        if (alive) setError("exportError");
      });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [preview.blob]); // The captured HTML is immutable; language/filters never refetch it.
  const applyOrientation = useCallback(() => {
    const document = frame.current?.contentDocument;
    if (!document?.head) return;
    let style = document.getElementById("preview-orientation");
    if (!style) {
      style = document.createElement("style");
      style.id = "preview-orientation";
      document.head.append(style);
    }
    style.textContent = `@page{size:A4 ${orientation};}`;
  }, [orientation]);
  useEffect(applyOrientation, [applyOrientation, url]);
  return (
    <dialog
      ref={dialog}
      className="management-print-preview"
      onClose={onClose}
      aria-labelledby="report-preview-title"
      onKeyDown={trapDialogTab}
    >
      <header className="report-preview-controls">
        <div className="report-preview-heading">
          <span className="report-preview-badge">A4 · KH</span>
          <h2 id="report-preview-title">{preview.title}</h2>
        </div>
        <div className="report-preview-tools">
          <label>
            {text("orientation")}
            <select
              value={orientation}
              onChange={(event) => setOrientation(event.target.value)}
            >
              <option value="portrait">{text("portrait")}</option>
              <option value="landscape">{text("landscape")}</option>
            </select>
          </label>
          <label>
            {text("zoom")}
            <select
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            >
              {[60, 80, 90, 100, 125, 150].map((value) => (
                <option value={value} key={value}>
                  {value}%
                </option>
              ))}
            </select>
          </label>
          <ActionButton
            variant="primary"
            disabled={!ready}
            onClick={(event) => {
              applyOrientation();
              frame.current.contentWindow.focus();
              frame.current.contentWindow.print();
              event.currentTarget.focus();
            }}
          >
            <Printer size={15} aria-hidden="true" />
            {text("print")}
          </ActionButton>
          <ActionButton
            variant="ghost"
            onClick={() => dialog.current.close()}
            aria-label={text("close")}
          >
            <X size={15} aria-hidden="true" />
            {text("close")}
          </ActionButton>
        </div>
      </header>
      <p className="report-preview-status" role="status">
        {(error && text(error)) ||
          (!ready
            ? text("loading")
            : `${periodLabel(preview.from, preview.to, lang)} · Asia/Phnom_Penh`)}
      </p>
      <div className="report-preview-canvas">
        {url && (
          <div
            className="report-preview-sheet"
            style={{
              width: `${Math.round((orientation === "portrait" ? 794 : 1123) * (zoom / 100))}px`,
              height: `${Math.round(1123 * (zoom / 100))}px`,
            }}
          >
            <iframe
              ref={frame}
              title={text("preview")}
              src={url}
              sandbox="allow-same-origin allow-modals"
              style={{
                width: orientation === "portrait" ? "794px" : "1123px",
                height: "1123px",
                transform: `scale(${zoom / 100})`,
                transformOrigin: "top left",
              }}
              onLoad={async () => {
                applyOrientation();
                await frame.current?.contentDocument?.fonts?.ready;
                setReady(true);
              }}
            />
          </div>
        )}
      </div>
    </dialog>
  );
}
