import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, ChevronDown, Clock3, Copy, Eye, FileStack, Globe, Keyboard, LayoutGrid, Layers, Minus, Monitor, Moon, Palette, PanelRightClose, PanelRightOpen, Pause, Play, Plus, Redo2, Settings, Smartphone, Sparkles, Square, Sun, Tablet, Trash2, Type, Undo2, Upload, X } from "lucide-react";
import { useAdminLanguage } from "../../../app/providers/AdminLanguageProvider";
import { ActionButton, AdminModal, ConfirmDialog } from "../../../shared/ui";
import adminManagementService from "../../../shared/api/adminService";
import { studioApi } from "./creativeApi";
import { changedField, DEVICE_SIZES, duplicateNode, insertNode, makeNode, moveNode, optionLabel, replaceNode, resolveNodeStage, validTree, walkNodes, withExperienceStage } from "./creativeEditor";
import { useCreativeDraft } from "./useCreativeDraft";
import CreativeCreation from "./CreativeCreation";
import CreativeStudioCanvas from "./CreativeStudioCanvas";
import { ComponentLibrary, CreativeLayers } from "./CreativeComponents";
import { CreativeAssets, CreativePresets } from "./CreativeLibrary";
import CreativeInspector, { CreativeTheme, Property } from "./CreativeInspector";
import CreativeFontStudioPanel from "./CreativeFontStudioPanel";
import { canUpgradeBotanicalDocument, upgradeBotanicalDocument } from "./botanicalHeritage";
import "./creative-studio.css";
import "./creative-fonts.css";

const PANELS = [
  ["components", LayoutGrid, "Components", "ធាតុ"], ["layers", Layers, "Layers", "ស្រទាប់"], ["presets", FileStack, "Sections", "ផ្នែក"],
  ["assets", Upload, "Assets", "ឯកសារ"], ["typography", Type, "Fonts", "ពុម្ពអក្សរ"], ["theme", Palette, "Theme", "ប្រធានបទ"], ["motion", Sparkles, "Motion", "ចលនា"],
  ["settings", Settings, "Settings", "ការកំណត់"],
];
const NATIVE_SECTIONS = {
  hero: ["Cover hero", "គម្រប"], invitation: ["Invitation", "លិខិតអញ្ជើញ"],
  countdown: ["Calendar", "ប្រតិទិន"], schedule: ["Wedding program", "កម្មវិធីមង្គលការ"],
  menu: ["Food & drinks", "មុខម្ហូប និងភេសជ្ជៈ"], map: ["Venue", "ទីតាំង"], gallery: ["Gallery", "កម្រងរូបភាព"],
  gift: ["Wedding gifts", "ចំណងដៃ"], rsvp: ["RSVP", "ឆ្លើយតបការចូលរួម"],
  story: ["Story", "រឿងរ៉ាវ"], wishes: ["Wedding wishes", "ពាក្យជូនពរ"],
  memories: ["Wedding memories", "អនុស្សាវរីយ៍"], closing: ["Final closing (Required)", "ផ្នែកបញ្ចប់ (មិនអាចលុបបាន)"],
};
const nativeSectionLabel = (key) => NATIVE_SECTIONS[key] || [key, key];

function OpeningSettings({ document, update, assets, contract, preview, scrub, seek, editStage, startJourney, copy }) {
  const opening = document.opening || {};
  const gate = opening.style === "ceremonial-gate";
  const botanical = opening.style === "botanical-cinematic";
  const palace = opening.style === "palace-editorial";
  const olive = opening.style === "royal-silk";
  const set = (key, value) => update(current => ({ ...current, opening: changedField(current.opening, key, value) }));
  const artworkKey = gate ? "gateArtwork" : "artwork";
  const coverExits = contract.openingCoverExits || ["fade", "zoom", "slide-up", "curtain", "gate-split", "flip"];
  const contentEntrances = contract.openingContentEntrances || ["fade", "rise", "reveal", "scale"];
  const particles = contract.openingParticles || ["none", "gold-dust", "lotus-petals", "light-glints"];
  const easings = contract.openingEasings || ["ease-out", "ease-in-out", "ease", "linear"];
  const motionPresets = [
    {
      id: "ceremonial",
      en: "Ceremonial Gate",
      km: "ខ្លោងទ្វាររាជវង្ស",
      patch: {
        enabled: true,
        style: contract.openingStyles.includes("ceremonial-gate") ? "ceremonial-gate" : contract.openingStyles[0] || "envelope",
        coverExit: coverExits.includes("gate-split") ? "gate-split" : coverExits[0],
        contentEntrance: contentEntrances.includes("reveal") ? "reveal" : contentEntrances[0],
        particleEffect: particles.includes("gold-dust") ? "gold-dust" : undefined,
        duration: 1400,
        easing: easings.includes("ease-out") ? "ease-out" : easings[0],
      },
    },
    {
      id: "silk",
      en: "Silk Fade",
      km: "រសាត់សូត្រទន់ភ្លន់",
      patch: {
        enabled: true,
        style: contract.openingStyles.includes("envelope") ? "envelope" : contract.openingStyles[0] || "envelope",
        coverExit: coverExits.includes("fade") ? "fade" : coverExits[0],
        contentEntrance: contentEntrances.includes("rise") ? "rise" : contentEntrances[0],
        particleEffect: undefined,
        duration: 950,
        easing: easings.includes("ease-out") ? "ease-out" : easings[0],
      },
    },
    {
      id: "bloom",
      en: "Royal Bloom",
      km: "ផ្ការីករាជវង្ស",
      patch: {
        enabled: true,
        style: contract.openingStyles.includes("botanical-cinematic") ? "botanical-cinematic" : contract.openingStyles[0] || "envelope",
        coverExit: coverExits.includes("zoom") ? "zoom" : coverExits[0],
        contentEntrance: contentEntrances.includes("scale") ? "scale" : contentEntrances[0],
        particleEffect: particles.includes("lotus-petals") ? "lotus-petals" : particles.includes("gold-dust") ? "gold-dust" : undefined,
        duration: contract.openingStyles.includes("botanical-cinematic") ? 4300 : 1800,
        easing: easings.includes("ease-in-out") ? "ease-in-out" : easings[0],
      },
    },
  ];
  return <div className="cs-property-fields">
    <div className="cs-opening-presets" role="group" aria-label={copy("Motion presets", "គំរូចលនារហ័ស")}>
      <span className="cs-opening-presets-label">{copy("One-click motion preset", "គំរូចលនារហ័ស")}</span>
      <div className="cs-opening-presets-grid">
        {motionPresets.map(preset => (
          <button
            key={preset.id}
            type="button"
            className="cs-opening-preset-btn"
            aria-pressed={opening.enabled === true && opening.style === preset.patch.style && opening.coverExit === preset.patch.coverExit}
            onClick={() => update(current => ({ ...current, opening: { ...(current.opening || {}), ...preset.patch } }))}
          >
            {copy(preset.en, preset.km)}
          </button>
        ))}
      </div>
    </div>
    <label className="cs-check"><input type="checkbox" checked={opening.enabled === true} onChange={event => set("enabled", event.target.checked)} />
      {copy("Opening sequence", "លំដាប់ការបើក")}</label>
    {opening.enabled && <>
      <label>{copy("Opening style", "រចនាប័ទ្មបើក")}<select value={opening.style || "envelope"} onChange={event => {
        const style = event.target.value;
        const maximum = style === "botanical-cinematic" ? 30000 : style === "matcha-silk" ? 15000 : 8000;
        update(current => ({ ...current, opening: { ...current.opening, style,
          ...(current.opening.duration > maximum ? { duration: maximum } : {}) } }));
      }}>
        {contract.openingStyles.map(style => <option key={style} value={style}>{optionLabel(style, copy)}</option>)}
      </select></label>
      {!olive && <><label>{copy("Cover exit", "ចលនាចាកចេញគម្រប")}
        <select value={opening.coverExit || ""} onChange={event => set("coverExit", event.target.value || undefined)}>
          <option value="">{copy("Default", "តាមលំនាំដើម")}</option>
          {coverExits.map(item => <option key={item} value={item}>{optionLabel(item, copy)}</option>)}
        </select>
      </label>
      <label>{copy("Content entrance", "ចលនាបង្ហាញខ្លឹមសារ")}
        <select value={opening.contentEntrance || ""} onChange={event => set("contentEntrance", event.target.value || undefined)}>
          <option value="">{copy("Default", "តាមលំនាំដើម")}</option>
          {contentEntrances.map(item => <option key={item} value={item}>{optionLabel(item, copy)}</option>)}
        </select>
      </label>
      <label>{copy("Ambient effect", "បែបផែនបរិយាកាស")}
        <select value={opening.particleEffect || "none"} onChange={event => set("particleEffect", event.target.value === "none" ? undefined : event.target.value)}>
          {particles.map(item => <option key={item} value={item}>{optionLabel(item, copy)}</option>)}
        </select>
      </label></>}
      {[["title", gate ? "English greeting" : "English opening title", gate ? "ពាក្យស្វាគមន៍ជាអង់គ្លេស" : "ចំណងជើងបើកជាអង់គ្លេស"],
        ["titleKm", gate ? "Khmer greeting" : "Khmer opening title", gate ? "ពាក្យស្វាគមន៍ជាខ្មែរ" : "ចំណងជើងបើកជាខ្មែរ"],
        ["label", "English open button", "ប៊ូតុងបើកជាអង់គ្លេស"], ["labelKm", "Khmer open button", "ប៊ូតុងបើកជាខ្មែរ"]].map(([key, en, km]) =>
        <label key={key}>{copy(en, km)}<input maxLength={240} value={opening[key] || ""}
          placeholder={gate && key === "titleKm" ? "សិរីសួស្ដី" : undefined} onChange={event => set(key, event.target.value || undefined)} /></label>)}
      {gate && <p>{copy("The invitation displays the event name below the greeting.", "ធៀបអញ្ជើញបង្ហាញឈ្មោះកម្មវិធីក្រោមពាក្យស្វាគមន៍។")}</p>}
      <label>{copy("Opening duration (ms)", "រយៈពេលបើក (ms)")}<input type="number" min={0} max={botanical ? 30000 : opening.style === "matcha-silk" ? 15000 : 8000} step={50}
        value={opening.duration ?? (botanical ? 4300 : opening.style === "matcha-silk" ? 10500 : olive ? 6500 : palace ? 8000 : gate ? 1100 : 900)} onChange={event => event.target.validity.valid && event.target.value && set("duration", event.target.valueAsNumber)} /></label>
      {!olive && <><label>{copy("Start delay (ms)", "ពន្យារពេលចាប់ផ្តើម (ms)")}<input type="number" min={0} max={4000} step={50}
        value={opening.delay ?? ""} onChange={event => {
          if (!event.target.value) set("delay", undefined);
          else if (event.target.validity.valid) set("delay", event.target.valueAsNumber);
        }} /></label>
      <label>{copy("Easing curve", "ខ្សែកោងល្បឿន")}
        <select value={opening.easing || "ease-out"} onChange={event => set("easing", event.target.value)}>
          {easings.map(item => <option key={item} value={item}>{optionLabel(item, copy)}</option>)}
        </select>
      </label>
      <label>{copy("Reduced motion", "កាត់បន្ថយចលនា")}
        <select value={opening.reducedMotionFallback || "instant"} onChange={event => set("reducedMotionFallback", event.target.value)}>
          <option value="instant">{copy("Instant reveal", "បង្ហាញភ្លាមៗ")}</option>
          <option value="fade">{copy("Soft crossfade", "ប្តូរដោយរលូន")}</option>
        </select>
      </label></>}
      <Property name="audioUrl" rule="audio" value={opening.audioUrl} change={value => set("audioUrl", value)} copy={copy}
        options={{ audio: assets.filter(asset => asset.kind === "audio") }} />
      {opening.audioUrl && (
        <label className="cs-check"><input type="checkbox" checked={opening.audioOnOpen !== false}
          onChange={event => set("audioOnOpen", event.target.checked)} />
          {copy("Start audio only when guest taps Open", "ចាក់ភ្លេងពេលភ្ញៀវចុចបើកប៉ុណ្ណោះ")}
        </label>
      )}
      {palace ? <fieldset className="cs-property-fields">
        <legend>{copy("Palace preview timeline", "បន្ទាត់ពេលវេលាវិមាន")}</legend>
        <label>{copy("Opening position", "ទីតាំងចលនាបើក")} <output>{((seek ?? 0) / 1000).toFixed(2)} s</output>
          <input type="range" min={0} max={opening.duration || 8000} step={50} value={seek ?? 0}
            onChange={event => scrub(event.target.valueAsNumber)} /></label>
        <div className="cs-property-fields">
          {[["Cover", "គម្រប", 0], ["Doors", "ទ្វារ", .31], ["Names", "ឈ្មោះ", .60], ["Return", "ត្រឡប់", .91]].map(([en, km, fraction]) =>
            <button type="button" key={en} onClick={() => scrub(Math.round((opening.duration || 8000) * fraction))}>{copy(en, km)}</button>)}
        </div>
        <button type="button" onClick={editStage}>{copy("Edit palace layers and timing", "កែស្រទាប់ និងពេលវេលាវិមាន")}</button>
      </fieldset> : <Property name="opening" rule="image" value={opening[artworkKey]} change={value => set(artworkKey, value)} copy={copy}
        options={{ image: assets.filter(asset => asset.kind === "image") }} />}
      {olive && <Property name="gateArtwork" rule="image" value={opening.gateArtwork} change={value => set("gateArtwork", value)} copy={copy}
        options={{ image: assets.filter(asset => asset.kind === "image") }} />}
      <div className="cs-mini-actions">
        <button type="button" onClick={preview}><Play size={15} aria-hidden="true" />{copy("Replay transition", "ចាក់ចលនាឡើងវិញ")}</button>
        <button type="button" className="cs-primary" onClick={startJourney}><BookOpen size={15} aria-hidden="true" />{copy("Full Journey", "ដំណើរពេញ")}</button>
      </div>
    </>}
  </div>;
}

function StudioPaneDivider({ side, workspace, label, controls, copy }) {
  const initial = side === "library" ? 236 : 268;
  const minimum = side === "library" ? 184 : 216;
  const maximum = 380;
  const direction = side === "library" ? 1 : -1;
  const storageKey = `koupreng.studio.pane.${side}`;
  const [width, setWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      return Number.isFinite(saved) && saved >= minimum && saved <= maximum ? saved : initial;
    } catch {
      return initial;
    }
  });
  const drag = useRef(null);
  useEffect(() => {
    workspace.current?.style.setProperty(`--cs-${side}-width`, `${width}px`);
  }, [side, width, workspace]);
  const resize = (next) => {
    const value = Math.max(minimum, Math.min(maximum, next));
    workspace.current?.style.setProperty(`--cs-${side}-width`, `${value}px`);
    setWidth(value);
    try {
      localStorage.setItem(storageKey, String(value));
    } catch {
      /* ignore storage limit */
    }
  };
  const onKeyboard = (event) => {
    const arrows = { ArrowLeft: -1, ArrowRight: 1 };
    if (event.key === "Home") resize(minimum);
    else if (event.key === "End") resize(maximum);
    else if (arrows[event.key]) resize(width + arrows[event.key] * direction * (event.shiftKey ? 32 : 8));
    else return;
    event.preventDefault();
  };
  const release = () => {
    drag.current = null;
    workspace.current?.removeAttribute("data-resizing");
  };
  return <div className="cs-pane-rail">
    <div
      className="cs-pane-divider"
      data-side={side}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-controls={controls}
      aria-orientation="vertical"
      aria-valuemin={minimum}
      aria-valuemax={maximum}
      aria-valuenow={width}
      onKeyDown={onKeyboard}
      onDoubleClick={() => resize(initial)}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus();
        drag.current = { origin: event.clientX, width };
        workspace.current?.setAttribute("data-resizing", "");
      }}
      onPointerMove={event => {
        if (drag.current) resize(drag.current.width + (event.clientX - drag.current.origin) * direction);
      }}
      onPointerUp={event => {
        if (drag.current) resize(drag.current.width + (event.clientX - drag.current.origin) * direction);
        release();
      }}
      onLostPointerCapture={release}
    />
    <div className="cs-pane-adjustments" role="group" aria-label={label}>
      <button type="button" aria-controls={controls} aria-label={copy("Narrow panel", "បង្រួមផ្ទាំង")}
        onClick={() => resize(width - 24)} disabled={width === minimum}><Minus size={14} aria-hidden="true" /></button>
      <button type="button" aria-controls={controls} aria-label={copy("Widen panel", "ពង្រីកផ្ទាំង")}
        onClick={() => resize(width + 24)} disabled={width === maximum}><Plus size={14} aria-hidden="true" /></button>
    </div>
  </div>;
}

function Timeline({ rows, document, definitions, copy, select, selected, play, stop, playing, onScrubOpening, openingSeek }) {
  const [clock, setClock] = useState(Date.now);
  const openingDuration = document.opening?.enabled ? (document.opening?.duration ?? 1100) : 0;
  const tracks = rows.filter(({ node }) => node.motion);
  const openingEnd = openingDuration ? (document.opening?.delay || 0) + openingDuration : 0;
  const span = Math.max(2000, openingEnd, ...tracks.map(({ node }) => (node.motion.delay || 0) + (node.motion.duration ?? 600)));
  const currentScrub = Math.min(span, playing ? Math.max(0, clock - playing) : (openingSeek ?? 0));
  const canScrub = openingDuration > 0;
  const jumpToOpeningTrack = (event) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    onScrubOpening(Math.min(span, Math.max(0, (event.clientX - left) * span / width)));
  };
  useEffect(() => {
    if (!playing) return undefined;
    let rafId = 0;
    const step = () => {
      setClock(Date.now());
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);
  const seconds = value => `${(value / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} s`;
  return <section className="cs-timeline" aria-label={copy("Motion timeline", "បន្ទាត់ពេលចលនា")}>
    <div className="cs-timeline-bar">
      <div className="cs-scrub-bar">
        {playing > 0 ? (
          <>
            <button type="button" disabled={!canScrub} onClick={() => onScrubOpening(Math.min(Date.now() - playing, span))}><Pause size={12} aria-hidden="true" />{copy("Pause", "ផ្អាក")}</button>
            <button type="button" onClick={stop}><Square size={12} aria-hidden="true" />{copy("Stop", "បញ្ឈប់")}</button>
          </>
        ) : (
          <button type="button" disabled={!tracks.length && !openingDuration} onClick={() => play(span)}><Play size={14} aria-hidden="true" />{copy("Replay motion", "ចាក់ចលនាម្តងទៀត")}</button>
        )}
        <button
          type="button"
          disabled={!canScrub || currentScrub <= 0}
          aria-label={copy("Step back 100ms", "ថយក្រោយ 100ms")}
          title={copy("Step back 100ms", "ថយក្រោយ 100ms")}
          onClick={() => onScrubOpening(Math.max(0, currentScrub - 100))}
        >
          -0.1s
        </button>
        <button
          type="button"
          disabled={!canScrub || currentScrub >= span}
          aria-label={copy("Step forward 100ms", "ទៅមុខ 100ms")}
          title={copy("Step forward 100ms", "ទៅមុខ 100ms")}
          onClick={() => onScrubOpening(Math.min(span, currentScrub + 100))}
        >
          +0.1s
        </button>
        <span className="cs-time-readout">{seconds(currentScrub)} / {seconds(span)}</span>
      </div>
      <div className="cs-timeline-trackhead">
        <input
          type="range"
          min={0}
          max={span}
          step={50}
          disabled={!canScrub}
          value={currentScrub}
          aria-valuetext={seconds(currentScrub)}
          aria-label={copy("Timeline scrub position", "ទីតាំងរំកិលបន្ទាត់ពេល")}
          className="cs-scrub-slider"
          onChange={event => {
            onScrubOpening(Number(event.target.value));
          }}
        />
        <div className="cs-track-ruler" aria-hidden="true">{[0, .25, .5, .75, 1].map(fraction => <span key={fraction}>{seconds(span * fraction)}</span>)}</div>
      </div>
    </div>
    <div className="cs-track-list">
      {playing > 0 && (tracks.length > 0 || openingDuration > 0) && <div className="cs-playhead-area" aria-hidden="true"><div key={playing} className="cs-playhead" style={{ animationDuration: `${span}ms` }} /></div>}
      {!playing && currentScrub > 0 && <div className="cs-playhead-area" aria-hidden="true">
        <div className="cs-playhead cs-playhead--paused" style={{ insetInlineStart: `${Math.min(100, currentScrub / span * 100)}%` }} />
      </div>}
      {openingDuration > 0 && (
        <div className="cs-track cs-track--opening">
          <span className="cs-track-label">
            <strong>{copy("02 Opening Transition", "០២ ចលនាបើក")}</strong>
            <small>{optionLabel(document.opening?.style || "envelope", copy)} · {seconds(document.opening?.delay ?? 0)} + {seconds(openingDuration)}</small>
          </span>
          <button type="button" tabIndex={-1} className="cs-track-duration cs-opening-scrub"
            aria-label={copy("Seek on opening track", "រំកិលពេលចលនាបើក")} onClick={jumpToOpeningTrack}>
            <i style={{ marginInlineStart: `${(document.opening?.delay ?? 0) / span * 100}%`, width: `${openingDuration / span * 100}%` }} />
          </button>
        </div>
      )}
      {!tracks.length && !canScrub && <p className="cs-muted">{copy("No motion tracks", "គ្មានខ្សែចលនា")}</p>}
      {tracks.map(({ node }) => {
        const offset = node.motion.delay || 0;
        const duration = node.motion.duration ?? 600;
        const activeAtScrub = currentScrub >= offset && currentScrub <= offset + duration;
        return <button key={node.id} type="button" className="cs-track" aria-pressed={selected === node.id}
          style={activeAtScrub && !playing ? { borderColor: "var(--cs-brass)" } : undefined}
          onClick={() => select(node.id)}>
          <span className="cs-track-label"><strong>{copy(definitions[node.type].label.en, definitions[node.type].label.km)}</strong>
            <small>{resolveNodeStage(node) === "cover" ? copy("01 Cover", "០១ គម្រប") : copy("03 Content", "០៣ ខ្លឹមសារ")} · {optionLabel(node.motion.preset, copy)} · {seconds(offset)} + {seconds(duration)}</small></span>
          <span className="cs-track-duration" aria-hidden="true"><i style={{ marginInlineStart: `${offset / span * 100}%`,
            width: `${duration / span * 100}%` }} /></span>
        </button>;
      })}
    </div>
  </section>;
}

function Versions({ id, active, busy, dirty, run, copy, close }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  useEffect(() => {
    let open = true;
    studioApi.versions(id).then(result => { if (open) setRows(result); })
      .catch(() => { if (open) setError(copy("Could not load version history.", "មិនអាចផ្ទុកប្រវត្តិកំណែ។")); });
    return () => { open = false; };
  }, [id, copy]);
  const executePending = async () => {
    if (!pendingAction) return;
    const { action, versionId } = pendingAction;
    setPendingAction(null);
    await run(action, versionId);
    close();
  };
  return (
    <AdminModal
      open
      onClose={close}
      title={copy("Version history", "ប្រវត្តិកំណែ")}
      icon={Clock3}
      size="standard"
      busy={busy}
      footer={
        <ActionButton variant="ghost" onClick={close} disabled={busy}>
          {copy("Close", "បិទ")}
        </ActionButton>
      }
    >
      <div className="space-y-3 text-xs">
        {error && <p role="alert" className="text-[var(--ui-theme-danger)] font-semibold">{error}</p>}
        {pendingAction && (
          <div className="rounded-[var(--ka-radius-md)] border border-[var(--ka-border-strong)] bg-[var(--ka-surface-2)] p-3 flex flex-wrap items-center justify-between gap-3" role="alert">
            <span className="font-semibold text-[var(--ka-text)]">
              {pendingAction.action === "rollback"
                ? copy("Make this version active for new invitations?", "ធ្វើឱ្យកំណែនេះសកម្មសម្រាប់ធៀបអញ្ជើញថ្មី?")
                : copy("Replace the current draft with this version?", "ជំនួសសេចក្តីព្រាងដោយកំណែនេះ?")}
            </span>
            <div className="flex items-center gap-2">
              <ActionButton variant="ghost" size="sm" onClick={() => setPendingAction(null)}>{copy("Cancel", "បោះបង់")}</ActionButton>
              <ActionButton variant="primary" size="sm" disabled={busy} onClick={executePending}>{copy("Confirm", "បញ្ជាក់")}</ActionButton>
            </div>
          </div>
        )}
        {!rows && !error && <p role="status" className="text-[var(--ka-text-muted)]">{copy("Loading versions…", "កំពុងផ្ទុកកំណែ…")}</p>}
        {rows?.length === 0 && <p className="text-[var(--ka-text-muted)]">{copy("No published versions.", "គ្មានកំណែដែលបានផ្សាយ។")}</p>}
        {rows?.map(version => (
          <div className="rounded-[var(--ka-radius-md)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-2)] p-3 flex flex-wrap items-center justify-between gap-3" key={version.id}>
            <div>
              <strong className="text-sm text-[var(--ka-text)] block">{copy("Version", "កំណែ")} {version.number} · {version.name}</strong>
              <small className="text-[11px] text-[var(--ka-text-muted)] tabular-nums">{new Date(version.publishedAt).toLocaleString()}</small>
            </div>
            <div className="flex items-center gap-2">
              <ActionButton variant="ghost" size="sm" disabled={busy || dirty} onClick={() => setPendingAction({ action: "restore", versionId: version.id })}>
                {copy("Restore as draft", "ស្តារជាសេចក្តីព្រាង")}
              </ActionButton>
              <ActionButton variant={active === version.id ? "ghost" : "primary"} size="sm" disabled={busy || active === version.id} onClick={() => setPendingAction({ action: "rollback", versionId: version.id })}>
                {active === version.id ? copy("Active", "សកម្ម") : copy("Make active", "ធ្វើឱ្យសកម្ម")}
              </ActionButton>
            </div>
          </div>
        ))}
        {dirty && <p className="text-[var(--ka-text-muted)]">{copy("Save current edits before restoring a version.", "រក្សាទុកការកែសម្រួលមុនពេលស្តារ។")}</p>}
      </div>
    </AdminModal>
  );
}

function CreativeWorkspace({ initial, contract, assets, presets, refreshAssets, refreshPresets, copy }) {
  const navigate = useNavigate();
  const draft = useCreativeDraft(initial, true);
  const doc = draft.history.current.document;
  const template = draft.server.template;
  const nativeSections = contract.nativeRenderers?.[doc.nativeRenderer];
  const availablePanels = nativeSections ? PANELS.filter(([key]) => ["layers", "settings"].includes(key)) : PANELS;
  const flat = walkNodes(doc.components);
  const definitions = Object.fromEntries(contract.types.map(type => [type.id, type]));
  const [panel, setPanel] = useState(nativeSections ? "layers" : "components");
  const [activeStage, setActiveStage] = useState(() => doc.experience?.activeStage || "cover");
  const [viewMode, setViewMode] = useState("focus"); // "focus" | "overview" | "journey"
  const [stageFilter, setStageFilter] = useState(false);
  const [selection, select] = useState(null);
  const selected = flat.find(item => item.node.id === selection);
  const selectedType = selected && definitions[selected.node.type];
  const insertableAssets = assets.filter(asset => asset.demoOnly !== true);
  const [editing, setEditing] = useState(true);
  const [device, setDevice] = useState("mobile");
  const [zoom, setZoom] = useState("fit");
  const [locale, setLocale] = useState(nativeSections ? "KH" : "EN");
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("koupreng.creative.theme");
    return saved
      ? saved === "dark"
      : window.document.documentElement.classList.contains("dark") ||
          window.document.documentElement.dataset.colorMode === "dark";
  });
  const [versions, setVersions] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmDeleteNode, setConfirmDeleteNode] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [timeline, setTimeline] = useState(false);
  const [replay, setReplay] = useState(0);
  const [openingPreview, setOpeningPreview] = useState(0);
  const [palaceSeek, setPalaceSeek] = useState(null);
  const [openingSeek, setOpeningSeek] = useState(null);
  const [playing, setPlaying] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(() => {
    try {
      return localStorage.getItem("koupreng.studio.inspectorCollapsed") === "true";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("koupreng.studio.inspectorCollapsed", String(inspectorCollapsed));
    } catch {
      /* ignore */
    }
  }, [inspectorCollapsed]);
  const [duplicating, setDuplicating] = useState(false);
  const [lifecycleAction, setLifecycleAction] = useState(null);
  const [changingLifecycle, setChangingLifecycle] = useState(false);
  const [compactView, setCompactView] = useState("canvas");
  const workspace = useRef(null);
  const clipboard = useRef(null);
  const playback = useRef(null);
  const status = draft.status;
  const dirty = draft.dirty;
  const archiving = lifecycleAction === "archive";
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, {
    coordinateGetter: (event, args) => {
      const direction = { ArrowUp: -1, ArrowDown: 1 }[event.code];
      if (!direction || !args.currentCoordinates) return undefined;
      return { x: args.currentCoordinates.x, y: args.currentCoordinates.y + direction * 38 };
    },
  }));

  useEffect(() => () => clearTimeout(playback.current), []);
  const update = transform => draft.change(current => {
    const transformed = transform(current.document);
    if (!transformed || transformed === current.document) return current;
    return { ...current, document: nativeSections ? transformed : withExperienceStage(transformed, activeStage) };
  });
  const selectCanvas = useCallback(id => { select(id); setCompactView("inspector"); }, [select, setCompactView]);
  const selectStage = stage => {
    if (stage !== activeStage) stopPlayback();
    setActiveStage(stage);
    setViewMode("focus");
    setEditing(true);
    setOpeningSeek(null);
    setPalaceSeek(null);
    if (stage === "opening" && !nativeSections) {
      setPanel("motion");
      setTimeline(true);
    } else if (panel === "motion" && stage !== "opening") {
      setPanel("layers");
    }
    setCompactView("canvas");
  };
  const startFullJourney = () => {
    stopPlayback();
    setOpeningSeek(null);
    setPalaceSeek(null);
    setEditing(false);
    setViewMode("journey");
    setOpeningPreview(value => value + 1);
    setCompactView("canvas");
  };
  const patch = (id, transform) => update(current => ({ ...current, components: replaceNode(current.components, id, transform) }));
  const updateTree = next => {
    if (!validTree(next, contract.limits)) {
      setFeedback(copy("This layout exceeds the component or nesting limit.", "ប្លង់នេះលើសចំនួនធាតុ ឬជម្រៅដែលអនុញ្ញាត។"));
      return false;
    }
    setFeedback("");
    update(current => ({ ...current, components: next }));
    return true;
  };
  const insert = (node, parent = null, index) => {
    const stagedNode = !node.stage && activeStage === "cover" && !parent
      ? { ...node, stage: "cover" }
      : !node.stage && activeStage === "content" && !parent
      ? { ...node, stage: "content" }
      : node;
    const inserted = updateTree(insertNode(doc.components, stagedNode, parent, index));
    if (inserted) select(stagedNode.id);
    return inserted;
  };
  const place = (id, parent, index) => updateTree(moveNode(doc.components, id, parent, index));
  const play = span => {
    const started = Date.now();
    clearTimeout(playback.current);
    setOpeningSeek(null);
    setPalaceSeek(null);
    if (activeStage === "opening") setOpeningPreview(value => value + 1);
    setReplay(started);
    setPlaying(started);
    setViewMode("focus");
    setEditing(true);
    playback.current = setTimeout(() => setPlaying(0), span);
  };
  const stopPlayback = () => {
    clearTimeout(playback.current);
    setPlaying(0);
    setReplay(0);
    setOpeningSeek(null);
  };
  const previewOpening = () => {
    stopPlayback();
    setPalaceSeek(null);
    setActiveStage("opening");
    setViewMode("focus");
    setEditing(true);
    setReplay(Date.now());
    setOpeningPreview(value => value + 1);
    setCompactView("canvas");
  };
  const toggleTheme = () => {
    localStorage.setItem("koupreng.creative.theme", dark ? "light" : "dark");
    setDark(!dark);
  };
  const statusLabel = {
    saved: dirty ? copy("Unsaved edits", "មិនទាន់រក្សាទុក") : copy("Draft saved", "បានរក្សាទុក"),
    saving: copy("Saving…", "កំពុងរក្សាទុក…"), working: copy("Working…", "កំពុងដំណើរការ…"),
    error: copy("Action failed", "សកម្មភាពបរាជ័យ"), conflict: copy("Save conflict", "ជម្លោះរក្សាទុក"),
    valid: copy("Ready to publish", "រួចរាល់សម្រាប់ផ្សាយ"), published: copy("Published", "បានផ្សាយ"), rolledBack: copy("Version activated", "បានធ្វើឱ្យកំណែសកម្ម"),
  }[status.phase];
  const openPanel = tab => { setPanel(tab); setCompactView("library"); if (tab === "motion") setTimeline(true); };
  const add = type => {
    const container = selected?.node.type === "GROUP" || selected?.node.type === "PALACE_STAGE" && ["PALACE_LAYER", "PALACE_MONOGRAM"].includes(type);
    return insert(makeNode(type), container ? selected.node.id : selected?.parent, container || !selected ? undefined : selected.index + 1);
  };
  const addSection = (index) => {
    setActiveStage("content");
    setViewMode("focus");
    setPanel("layers");
    const section = { ...makeNode("GROUP"), stage: "content", children: [makeNode("HEADING", { text: "New Section", textKm: "ផ្នែកថ្មី" })] };
    return insert(section, selected?.parent ?? null, index);
  };
  const isLockedClosing = node => node?.type === "CLOSING";
  const requestRemoveSelected = () => {
    if (!selected) return;
    if (isLockedClosing(selected.node)) {
      setFeedback(copy("The Final Closing section is required and cannot be deleted.", "ផ្នែកបញ្ចប់ជាផ្នែកចាំបាច់ មិនអាចលុបបានទេ។"));
      return;
    }
    const isStructuralSection = selected.node.type === "GROUP" || ["SCHEDULE", "GALLERY", "RSVP", "MAP", "BANK_QR", "HERO_COVER", "ORNATE_COVER", "PALACE_STAGE"].includes(selected.node.type);
    if (isStructuralSection) {
      setConfirmDeleteNode(selected.node);
    } else {
      patch(selected.node.id, () => null);
      select(null);
    }
  };
  const actions = selected ? {
    up: selected.index > 0 ? () => place(selected.node.id, selected.parent, selected.index - 1) : null,
    down: selected.index < (selected.parent ? flat.find(item => item.node.id === selected.parent)?.node.children.length : doc.components.length) - 1
      ? () => place(selected.node.id, selected.parent, selected.index + 2) : null,
    duplicate: () => insert(duplicateNode(selected.node), selected.parent, selected.index + 1),
    group: () => {
      const group = { ...makeNode("GROUP"), children: [selected.node] };
      if (updateTree(replaceNode(doc.components, selected.node.id, () => group))) select(group.id);
    },
    ungroup: selectedType.children ? () => {
      const removed = replaceNode(doc.components, selected.node.id, () => null);
      const next = selected.node.children.reduce((nodes, node, index) => insertNode(nodes, node, selected.parent, selected.index + index), removed);
      if (updateTree(next)) select(selected.node.children[0]?.id ?? null);
    } : null,
    insertAbove: () => addSection(selected.index),
    insertBelow: () => addSection(selected.index + 1),
    remove: isLockedClosing(selected.node) ? null : requestRemoveSelected,
  } : {
    insertBelow: () => addSection(doc.components.length),
  };
  const shortcuts = event => {
    if (event.target.closest("input,textarea,select,[contenteditable],dialog")) return;
    if (event.key === "Escape" && !dragging) {
      if (showShortcuts) { setShowShortcuts(false); return; }
      select(null);
      return;
    }
    if ((event.key === "?" || (event.key === "/" && event.shiftKey)) && !(event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      setShowShortcuts(value => !value);
      return;
    }
    if ((event.key === "Delete" || event.key === "Backspace") && !(event.ctrlKey || event.metaKey) && !dragging && selected && !nativeSections) {
      event.preventDefault();
      requestRemoveSelected();
      return;
    }
    if (event.key === " " && activeStage === "opening" && !nativeSections && !(event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (playing > 0) stopPlayback(); else previewOpening();
      return;
    }
    if (!(event.ctrlKey || event.metaKey)) return;
    switch (event.key.toLowerCase()) {
      case "s": event.preventDefault(); if (draft.history.current.name.trim() && !draft.busy) void draft.run("save"); break;
      case "z": event.preventDefault(); if (event.shiftKey) draft.redo(); else draft.undo(); break;
      case "y": event.preventDefault(); draft.redo(); break;
      case "c": if (selected) clipboard.current = selected.node; break;
      case "v": if (clipboard.current) { event.preventDefault(); insert(duplicateNode(clipboard.current), selected?.parent); } break;
      default: break;
    }
  };
  const DeviceIcon = device === "desktop" ? Monitor : device === "tablet" ? Tablet : Smartphone;
  const railKeyDown = (event) => {
    const buttons = [...event.currentTarget.querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      buttons[(index + 1) % buttons.length]?.focus();
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      buttons[(index - 1 + buttons.length) % buttons.length]?.focus();
    }
  };
  const trackCount = flat.filter(item => item.node.motion).length;
  return <main className="cs-workspace cs-edit" data-dark={dark} onKeyDown={shortcuts}>
    <h1 className="sr-only">{draft.history.current.name || copy("Creative Studio", "ស្ទូឌីយោរចនា")}</h1>
    <header className="cs-toolbar">
      <div className="cs-title">
        <button type="button" className="cs-icon-btn" aria-label={copy("Back to templates", "ត្រឡប់ទៅគំរូ")} title={copy("Back to templates", "ត្រឡប់ទៅគំរូ")}
          onClick={() => { if (!dirty) navigate("/templates"); else setConfirmLeave(true); }}><ArrowLeft size={17} /></button>
        <div className="cs-title-stack">
          <label className="cs-title-label">
            <span>{copy("Template name", "ឈ្មោះគំរូ")}</span>
            <input value={draft.history.current.name} maxLength={255}
              onChange={event => { const name = event.target.value; draft.change(current => ({ ...current, name })); }} />
          </label>
          <div className="cs-state" data-phase={status.phase} data-dirty={dirty || undefined}>
            <span className="cs-state-badge" data-live={template.status === "ACTIVE" || undefined}>
              {template.status === "ACTIVE" ? copy("Live", "កំពុងផ្សាយ") : template.status === "INACTIVE" ? copy("Archived", "បានបិទ") : copy("Draft", "សេចក្តីព្រាង")}
              {template.activeVersionNumber != null ? ` v${template.activeVersionNumber}` : ""}
            </span>
            <span className="cs-state-sep" aria-hidden="true">·</span>
            <span className="cs-state-dot" aria-hidden="true" />
            <span role="status">{statusLabel}</span>
          </div>
        </div>
      </div>
      <div className="cs-view-tools">
        <div className="cs-tool-cluster">
          <button type="button" className="cs-icon-btn" aria-label={copy("Undo", "មិនធ្វើវិញ")} title={copy("Undo (Ctrl+Z)", "មិនធ្វើវិញ (Ctrl+Z)")} onClick={draft.undo} disabled={!draft.history.past.length}><Undo2 size={16} /></button>
          <button type="button" className="cs-icon-btn" aria-label={copy("Redo", "ធ្វើវិញ")} title={copy("Redo (Ctrl+Y)", "ធ្វើវិញ (Ctrl+Y)")} onClick={draft.redo} disabled={!draft.history.future.length}><Redo2 size={16} /></button>
        </div>
        <div className="cs-tool-cluster">
          <label className="cs-select-compact">
            <span>{copy("Device", "ឧបករណ៍")}</span>
            <DeviceIcon size={14} aria-hidden="true" />
            <select value={device} onChange={event => setDevice(event.target.value)}>
              {Object.keys(DEVICE_SIZES).map(key => <option key={key} value={key}>{optionLabel(key, copy)}</option>)}
            </select>
          </label>
          <label className="cs-select-compact">
            <span>{copy("Zoom", "ពង្រីក")}</span>
            <select value={zoom} onChange={event => setZoom(event.target.value)}>
              <option value="fit">{copy("Fit", "សមទំហំ")}</option>{[25, 50, 75, 100, 125, 150].map(value => <option key={value} value={value}>{value}%</option>)}
              {zoom !== "fit" && ![25, 50, 75, 100, 125, 150].includes(Number(zoom)) && <option value={zoom}>{zoom}%</option>}
            </select>
          </label>
          <label className="cs-select-compact">
            <span>{copy("Preview language", "ភាសាមើលគំរូ")}</span>
            <Globe size={14} aria-hidden="true" />
            <select value={locale} onChange={event => setLocale(event.target.value)}>
              <option value="EN">English</option><option value="KH">ខ្មែរ</option>
              <option value="BOTH">{copy("Khmer and English", "ខ្មែរ និងអង់គ្លេស")}</option>
            </select>
          </label>
        </div>
        <button type="button" className="cs-icon-btn" aria-label={copy("Toggle workspace theme", "ប្ដូរពណ៌ផ្ទៃការងារ")} title={copy("Toggle workspace theme", "ប្ដូរពណ៌ផ្ទៃការងារ")} aria-pressed={dark} onClick={toggleTheme}>
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
      <div className="cs-publish-tools">
        <button type="button" className="cs-validate" aria-label={copy("Validate", "ផ្ទៀងផ្ទាត់")}
          title={copy("Validate", "ផ្ទៀងផ្ទាត់")} disabled={draft.busy || !draft.history.current.name.trim()} onClick={() => draft.run("validate")}>
          <Check size={15} aria-hidden="true" /><span>{copy("Validate", "ផ្ទៀងផ្ទាត់")}</span>
        </button>
        <button
          type="button"
          className="cs-icon-btn"
          aria-label={copy("Duplicate template", "ចម្លងគំរូ")}
          title={copy("Duplicate template", "ចម្លងគំរូ")}
          disabled={duplicating || draft.busy}
          onClick={async () => {
            setDuplicating(true);
            try {
              if (dirty && !await draft.run("save")) return;
              const copyDraft = await studioApi.duplicate(template.id, { name: `${draft.history.current.name || template.name} (${copy("Copy", "ច្បាប់ចម្លង")})` });
              if (copyDraft?.template?.id) navigate(`/templates/${copyDraft.template.id}`);
            } catch {
              setFeedback(copy("Could not duplicate template.", "មិនអាចចម្លងគំរូបានទេ។"));
            } finally {
              setDuplicating(false);
            }
          }}
        >
          <Copy size={15} />
        </button>
        <button type="button" className="cs-icon-btn" aria-label={copy("Version history", "ប្រវត្តិកំណែ")} title={copy("Version history", "ប្រវត្តិកំណែ")} onClick={() => setVersions(true)}><Clock3 size={16} /></button>
        <button type="button" className="cs-icon-btn" aria-label={copy("Keyboard shortcuts", "ផ្លូវកាត់ក្តារចុច")} title={copy("Keyboard shortcuts (?)", "ផ្លូវកាត់ក្តារចុច (?)")} onClick={() => setShowShortcuts(true)}><Keyboard size={16} /></button>
        <button type="button" className="cs-icon-btn cs-toggle-inspector" aria-label={inspectorCollapsed ? copy("Show inspector", "បង្ហាញផ្ទាំងលក្ខណៈ") : copy("Hide inspector", "លាក់ផ្ទាំងលក្ខណៈ")} title={inspectorCollapsed ? copy("Show inspector", "បង្ហាញផ្ទាំងលក្ខណៈ") : copy("Hide inspector", "លាក់ផ្ទាំងលក្ខណៈ")} onClick={() => setInspectorCollapsed(v => !v)}>
          {inspectorCollapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}
        </button>
        <button type="button" disabled={draft.busy || !draft.history.current.name.trim()} onClick={() => draft.run("save")}>{copy("Save draft", "រក្សាទុកព្រាង")}</button>
        <button className="cs-primary" type="button" disabled={draft.busy || !draft.history.current.name.trim()} onClick={() => setConfirmPublish(true)}>
          {copy("Publish", "ផ្សាយ")}
        </button>
      </div>
    </header>
    {(feedback || status.error || status.warnings?.length > 0) && <div className={status.error ? "cs-banner cs-error" : "cs-banner"} role={status.error ? "alert" : "status"}>
      <span>{feedback || (status.error ? status.phase === "conflict" ? copy("A newer draft exists. Reload the page before saving.", "មានសេចក្តីព្រាងថ្មីជាងនេះ។ ផ្ទុកទំព័រឡើងវិញមុនរក្សាទុក។")
        : copy(status.error, "សកម្មភាពបរាជ័យ។ ពិនិត្យធាតុ រួចសាកម្តងទៀត។") : copy("This template uses the default catalog thumbnail.", "គំរូនេះប្រើរូបតំណាងដើម។"))}
        {status.path && <code>{status.path}</code>}</span>
      {status.phase === "conflict" && <button type="button" onClick={() => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(draft.history.current, null, 2)], { type: "application/json" }));
        const link = window.document.createElement("a");
        link.href = url; link.download = `${template.code}-draft.json`; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}>{copy("Download local draft", "ទាញយកសេចក្តីព្រាង")}</button>}
    </div>}
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={() => setDragging(true)} onDragCancel={() => setDragging(false)}
      onDragEnd={({ active, over }) => {
        setDragging(false);
        if (!over) return;
        const { parent, index } = over.data.current;
        if (active.data.current.type) insert(makeNode(active.data.current.type), parent, index);
        else place(active.data.current.nodeId, parent, index);
      }}>
      <div className="cs-mobile-tabs" role="group" aria-label={copy("Workspace panes", "ផ្ទាំងការងារ")}>
        {[["library", "Library", "បណ្ណាល័យ"], ["canvas", "Canvas", "ផ្ទាំង"], ["inspector", "Inspector", "លក្ខណៈ"]].map(([key, en, km]) =>
          <button key={key} type="button" aria-pressed={compactView === key} onClick={() => { if (key === "inspector") setInspectorCollapsed(false); setCompactView(key); }}>{copy(en, km)}</button>)}
      </div>
      <div ref={workspace} className={`cs-body ${inspectorCollapsed ? "is-inspector-collapsed" : ""}`} data-pane={compactView}>
          <section className="cs-stage-navigator cs-canvas-stages" aria-label={copy("Invitation flow", "លំដាប់ដំណាក់កាលធៀបអញ្ជើញ")}>
            <div className="cs-stage-list" role="group" aria-label={copy("Invitation stages", "ដំណាក់កាលធៀបអញ្ជើញ")}>
              {[
                ["cover", "01", BookOpen, "Cover", "គម្រប"],
                ["opening", "02", Play, "Opening Animation", "ចលនាបើក"],
                ["content", "03", Layers, "Invitation Content", "ខ្លឹមសារធៀបអញ្ជើញ"],
              ].map(([id, num, Icon, en, km]) => (
                <button
                  key={id}
                  type="button"
                  className="cs-stage-btn"
                  aria-pressed={activeStage === id}
                  onClick={() => selectStage(id)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span className="cs-stage-num">{num}</span>
                  <span className="cs-stage-label">{copy(en, km)}</span>
                </button>
              ))}
            </div>
            {!nativeSections && (
              <button type="button" className="cs-stage-add-btn" aria-label={copy("Add section", "បន្ថែមផ្នែក")} onClick={() => addSection(doc.components.length)}>
                <Plus size={14} aria-hidden="true" />
                <span>{copy("Add section", "បន្ថែមផ្នែក")}</span>
              </button>
            )}
          </section>
        <div className="cs-library-pane" id="studio-library-pane">
        <nav className="cs-rail" aria-label={copy("Creative Studio panels", "ផ្នែកស្ទូឌីយោ")} onKeyDown={railKeyDown}>
          {availablePanels.map(([key, Icon, en, km]) => <button key={key} type="button" title={copy(en, km)} aria-label={copy(en, km)} aria-pressed={panel === key}
            onClick={() => openPanel(key)}><Icon size={18} aria-hidden="true" /><span>{copy(en, km)}</span></button>)}
        </nav>
        <aside className="cs-library" aria-label={copy("Design library", "បណ្ណាល័យរចនា")}>
          <header className="cs-library-header"><h2>{copy(...PANELS.find(item => item[0] === panel).slice(2))}</h2>
            {panel === "layers" && !nativeSections && <small>{flat.length} / {contract.limits.components}</small>}
          </header>
          {panel === "components" && <ComponentLibrary definitions={contract.types} add={add} copy={copy} />}
          {panel === "layers" && (nativeSections ? <div className="cs-property-fields">
            {nativeSections.map(key => <button type="button" key={key} aria-pressed={selection === key}
              onClick={() => { selectStage("content"); selectCanvas(key); }}>{copy(...nativeSectionLabel(key))}</button>)}
          </div> : <CreativeLayers nodes={doc.components} selected={selected?.node.id} select={select} definitions={definitions} copy={copy}
            dragging={dragging} actions={actions} stageFilter={stageFilter ? activeStage : null}
            onToggleStageFilter={val => setStageFilter(val)}
            onToggleHidden={id => patch(id, node => isLockedClosing(node) ? node : ({ ...node, style: changedField(node.style, "hidden", node.style?.hidden ? undefined : true) }))} />)}
          {panel === "presets" && <CreativePresets selected={selected?.node} presets={presets} refresh={refreshPresets} copy={copy} assets={assets} definitions={definitions}
            insert={node => insert(duplicateNode(node), selected?.parent)} />}
          {panel === "assets" && <CreativeAssets assets={insertableAssets} refresh={refreshAssets} copy={copy}
            insert={asset => insert(makeNode({ image: "CUSTOM_IMAGE", video: "VIDEO", audio: "AUDIO" }[asset.kind],
              { asset: asset.url, alt: asset.alt || asset.name }), selected?.parent)} />}
          {panel === "typography" && <CreativeFontStudioPanel document={doc} update={update} contract={contract} copy={copy} />}
          {panel === "theme" && <CreativeTheme document={doc} change={update} contract={contract} copy={copy} />}
          {panel === "motion" && <OpeningSettings document={doc} update={update} assets={insertableAssets} contract={contract} preview={previewOpening} copy={copy}
            seek={palaceSeek ?? openingSeek}
            startJourney={startFullJourney}
            scrub={value => { setViewMode("focus"); setEditing(true); setActiveStage("opening"); setPalaceSeek(value); setOpeningSeek(value); setCompactView("canvas"); }}
            editStage={() => {
              setPalaceSeek(null);
              const stage = flat.find(({ node }) => node.type === "PALACE_STAGE");
              if (stage) selectCanvas(stage.node.id);
            }} />}
          {panel === "settings" && <div className="cs-property-fields">
            <dl className="cs-template-info"><dt>{copy("Public code", "លេខកូដសាធារណៈ")}</dt><dd>{template.code}</dd>
              <dt>{copy("Access", "សិទ្ធិប្រើប្រាស់")}</dt><dd>{template.premium ? `${copy("Premium", "ប្រណីត")} · ${template.price} ${template.currency}` : copy("Free", "ឥតគិតថ្លៃ")}</dd>
              <dt>{copy("Catalog state", "ស្ថានភាពបញ្ជី")}</dt><dd>{template.status === "ACTIVE" ? (template.activeVersionNumber != null ? `Live · v${template.activeVersionNumber}` : copy("Live", "ដំណើរការ")) : copy("Draft / Archived", "ព្រាង / បានផ្អាក")}</dd>
              <dt>{copy("Homepage featured", "បង្ហាញលើទំព័រដើម")}</dt><dd>{template.featured ? copy("Featured", "កំពុងណែនាំ") : copy("Standard catalog", "បញ្ជីធម្មតា")}</dd></dl>
            {canUpgradeBotanicalDocument(doc) && <button type="button" onClick={() => update(upgradeBotanicalDocument)}>
              {copy("Apply Royal Botanical reference artwork", "អនុវត្តរូបភាពគំរូរុក្ខជាតិរាជវង្ស")}
            </button>}
            {nativeSections && <Property name="audioUrl" rule="audio" value={doc.opening?.audioUrl}
              change={value => update(current => {
                const nextOpening = changedField(current.opening || {}, "audioUrl", value);
                return Object.keys(nextOpening).length
                  ? { ...current, opening: nextOpening }
                  : changedField(current, "opening", undefined);
              })}
              copy={copy} options={{ audio: insertableAssets.filter(asset => asset.kind === "audio") }} />}
            {!nativeSections && <label className="cs-check"><input type="checkbox" checked={doc.navigation === true}
              onChange={event => { const value = event.target.checked; update(current => ({ ...current, navigation: value })); }} />
              {copy("Guest section navigation", "តំណផ្នែកសម្រាប់ភ្ញៀវ")}</label>}
            {!nativeSections && template.premium && <fieldset><legend>{copy("Host permissions", "សិទ្ធិម្ចាស់កម្មវិធី")}</legend>
              {contract.hostPermissions.map(key => <label className="cs-check" key={key}><input type="checkbox" checked={doc.host?.[key] === true}
                onChange={event => { const value = event.target.checked; update(current => ({ ...current, host: changedField(current.host, key, value) })); }} />
                {optionLabel(key, copy)}</label>)}</fieldset>}
            {template.status === "ACTIVE" && (!String(template.code || "").startsWith("creative-") || draft.server.activeVersionId != null) && (
              <a href={`${new URL(import.meta.env.VITE_USER_APP_URL || "http://localhost:5173").origin}/templates/${template.code}`}
                target="_blank" rel="noreferrer">{copy("Open catalog preview", "បើកមើលគំរូក្នុងបញ្ជី")}</a>
            )}
            {template.status === "ACTIVE" && <button type="button" disabled={draft.busy || changingLifecycle}
              onClick={() => setLifecycleAction("archive")}>{copy("Archive template", "ទុកគំរូក្នុងបណ្ណសារ")}</button>}
            {template.status === "DRAFT" && draft.server.activeVersionId == null && <button type="button" disabled={draft.busy || changingLifecycle}
              onClick={() => setLifecycleAction("delete")}>{copy("Delete draft template", "លុបសេចក្តីព្រាងគំរូ")}</button>}
          </div>}
        </aside>
        </div>
        <StudioPaneDivider side="library" workspace={workspace} controls="studio-library-pane"
          label={copy("Design library width", "ទទឹងបណ្ណាល័យរចនា")} copy={copy} />
        <div className="cs-canvas-stack">
        <div className="cs-tool-cluster cs-view-modes" role="group" aria-label={copy("Preview mode", "របៀបមើលគំរូ")}>
          <button type="button" className="cs-mode-btn" aria-pressed={viewMode === "focus" && editing} onClick={() => { setViewMode("focus"); setEditing(true); stopPlayback(); setCompactView("canvas"); }}>
            <span>{copy("Focus", "ផ្ទាំងកែ")}</span>
          </button>
          <button type="button" className="cs-mode-btn" aria-pressed={viewMode === "overview"} onClick={() => { setViewMode("overview"); stopPlayback(); setCompactView("canvas"); }}>
            <span>{copy("Overview", "ទិដ្ឋភាពទាំង ៣")}</span>
          </button>
          <button type="button" className="cs-mode-btn" aria-pressed={viewMode === "journey"} onClick={startFullJourney}>
            <Play size={13} aria-hidden="true" /><span>{copy("Journey", "ដំណើរពេញ")}</span>
          </button>
          <button type="button" className="cs-mode-btn" aria-pressed={viewMode === "focus" && !editing} onClick={() => { setViewMode("focus"); setEditing(value => !value); stopPlayback(); setCompactView("canvas"); }}>
            <Eye size={14} aria-hidden="true" /><span>{editing ? copy("Guest", "មើលជាភ្ញៀវ") : copy("Edit", "កែសម្រួល")}</span>
          </button>
        </div>
        <CreativeStudioCanvas
          document={doc}
          device={device}
          zoom={zoom}
          editing={editing}
          activeStage={activeStage}
          viewMode={viewMode}
          onSelectStage={selectStage}
          onStartJourney={startFullJourney}
          onReplayJourney={startFullJourney}
          onExitJourney={() => { setViewMode("focus"); setEditing(true); setOpeningSeek(null); }}
          definitions={definitions}
          nativeSections={nativeSections}
          templateCode={template.code}
          previewLocale={locale}
          selected={selection}
          palaceSeek={editing && (panel === "motion" || activeStage === "opening") ? (palaceSeek ?? openingSeek) : null}
          openingSeek={editing && activeStage === "opening" ? openingSeek : null}
          previewKey={`${editing}:${locale}:${openingPreview}`}
          select={selectCanvas}
          replay={replay}
          showComponents={() => openPanel("components")}
          dragging={dragging}
          copy={copy}
          changeZoom={setZoom}
          clearSelection={() => select(null)}
        />
    {editing && viewMode === "focus" && !nativeSections && selected && (
      <div className="cs-selection-bar" role="toolbar" aria-label={copy("Selection quick actions", "សកម្មភាពរហ័សលើធាតុ")}>
        <span className="cs-selection-bar-name">
          {selected.node.props?.text || selected.node.props?.textKm || (selectedType ? copy(selectedType.label.en, selectedType.label.km) : selected.node.type)}
        </span>
        {contract.styles?.align && (
          <div className="cs-selection-group" role="group" aria-label={copy("Align", "តម្រឹម")}>
            {[["left", AlignLeft, "Align left", "តម្រឹមឆ្វេង"], ["center", AlignCenter, "Align center", "តម្រឹមកណ្តាល"], ["right", AlignRight, "Align right", "តម្រឹមស្តាំ"]].map(([alignValue, AlignIcon, en, km]) => (
              <button
                key={alignValue}
                type="button"
                aria-label={copy(en, km)}
                title={copy(en, km)}
                aria-pressed={selected.node.style?.align === alignValue}
                onClick={() => patch(selected.node.id, current => ({ ...current, style: changedField(current.style, "align", current.style?.align === alignValue ? undefined : alignValue) }))}
              >
                <AlignIcon size={14} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        <div className="cs-selection-group">
          <button type="button" aria-label={copy("Move up", "រំកិលឡើង")} title={copy("Move up", "រំកិលឡើង")} disabled={!actions.up} onClick={actions.up}><ArrowUp size={14} aria-hidden="true" /></button>
          <button type="button" aria-label={copy("Move down", "រំកិលចុះ")} title={copy("Move down", "រំកិលចុះ")} disabled={!actions.down} onClick={actions.down}><ArrowDown size={14} aria-hidden="true" /></button>
          <button type="button" aria-label={copy("Duplicate", "ចម្លង")} title={copy("Duplicate", "ចម្លង")} onClick={actions.duplicate}><Copy size={14} aria-hidden="true" /></button>
          <button type="button" className="cs-selection-danger" aria-label={copy("Delete", "លុប")} title={isLockedClosing(selected.node) ? copy("Final Closing section cannot be deleted", "ផ្នែកបញ្ចប់មិនអាចលុបបាន") : copy("Delete (Del)", "លុប (Del)")} disabled={!actions.remove} onClick={actions.remove}><Trash2 size={14} aria-hidden="true" /></button>
          <button type="button" aria-label={copy("Deselect", "ដកការជ្រើស")} title={copy("Deselect (Esc)", "ដកការជ្រើស (Esc)")} onClick={() => select(null)}><X size={14} aria-hidden="true" /></button>
        </div>
      </div>
    )}
        </div>
        {!inspectorCollapsed && <>
          <StudioPaneDivider side="inspector" workspace={workspace} controls="studio-inspector-pane"
            label={copy("Component inspector width", "ទទឹងផ្ទាំងលក្ខណៈធាតុ")} copy={copy} />
          <aside className="cs-right" id="studio-inspector-pane" aria-label={copy("Component inspector", "លក្ខណៈធាតុ")}>
            <header className="cs-inspector-header"><h2>{copy("Inspector", "លក្ខណៈ")}</h2>
              {selected && <small>{optionLabel(device, copy)}</small>}
            </header>
            {nativeSections ? <div className="cs-property-fields">
              {nativeSections.includes(selection) ? <>
                <h3>{copy(...nativeSectionLabel(selection))}</h3>
                <label className="cs-check"><input type="checkbox" disabled={selection === "closing"} checked={selection === "closing" ? true : doc.nativeVisibility?.[selection] !== false} onChange={event => {
                  if (selection === "closing") return;
                  const visible = event.target.checked;
                  update(current => ({ ...current, nativeVisibility: changedField(current.nativeVisibility, selection, visible ? undefined : false) }));
                }} />{selection === "closing"
                  ? copy("Required Closing Section — always visible", "ផ្នែកបញ្ចប់ — បង្ហាញជានិច្ច (មិនអាចលាក់បាន)")
                  : copy("Show this section when it has content", "បង្ហាញផ្នែកនេះពេលមានខ្លឹមសារ")}</label>
              </> : <p>{copy("Open the invitation and select a section, or choose one from Layers.", "បើកសំបុត្រ ហើយជ្រើសផ្នែកមួយ ឬជ្រើសពីបញ្ជីស្រទាប់។")}</p>}
            </div> : <CreativeInspector selected={selected} definition={selectedType} contract={contract}
              assets={selected?.node.type === "GALLERY" ? assets : insertableAssets} patch={patch} copy={copy}
              parent={selected?.parent ? flat.find(item => item.node.id === selected.parent)?.node : null} select={select} clearSelection={() => select(null)}
              premium={template.premium} />}
          </aside>
        </>}
      </div>
    </DndContext>
    {!nativeSections && <footer className="cs-motion-footer"><button type="button" aria-expanded={timeline} onClick={() => setTimeline(value => !value)}>
      <Sparkles size={15} /><span>{copy("Motion timeline", "បន្ទាត់ពេលចលនា")}</span>
      {(trackCount > 0 || doc.opening?.enabled) && <span className="cs-track-count">{trackCount + (doc.opening?.enabled ? 1 : 0)}</span>}
      <ChevronDown size={15} className="cs-timeline-chevron" /></button>
      {timeline && <Timeline rows={flat} document={doc} definitions={definitions} copy={copy} select={selectCanvas} selected={selection} play={play} stop={stopPlayback} playing={playing}
        openingSeek={openingSeek}
        onScrubOpening={val => {
          stopPlayback();
          setViewMode("focus");
          setEditing(true);
          setActiveStage("opening");
          setOpeningSeek(val);
          if (doc.opening?.style === "palace-editorial") setPalaceSeek(val);
        }} />}
    </footer>}
    <ConfirmDialog
      open={Boolean(confirmDeleteNode)}
      danger
      title={copy("Delete section?", "លុបផ្នែកនេះ?")}
      description={copy("Remove this section from the template draft? You can still undo before publishing.", "លុបផ្នែកនេះចេញពីសេចក្តីព្រាងគំរូ? អ្នកអាចមិនធ្វើវិញបានមុនពេលផ្សាយ។")}
      confirmLabel={copy("Delete section", "លុបផ្នែក")}
      onClose={() => setConfirmDeleteNode(null)}
      onConfirm={() => {
        if (confirmDeleteNode) {
          patch(confirmDeleteNode.id, () => null);
          select(null);
        }
        setConfirmDeleteNode(null);
      }}
    />
    <ConfirmDialog
      open={confirmLeave}
      danger
      title={copy("Unsaved Studio edits", "ការកែសម្រួលមិនទាន់រក្សាទុក")}
      description={copy("Leave Creative Studio without saving your latest edits?", "ចាកចេញពីស្ទូឌីយោរចនាដោយមិនរក្សាទុកការកែចុងក្រោយ?")}
      confirmLabel={copy("Leave Studio", "ចាកចេញ")}
      onClose={() => setConfirmLeave(false)}
      onConfirm={() => { setConfirmLeave(false); navigate("/templates"); }}
    />
    <AdminModal
      open={showShortcuts}
      onClose={() => setShowShortcuts(false)}
      title={copy("Keyboard shortcuts", "ផ្លូវកាត់ក្តារចុច")}
      subtitle={copy("Press ? anytime to toggle this panel", "ចុច ? គ្រប់ពេលដើម្បីបើកឬបិទ")}
      size="compact"
    >
      <dl className="cs-shortcut-list">
        <div><dt><kbd>Ctrl / Cmd</kbd> + <kbd>S</kbd></dt><dd>{copy("Save draft", "រក្សាទុកព្រាង")}</dd></div>
        <div><dt><kbd>Ctrl / Cmd</kbd> + <kbd>Z</kbd></dt><dd>{copy("Undo edit", "មិនធ្វើវិញ")}</dd></div>
        <div><dt><kbd>Ctrl / Cmd</kbd> + <kbd>Y</kbd></dt><dd>{copy("Redo edit", "ធ្វើវិញ")}</dd></div>
        <div><dt><kbd>Ctrl / Cmd</kbd> + <kbd>C</kbd> / <kbd>V</kbd></dt><dd>{copy("Copy & paste selection", "ចម្លង និងបិទភ្ជាប់ធាតុ")}</dd></div>
        <div><dt><kbd>Delete</kbd></dt><dd>{copy("Remove selected section or component", "លុបផ្នែក ឬធាតុដែលបានជ្រើស")}</dd></div>
        <div><dt><kbd>Space</kbd></dt><dd>{copy("Play / stop Stage 02 Opening", "ចាក់ / បញ្ឈប់ចលនាបើកដំណាក់កាល ០២")}</dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd>{copy("Clear selection", "ដកការជ្រើសរើស")}</dd></div>
      </dl>
    </AdminModal>
    {versions && <Versions id={template.id} active={draft.server.activeVersionId} busy={draft.busy} dirty={dirty} run={draft.run} copy={copy}
      close={() => setVersions(false)} />}
    <ConfirmDialog
      open={confirmPublish}
      title={copy("Publish this template?", "ផ្សាយគំរូនេះ?")}
      description={copy(
        "Current draft becomes available for new invitations. Existing invitations preserve their design.",
        "សេចក្តីព្រាងនេះនឹងអាចប្រើសម្រាប់ធៀបអញ្ជើញថ្មី។ ធៀបអញ្ជើញដែលមានស្រាប់នៅរក្សារចនាដដែល។"
      )}
      confirmLabel={copy("Publish to catalog", "ផ្សាយទៅបញ្ជីគំរូ")}
      busy={draft.busy}
      onClose={() => setConfirmPublish(false)}
      onConfirm={() => { setConfirmPublish(false); void draft.run("publish"); }}
    />
    <ConfirmDialog
      open={Boolean(lifecycleAction)}
      danger
      busy={changingLifecycle}
      title={archiving ? copy("Archive this template?", "ទុកគំរូនេះក្នុងបណ្ណសារ?") : copy("Delete this draft?", "លុបសេចក្តីព្រាងនេះ?")}
      description={archiving
        ? copy("The template leaves the catalog. Existing guest invitations keep their published design.", "គំរូនេះនឹងចេញពីបញ្ជី។ ធៀបអញ្ជើញដែលមានស្រាប់នៅរក្សារចនាដែលបានផ្សាយដដែល។")
        : copy("This permanently deletes the template draft and its edits.", "វានឹងលុបសេចក្តីព្រាងគំរូ និងការកែប្រែជាអចិន្ត្រៃយ៍។")}
      confirmLabel={archiving ? copy("Archive", "ទុកក្នុងបណ្ណសារ") : copy("Delete draft", "លុបសេចក្តីព្រាង")}
      onClose={() => setLifecycleAction(null)}
      onConfirm={async () => {
        setChangingLifecycle(true);
        try {
          if (archiving) {
            if (dirty && !await draft.run("save")) {
              setLifecycleAction(null);
              return;
            }
            await adminManagementService.deactivateTemplate(template.id);
          } else {
            await adminManagementService.deleteTemplate(template.id);
          }
          navigate("/templates");
        } catch (error) {
          setLifecycleAction(null);
          setFeedback(error.message || copy("Could not change template status.", "មិនអាចប្ដូរស្ថានភាពគំរូបាន។"));
        } finally {
          setChangingLifecycle(false);
        }
      }}
    />
  </main>;
}

export default function CreativeStudio({ templateId }) {
  const { lang } = useAdminLanguage();
  const copy = useCallback((en, km) => lang === "en" ? en : km, [lang]);
  const [data, setData] = useState(null);
  const [assets, setAssets] = useState([]);
  const [musicTracks, setMusicTracks] = useState(null);
  const [presets, setPresets] = useState([]);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const refreshAssets = useCallback(() => studioApi.assets().then(setAssets), []);
  const refreshPresets = useCallback(() => studioApi.presets().then(setPresets), []);

  useEffect(() => {
    let active = true;
    const loadMusic = typeof studioApi.music === "function"
      ? studioApi.music().catch(() => null)
      : Promise.resolve(null);
    Promise.all([studioApi.contract(), templateId ? studioApi.draft(templateId) : null, studioApi.assets(), templateId ? studioApi.presets() : [], loadMusic])
      .then(([contract, initial, library, components, tracks]) => {
        if (!active) return;
        setError(false); setData({ contract, initial }); setAssets(library); setPresets(components);
        setMusicTracks(Array.isArray(tracks) ? tracks : null);
      })
      .catch(() => { if (active) setError(true); });
    const refreshMusic = () => {
      if (typeof studioApi.music !== "function") return;
      studioApi.music().then(tracks => { if (active && Array.isArray(tracks)) setMusicTracks(tracks); }).catch(() => {});
    };
    const onStorage = event => { if (event.key === "koupreng.musicCatalog.version") refreshMusic(); };
    window.addEventListener("storage", onStorage);
    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel("koupreng-music-catalog");
        channel.addEventListener("message", event => {
          if (event?.data?.type === "MUSIC_CATALOG_INVALIDATED") refreshMusic();
        });
      } catch { /* ignore */ }
    }
    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      channel?.close();
    };
  }, [templateId, attempt]);
  if (error) return <main className="cs-workspace cs-load">
    <p role="alert">{copy("Creative Studio could not load.", "មិនអាចផ្ទុកស្ទូឌីយោ។")}</p>
    <button type="button" onClick={() => { setError(false); setAttempt(value => value + 1); }}>{copy("Retry", "សាកម្តងទៀត")}</button>
    <Link to="/templates">{copy("Back to templates", "ត្រឡប់ទៅគំរូ")}</Link>
  </main>;
  if (!data) return <main className="cs-workspace cs-load" aria-busy="true"><p role="status">{copy("Loading Creative Studio…", "កំពុងផ្ទុកស្ទូឌីយោ…")}</p></main>;
  const contractAssets = (data.contract.assets || [])
    .filter(asset => !(musicTracks !== null && asset.kind === "audio"))
    .map(asset => ({ ...asset, id: asset.url, name: copy(asset.name, asset.nameKm),
      kind: asset.kind || "image", collection: asset.collection ? copy(asset.collection, asset.collectionKm) : optionLabel(asset.category, copy),
      alt: asset.alt ? copy(asset.alt, asset.altKm) : undefined,
      tags: `${asset.name} ${asset.nameKm || ""} ${asset.author || ""} ${asset.category || ""} ${asset.collection || ""} ${asset.collectionKm || ""}`, builtIn: true }));
  const liveMusicAssets = (musicTracks || []).map(track => ({
    id: `music-${track.id}`,
    url: track.fileUrl,
    name: track.artist ? `${copy(track.titleEn || track.title, track.title)} — ${track.artist}` : copy(track.titleEn || track.title, track.title),
    kind: "audio",
    category: "music",
    collection: copy("Music Library", "បណ្ណាល័យបទចម្រៀង"),
    author: track.artist || "Koupreng",
    source: track.sourceUrl || copy("Koupreng Music Library", "បណ្ណាល័យបទចម្រៀងគូព្រេង"),
    license: copy("Platform music library", "បទចម្រៀងក្នុងប្រព័ន្ធ"),
    duration: track.duration || undefined,
    bytes: track.fileSize || 0,
    commercialUse: true,
    redistribution: true,
    tags: `${track.title || ""} ${track.titleEn || ""} ${track.artist || ""} ${track.trackCode || ""} music audio`,
    builtIn: true,
  }));
  const library = [...assets, ...liveMusicAssets, ...contractAssets];
  if (!templateId) return <CreativeCreation contract={data.contract} assets={library.filter(asset => asset.demoOnly !== true)} copy={copy} />;
  return <CreativeWorkspace initial={data.initial} contract={data.contract} assets={library} presets={presets} refreshAssets={refreshAssets}
    refreshPresets={refreshPresets} copy={copy} />;
}
