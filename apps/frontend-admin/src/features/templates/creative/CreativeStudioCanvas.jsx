import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Focus, Grid3x3, Hand, Maximize, Play, Plus, RotateCcw, Sparkles, X } from "lucide-react";
import { USER_APP_URL } from "../../../shared/config/runtime";
import {
  buildPreviewUrl,
  createPreviewSession,
  isTrustedPreviewReply,
  postIframePreview,
} from "../../../shared/preview/previewMessaging";
import { Insertion } from "./CreativeComponents";
import { DEVICE_SIZES, optionLabel, resolveNodeStage } from "./creativeEditor";

const SYNTHETIC_DATASETS = {
  standard: null,
  v10_two_day: {
    title: "សិរីសួស្តីអាពាហ៍ពិពាហ៍ — សុខ ដារ៉ា & កែវ ធីតា",
    guestName: "សុខ វណ្ណា (តុ ០៣ · កៅអី ០៨)",
    hostName: "លោក សុខ សំណាង និង លោកស្រី ជា សុភាព",
    groomName: "សុខ ដារ៉ា",
    brideName: "កែវ ធីតា",
    eventDate: "2027-01-17",
    eventTime: "06:30",
    venueName: "ភោជនីយដ្ឋាន ផ្ការំដួល បាត់ដំបង (ទីតាំងគំរូ)",
    venueAddress: "ក្រុងបាត់ដំបង ខេត្តបាត់ដំបង (ទិន្នន័យគំរូ)",
    storyText: "សូមគោរពអញ្ជើញភ្ញៀវកិត្តិយសចូលរួមក្នុងពិធីមង្គលការរយៈពេល ២ ថ្ងៃ (១៦–១៧ មករា ២០២៧)។",
    schedule: [
      { id: "day1-1", title: "ថ្ងៃទី ១ · ទទួលស្វាគមន៍ភ្ញៀវ និងញាតិមិត្ត", time: "15:30" },
      { id: "day1-2", title: "ថ្ងៃទី ១ · ពិធីសែនក្រុងពាលី និងសូត្រមន្ត", time: "16:00" },
      { id: "day2-1", title: "ថ្ងៃទី ២ · ពិធីហែជំនូន និងសំពះផ្ទឹម", time: "06:30" },
      { id: "day2-2", title: "ថ្ងៃទី ២ · ពិធីទទួលភ្ញៀវពិសាភោជនាហារ", time: "17:30" },
    ],
  },
  long_khmer: {
    title: "ពិធីសិរីមង្គលអាពាហ៍ពិពាហ៍ដ៏ឧត្តុង្គឧត្តម នៃគូស្វាមីភរិយាថ្មី",
    guestName: "ឯកឧត្តម សម្ដេចព្រះមហាសេនាបតី និងលោកជំទាវកិត្តិយស",
    hostName: "មាតាបិតា និងក្រុមគ្រួសារទាំងសងខាង",
    groomName: "សុវណ្ណារិទ្ធិ មហាបញ្ញា",
    brideName: "ចន្ទមាលា ទេពកញ្ញារតន៍",
    eventDate: "2028-11-18",
    eventTime: "16:30",
    venueName: "មជ្ឈមណ្ឌលសន្និបាត និងពិព័រណ៍កោះពេជ្រ អគារ មហាហង្ស ជាន់ទី២",
    venueAddress: "មហាវិថីសុធារស សង្កាត់ទន្លេបាសាក់ ខណ្ឌចំការមន រាជធានីភ្នំពេញ",
    storyText:
      "ការជួបជុំដោយនិស្ស័យ និងការថែរក្សាក្ដីស្រឡាញ់អស់រយៈពេលប្រាំឆ្នាំ បាននាំឱ្យយើងទាំងពីររួបរួមជាគ្រួសារតែមួយ។ សូមអរគុណក្រុមគ្រួសារ និងមិត្តភក្តិទាំងអស់។",
    schedule: [
      { id: "ceremony", title: "ពិធីហែជំនូន និងកាត់សក់បង្កក់សិរី", time: "07:00" },
      { id: "blessing", title: "ពិធីសំពះផ្ទឹមចងដៃបួងសួងសិរីសួស្ដី", time: "09:30" },
      { id: "dinner", title: "ពិធីពិសាភោជនាហារពេលល្ងាច", time: "17:30" },
    ],
  },
  minimal: {
    title: "Wedding Celebration",
    guestName: "Guest",
    hostName: "",
    groomName: "Dara",
    brideName: "Maly",
    eventDate: "2028-11-18",
    eventTime: "",
    venueName: "Phnom Penh",
    venueAddress: "",
    storyText: "",
    schedule: [],
  },
};

export default function CreativeStudioCanvas({
  document,
  device,
  zoom,
  editing,
  activeStage = "cover",
  viewMode = "focus",
  onSelectStage,
  onStartJourney,
  onReplayJourney,
  onExitJourney,
  definitions = {},
  nativeSections,
  templateCode,
  previewLocale,
  previewKey,
  replay,
  palaceSeek,
  openingSeek,
  selected,
  select,
  showComponents,
  dragging,
  copy,
  changeZoom,
  clearSelection,
}) {
  const ref = useRef(null);
  const container = useRef(null);
  const panOffset = useRef(null);
  const [session, setSession] = useState(createPreviewSession);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pan, setPan] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [dataset, setDataset] = useState("standard");
  const [size, setSize] = useState({ width: 500, height: 640 });
  const url = buildPreviewUrl(`${USER_APP_URL}/templates/creative-canvas/preview?embed=true`, session);
  const [width, height] = DEVICE_SIZES[device];
  const scale =
    zoom === "fit"
      ? Math.max(
          0.16,
          Math.min(1, (size.width - 68) / width, (size.height - 68) / height)
        )
      : Number(zoom) / 100;

  useEffect(() => {
    if (!container.current || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const effectiveStage = viewMode === "journey" ? "journey" : activeStage;
  const forceOpen = viewMode === "journey" ? false : activeStage === "content";
  const sync = useCallback(
    () =>
      postIframePreview(ref.current, session, {
        type: "LIVE_PREVIEW_SYNC",
        data: {
          creativeDocument: document,
          creativeEdit: editing && viewMode !== "journey",
          creativeStage: effectiveStage,
          creativeForceOpen: forceOpen,
          creativeSelected: selected,
          languageMode: previewLocale,
          creativeReplay: replay,
          creativePalaceSeek: palaceSeek,
          creativeOpeningSeek: activeStage === "opening" ? openingSeek : null,
          creativePreviewKey: `${previewKey}:${effectiveStage}:${dataset}`,
          creativeDemoContent: SYNTHETIC_DATASETS[dataset],
        },
      }),
    [document, editing, viewMode, effectiveStage, forceOpen, selected, previewLocale, previewKey, replay, palaceSeek, activeStage, openingSeek, dataset, session]
  );

  useEffect(() => {
    if (!ready) return;
    postIframePreview(ref.current, session, {
      type: "TOGGLE_GATE",
      open: forceOpen,
      replay: activeStage === "opening" && replay > 0,
    });
  }, [ready, forceOpen, activeStage, replay, session]);

  useEffect(() => {
    const receive = (event) => {
      if (!isTrustedPreviewReply(event, ref.current, session)) return;
      if (["PREVIEW_READY", "REQUEST_PREVIEW_SYNC"].includes(event.data.type)) {
        setReady(true);
        setFailed(false);
        sync();
      }
      if (event.data.type === "SELECT_TARGET_ELEMENT") select(event.data.elementId);
      if (event.data.type === "CREATIVE_SELECTION_SIZE" && editing && event.data.elementId === selected) {
        const percent = Math.round(
          Math.min(
            1.5,
            Math.max(0.16, Math.min((size.width - 40) / event.data.width, (size.height - 40) / event.data.height))
          ) * 100
        );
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
    if (ready && selected && editing)
      postIframePreview(ref.current, session, { type: "SCROLL_TO_SECTION", blockId: selected });
  }, [selected, ready, session, editing]);

  const reset = () => {
    changeZoom("fit");
    setPan(false);
    container.current?.scrollTo(0, 0);
  };
  const startPan = (event) => {
    if (event.button !== 0 || !container.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    panOffset.current = { x: event.clientX + container.current.scrollLeft, y: event.clientY + container.current.scrollTop };
  };
  const movePan = (event) => {
    if (!panOffset.current || !container.current) return;
    container.current.scrollLeft = panOffset.current.x - event.clientX;
    container.current.scrollTop = panOffset.current.y - event.clientY;
  };
  const retry = () => {
    setReady(false);
    setFailed(false);
    setSession(createPreviewSession());
  };

  const coverNodes = (document.components || []).filter((n) => resolveNodeStage(n) === "cover");
  const contentNodes = (document.components || []).filter((n) => resolveNodeStage(n) === "content");
  const stageBadgeLabel =
    viewMode === "journey"
      ? copy("Full Journey", "ដំណើរធៀបពេញ")
      : viewMode === "overview"
      ? copy("3-Stage Overview", "ទិដ្ឋភាពដំណាក់កាលទាំង ៣")
      : activeStage === "cover"
      ? copy("01 Cover", "០១ គម្រប")
      : activeStage === "opening"
      ? copy("02 Opening", "០២ ចលនាបើក")
      : copy("03 Content", "០៣ ខ្លឹមសារ");

  return (
    <section className="cs-canvas" aria-label={copy("Invitation canvas", "ផ្ទាំងធៀបអញ្ជើញ")}>
      <div className="cs-canvas-bar">
        <div className="cs-canvas-mode">
          <strong>{editing && viewMode !== "journey" ? copy("Design canvas", "ផ្ទាំងរចនា") : copy("Guest preview", "មើលជាភ្ញៀវ")}</strong>
          <span className="cs-canvas-stage-pill">{stageBadgeLabel}</span>
          <span>
            {width} × {height} · {Math.round(scale * 100)}%
          </span>
        </div>
        <div className="cs-canvas-tools">
          {viewMode === "journey" && (
            <>
              <button
                type="button"
                className="cs-inline-journey-btn"
                onClick={onReplayJourney}
                title={copy("Restart cover-to-content journey", "ចាប់ផ្តើមដំណើរធៀបឡើងវិញ")}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>{copy("Restart", "ចាប់ផ្តើមវិញ")}</span>
              </button>
              <button
                type="button"
                className="cs-inline-journey-btn"
                onClick={onExitJourney}
              >
                <span>{copy("Exit preview", "ត្រឡប់ទៅកែ")}</span>
              </button>
            </>
          )}
          <label className="cs-select-compact">
            <span>{copy("Preview dataset", "ទិន្នន័យសាកល្បង")}</span>
            <select
              value={dataset}
              onChange={(event) => setDataset(event.target.value)}
              aria-label={copy("Preview dataset", "ទិន្នន័យសាកល្បង")}
              style={{ minHeight: 30, fontSize: "0.73rem" }}
            >
              <option value="standard">{copy("Sample: Standard", "គំរូ៖ ធម្មតា")}</option>
              <option value="v10_two_day">{copy("V10 Two-Day Khmer Wedding", "គំរូ V10៖ មង្គលការ ២ ថ្ងៃ (ដារ៉ា & ធីតា)")}</option>
              <option value="long_khmer">{copy("Sample: Long Khmer Names", "គំរូ៖ ឈ្មោះខ្មែរវែង")}</option>
              <option value="minimal">{copy("Sample: Minimal Fields", "គំរូ៖ ទិន្នន័យតិច")}</option>
            </select>
          </label>
          <button
            type="button"
            aria-label={copy("Safe-area guides", "បន្ទាត់តម្រឹម")}
            title={copy("Toggle safe-area & thirds guides", "បង្ហាញបន្ទាត់តម្រឹម")}
            aria-pressed={showGuides}
            onClick={() => setShowGuides((value) => !value)}
          >
            <Grid3x3 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={copy("Pan canvas", "អូសផ្ទាំង")}
            title={copy("Pan canvas", "អូសផ្ទាំង")}
            aria-pressed={pan}
            onClick={() => setPan((value) => !value)}
          >
            <Hand size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={copy("Fit canvas", "សមផ្ទាំង")}
            title={copy("Fit canvas", "សមផ្ទាំង")}
            onClick={reset}
          >
            <Maximize size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={copy("Zoom to selection", "ពង្រីកធាតុដែលបានជ្រើស")}
            title={copy("Zoom to selection", "ពង្រីកធាតុដែលបានជ្រើស")}
            disabled={!ready || !selected || !editing}
            onClick={() => postIframePreview(ref.current, session, { type: "MEASURE_CREATIVE_SELECTION", elementId: selected })}
          >
            <Focus size={16} aria-hidden="true" />
          </button>
          {editing && selected && (
            <button
              type="button"
              aria-label={copy("Clear selection", "សម្អាតការជ្រើសរើស")}
              title={copy("Clear selection", "សម្អាតការជ្រើសរើស")}
              onClick={clearSelection}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div
        ref={container}
        className="cs-canvas-scroll"
        tabIndex={0}
        role="region"
        aria-label={copy("Scrollable canvas", "ផ្ទាំងអាចរំកិល")}
        data-panning={pan || undefined}
        onPointerDown={pan ? startPan : undefined}
        onPointerMove={pan ? movePan : undefined}
        onLostPointerCapture={() => {
          panOffset.current = null;
        }}
      >
        {viewMode === "overview" && (
          <div className="cs-stage-overview" role="region" aria-label={copy("Invitation stages overview", "ទិដ្ឋភាពដំណាក់កាលសំបុត្រ")}>
            <div className="cs-overview-grid">
              <article className={`cs-overview-card ${activeStage === "cover" ? "is-active" : ""}`}>
                <header>
                  <span className="cs-overview-num">01</span>
                  <div>
                    <strong>{copy("Cover Page", "គម្របធៀបអញ្ជើញ")}</strong>
                    <small>{copy("Primary entry screen", "ទំព័រដំបូងសម្រាប់ភ្ញៀវ")}</small>
                  </div>
                </header>
                <dl className="cs-overview-meta">
                  <dt>{copy("Opening CTA", "ប៊ូតុងបើក")}</dt>
                  <dd>{(document.opening?.label || copy("Open Invitation", "បើកធៀបអញ្ជើញ"))}</dd>
                  <dt>{copy("Cover layers", "ស្រទាប់គម្រប")}</dt>
                  <dd>{nativeSections ? copy("Native Cover Gate", "គម្របដើមរបស់គំរូ") : coverNodes.length}</dd>
                </dl>
                <button type="button" className="cs-overview-cta" onClick={() => onSelectStage?.("cover")}>
                  <BookOpen size={14} aria-hidden="true" />
                  <span>{copy("Edit 01 Cover", "កែ ០១ គម្រប")}</span>
                </button>
              </article>

              <article className={`cs-overview-card ${activeStage === "opening" ? "is-active" : ""}`}>
                <header>
                  <span className="cs-overview-num">02</span>
                  <div>
                    <strong>{copy("Opening Animation", "ចលនាបើក")}</strong>
                    <small>{copy("Cover-to-content transition", "ចលនាឆ្លងទៅខ្លឹមសារ")}</small>
                  </div>
                </header>
                <dl className="cs-overview-meta">
                  <dt>{copy("Style preset", "រចនាប័ទ្ម")}</dt>
                  <dd>{document.opening?.enabled ? optionLabel(document.opening?.style || "envelope", copy) : copy("Direct reveal", "បង្ហាញផ្ទាល់")}</dd>
                  <dt>{copy("Timing", "រយៈពេល")}</dt>
                  <dd>{document.opening?.duration ?? 1100} ms · {optionLabel(document.opening?.coverExit || "fade", copy)}</dd>
                </dl>
                <div className="cs-overview-actions">
                  <button type="button" className="cs-overview-cta" onClick={() => onSelectStage?.("opening")}>
                    <Sparkles size={14} aria-hidden="true" />
                    <span>{copy("Edit 02 Opening", "កែ ០២ ចលនាបើក")}</span>
                  </button>
                  <button type="button" className="cs-overview-play" onClick={onStartJourney}>
                    <Play size={14} aria-hidden="true" />
                    <span>{copy("Full Journey", "មើលដំណើរពេញ")}</span>
                  </button>
                </div>
              </article>

              <article className={`cs-overview-card ${activeStage === "content" ? "is-active" : ""}`}>
                <header>
                  <span className="cs-overview-num">03</span>
                  <div>
                    <strong>{copy("Full Invitation Content", "ខ្លឹមសារធៀបអញ្ជើញពេញ")}</strong>
                    <small>{copy("Scrollable continuous sections", "ផ្នែកទាំងអស់ក្នុងទំព័រតែមួយ")}</small>
                  </div>
                </header>
                <div className="cs-overview-sections">
                  {nativeSections
                    ? nativeSections.map((key) => (
                        <button
                          type="button"
                          key={key}
                          className="cs-overview-chip"
                          onClick={() => {
                            onSelectStage?.("content");
                            select(key);
                          }}
                        >
                          {optionLabel(key.toUpperCase(), copy)}
                        </button>
                      ))
                    : contentNodes.slice(0, 8).map((node) => {
                        const def = definitions[node.type];
                        return (
                          <button
                            type="button"
                            key={node.id}
                            className="cs-overview-chip"
                            onClick={() => {
                              onSelectStage?.("content");
                              select(node.id);
                            }}
                          >
                            {node.props?.text || node.props?.textKm || (def ? copy(def.label.en, def.label.km) : node.type)}
                          </button>
                        );
                      })}
                </div>
                <button type="button" className="cs-overview-cta" onClick={() => onSelectStage?.("content")}>
                  <span>{copy("Edit 03 Content", "កែ ០៣ ខ្លឹមសារ")}</span>
                </button>
              </article>
            </div>
            <p className="cs-overview-architecture">
              {copy(
                `Single template record (${templateCode || "draft"}) · 1 publication lifecycle · 1 invitation URL`,
                `ឯកសារគំរូតែមួយ (${templateCode || "draft"}) · វដ្ដផ្សាយតែមួយ · តំណភ្ជាប់តែមួយ`
              )}
            </p>
          </div>
        )}
        {editing && !document.nativeRenderer && document.components.length === 0 && ready && !pan && viewMode !== "overview" && (
          <div className="cs-canvas-empty">
            <div>
              <Plus size={22} aria-hidden="true" />
              <strong>{copy("Start your composition", "ចាប់ផ្តើមប្លង់រចនា")}</strong>
              <button type="button" onClick={showComponents}>
                {copy("Add a component", "បន្ថែមធាតុ")}
              </button>
            </div>
          </div>
        )}
        {!ready && viewMode !== "overview" && (
          <div className="cs-canvas-status">
            {failed ? (
              <>
                <p role="alert">{copy("The live preview could not connect.", "មិនអាចភ្ជាប់ការមើលផ្ទាល់។")}</p>
                <button type="button" onClick={retry}>
                  {copy("Retry preview", "សាកម្តងទៀត")}
                </button>
              </>
            ) : (
              <p role="status">{copy("Connecting live preview…", "កំពុងភ្ជាប់ការមើលផ្ទាល់…")}</p>
            )}
          </div>
        )}
        <div
          className="cs-paper"
          data-device={device}
          style={{
            width: width * scale,
            height: height * scale,
            display: viewMode === "overview" ? "none" : undefined,
          }}
        >
          <iframe
            key={session}
            title={copy("Live invitation preview", "មើលធៀបអញ្ជើញផ្ទាល់")}
            ref={ref}
            src={url}
            style={{ width, height, transform: `scale(${scale})` }}
            onLoad={sync}
            onError={() => setFailed(true)}
          />
          {showGuides && (
            <div className="cs-canvas-guides" aria-hidden="true">
              <div className="cs-guide-safe" />
              <div className="cs-guide-third-h1" />
              <div className="cs-guide-third-h2" />
              <div className="cs-guide-third-v1" />
              <div className="cs-guide-third-v2" />
            </div>
          )}
          {pan && <div className="cs-pan-overlay" aria-hidden="true" />}
          {dragging && <Insertion canvas index={document.components.length} active />}
        </div>
      </div>
    </section>
  );
}
