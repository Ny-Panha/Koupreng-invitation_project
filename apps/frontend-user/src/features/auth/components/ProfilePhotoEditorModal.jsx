import { useEffect, useRef, useState } from "react";
import { Check, Crop, RotateCcw, RotateCw, RefreshCw, X, ZoomIn } from "lucide-react";
import "./ProfilePhotoEditorModal.css";

const OUTPUT_SIZES = [256, 512, 768];

export default function ProfilePhotoEditorModal({
  open,
  imageSrc,
  fileName = "profile-photo.jpg",
  mimeType = "image/jpeg",
  en = true,
  onApply,
  onClose,
}) {
  const [zoom, setZoom] = useState(1.1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [outputSize, setOutputSize] = useState(512);
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);

  const stageRef = useRef(null);
  const draggingRef = useRef(null);
  const imgElRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setZoom(1.1);
    setOffset({ x: 0, y: 0 });
    setRotation(0);
    setExportError("");
    setExporting(false);
  }, [open, imageSrc]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !imageSrc) return null;

  const baseScale = (() => {
    if (!naturalSize.width || !naturalSize.height) return 1;
    const swapped = rotation % 180 !== 0;
    const w = swapped ? naturalSize.height : naturalSize.width;
    const h = swapped ? naturalSize.width : naturalSize.height;
    return Math.max(320 / w, 320 / h);
  })();

  const previewScale = (92 / 320) * zoom;
  const squareScale = (72 / 320) * zoom;

  const startDrag = (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    draggingRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const moveDrag = (event) => {
    const active = draggingRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    setOffset({
      x: Math.max(-180, Math.min(180, active.originX + dx)),
      y: Math.max(-180, Math.min(180, active.originY + dy)),
    });
  };

  const endDrag = (event) => {
    if (draggingRef.current?.pointerId === event.pointerId) {
      draggingRef.current = null;
    }
  };

  const handleStageKeyDown = (event) => {
    const step = event.shiftKey ? 16 : 6;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setOffset((v) => ({ ...v, x: Math.max(-180, v.x - step) }));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setOffset((v) => ({ ...v, x: Math.min(180, v.x + step) }));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOffset((v) => ({ ...v, y: Math.max(-180, v.y - step) }));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setOffset((v) => ({ ...v, y: Math.min(180, v.y + step) }));
    }
  };

  const handleApply = async () => {
    const img = imgElRef.current;
    if (!img || !naturalSize.width || exporting) return;
    setExporting(true);
    setExportError("");

    try {
      const stageWidth = stageRef.current?.clientWidth || 320;
      const ratio = outputSize / stageWidth;
      const canvas = document.createElement("canvas");
      canvas.width = outputSize;
      canvas.height = outputSize;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error(en ? "Canvas export is unavailable." : "មិនអាចបម្លែងរូបភាពបានទេ។");

      ctx.clearRect(0, 0, outputSize, outputSize);
      ctx.save();
      ctx.translate(outputSize / 2 + offset.x * ratio, outputSize / 2 + offset.y * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      const drawScale = baseScale * zoom * ratio;
      ctx.scale(drawScale, drawScale);
      ctx.drawImage(img, -naturalSize.width / 2, -naturalSize.height / 2);
      ctx.restore();

      const safeMime = ["image/jpeg", "image/png", "image/webp"].includes(mimeType)
        ? mimeType
        : "image/jpeg";
      const quality = safeMime === "image/png" ? undefined : 0.92;

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error("Image export failed"))),
          safeMime,
          quality
        );
      });

      if (blob.size > 5 * 1024 * 1024) {
        throw new Error(
          en
            ? "Cropped image exceeds the 5 MB limit. Try a smaller output size."
            : "ទំហំរូបភាពក្រោយកាត់លើសពី 5 MB។ សូមជ្រើសទំហំតូចជាង។"
        );
      }

      const ext = safeMime === "image/png" ? "png" : safeMime === "image/webp" ? "webp" : "jpg";
      const cleanBase = fileName.replace(/\.[^.]+$/, "") || "profile-photo";
      const croppedFile = new File([blob], `${cleanBase}-cropped.${ext}`, { type: safeMime });
      const previewUrl = canvas.toDataURL(safeMime, quality);
      onApply?.(croppedFile, previewUrl);
      onClose?.();
    } catch (err) {
      setExportError(err?.message || (en ? "Could not export cropped photo." : "មិនអាចរក្សាទុកការកាត់រូបភាពបានទេ។"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="kp-photo-editor-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !exporting) onClose?.();
      }}
    >
      <div
        className="kp-photo-editor-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kp-photo-editor-title"
      >
        <div className="kp-photo-editor-head">
          <div>
            <h2 id="kp-photo-editor-title">
              <Crop size={18} aria-hidden="true" style={{ verticalAlign: "-2px", marginInlineEnd: 8 }} />
              {en ? "Adjust & resize profile photo" : "កាត់ និងកែសម្រួលរូបភាពគណនី"}
            </h2>
            <p>
              {en
                ? "Drag or use arrow keys to center your portrait inside the circular avatar frame."
                : "អូស ឬប្រើគ្រាប់ចុចព្រួញ ដើម្បីដាក់រូបភាពនៅចំកណ្តាលស៊ុមមូល។"}
            </p>
          </div>
          <button
            type="button"
            className="kp-photo-editor-close"
            onClick={onClose}
            disabled={exporting}
            aria-label={en ? "Close photo editor" : "បិទកម្មវិធីកែរូបភាព"}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="kp-photo-editor-workspace">
          <div className="kp-photo-stage-wrap">
            <div
              ref={stageRef}
              className="kp-photo-stage"
              tabIndex={0}
              role="application"
              aria-label={en ? "Interactive photo crop frame. Use arrow keys to reposition." : "ស៊ុមកាត់រូបភាព។ ប្រើគ្រាប់ចុចព្រួញដើម្បីរំកិល។"}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={handleStageKeyDown}
            >
              <img
                ref={imgElRef}
                src={imageSrc}
                alt={en ? "Crop workspace preview" : "មើលការកាត់រូបភាព"}
                crossOrigin="anonymous"
                onLoad={(e) => {
                  setNaturalSize({
                    width: e.currentTarget.naturalWidth,
                    height: e.currentTarget.naturalHeight,
                  });
                }}
                style={{
                  transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${baseScale * zoom})`,
                }}
              />
              <div className="kp-photo-circle-mask" aria-hidden="true" />
            </div>
            <p className="kp-photo-hint">
              {en
                ? "Tip: Hold Shift + arrow keys for larger nudges."
                : "គន្លឹះ៖ ចុច Shift + ព្រួញ ដើម្បីរំកិលលឿនជាងមុន។"}
            </p>
          </div>

          <aside className="kp-photo-preview-col" aria-label={en ? "Avatar preview" : "មើលរូបភាពសង្ខេប"}>
            <h3>{en ? "Live preview" : "មើលជាមុន"}</h3>
            <div className="kp-photo-preview-ring" aria-hidden="true">
              <img
                src={imageSrc}
                alt=""
                style={{
                  transform: `translate(-50%, -50%) translate(${offset.x * (92 / 320)}px, ${offset.y * (92 / 320)}px) rotate(${rotation}deg) scale(${baseScale * previewScale})`,
                }}
              />
            </div>
            <div className="kp-photo-preview-square" aria-hidden="true">
              <img
                src={imageSrc}
                alt=""
                style={{
                  transform: `translate(-50%, -50%) translate(${offset.x * (72 / 320)}px, ${offset.y * (72 / 320)}px) rotate(${rotation}deg) scale(${baseScale * squareScale})`,
                }}
              />
            </div>
          </aside>
        </div>

        <div className="kp-photo-controls">
          <label className="kp-photo-slider-row">
            <span>
              <ZoomIn size={15} aria-hidden="true" style={{ verticalAlign: "-2px", marginInlineEnd: 6 }} />
              {en ? "Zoom" : "ពង្រីក"}
            </span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label={en ? "Zoom photo" : "ពង្រីករូបភាព"}
            />
            <span>{zoom.toFixed(2)}×</span>
          </label>

          <div className="kp-photo-tool-row">
            <div className="kp-photo-tool-buttons">
              <button
                type="button"
                className="workspace-button"
                onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
              >
                <RotateCcw size={15} aria-hidden="true" />
                {en ? "Rotate left" : "បង្វិលឆ្វេង"}
              </button>
              <button
                type="button"
                className="workspace-button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
              >
                <RotateCw size={15} aria-hidden="true" />
                {en ? "Rotate right" : "បង្វិលស្ដាំ"}
              </button>
              <button
                type="button"
                className="workspace-button"
                onClick={() => {
                  setZoom(1.1);
                  setOffset({ x: 0, y: 0 });
                  setRotation(0);
                }}
              >
                <RefreshCw size={15} aria-hidden="true" />
                {en ? "Reset" : "កំណត់ឡើងវិញ"}
              </button>
            </div>

            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
              <span>{en ? "Size" : "ទំហំ"}</span>
              <select
                className="kp-photo-size-select"
                value={outputSize}
                onChange={(e) => setOutputSize(Number(e.target.value))}
                aria-label={en ? "Export size in pixels" : "ទំហំរូបភាពគិតជាភីកសែល"}
              >
                {OUTPUT_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size} × {size} px
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {exportError && (
          <p role="alert" style={{ margin: 0, color: "var(--ui-theme-danger)", fontSize: 13.5, fontWeight: 600 }}>
            {exportError}
          </p>
        )}

        <div className="kp-photo-editor-actions">
          <button type="button" className="workspace-button" onClick={onClose} disabled={exporting}>
            {en ? "Cancel" : "បោះបង់"}
          </button>
          <button
            type="button"
            className="workspace-button primary"
            onClick={handleApply}
            disabled={exporting || !naturalSize.width}
          >
            <Check size={16} aria-hidden="true" />
            {exporting
              ? (en ? "Applying…" : "កំពុងអនុវត្ត…")
              : (en ? "Apply photo crop" : "អនុវត្តការកាត់រូប")}
          </button>
        </div>
      </div>
    </div>
  );
}
