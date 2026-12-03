import { useId, useRef, useState } from "react";
import { ArrowDown, MapPin, Menu, Music2, Pause, Play, Volume2, X } from "lucide-react";
import { localizedCreativeText, safeCreativeAsset } from "./creativeDocument";
import { safeDirections } from "../shared/invitationFeatures";
import { formatEventDate } from "../shared/eventDateTime";
import { BOTANICAL_CHAPTER_ART } from "./botanicalArtwork";
import "./botanical-scenes.css";

function names(content, english) {
  const groom = english ? content.groomNameEn || content.groomEn : content.groomNameKm || content.groomKh;
  const bride = english ? content.brideNameEn || content.brideEn : content.brideNameKm || content.brideKh;
  return [groom || content.groomName || content.groom, bride || content.brideName || content.bride]
    .filter(name => typeof name === "string" && name.trim()).map(name => name.trim());
}

function initials(content, english) {
  const segmenter = new Intl.Segmenter(english ? "en" : "km", { granularity: "grapheme" });
  return names(content, english).map(name => [...segmenter.segment(name)][0]?.segment).filter(Boolean).join(" · ");
}

const SCALLOP = "M.5 .01923C.585 .01923 .635 .04615 .68 .05962C.7975 .04423 .8625 .10192 .855 .20385C.93 .25962 .9725 .33077 .9725 .5S.93 .74038 .855 .79615C.8625 .89808 .7975 .95577 .68 .94038C.635 .95385 .585 .98077 .5 .98077S.365 .95385 .32 .94038C.2025 .95577 .1375 .89808 .145 .79615C.07 .74038 .0275 .66923 .0275 .5S.07 .25962 .145 .20385C.1375 .10192 .2025 .04423 .32 .05962C.365 .04615 .415 .01923 .5 .01923Z";
const SUNBIRD = "/creative-assets/botanical-heritage-sunbird.webp";
const LEGACY_BUTTERFLY = "/creative-assets/amber-butterfly.webp";
const BIRDWING = "/creative-assets/golden-birdwing.webp";
const LOTUS_PETAL = "/creative-assets/single-lotus-petal.webp";
const PETALS = [
  { asset: 2, x: 9, y: 49, size: 17, wind: 24, turn: 34, delay: 640, time: 3550 },
  { asset: 5, x: 79, y: 31, size: 11, wind: -29, turn: -64, delay: 1150, time: 4600 },
  { asset: 3, x: 29, y: 54, size: 24, wind: 13, turn: 53, delay: 1690, time: 3400 },
  { asset: 6, x: 61, y: 40, size: 14, wind: 28, turn: -47, delay: 2250, time: 3750 },
  { asset: 1, x: 90, y: 56, size: 20, wind: -15, turn: 80, delay: 2870, time: 3600 },
  { asset: 4, x: 15, y: 37, size: 12, wind: 33, turn: -22, delay: 3500, time: 3350 },
];

function Ornament({ className, asset, lazy = false }) {
  const src = safeCreativeAsset(asset);
  return src ? <img className={className} src={src} alt="" loading={lazy ? "lazy" : "eager"} decoding="async" /> : null;
}

function Sunbird({ asset, className = "" }) {
  if (!asset) return null;
  return <span className={`ci-sunbird ${className}`} data-articulated={asset === SUNBIRD || undefined} aria-hidden="true">
    {asset === SUNBIRD && <Ornament className="ci-sunbird-wing ci-sunbird-wing-far" asset={asset} />}
    <Ornament className="ci-sunbird-body" asset={asset} />
    {asset === SUNBIRD && <Ornament className="ci-sunbird-wing ci-sunbird-wing-near" asset={asset} />}
  </span>;
}

function GardenButterfly({ asset, distant = false }) {
  const stock = asset === LEGACY_BUTTERFLY || asset === BIRDWING;
  const src = stock ? BIRDWING : asset;
  if (!src) return null;
  return <span className="ci-garden-butterfly" data-distant={distant || undefined} data-articulated={stock || undefined} aria-hidden="true">
    {stock && <>
      <Ornament className="ci-butterfly-wing ci-butterfly-wing-left" asset={src} />
      <Ornament className="ci-butterfly-wing ci-butterfly-wing-right" asset={src} />
    </>}
    <Ornament className="ci-butterfly-body" asset={src} />
  </span>;
}

function GardenPetals() {
  return <div className="ci-garden-petals" aria-hidden="true">{PETALS.map(petal => (
    <span key={petal.asset} style={{ left: `${petal.x}%`, top: `${petal.y}%`, width: `${petal.size}px`,
      "--petal-wind": `${petal.wind}cqw`, "--petal-turn": `${petal.turn}deg`,
      "--petal-delay": `${petal.delay}ms`, "--petal-time": `${petal.time}ms` }}>
      <Ornament asset={LOTUS_PETAL} />
    </span>
  ))}</div>;
}

export function BotanicalPaperBirds({ asset }) {
  return <div className="ci-botanical-paper-birds" aria-hidden="true">
    <Sunbird asset={asset} className="ci-paper-sunbird" />
    <Sunbird asset={asset} className="ci-paper-sunbird ci-paper-sunbird-right" />
  </div>;
}

export function BotanicalGardenLife({ bird, butterfly }) {
  return <div className="ci-paper-garden-life" aria-hidden="true">
    <Sunbird className="ci-paper-flyby" asset={bird} />
    <GardenButterfly asset={butterfly} />
    <GardenButterfly asset={butterfly} distant />
  </div>;
}

export function BotanicalCouple({ content, copy }) {
  const groom = content.groomName || content.groom;
  const bride = content.brideName || content.bride;
  if (!groom && !bride) return null;
  return <div className="ci-paper-couple" data-pair={Boolean(groom && bride) || undefined}>
    {groom && <div><span>{copy("The groom", "កូនប្រុសនាម")}</span><h3>{groom}</h3></div>}
    {groom && bride && <span className="ci-paper-couple-seal">{copy("&", "និង")}</span>}
    {bride && <div><span>{copy("The bride", "កូនស្រីនាម")}</span><h3>{bride}</h3></div>}
  </div>;
}

function GardenBlooms({ canopy = false }) {
  return <div className="ci-gate-blooms" aria-hidden="true">
    <Ornament className="ci-gate-bloom" asset={BOTANICAL_CHAPTER_ART.bloomLeft} />
    <Ornament className="ci-gate-bloom ci-gate-bloom-far" asset={BOTANICAL_CHAPTER_ART.bloomRight} />
    {canopy && <>
      <Ornament className="ci-canopy-flower ci-canopy-flower-left" asset="/creative-assets/frangipani-coral.webp" />
      <Ornament className="ci-canopy-flower ci-canopy-flower-right" asset="/creative-assets/jasmine-vine.webp" />
      <Ornament className="ci-canopy-flower ci-canopy-flower-gold" asset="/creative-assets/frangipani-blossoms.webp" />
    </>}
  </div>;
}

export function OrnateCover({ props, content, english, copy, photo, details, scene = "body", children, motionOff }) {
  const clipId = useId();
  const cinematic = props.scalloped === true;
  const full = scene === "landscape";
  const welcome = cinematic && scene === "welcome";
  const approaching = cinematic && scene === "transition";
  const saveTitle = full && cinematic;
  const title = (saveTitle ? props.saveTitle || "Save the Date" : localizedCreativeText(props, english))
    || names(content, english).join(" & ") || content.title || copy("You’re invited", "សូមអញ្ជើញចូលរួម");
  const caption = localizedCreativeText(props, english, "caption");
  const guest = content.guest?.guestName || content.guestName;
  const background = props.coverPhoto && photo ? photo : safeCreativeAsset(props.asset);
  const mask = cinematic && !full && safeCreativeAsset(props.frameMask);
  const maskStyle = mask ? { maskImage: `url("${encodeURI(mask)}")` }
    : cinematic && !full ? { clipPath: `url(#${clipId})` } : undefined;
  return <header className="ci-botanical-arch" data-scene={scene} data-scalloped={cinematic || undefined} data-motion-off={motionOff || undefined}>
    {cinematic && !mask && !full && <svg aria-hidden="true" width="0" height="0" className="ci-botanical-clip">
      <defs><clipPath id={clipId} clipPathUnits="objectBoundingBox"><path d={SCALLOP} /></clipPath></defs>
    </svg>}
    <div className="ci-botanical-window" style={maskStyle}>
      {background && <img className="ci-botanical-landscape" src={background} alt={props.coverPhoto && photo ? "" : props.alt || ""}
        loading="eager" fetchPriority={scene === "welcome" ? "high" : "auto"} decoding="async" />}
    </div>
    <Ornament className="ci-botanical-frame" asset={props.frame} />
    {cinematic ? <>
      <Sunbird className="ci-garden-sunbird" asset={props.bird} />
      {full && <Sunbird className="ci-garden-sunbird ci-garden-sunbird-distant" asset={props.bird} />}
    </> : <>
      <Ornament className="ci-botanical-bird ci-botanical-bird-one" asset={props.bird} />
      <Ornament className="ci-botanical-bird ci-botanical-bird-two" asset={props.bird} />
    </>}
    <Ornament className="ci-botanical-florals" asset={props.florals} />
    {full && (cinematic ? <>
      <GardenBlooms canopy />
      {props.petals === LOTUS_PETAL || props.petals === "/creative-assets/botanical-heritage-petals.webp" ? <GardenPetals />
        : <Ornament className="ci-botanical-petals" asset={props.petals} />}
      <div className="ci-botanical-shimmer" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(index => <Ornament key={index} asset={props.glint} />)}
      </div>
      <GardenButterfly asset={props.butterfly} />
      <GardenButterfly asset={props.butterfly} distant />
      <div className="ci-botanical-lightwash" aria-hidden="true" />
    </> : <Ornament className="ci-botanical-petals" asset={props.petals} />)}
    <div className="ci-botanical-title" aria-hidden={approaching || undefined} inert={approaching || undefined}>
      {!saveTitle && !welcome && !approaching && caption && <p>{caption}</p>}
      <h1 lang={saveTitle ? "en" : undefined} data-cinematic-date={saveTitle || undefined}>
        {title}{saveTitle && <span className="ci-save-date-reflection" aria-hidden="true">{title}</span>}
      </h1>
      {saveTitle && <div className="ci-save-date-glints" aria-hidden="true">
        {[0, 1, 2].map(index => <Ornament key={index} asset={props.glint} />)}
      </div>}
      {(welcome || approaching) && caption && <p className="ci-botanical-welcome-line">{caption}</p>}
      {full && content.eventDate && <p className="ci-botanical-date" lang={saveTitle ? "en" : undefined}>
        {formatEventDate(content.eventDate, saveTitle || english)}
      </p>}
      {welcome || approaching ? <p className="ci-botanical-guest ci-botanical-guest-frame">
        <Ornament className="ci-guest-plate" asset={BOTANICAL_CHAPTER_ART.guest} />
        <span lang={guest ? (/[\u1780-\u17ff]/.test(guest) ? "km" : "en") : undefined}>{guest || copy("Honored Guest", "ភ្ញៀវកិត្តិយស")}</span>
      </p>
        : !full && guest && <p className="ci-botanical-guest">{guest}</p>}
      {children}
      {scene === "body" && details && <a className="ci-action" href={`#design-${details}`}>
        {localizedCreativeText(props, english, "label") || copy("Invitation details", "ព័ត៌មានសំបុត្រអញ្ជើញ")}
        <ArrowDown size={15} aria-hidden="true" /></a>}
    </div>
  </header>;
}

function CoupleNameLogo({ couple, props }) {
  return <h2 className="ci-botanical-name-logo" aria-label={couple.join(" & ")}>
    {couple.map((name, index) => {
      const khmer = /[\u1780-\u17ff]/.test(name);
      const glyphs = Array.from(name).length;
      const font = khmer ? props.khmerFont || "moul" : props.englishFont || "great-vibes";
      return <span key={index} className="ci-botanical-logo-name" lang={khmer ? "km" : "en"}
        data-lettering={name} data-long={glyphs > (khmer ? 16 : 20) || undefined}
        style={{ "--ci-logo-font": `var(--creative-font-${font})` }}>{name}</span>;
    })}
  </h2>;
}

function BotanicalDoors({ asset, garden }) {
  if (asset !== "/creative-assets/botanical-heritage-gilded-gate.webp") return <Ornament className="ci-botanical-scenegate" asset={asset} />;
  return <div className="ci-botanical-scenegate ci-garden-doors" aria-hidden="true">
    <Ornament asset={garden} className="ci-gate-through" />
    <Ornament asset={asset} className="ci-gate-posts" />
    <span className="ci-gate-leaf ci-gate-leaf-left"><Ornament asset={asset} /></span>
    <span className="ci-gate-leaf ci-gate-leaf-right"><Ornament asset={asset} /></span>
  </div>;
}

export function BotanicalEmblem({ props, content, english, title = false, interlude = false, garden, butterfly }) {
  const couple = props.coupleLogo ? names(content, english) : [];
  const logo = title && couple.length > 0;
  const heading = localizedCreativeText(props, english) || (title ? content.title : initials(content, english));
  const caption = localizedCreativeText(props, english, "caption");
  return <div className={title ? "ci-botanical-lockup" : "ci-botanical-medallion"}
    data-couple-logo={logo || undefined} data-gate={!title && interlude && Boolean(props.gate) || undefined}>
    {!title && interlude && props.lantern && <div className="ci-botanical-lanterns" aria-hidden="true">
      {[0, 1, 2].map(index => <Ornament key={index} asset={props.lantern} />)}
    </div>}
    <Ornament className="ci-botanical-emblem" asset={props.asset} />
    {logo ? <CoupleNameLogo couple={couple} props={props} /> : heading && <h2>{heading}</h2>}
    {caption && <p>{caption}</p>}
    {title && interlude && <Ornament className="ci-botanical-emblem ci-botanical-emblem-bottom" asset={props.asset} />}
    {!title && interlude && <BotanicalDoors asset={props.gate} garden={garden} />}
    {!title && interlude && props.gate && <>
      <GardenBlooms />
      <div className="ci-gate-butterflies"><GardenButterfly asset={butterfly} /><GardenButterfly asset={butterfly} distant /></div>
    </>}
    <Ornament className="ci-botanical-emblem-flowers" asset={props.florals} />
    {!title && interlude && props.gate && <div className="ci-botanical-gate-light" aria-hidden="true" />}
  </div>;
}

export function CreativeMap({ content, props, copy, english, title, previousDirections }) {
  const [showMap, setShowMap] = useState(false);
  const mapId = useId();
  const query = [content.venueName, content.venueAddress].filter(Boolean).join(", ");
  const directions = props.embed
    ? safeDirections(content.googleMapUrl) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    : previousDirections;
  const mapArtwork = safeCreativeAsset(content.sketchMapImage);
  return <>
    <h2>{title || content.venueName || copy("Venue", "ទីតាំង")}</h2>
    {title && content.venueName && <p>{content.venueName}</p>}
    {content.venueAddress && <p>{content.venueAddress}</p>}
    {props.embed && <div className="ci-botanical-map" data-expanded={showMap || undefined}>
      {!showMap && mapArtwork && <img src={mapArtwork} alt={copy("Venue map supplied by the hosts", "ផែនទីទីតាំងផ្ដល់ដោយម្ចាស់កម្មវិធី")} loading="lazy" />}
      <div id={mapId} hidden={!showMap}>{showMap && <iframe title={copy("Venue map", "ផែនទីទីតាំងកម្មវិធី")} loading="lazy" referrerPolicy="no-referrer"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(query)}${props.satellite ? "&t=k" : ""}&output=embed`} />}</div>
      <button type="button" aria-expanded={showMap} aria-controls={mapId} onClick={() => setShowMap(value => !value)}>
        <MapPin size={21} aria-hidden="true" />{showMap ? copy("Hide map", "លាក់ផែនទី") : copy("Load venue map", "ផ្ទុកផែនទីទីតាំង")}
      </button>
    </div>}
    {/^https?:\/\//i.test(directions) && <a className="ci-action" href={directions} target="_blank" rel="noopener noreferrer">
      {localizedCreativeText(props, english, "label") || copy("Get directions", "មើលផ្លូវ")}
    </a>}
  </>;
}

export function BotanicalMusicButton({ copy, music }) {
  if (!music.hasMusic) return null;
  return <button className="ci-botanical-control" type="button" aria-pressed={music.playing}
    aria-label={music.playing ? copy("Pause music", "ផ្អាកតន្ត្រី") : copy("Play music", "ចាក់តន្ត្រី")}
    aria-busy={music.status === "loading"} onClick={music.toggle}>
    {music.playing ? <Volume2 size={18} aria-hidden="true" /> : <Music2 size={19} aria-hidden="true" />}
  </button>;
}

export function BotanicalNavigation({ copy, children, paused, togglePause, canPause, music }) {
  const menu = useRef(null);
  const trigger = useRef(null);
  if (togglePause) return <div className="ci-botanical-controls">
    <button ref={trigger} className="ci-botanical-control" type="button" aria-label={copy("Open section menu", "បើកបញ្ជីផ្នែក")}
      onClick={() => menu.current?.showModal()}><Menu size={20} aria-hidden="true" /></button>
    {music && <BotanicalMusicButton copy={copy} music={music} />}
    {canPause && <button type="button" className="ci-botanical-control" aria-pressed={paused}
      aria-label={paused ? copy("Resume effects", "បន្តចលនា") : copy("Pause effects", "ផ្អាកចលនា")}
      onClick={togglePause}>{paused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}</button>}
    <dialog ref={menu} className="ci-botanical-dialog" aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}
      onClick={event => { if (event.target === menu.current) menu.current.close(); }}>
      <nav onClick={event => {
        const link = event.target.closest("a");
        if (!link) return;
        menu.current.close();
        document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
      }}>{children}</nav>
      <button type="button" className="ci-botanical-control" onClick={() => menu.current.close()}
        aria-label={copy("Close section menu", "បិទបញ្ជីផ្នែក")}><X size={20} aria-hidden="true" /></button>
    </dialog>
  </div>;
  return <details ref={menu} className="ci-botanical-menu" onKeyDown={event => {
    if (event.key === "Escape" && menu.current?.open) {
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
  }}><summary><Menu size={20} aria-hidden="true" />{copy("Sections", "ផ្នែក")}</summary>
    <nav aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")} onClick={event => {
      const target = event.target.closest("a");
      if (!target) return;
      menu.current.open = false;
      document.getElementById(target.hash.slice(1))?.focus({ preventScroll: true });
    }}>{children}</nav>
  </details>;
}
