import { Headphones, Heart, Languages, List, Pause, Play, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatEventDate, formatEventTime, resolveEvent } from "../shared/eventDateTime";
import { WeddingCountdown } from "../shared/SaveTheDate";
import { localizedCreativeText, safeCreativeAsset } from "./creativeDocument";
import "./pink-palace.css";

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function firstGrapheme(value) {
  return segmenter.segment(value || "")[Symbol.iterator]().next().value?.segment?.toLocaleUpperCase() || "";
}

function palaceShortNames(content, english, props = {}) {
  const style = content.invitationStyleV1 || {};
  return [
    [localizedCreativeText(props, english, "firstName"), english ? style.groomShortNameEn || style.groomShortName : style.groomShortName,
      english ? content.groomNameEn || content.groomEn : content.groomNameKm || content.groomKh, content.groomName, content.groom],
    [localizedCreativeText(props, english, "secondName"), english ? style.brideShortNameEn || style.brideShortName : style.brideShortName,
      english ? content.brideNameEn || content.brideEn : content.brideNameKm || content.brideKh, content.brideName, content.bride],
  ].map(choices => choices.find(value => typeof value === "string" && value.trim())?.trim() || "");
}

function Laurel({ ribbon }) {
  return <svg viewBox="0 0 150 132" fill="none" className="pp-laurel" aria-hidden="true">
    {[false, true].map(mirror => <g key={String(mirror)} transform={mirror ? "translate(150 0) scale(-1 1)" : undefined}>
      <path d="M75 120C48 123 22 111 20 85c-2-19 17-28 12-44-3-10-14-11-18-5 13-17 34-8 36-22 1-4-2-7-7-8 15-2 23 9 15 19-9 10-22 1-26 19m15 54c-13 6-19-4-13-11 4-5 13-1 12 4m17 26c-9-4-11-9-8-16m-32-34C9 65 3 59 6 51c7 4 15 5 17 16" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      {!ribbon && <path d="M22 80C7 80 3 74 4 68c10 0 15 4 18 12Zm8 19c-16 5-23 1-26-6 13-5 19-2 26 6Zm10 13c-6 7-13 8-20 5 6-8 11-9 20-5ZM46 27c-15-5-23 0-26 9 14 0 21-2 26-9Zm16-12c5-7 9-8 15-8-1 7-6 11-15 8Z" fill="currentColor" opacity=".78" />}
    </g>)}
    <path d="m75 117 5 5-5 6-5-6 5-5ZM75 1l4 5-4 5-4-5 4-5Z" fill="currentColor" />
  </svg>;
}

export function PalaceMonogram({ node, content, english, copy, selectable = false }) {
  const props = node?.props || {};
  const names = palaceShortNames(content, english, props);
  const marks = [
    localizedCreativeText(props, english, "firstInitial") || firstGrapheme(names[0]),
    localizedCreativeText(props, english, "secondInitial") || firstGrapheme(names[1]),
  ];
  const ornamentalAsset = safeCreativeAsset(props.asset);
  if (!marks.some(Boolean)) return null;
  return <div className="pp-monogram" role="img" aria-label={copy("Wedding monogram", "អក្សរកាត់អាពាហ៍ពិពាហ៍") + `: ${marks.filter(Boolean).join(" & ")}`}
    id={selectable && node ? `design-${node.id}` : undefined} data-creative-node={selectable ? node?.id : undefined}
    data-layout={props.layout || "intertwined"} data-single={marks.filter(Boolean).length < 2 || undefined}
    style={{ "--pp-letter-font": `var(--creative-font-${english ? props.englishFont || "great-vibes" : props.khmerFont || "moulpali"})`,
      "--pp-second-offset": `${props.secondOffset ?? 8}%`, "--pp-mark-size": node?.style?.fontSize && `${node.style.fontSize}px`,
      color: node?.style?.color, opacity: node?.style?.opacity, width: node?.style?.width && `${node.style.width}%` }}>
    {ornamentalAsset ? <img src={ornamentalAsset} alt="" /> : props.flourish !== "none" && <Laurel ribbon={props.flourish === "ribbon"} />}
    <span className="pp-initials" aria-hidden="true">{marks.map((mark, index) => mark && <span key={index}
      style={{ "--pp-mark-rotation": `${(index ? props.secondRotation : props.firstRotation) ?? (index ? 9 : -8)}deg`,
        "--pp-mark-scale": ((index ? props.secondScale : props.firstScale) ?? 100) / 100 }}>{[...segmenter.segment(mark)].slice(0, 5).map(part => part.segment).join("")}</span>)}</span>
  </div>;
}

function PalaceArtwork({ layer, selectable = false }) {
  const src = safeCreativeAsset(layer.props.asset);
  if (!src) return null;
  const { slot, offsetX = 0, offsetY = 0, rotation = 0 } = layer.props;
  const style = layer.style || {};
  return <div className="pp-layer" data-slot={slot}
    id={selectable ? `design-${layer.id}` : undefined} data-creative-node={selectable ? layer.id : undefined}
    style={{ "--pp-layer-x": `${offsetX}%`, "--pp-layer-y": `${offsetY}%`, "--pp-layer-angle": `${rotation}deg`,
      "--pp-layer-size": style.width && `${style.width}%`, opacity: style.opacity }}>
    <img src={src} alt="" draggable={false} decoding="async" />
  </div>;
}

function palaceLayers(stage) {
  return (stage?.children || []).filter(node => node.type === "PALACE_LAYER" && !node.style?.hidden);
}

export function PalaceFrame({ stage, selectable = false }) {
  const excluded = new Set(["door-left", "door-right", "plaque"]);
  return <div className="pp-reading-frame" aria-hidden="true">
    {palaceLayers(stage).filter(node => !excluded.has(node.props.slot)).map(layer => <PalaceArtwork key={layer.id} layer={layer} selectable={selectable} />)}
  </div>;
}

export function PalaceOpening({ stage, opening, content, english, copy, phase, seek, editor, action }) {
  const scene = useRef(null);
  const settings = stage?.props || {};
  const playing = phase === "sequence" || typeof seek === "number" && seek > 0;
  const layers = palaceLayers(stage);
  const monogram = (stage?.children || []).find(node => node.type === "PALACE_MONOGRAM" && !node.style?.hidden);
  const names = palaceShortNames(content, english, monogram?.props).filter(Boolean);
  const guest = content.guest?.guestName || content.guestName;
  const duration = opening.duration ?? 8000;
  const fraction = (key, fallback) => ((settings[key] ?? fallback) * duration) / 100;
  const doorStart = fraction("doorStart", 18);
  const doorEnd = fraction("doorEnd", 42);
  const nameStart = Math.max(doorEnd - 80, fraction("nameStart", 43));
  const nameEnd = Math.max(nameStart + duration * .105, fraction("nameHold", 71));
  const doors = layers.filter(layer => ["door-left", "door-right"].includes(layer.props.slot));
  useLayoutEffect(() => {
    if (typeof seek !== "number") return;
    for (const animation of scene.current?.getAnimations?.({ subtree: true }) || []) {
      animation.pause();
      animation.currentTime = seek;
    }
  }, [seek, stage, duration]);
  return <div className="pp-opening" ref={scene} data-playing={playing || undefined} data-seeking={typeof seek === "number" || undefined}
    data-seek-position={seek}
    data-editing={editor || undefined} data-creative-node={editor ? stage?.id : undefined} style={{
      "--pp-duration": `${duration}ms`, "--pp-door-start": `${doorStart}ms`,
      "--pp-door-duration": `${doorEnd - doorStart}ms`, "--pp-name-start": `${nameStart}ms`,
      "--pp-name-hold": `${nameEnd - nameStart}ms`, "--pp-name-end": `${nameEnd}ms`,
      "--pp-perspective": `${settings.perspective ?? 860}px`, "--pp-angle": `${settings.doorAngle ?? 78}deg`,
      "--pp-travel": `${settings.doorTravel ?? 62}%`, "--pp-easing": settings.easing || "ease-in-out",
      "--pp-name-font": `var(--creative-font-${english ? settings.englishFont || "great-vibes" : settings.khmerFont || "moulpali"})`,
    }}>
    <PalaceFrame stage={stage} selectable={editor} />
    <div className="pp-door-aperture" aria-hidden="true">{doors.map(layer => <PalaceArtwork key={layer.id} layer={layer} selectable={editor} />)}</div>
    <div className="pp-closed-copy" inert={playing || undefined} aria-hidden={playing || undefined}>
      <div className="pp-closed-title">
        <PalaceMonogram node={monogram} content={content} english={english} copy={copy} selectable={editor} />
        <h1>{localizedCreativeText(opening, english, "title") || content.title || copy("Wedding Invitation", "សិរីមង្គលអាពាហ៍ពិពាហ៍")}</h1>
      </div>
      <div className="pp-closed-guest">
        <p>{localizedCreativeText(settings, english, "guestLabel") || copy("With honor, we invite", "សូមគោរពអញ្ជើញ")}</p>
        <div className="pp-guest-plaque">
          {layers.filter(layer => layer.props.slot === "plaque").map(layer => <PalaceArtwork key={layer.id} layer={layer} selectable={editor} />)}
          <strong>{guest || copy("Honored guest", "ភ្ញៀវកិត្តិយស")}</strong>
        </div>
        {content.eventDate && <p className="pp-cover-date"><time dateTime={content.eventDate}>{formatEventDate(content.eventDate, english)}</time>
          {content.eventTime && <> · {formatEventTime(content.eventTime, english)}</>}</p>}
        {content.venueName && <p className="pp-cover-venue">{content.venueName}</p>}
        {action}
      </div>
    </div>
    {playing && <div className="pp-names" aria-hidden={editor ? undefined : true}>
      {names.map((name, index) => <strong key={index}>{name}</strong>)}
      <p>{localizedCreativeText(settings, english, "caption") || "Save the Date"}</p>
      {content.eventDate && <time dateTime={content.eventDate}>{formatEventDate(content.eventDate, english)}</time>}
    </div>}
    {playing && <div className="pp-dissolve" aria-hidden="true" />}
  </div>;
}

export function PalaceCountdown({ content, props, copy, english }) {
  const event = resolveEvent(content);
  const heading = localizedCreativeText(props, english) || copy("Counting Down to the Big Day", "រាប់ថយក្រោយដល់ថ្ងៃមង្គលការ");
  return <div className="pp-countdown">
    <h2>{heading}</h2>
    {event.validDate && <time dateTime={event.date}>{formatEventDate(event.date, english)}</time>}
    {event.instant !== null && <WeddingCountdown instant={event.instant} english={english} numerals={english ? "latin" : "khmer"}
      completed={<span className="pp-married"><span className="pp-celebration-icon"><Sparkles size={22} aria-hidden="true" /></span>
        <strong>{localizedCreativeText(props, english, "completed") || copy("We’re married!", "យើងបានរៀបអាពាហ៍ពិពាហ៍ហើយ!")}</strong></span>} />}
  </div>;
}

export function PalaceControls({ copy, english, onLanguageChange, music, audioRef, title, artist }) {
  const [muted, setMuted] = useState(false);
  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !audioRef.current.muted;
    setMuted(audioRef.current.muted);
  };
  return <div className="pp-controls">
    {music.hasMusic ? <div className="pp-music">
      <button type="button" onClick={music.toggle} aria-label={music.playing ? copy("Pause music", "ផ្អាកតន្ត្រី") : copy("Play music", "ចាក់តន្ត្រី")}>
        {music.playing ? <Pause size={17} /> : <Play size={17} />}
      </button>
      <details><summary aria-label={copy("Now playing", "ព័ត៌មានតន្ត្រី")}><Headphones size={15} /></summary>
        <div className="pp-now-playing"><p>{title || copy("Invitation music", "តន្ត្រីសំបុត្រអញ្ជើញ")}</p>{artist && <small>{artist}</small>}
          {music.status === "error" && <p role="status">{copy("Music unavailable. Try playing again.", "មិនអាចចាក់តន្ត្រីបានទេ។ សូមសាកល្បងម្តងទៀត។")}</p>}
          <button type="button" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? copy("Unmute music", "បើកសំឡេង") : copy("Mute music", "បិទសំឡេង")}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </details>
    </div> : <span />}
    {onLanguageChange && <button type="button" onClick={() => onLanguageChange(english ? "km" : "en")}
      aria-label={copy("Read in Khmer", "អានជាភាសាអង់គ្លេស")}><Languages size={16} />{english ? "KH" : "EN"}</button>}
  </div>;
}

export function PalaceNavigation({ copy, entries, paused, togglePause }) {
  const ref = useRef(null);
  const trigger = useRef(null);
  const [active, setActive] = useState("");
  const anchors = entries.map(entry => entry.id).join(" ");
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(changes => {
      const next = changes.find(change => change.isIntersecting);
      if (next) setActive(next.target.id);
    }, { rootMargin: "-15% 0px -48% 0px" });
    anchors.split(" ").forEach(id => { const element = document.getElementById(id); if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, [anchors]);
  return <div className="pp-navigation">
    {togglePause && <button type="button" aria-pressed={paused} aria-label={copy("Pause effects", "ផ្អាកចលនា")} onClick={togglePause}>
      {paused ? <Play size={16} /> : <Pause size={16} />}
    </button>}
    <button type="button" ref={trigger} aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")} onClick={() => ref.current.showModal()}><List size={20} /></button>
    <dialog ref={ref} className="pp-menu" aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}
      onClose={() => trigger.current?.focus()} onClick={event => { if (event.target === event.currentTarget) ref.current.close(); }}>
      <nav><header><strong>{copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}</strong>
        <button type="button" onClick={() => ref.current.close()} aria-label={copy("Close sections", "បិទផ្នែក")}><X size={18} /></button></header>
        {entries.map(({ id, label, Icon }) => <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}
          onClick={() => ref.current.close()}><Icon size={16} aria-hidden="true" />{label}</a>)}
      </nav>
    </dialog>
  </div>;
}

export function PalaceOpenIcon() {
  return <Heart size={15} fill="currentColor" aria-hidden="true" />;
}
