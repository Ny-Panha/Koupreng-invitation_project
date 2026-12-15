import { CalendarDays, Headphones, Heart, Languages, List, MapPin, Pause, Play, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTelegram, FaTiktok } from "react-icons/fa6";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { eventToday, formatEventDate, formatEventTime, formatNumerals, resolveEvent } from "../shared/eventDateTime";
import { EventCalendar, WeddingCountdown } from "../shared/SaveTheDate";
import KhmerLunarDate from "../shared/KhmerLunarDate";
import InvitationBranding from "../shared/InvitationBranding";
import { localizedCreativeText, palaceOpeningTiming, safeCreativeAsset } from "./creativeDocument";
import { PALACE_OPENING_PHOTO, palaceOpeningPhoto } from "./palaceOpeningPhoto";
import "./pink-palace.css";

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const art = name => `/creative-assets/pink-palace-${name}.webp`;
const entranceGlints = [[49, 46], [40, 54], [56, 38], [31, 36], [65, 58], [56, 68], [24, 59], [74, 43], [45, 29], [70, 72]];
const gardenBouquets = [
  ["canopy", "rose-canopy"],
  ["corner-left", "corner-roses"], ["corner-right", "corner-roses"],
  ["column-trail-left", "column-floral-trail"], ["column-trail-right", "column-floral-trail"],
  ["column-accent-left", "rose-swag"], ["column-accent-right", "velvet-spray"],
  ["lower-left", "mauve-spray"], ["lower-right", "wine-spray"],
  ["column-base-left", "velvet-spray"], ["column-base-right", "rose-swag"],
];
// Height, origin, flight pattern, reach, lift and duration.
const gardenPaths = [
  [13, "left", "nectar", 19, 6, 8.8],
  [22, "right", "cross", 105, 7, 9.7],
  [36, "left", "nectar", 21, -8, 8.6],
  [46, "right", "cross", 105, 6, 11.8],
  [49, "left", "nectar", 20, -4, 9.7],
  [55, "left", "nectar", 25, 6, 9.4],
  [61, "right", "nectar", 19, -5, 9.8],
  [70, "left", "nectar", 22, 6, 8.5],
  [74, "right", "nectar", 20, 7, 10.7],
  [79, "right", "nectar", 23, -9, 10.6],
  [89, "left", "cross", 105, 5, 12.4],
  [94, "right", "nectar", 24, 8, 9.5],
];
const gardenWildlife = [
  ["bird", ["sunbird-emerald-flight", "sunbird-violet-flight"], ["bird-jade", "bird-amber", "bird-violet", "bird-carmine"]],
  ["butterfly", ["butterfly-morpho-flight", "butterfly-lacewing-flight"], ["butterfly-azure", "butterfly-blush", "butterfly-copper", "butterfly-pearl"]],
];
const closeFlightLanes = [0, 1, 3, 5, 8, 10, 11];
const gardenGlints = [[12, 14], [7, 38], [16, 81], [24, 94], [37, 9], [46, 87],
  [58, 14], [68, 78], [77, 10], [85, 93], [92, 24], [95, 72]];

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

export function PalaceMonogram({ node, content, english, copy, selectable = false }) {
  const props = node?.props || {};
  const names = palaceShortNames(content, english, props);
  const marks = [
    localizedCreativeText(props, english, "firstInitial") || firstGrapheme(names[0]),
    localizedCreativeText(props, english, "secondInitial") || firstGrapheme(names[1]),
  ];
  const ornamentalAsset = safeCreativeAsset(props.asset);
  const frame = props.flourish === "ribbon" ? "initials-frame" : "rose-medallion";
  if (!marks.some(Boolean)) return null;
  return <div className="pp-monogram" role="img" aria-label={copy("Wedding monogram", "អក្សរកាត់អាពាហ៍ពិពាហ៍") + `: ${marks.filter(Boolean).join(" & ")}`}
    id={selectable && node ? `design-${node.id}` : undefined} data-creative-node={selectable ? node?.id : undefined}
    data-layout={props.layout || "intertwined"} data-single={marks.filter(Boolean).length < 2 || undefined}
    style={{ "--pp-letter-font": `var(--creative-font-${english ? props.englishFont || "great-vibes" : props.khmerFont || "moulpali"})`,
      "--pp-second-offset": `${props.secondOffset ?? 8}%`, "--pp-mark-size": node?.style?.fontSize && `${node.style.fontSize}px`,
      color: node?.style?.color, opacity: node?.style?.opacity, width: node?.style?.width && `${node.style.width}%` }}>
    {ornamentalAsset
      ? <img className="pp-monogram-custom" src={ornamentalAsset} alt="" draggable={false} />
      : props.flourish !== "none" && <img className="pp-monogram-frame" data-frame={frame} src={art(frame)} alt="" draggable={false} />}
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
      "--pp-layer-size": style.width && `${style.width}%`, "--pp-layer-image": slot === "paper" ? `url("${encodeURI(src)}")` : undefined,
      opacity: style.opacity }}>
    <img src={src} alt="" draggable={false} decoding="async" />
  </div>;
}

function palaceLayers(stage) {
  return (stage?.children || []).filter(node => node.type === "PALACE_LAYER" && !node.style?.hidden);
}

function PalaceFrame({ stage, selectable = false, part = "full" }) {
  const excluded = new Set(["door-left", "door-right", "plaque"]);
  const layers = palaceLayers(stage).filter(node => !excluded.has(node.props.slot) && (
    part === "full" || (node.props.slot === "paper") === (part === "paper")
  ));
  return <div className={`pp-reading-frame${part === "paper" ? " invitation-canvas__frame" : ""}`}
    data-part={part} data-invitation-frame={part === "paper" || undefined} aria-hidden="true">
    {layers.map(layer => <PalaceArtwork key={layer.id} layer={layer} selectable={selectable} />)}
  </div>;
}

export function PalaceReadingFrame({ stage, motion }) {
  const paper = palaceLayers(stage).find(node => node.props.slot === "paper");
  const texture = safeCreativeAsset(paper?.props.asset);
  return <>
    <PalaceFrame stage={stage} part="paper" />
    <div className="pp-fixed-facade" aria-hidden="true" style={{
      "--pp-facade-paper": texture ? `url("${encodeURI(texture)}")` : undefined,
    }}>
      <PalaceFrame stage={stage} part="facade" />
      <PalaceGarden settings={stage?.props} motion={motion} />
    </div>
  </>;
}

export function PalaceClosing({ content, copy, english }) {
  const customMark = content.brandMark || content.brandMarkUrl || content.design?.brandMark;
  const isDemo = content.isTemplateDemo !== false && !content.hasHostContent && !content.slug;
  const socialSource = content.socialLinks || content.contact || (isDemo ? {
    telegram: 'https://t.me/koupreng',
    tiktok: 'https://www.tiktok.com/@koupreng',
    facebook: 'https://www.facebook.com/koupreng',
    instagram: 'https://www.instagram.com/koupreng',
  } : {});
  const platforms = [
    { id: 'telegram', label: 'Telegram', url: socialSource?.telegram, Icon: FaTelegram },
    { id: 'tiktok', label: 'TikTok', url: socialSource?.tiktok, Icon: FaTiktok },
    { id: 'facebook', label: 'Facebook', url: socialSource?.facebook, Icon: FaFacebookF },
    { id: 'instagram', label: 'Instagram', url: socialSource?.instagram, Icon: FaInstagram },
  ].filter(item => typeof item.url === 'string' && /^https?:\/\//i.test(item.url.trim()));
  const year = formatNumerals(eventToday().slice(0, 4), english ? "latin" : "khmer");
  const titleText = english
    ? (content.thankYouTitleEn || content.thankYouTitle || "Thank you")
    : (content.thankYouTitle || "សូមអរគុណ");
  const messageText = english
    ? (content.thankYouTextEn || content.thankYouText || "Thank you for sharing this special day and for your love and blessings.")
    : (content.thankYouText || "សូមអរគុណចំពោះវត្តមាន ការគាំទ្រ និងពរជ័យដ៏មានតម្លៃរបស់លោកអ្នក។");
  return <footer className="pp-closing" data-locked-closing="true" aria-label={copy("Invitation credits", "ផ្នែកបញ្ចប់ — មិនអាចលុបបាន")}>
    <h2>{titleText}</h2>
    {content.showBrandMark !== false && <InvitationBranding content={content} language={english ? "en" : "kh"} />}
    {!customMark && <>
      <p>{messageText}</p>
      {platforms.length > 0 && (
        <ul className="pp-social-marks" aria-label={copy("Social platforms", "បណ្ដាញសង្គម")}>
          {platforms.map(({ id, label, url, Icon }) => (
            <li key={id} data-platform={id}>
              <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label}>
                <Icon aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
      <small>© {year} {copy("Koupreng", "គូព្រេង")}</small>
    </>}
  </footer>;
}

function PalaceFlight({ cover, kind, poses, variants, group, lane }) {
  const [route, setRoute] = useState((lane + group) % gardenPaths.length);
  const [height, origin, pattern, reach, lift, duration] = gardenPaths[route];
  const side = group ? (origin === "left" ? "right" : "left") : origin;
  const close = closeFlightLanes.includes(lane);
  const path = close ? pattern : "nectar";
  const image = art(close ? poses[route % poses.length] : variants[route % variants.length]);

  return <span key={route} className="pp-flight" data-creature={kind} data-side={side} data-path={path} data-distant={!close || undefined}
    onAnimationEnd={event => {
      if (event.target === event.currentTarget) setRoute((route + (close ? 5 : 7)) % gardenPaths.length);
    }}
    style={{
      "--pp-height": `${height + group * 2}%`, "--pp-lift": `${lift * (close ? 1 : .75)}svh`,
      "--pp-reach": `${path === "cross" ? reach : Math.min(reach, close ? (cover ? 22 : 18) : 12)}cqi`,
      "--pp-flight-size": `${(close ? (group ? 20 : 25) : (group ? 12 : 17)) + (lane % 4) * 3}px`,
      "--pp-cycle": `${duration + group * 1.45 + (close ? 0 : 2.1)}s`,
      "--pp-delay": `${close ? (lane % 7) * .71 + group * .9 : 2.8 + lane * .64 + group * 1.4}s`,
      "--pp-wingbeat": `${(group ? 410 : 142) + (lane % 5) * (group ? 37 : 18)}ms`,
    }}>
    <span className="pp-flight-facing" data-wing-strip={close || undefined}>
      <img src={image} alt="" decoding="async" draggable={false} />
    </span>
  </span>;
}

function PalaceGarden({ cover = false, motion = true, settings }) {
  const garden = useRef(null);
  const enabled = settings?.gardenEffects !== false;
  const reduced = usePrefersReducedMotion();
  const animate = motion && !reduced;
  useEffect(() => {
    const scene = garden.current;
    if (!animate || !scene) return;
    scene.setAttribute("data-nearby", "");
    if (typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(([entry]) => {
      scene.toggleAttribute("data-nearby", entry.isIntersecting);
    });
    observer.observe(scene);
    return () => observer.disconnect();
  }, [enabled, animate]);
  if (!enabled) return null;

  const assets = {
    "mauve-spray": settings?.flowerLeftAccent, "rose-canopy": settings?.flowerCanopy, "wine-spray": settings?.flowerRightAccent,
    "corner-roses": settings?.flowerCorner,
  };
  const customHem = safeCreativeAsset(settings?.flowerHem);
  const coverBouquets = [
    [safeCreativeAsset(settings?.flowerCanopy) ? "canopy" : "cover-drape", safeCreativeAsset(settings?.flowerCanopy) ? "rose-canopy" : "arch-floral-drape"],
    ["head-left", "corner-roses"], ["head-center", "rose-canopy"], ["head-right", "corner-roses"],
    safeCreativeAsset(settings?.flowerLeftAccent) ? ["lower-left", "mauve-spray"] : ["trail-left", "column-floral-trail"],
    safeCreativeAsset(settings?.flowerRightAccent) ? ["lower-right", "wine-spray"] : ["trail-right", "column-floral-trail"],
    ...(!customHem ? [
      ["cover-base-inset-left", "velvet-spray"], ["cover-base-inset-right", "rose-swag"],
      ["cover-base-left", "rose-swag"], ["cover-base-center", "rose-swag"], ["cover-base-right", "velvet-spray"],
    ] : []),
    ...(safeCreativeAsset(settings?.flowerCorner) ? [["corner-left", "corner-roses"], ["corner-right", "corner-roses"]] : []),
  ];
  const bouquets = cover ? coverBouquets : gardenBouquets;
  const hem = customHem || (cover ? art("petal-border") : "");
  return <div ref={garden} className="pp-garden" data-cover={cover || undefined} data-move={animate || undefined} aria-hidden="true">
    {bouquets.map(([position, name]) => <img className="pp-spray" data-position={position} key={position}
      src={safeCreativeAsset(assets[name]) || art(name)} alt="" decoding="async" loading={cover ? "eager" : "lazy"} draggable={false} />)}
    {hem && <img className="pp-spray" data-position="hem" data-full-border={!customHem || undefined}
      src={hem} alt="" decoding="async" draggable={false} />}
    {animate && gardenWildlife.flatMap(([kind, poses, variants], group) => gardenPaths.map(([height], lane) =>
      <PalaceFlight key={`${kind}-${height}`} cover={cover} kind={kind} poses={poses} variants={variants} group={group} lane={lane} />))}
    {animate && (cover ? gardenGlints.filter((_, index) => index % 2 === 0) : gardenGlints).map(([height, x], index) =>
      <span className="pp-garden-glint" key={height}
        style={{ "--pp-height": `${height}%`, "--pp-edge": `${x}%`,
          "--pp-offset": `${-index * 1.9}s`, "--pp-glint-cycle": `${7.8 + (index % 4) * 1.1}s` }} />)}
  </div>;
}

export function PalaceDivider() {
  return <div className="pp-divider" aria-hidden="true">
    <svg viewBox="0 0 84 28" width="62" height="22" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round">
      {[false, true].map(mirror => <path key={String(mirror)} transform={mirror ? "translate(84 0) scale(-1 1)" : undefined}
        d="M42 17C32 3 20 3 14 8c-7 6 0 16 7 11 4-3 0-8-4-6M5 16c-7 1-3 9 3 7 5-2 1-6-1-4M42 19c-6 3-15 5-18-1M31 8c3-1 6 0 8 3" />)}
      <path d="M42 4c-7 5-6 10 0 15 6-5 7-10 0-15Z" />
    </svg>
  </div>;
}

export function PalaceCoupleNames({ content, copy }) {
  const groom = content.groom || content.groomName;
  const bride = content.bride || content.brideName;
  if (!groom && !bride) return null;
  return <div className="pp-formal-couple" data-pair={Boolean(groom && bride) || undefined}>
    {groom && <div><span>{copy("The groom", "កូនប្រុសនាម")}</span><h3>{[content.groomHonorific, groom].filter(Boolean).join(" ")}</h3></div>}
    {groom && bride && <span className="pp-couple-joining">
      <Heart className="pp-couple-heart" fill="currentColor" aria-hidden="true" />
      <span>{copy("&", "ជាគូហ្នឹង")}</span>
    </span>}
    {bride && <div><span>{copy("The bride", "កូនស្រីនាម")}</span><h3>{[content.brideHonorific, bride].filter(Boolean).join(" ")}</h3></div>}
  </div>;
}

export function PalaceFormalDate({ content, english, text }) {
  const date = formatEventDate(content.eventDate, english);
  const time = formatEventTime(content.eventTime, english);
  return <div className="pp-formal-date">
    {(date || time) && <h2>
      {date && <time dateTime={content.eventDate}>{english ? date : `ថ្ងៃ${date}`}</time>}
      {date && time && (english ? " at " : " វេលាម៉ោង ")}
      {time && <span>{time}</span>}
    </h2>}
    <KhmerLunarDate content={content} english={english} className="pp-date-lunar" />
    {text && !["The wedding day", "ថ្ងៃមង្គលការ"].includes(text) && <p>{text}</p>}
    {content.venueName && <p>{content.venueName}</p>}
  </div>;
}

function PalaceOpeningBackdrop({ photo, focalPoint }) {
  const [failed, setFailed] = useState("");
  const src = failed === photo ? PALACE_OPENING_PHOTO : photo;
  return <div className="pp-opening-backdrop" data-default-photo={src === PALACE_OPENING_PHOTO || undefined} aria-hidden="true">
    <img src={src} alt="" decoding="async" fetchPriority="low" draggable={false}
      style={{ objectPosition: `${src === PALACE_OPENING_PHOTO ? 54 : 50}% ${{ top: 22, bottom: 78 }[focalPoint] || 50}%` }}
      onError={photo === PALACE_OPENING_PHOTO ? undefined : () => setFailed(photo)} />
  </div>;
}

export function PalaceOpening({ stage, opening, content, english, copy, phase, seek, editor, motion, action }) {
  const scene = useRef(null);
  const settings = stage?.props || {};
  const playing = phase === "sequence" || typeof seek === "number" && seek > 0;
  const layers = palaceLayers(stage);
  const monogram = (stage?.children || []).find(node => node.type === "PALACE_MONOGRAM" && !node.style?.hidden);
  const names = palaceShortNames(content, english, monogram?.props).filter(Boolean);
  const guest = content.guest?.guestName || content.guestName;
  const duration = opening.duration ?? 8000;
  const { doorStart, doorEnd, nameStart, nameEnd, fade, handoff } = palaceOpeningTiming(duration, settings);
  const zoomDuration = Math.max(240, handoff - doorEnd);
  const lightStart = Math.max(doorEnd, handoff - 350);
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
      "--pp-zoom-start": `${doorEnd}ms`, "--pp-zoom-duration": `${zoomDuration}ms`,
      "--pp-light-start": `${lightStart}ms`, "--pp-light-duration": `${Math.max(440, handoff + fade - lightStart)}ms`,
      "--pp-perspective": `${settings.perspective ?? 860}px`, "--pp-angle": `${settings.doorAngle ?? 78}deg`,
      "--pp-travel": `${settings.doorTravel ?? 62}%`, "--pp-easing": settings.easing || "ease-in-out",
      "--pp-name-font": `var(--creative-font-${english ? settings.englishFont || "great-vibes" : settings.khmerFont || "moulpali"})`,
    }}>
    <div className="pp-forward-scene">
      <PalaceFrame stage={stage} selectable={editor} />
      <PalaceOpeningBackdrop photo={palaceOpeningPhoto(content.coverImage, content.templateThumbnailUrl)} focalPoint={content.coverFocalPoint} />
      <div className="pp-door-aperture" aria-hidden="true">{doors.map(layer => <PalaceArtwork key={layer.id} layer={layer} selectable={editor} />)}</div>
      <PalaceGarden cover motion={motion} settings={settings} />
    </div>
    <div className="pp-closed-copy" inert={playing || undefined} aria-hidden={playing || undefined}>
      <div className="pp-closed-title">
        <PalaceMonogram node={monogram} content={content} english={english} copy={copy} selectable={editor} />
        <h1>{localizedCreativeText(opening, english, "title") || content.title || copy("Wedding Invitation", "សិរីមង្គលអាពាហ៍ពិពាហ៍")}</h1>
      </div>
      <div className="pp-closed-guest">
        <p>{localizedCreativeText(settings, english, "guestLabel") || copy("With honor, we invite", "សូមគោរពអញ្ជើញ")}</p>
        <div className="pp-guest-plaque" data-custom={layers.some(layer => layer.props.slot === "plaque") || undefined}>
          {layers.filter(layer => layer.props.slot === "plaque").map(layer => <PalaceArtwork key={layer.id} layer={layer} selectable={editor} />)}
          <strong>{guest || copy("Honored guest", "ភ្ញៀវកិត្តិយស")}</strong>
        </div>
        {content.eventDate && <p className="pp-cover-meta"><CalendarDays size={15} aria-hidden="true" />
          <span><time dateTime={content.eventDate}>{formatEventDate(content.eventDate, english)}</time>
            {content.eventTime && <> · {formatEventTime(content.eventTime, english)}</>}</span></p>}
        {content.venueName && <p className="pp-cover-meta"><MapPin size={15} aria-hidden="true" /><span>{content.venueName}</span></p>}
        {action}
      </div>
    </div>
    {playing && <div className="pp-names" aria-hidden={editor ? undefined : true}>
      {names.map((name, index) => <strong key={index}>{name}</strong>)}
      <p>{localizedCreativeText(settings, english, "caption") || "Save the Date"}</p>
      {content.eventDate && <time dateTime={content.eventDate}>{formatEventDate(content.eventDate, english)}</time>}
    </div>}
    {playing && <div className="pp-dissolve" aria-hidden="true">
      {entranceGlints.map(([left, top], index) => <i key={left} className="pp-entrance-glint" style={{
        left: `${left}%`, top: `${top}%`, "--pp-glint-delay": `${index * 28}ms`, "--pp-glint-size": `${6 + index % 4 * 3}px`,
      }} />)}
    </div>}
  </div>;
}

export function PalaceCountdown({ content, props, copy, english, showLunarDate }) {
  const event = resolveEvent(content);
  const heading = localizedCreativeText(props, english) || copy("Counting Down to the Big Day", "រាប់ថយក្រោយដល់ថ្ងៃមង្គលការ");
  const numerals = english ? "latin" : "khmer";
  return <div className="pp-countdown">
    <h2>{heading}</h2>
    {event.instant !== null && <WeddingCountdown instant={event.instant} english={english} numerals={numerals}
      completed={<span className="pp-married"><span className="pp-celebration-icon"><Sparkles size={22} aria-hidden="true" /></span>
        <strong>{localizedCreativeText(props, english, "completed") || copy("We’re married!", "យើងបានរៀបអាពាហ៍ពិពាហ៍ហើយ!")}</strong></span>} />}
    {event.validDate && <>
      <time dateTime={event.date}>{formatEventDate(event.date, english)}</time>
      {showLunarDate && <KhmerLunarDate date={event.date} english={english} />}
      <EventCalendar date={event.date} english={english} numerals={numerals} heartMarker />
    </>}
  </div>;
}

export function PalaceControls({ copy, english, onLanguageChange, music, audioRef, title, artist, coverMotion, openingSkip, backAction }) {
  const [muted, setMuted] = useState(false);
  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !audioRef.current.muted;
    setMuted(audioRef.current.muted);
  };
  return <div className="pp-controls">
    <div className="pp-music">
      {backAction}
      {music.hasMusic && <>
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
      </>}
      {coverMotion && <PalaceMotionButton copy={copy} paused={coverMotion.paused} togglePause={coverMotion.toggle} />}
    </div>
    <div className="pp-controls-end">
      {openingSkip}
      {onLanguageChange && <button type="button" onClick={() => onLanguageChange(english ? "km" : "en")}
        aria-label={copy("Read in Khmer", "អានជាភាសាអង់គ្លេស")}><Languages size={16} aria-hidden="true" />{english ? "KH" : "EN"}</button>}
    </div>
  </div>;
}

function PalaceMotionButton({ copy, paused, togglePause }) {
  return <button type="button" className="pp-pause-effects" aria-pressed={paused} aria-label={copy("Pause effects", "ផ្អាកចលនា")} onClick={togglePause}>
    {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
  </button>;
}

export function PalaceNavigation({ copy, entries, paused, togglePause }) {
  const ref = useRef(null);
  const trigger = useRef(null);
  const destination = useRef(null);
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
    {togglePause && <PalaceMotionButton copy={copy} paused={paused} togglePause={togglePause} />}
    {entries.length > 0 && <><button type="button" className="pp-section-trigger" ref={trigger} aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")} onClick={() => ref.current.showModal()}><List size={20} /></button>
    <dialog ref={ref} className="pp-menu" aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}
      onClose={() => { (destination.current || trigger.current)?.focus({ preventScroll: true }); destination.current = null; }}
      onClick={event => { if (event.target === event.currentTarget) ref.current.close(); }}>
      <nav><header><strong>{copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}</strong>
        <button type="button" onClick={() => ref.current.close()} aria-label={copy("Close sections", "បិទផ្នែក")}><X size={18} /></button></header>
        {entries.map(({ id, label, Icon }) => <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}
          onClick={() => { destination.current = document.getElementById(id); ref.current.close(); }}><Icon size={16} aria-hidden="true" />{label}</a>)}
      </nav>
    </dialog></>}
  </div>;
}

export function PalaceOpenIcon() {
  return <Heart size={15} fill="currentColor" aria-hidden="true" />;
}
