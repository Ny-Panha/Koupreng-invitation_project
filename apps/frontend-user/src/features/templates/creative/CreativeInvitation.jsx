import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, BookOpen, CalendarDays, Gift, Heart, Images, List, MapPin, Timer } from "lucide-react";
import GalleryGrid from "../shared/Gallery/GalleryGrid";
import ProgramTimeline from "../shared/ProgramTimeline";
import SaveTheDate from "../shared/SaveTheDate";
import TemplateGift from "../experience/components/sections/TemplateGift";
import TemplateRsvp from "../experience/components/sections/TemplateRsvp";
import { safeIntroMedia } from "../shared/cinematicIntro";
import { formatEventDate, formatEventTime } from "../shared/eventDateTime";
import { compatibleCreativeOverrides, creativeAssetInfo, creativeComponents, localizedCreativeText, safeCreativeAsset } from "./creativeDocument";
import { BotanicalEmblem, BotanicalNavigation, CreativeMap, OrnateCover } from "./BotanicalScenes";
import "./creative-invitation.css";
import "./creative-fonts.css";

const FONTS = { serif: "Georgia, 'Kantumruy Pro', serif", sans: "'Kantumruy Pro', system-ui, sans-serif", khmer: "'Moul', 'Kantumruy Pro', serif" };
const BREAKPOINTS = [["mobile", "m"], ["tablet", "t"], ["desktop", "d"]];
const NAV = { EVENT_DETAILS: [CalendarDays, "Details", "កាលបរិច្ឆេទ"], SCHEDULE: [List, "Agenda", "កម្មវិធី"],
  MAP: [MapPin, "Venue", "ទីតាំង"], GALLERY: [Images, "Photos", "រូបថត"], RSVP: [Heart, "RSVP", "វត្តមាន"] };
const BOTANICAL_NAV = { ...NAV, COUNTDOWN: [Timer, "Calendar", "ប្រតិទិន"], BANK_QR: [Gift, "Gifts", "ចំណងដៃ"], STORY: [BookOpen, "Story", "រឿងរ៉ាវ"] };

const font = key => key && (FONTS[key] ?? `var(--creative-font-${key})`);

function galleryImages(content, props, english) {
  if (content.gallery?.length) return content.gallery;
  return [props.asset, props.assetTwo, props.assetThree].map(safeCreativeAsset).filter(Boolean).map(url => {
    const asset = creativeAssetInfo(url);
    return { url, alt: english ? asset?.alt : asset?.altKm };
  });
}

function visibleNodes(nodes, hidden) {
  return nodes.flatMap(node => hidden.has(node.id) || node.style?.hidden ? [] : [node, ...visibleNodes(node.children || [], hidden)]);
}

const DEMO_DATA = {
  en: { title: "An evening in the garden", guestName: "Honored Guest", hostName: "The Chan family", groomName: "Dara", brideName: "Maly",
    eventDate: "2028-11-18", eventTime: "17:00", venueName: "The Garden Pavilion", venueAddress: "Phnom Penh, Cambodia",
    storyText: "Please join us for a celebration with the people we love.", schedule: [
      { id: "arrival", title: "Welcome", time: "17:00" }, { id: "dinner", title: "Dinner", time: "18:30" },
    ] },
  km: { title: "ពិធីជប់លៀងក្នុងសួន", guestName: "ភ្ញៀវកិត្តិយស", hostName: "ក្រុមគ្រួសារចាន់", groomName: "ដារ៉ា", brideName: "ម៉ាលី",
    eventDate: "2028-11-18", eventTime: "17:00", venueName: "សាលក្នុងសួន", venueAddress: "ភ្នំពេញ កម្ពុជា",
    storyText: "សូមអញ្ជើញចូលរួមអបអរសាទរជាមួយក្រុមគ្រួសារ និងមិត្តភក្តិ។", schedule: [
      { id: "arrival", title: "ទទួលភ្ញៀវ", time: "17:00" }, { id: "dinner", title: "ពិសាអាហារ", time: "18:30" },
    ] },
};

function cssValues(values = {}, suffix = "") {
  const result = {};
  const set = (key, value) => { if (value !== undefined) result[`--ci-${key}${suffix}`] = value; };
  for (const key of ["color", "align", "weight", "opacity"]) set(key, values[key]);
  const texture = safeCreativeAsset(values.texture);
  const gradient = values.gradient ? `linear-gradient(150deg, ${values.background || "transparent"}, ${values.gradient})` : "";
  const tiling = values.repeatTexture ? "center / auto repeat" : "center / cover no-repeat";
  set("paper", texture ? `url("${encodeURI(texture)}") ${tiling} ${values.background || "transparent"}` : gradient || values.background);
  set("font", font(values.font));
  set("size", values.fontSize === undefined ? undefined : `${values.fontSize}px`);
  set("leading", values.leading);
  set("tracking", values.tracking === undefined ? undefined : `${values.tracking}px`);
  set("padding", values.padding === undefined ? undefined : `${values.padding}px`);
  set("gap", values.gap === undefined ? undefined : `${values.gap}px`);
  set("width", values.width === undefined ? undefined : `${values.width}%`);
  set("radius", values.radius === undefined ? undefined : `${values.radius}px`);
  set("border", values.border === undefined ? undefined : `1px solid ${values.border}`);
  set("shadow", values.shadow === undefined ? undefined : values.shadow ? "0 10px 28px #0002" : "none");
  set("columns", values.columns === undefined ? undefined : Math.round(values.columns));
  set("display", values.hidden === undefined ? undefined : values.hidden ? "none" : "block");
  return result;
}

function useMotionVisibility(ref, motion) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (motion?.trigger !== "scroll" || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([item]) => {
      if (item.isIntersecting) {
        setSeen(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [motion, ref]);
  return motion?.trigger !== "scroll" || seen;
}

function BoundImage({ src, alt, eager = false }) {
  const metadata = creativeAssetInfo(src);
  return src ? <img src={src} alt={alt || ""} width={metadata?.width} height={metadata?.height}
    loading={eager ? "eager" : "lazy"} decoding="async" /> : null;
}

function CreativeNode({ node, context }) {
  const { content, english, copy, hidden, motionOff, editor, selected, onSelect, children, useTemplateLink } = context;
  const { id, type, props, style, responsive, motion } = node;
  const ref = useRef(null);
  const inView = useMotionVisibility(ref, motion);
  if (hidden.has(id)) return null;
  const binding = (
    props.binding && ({
      "event.title": content.title,
      "event.date": content.eventDate && formatEventDate(content.eventDate, english),
      "event.time": content.eventTime && formatEventTime(content.eventTime, english),
      "event.venue": content.venueName, "event.address": content.venueAddress,
      "event.story": content.storyText || content.story,
      "host.name": content.hostName, "wedding.groom": content.groomName || content.groom,
      "wedding.bride": content.brideName || content.bride, "guest.name": content.guest?.guestName || content.guestName,
    })[props.binding]
  );
  const text = binding || localizedCreativeText(props, english);
  const caption = localizedCreativeText(props, english, "caption");
  const asset = safeCreativeAsset(props.asset);
  const photo = safeIntroMedia(content.coverImage);
  const directions = safeIntroMedia(content.googleMapUrl);
  let body;
  switch (type) {
    case "GROUP": body = <div className="ci-group">{node.children?.map(child => <CreativeNode key={child.id} node={child} context={context} />)}</div>; break;
    case "HEADING": body = text && <h2>{text}</h2>; break;
    case "CUSTOM_TEXT": case "CLOSING": body = text && <p>{text}</p>; break;
    case "CUSTOM_IMAGE": body = <BoundImage src={props.coverPhoto ? photo || asset : asset} alt={props.alt} />; break;
    case "VIDEO": body = asset && <video src={asset} controls preload="none" playsInline aria-label={props.alt || copy("Video", "វីដេអូ")} />; break;
    case "AUDIO": body = asset && <audio src={asset} controls preload="none" aria-label={props.alt || copy("Audio", "សំឡេង")} />; break;
    case "DIVIDER": body = <hr />; break;
    case "SPACER": body = <div className="ci-spacer" aria-hidden="true" />; break;
    case "ORNAMENT": body = <div className="ci-ornament"><BoundImage src={asset || "/creative-assets/garden-sprig.webp"} alt="" /></div>; break;
    case "HERO_COVER": body = <header className="ci-hero"><BoundImage src={props.coverPhoto !== false ? photo || asset : asset} alt={props.alt} eager /><h1>{text || content.title || copy("You’re invited", "សូមអញ្ជើញចូលរួម")}</h1>
      {(content.guest?.guestName || content.guestName) && <p>{content.guest?.guestName || content.guestName}</p>}</header>; break;
    case "ORNATE_COVER": body = <OrnateCover props={props} content={content} english={english} copy={copy} photo={photo}
      details={context.details} motionOff={motionOff} />; break;
    case "MONOGRAM": case "TITLE_LOCKUP": body = <BotanicalEmblem props={props} content={content} english={english} title={type === "TITLE_LOCKUP"} />; break;
    case "EVENT_DETAILS": body = (content.eventDate || content.eventTime) && <><h2>{text || copy("When", "កាលបរិច្ឆេទ")}</h2>
      <p>{[content.eventDate && formatEventDate(content.eventDate, english), content.eventTime && formatEventTime(content.eventTime, english)].filter(Boolean).join(" · ")}</p></>; break;
    case "SCHEDULE": body = (content.schedule?.length > 0 || content.programDays?.length > 0) && <><h2>{text || copy("Program", "កម្មវិធី")}</h2><ProgramTimeline content={content} english={english} idPrefix={id} /></>; break;
    case "MAP": body = (content.venueName || content.venueAddress) && <CreativeMap content={content} props={props} copy={copy}
      english={english} title={text} previousDirections={directions} />; break;
    case "GALLERY": {
      const images = galleryImages(content, props, english);
      body = images.length > 0 && <><h2>{text || copy("Photos", "រូបថត")}</h2><GalleryGrid images={images}
        className={`ci-gallery${props.editorial ? " ci-gallery-editorial" : ""}`} /></>;
      break;
    }
    case "COUNTDOWN": body = content.eventDate && <SaveTheDate content={content} />; break;
    case "FAMILY": {
      const names = [content.groomFather, content.groomMother, content.brideFather, content.brideMother].filter(Boolean);
      body = names.length > 0 && <><h2>{text || copy("Our families", "ក្រុមគ្រួសារ")}</h2><ul className="ci-family">{names.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}</ul></>;
      break;
    }
    case "DRESS_CODE": {
      const dress = content.dressCode;
      const colors = (Array.isArray(dress?.colors) ? dress.colors : []).filter(color => /^#[0-9a-f]{6}$/i.test(color));
      const description = english ? dress?.descriptionEn || dress?.description : dress?.description || dress?.descriptionEn;
      body = (colors.length > 0 || description) && <><h2>{copy("Dress code", "សម្លៀកបំពាក់")}</h2>{description && <p>{description}</p>}
        <div className="ci-swatches" aria-hidden="true">{colors.map((color, index) => <span key={`${color}-${index}`} style={{ background: color }} />)}</div></>;
      break;
    }
    case "STORY": {
      const story = content.storyText || content.story;
      body = (story || caption) && <><h2>{text || copy("Our story", "រឿងរ៉ាវរបស់យើង")}</h2><p>{story || caption}</p></>;
      break;
    }
    case "BANK_QR": body = content.gift?.length > 0 && <>{text && <h2>{text}</h2>}{caption && <p>{caption}</p>}<TemplateGift content={content} /></>; break;
    case "RSVP": body = children || (content.hasHostContent ? null : <TemplateRsvp useTemplateLink={useTemplateLink} language={english ? "en" : "km"} />); break;
    case "WISHES": body = <><h2>{copy("Guest wishes", "ពាក្យជូនពរ")}</h2><p>{copy("You can leave a private message with your RSVP.", "អ្នកអាចផ្ញើពាក្យជូនពរឯកជនជាមួយការបញ្ជាក់វត្តមាន។")}</p></>; break;
    default: return null;
  }
  if (!body && !editor) return null;

  const styles = { ...cssValues(style) };
  for (const [name, suffix] of BREAKPOINTS) Object.assign(styles, cssValues(responsive?.[name], `-${suffix}`));
  if (motion) {
    styles["--ci-duration"] = `${motion.duration ?? 600}ms`;
    styles["--ci-delay"] = `${motion.delay ?? 0}ms`;
    styles["--ci-ease"] = motion.easing || "ease-out";
  }
  return <section ref={ref} id={`design-${id}`} tabIndex={context.botanical && Object.hasOwn(BOTANICAL_NAV, type) ? -1 : undefined}
    className="ci-node" data-creative-node={id} data-creative-type={type}
    data-motion={inView && !motionOff && motion && (motion.trigger !== "open" || context.opened) ? motion.preset : undefined}
    data-selected={editor && selected === id ? "true" : undefined} style={styles}>
    {editor && <button className="ci-select-node" type="button" onClick={() => onSelect(id)} aria-pressed={selected === id}>
      {copy("Select", "ជ្រើសរើស")} {context.labels[type]?.[english ? "en" : "km"] || type}
    </button>}
    {body || (editor && <div className="ci-empty-node" />)}
  </section>;
}

function CeremonialGate({ artwork, greeting, english, eventName, guestName, duration }) {
  const gate = artwork || "/creative-assets/ceremonial-gate.webp";
  return <div className="ci-gate" style={{ "--ci-gate-duration": `${duration}ms` }}>
    <img className="ci-gate-frame" src="/creative-assets/ceremonial-gold-border.webp" alt="" />
    <div className="ci-gate-door ci-gate-door-left" aria-hidden="true">
      <img src={gate} alt="" fetchPriority="high" />
    </div>
    <div className="ci-gate-door ci-gate-door-right" aria-hidden="true">
      <img src={gate} alt="" />
    </div>
    <img className="ci-gate-petals" src="/creative-assets/lotus-petals.webp" alt="" />
    <div className="ci-gate-label">
      <p lang={english && greeting ? "en" : "km"}>{greeting || "សិរីសួរស្តី"}</p>
      <h1>{eventName}</h1>
      {guestName && <p className="ci-gate-guest">{guestName}</p>}
    </div>
  </div>;
}

export default function CreativeInvitation({ document, content: supplied = {}, premium = false, language = "en",
  demo = false, editor = false, selected, onSelect, labels = {}, forceOpen, replay = 0, children, useTemplateLink, backLink }) {
  const english = language.toLowerCase() === "en";
  const copy = (en, km) => english ? en : km;
  const content = demo ? { ...DEMO_DATA[english ? "en" : "km"], languageMode: english ? "EN" : "KH" } : supplied;
  const overrides = compatibleCreativeOverrides(document, supplied.creativeOverrides, premium);
  const theme = { ...document.theme, ...overrides };
  const opening = document.opening?.enabled;
  const gate = document.opening?.style === "ceremonial-gate";
  const botanical = document.opening?.style === "botanical-cinematic";
  const duration = document.opening?.duration ?? (botanical ? 4300 : gate ? 1100 : 900);
  const [phase, setPhase] = useState("cover");
  const [scene, setScene] = useState(0);
  const headingRef = useRef(null);
  const openingButton = useRef(null);
  const skipButton = useRef(null);
  const navigateToContent = useRef(false);
  const heldOpen = forceOpen === true || editor || !opening;
  const coverVisible = !heldOpen && phase !== "main";
  const motionOff = overrides.motion === false || (editor && !replay);
  const hidden = new Set(overrides.hidden || []);
  const appearing = botanical ? visibleNodes(document.components, hidden) : [];
  const introCover = appearing.find(node => node.type === "ORNATE_COVER");
  const introScenes = appearing.filter(node => node.type === "MONOGRAM" || node.type === "TITLE_LOCKUP");
  const numberOfScenes = 1 + introScenes.length;
  useEffect(() => {
    if (phase !== "sequence") return;
    const timer = setTimeout(() => setPhase("main"), duration);
    return () => clearTimeout(timer);
  }, [phase, duration]);
  useEffect(() => {
    if (!botanical || phase !== "sequence" || scene >= numberOfScenes - 1) return;
    const timer = setTimeout(() => setScene(scene + 1), duration / numberOfScenes);
    return () => clearTimeout(timer);
  }, [botanical, phase, scene, numberOfScenes, duration]);
  useEffect(() => {
    if (!coverVisible && navigateToContent.current) {
      navigateToContent.current = false;
      headingRef.current?.focus();
    }
  }, [coverVisible]);
  const open = (skip = false) => {
    navigateToContent.current = true;
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const immediate = skip || reduce || overrides.motion === false || duration === 0;
    if (!immediate) skipButton.current?.focus();
    setScene(0);
    setPhase(immediate ? "main" : "sequence");
  };
  const usableNav = node => ({
    EVENT_DETAILS: Boolean(content.eventDate || content.eventTime),
    COUNTDOWN: Boolean(content.eventDate),
    SCHEDULE: Boolean(content.schedule?.length || content.programDays?.length),
    MAP: Boolean(content.venueName || content.venueAddress),
    GALLERY: Boolean(galleryImages(content, node.props, english).length),
    BANK_QR: Boolean(content.gift?.length),
    STORY: Boolean(content.storyText || content.story || localizedCreativeText(node.props, english, "caption")),
    RSVP: Boolean(children || !content.hasHostContent),
  })[node.type];
  const nodeContext = { content, english, copy, hidden, motionOff, botanical,
    details: appearing.find(node => node.type === "EVENT_DETAILS" && usableNav(node))?.id,
    editor, selected, onSelect, labels, opened: opening && !coverVisible, children, useTemplateLink };
  const navigation = botanical ? BOTANICAL_NAV : NAV;
  const nav = document.navigation && (botanical ? appearing : creativeComponents(document.components)).filter(node =>
    Object.hasOwn(navigation, node.type) && !hidden.has(node.id) && !node.style?.hidden && (!botanical || usableNav(node)));
  const coverName = english ? document.opening?.title : document.opening?.titleKm;
  const openLabel = english ? document.opening?.label : document.opening?.labelKm;
  const openingArt = safeCreativeAsset(gate ? document.opening?.gateArtwork : document.opening?.artwork);
  const eventName = content.title || copy("You’re invited", "សូមអញ្ជើញចូលរួម");
  const guestName = content.guest?.guestName || content.guestName;
  const currentScene = introScenes[scene - 1];
  const openButton = <button ref={openingButton} type="button" className="ci-action ci-open" disabled={phase !== "cover"} onClick={() => open()}>
    {openLabel || copy("Open invitation", "បើកសំបុត្រអញ្ជើញ")} <ArrowDown size={15} aria-hidden="true" />
  </button>;
  const links = nav && nav.map(node => {
    const [Icon, en, km] = navigation[node.type];
    return <a key={node.id} href={`#design-${node.id}`}><Icon size={16} aria-hidden="true" /><span>{copy(en, km)}</span></a>;
  });
  return <main className="creative-invitation" data-template-renderer="creative" data-botanical={botanical || undefined} lang={english ? "en" : "km"} style={{
    "--ci-theme-background": theme.background, "--ci-theme-color": theme.color, "--ci-accent": theme.accent,
    "--ci-theme-font": font(theme.font),
  }}>
    {coverVisible ? <div className={botanical ? "ci-opening ci-botanical-opening" : "ci-opening"} data-phase={phase}>
      {botanical && introCover ? <>
        {phase === "cover" && coverName && <p className="ci-botanical-greeting">{coverName}</p>}
        {phase === "sequence" && currentScene ? <div className="ci-botanical-interlude" data-type={currentScene.type}
          key={currentScene.id} style={cssValues(currentScene.style)}>
          <BotanicalEmblem props={currentScene.props} content={content} english={english} title={currentScene.type === "TITLE_LOCKUP"} />
        </div> : <OrnateCover props={{ ...introCover.props, asset: openingArt || introCover.props.asset }} content={content}
          english={english} copy={copy} photo={safeIntroMedia(content.coverImage)} scene={phase === "cover" ? "welcome" : "landscape"}>
          {phase === "cover" && openButton}
        </OrnateCover>}
      </> : <>{gate ? <CeremonialGate artwork={openingArt} greeting={coverName} english={english}
        eventName={eventName} guestName={guestName} duration={duration} /> : <>
        {openingArt && <img className="ci-opening-ornament" src={openingArt} alt="" fetchPriority="high" />}
        <h1>{coverName || eventName}</h1>
        {guestName && <p>{guestName}</p>}
      </>}{openButton}</>}
      <button ref={skipButton} type="button" className="ci-skip" onClick={() => open(true)}>{copy("Skip opening", "រំលងការបើក")}</button>
    </div> : <>
      <div tabIndex={-1} ref={headingRef} className="ci-focus" role="region" aria-label={copy("Invitation content", "ខ្លឹមសារសំបុត្រអញ្ជើញ")} />
      <div className="ci-composition" key={replay}>
        {document.components.map(node => <CreativeNode key={node.id} node={node} context={nodeContext} />)}
      </div>
      {opening && !heldOpen && <button className="ci-skip ci-replay" type="button" onClick={() => {
        setPhase("cover");
        requestAnimationFrame(() => { openingButton.current?.focus(); window.scrollTo(0, 0); });
      }}>{copy("Replay opening", "បើកម្ដងទៀត")}</button>}
      {useTemplateLink && <footer className="ci-footer"><Link className="ci-action" to={useTemplateLink}>{copy("Use this template", "ប្រើគំរូនេះ")}</Link>
        <Link to={backLink || "/templates"}>{copy("Browse templates", "មើលគំរូ")}</Link></footer>}
      {!!nav?.length && !editor && (botanical ? <BotanicalNavigation copy={copy}>{links}</BotanicalNavigation>
        : <nav className="ci-nav" aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}>{links}</nav>)}
    </>}
  </main>;
}
