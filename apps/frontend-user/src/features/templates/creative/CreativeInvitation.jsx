import DemoWeddingGift from '../shared/v10/DemoWeddingGift';
import { Fragment, lazy, Suspense, startTransition, useCallback, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, BookOpen, CalendarDays, Download, Gift, Heart, Images, Languages, List, MapPin, Play, Pointer, QrCode, SkipForward, Timer } from "lucide-react";
import { PageSkeleton } from "@/shared/ui/LoadingState";
import GalleryGrid from "../shared/Gallery/GalleryGrid";
import ProgramTimeline from "../shared/ProgramTimeline";
import SaveTheDate from "../shared/SaveTheDate";
import KhmerLunarDate from "../shared/KhmerLunarDate";
import FamilyNames from "../shared/FamilyNames";
import { BOTANICAL_MUSIC_URL, MUSIC_TRACKS, PALACE_MUSIC_URL } from "@/shared/data/musicTracks";
import { ROYAL_GARDEN_DEMO_PHOTOS } from "../shared/royalGardenDemo";
import { KHMER_FLORAL_GOLD_TEMPLATE } from "../data/templatesData";
import TemplateGift from "../experience/components/sections/TemplateGift";
import InvitationMenuSection from "../shared/menu/InvitationMenuSection";
import TemplateRsvp from "../experience/components/sections/TemplateRsvp";
import { useTemplateMusicController } from "../experience/hooks/useTemplateMusicController";
import { safeIntroMedia } from "../shared/cinematicIntro";
import { DEFAULT_EVENT_TIMEZONE, formatEventDate, formatEventTime } from "../shared/eventDateTime";
import PublicRsvpForm from "../../invitations/PublicRsvpForm";
import { compatibleCreativeOverrides, creativeAssetInfo, creativeComponents, isMatchaPresentation, isPalacePresentation, localizedCreativeText, palaceOpeningTiming, safeCreativeAsset } from "./creativeDocument";
import { BotanicalCouple, BotanicalEmblem, BotanicalGardenLife, BotanicalMusicButton, BotanicalNavigation, BotanicalPaperBirds, CreativeMap, OrnateCover } from "./BotanicalScenes";
import { BOTANICAL_CEREMONY_ART, BOTANICAL_CHAPTER_ART, BOTANICAL_GARDEN_SPRAYS, BOTANICAL_TITLE_KM } from "./botanicalArtwork";
import { PalaceControls, PalaceCountdown, PalaceCoupleNames, PalaceDivider, PalaceFormalDate, PalaceMonogram, PalaceNavigation, PalaceOpenIcon, PalaceOpening, PalaceReadingFrame } from "./PinkPalaceScenes";
import { buildV10WeddingDemoFields, DEMO_CLOSING_CONTENT, DEMO_DATES, DEMO_EVENT_MENU_V1, DEMO_GIFT_ACCOUNTS, DEMO_VENUE, DEMO_WISHES } from "../data/khmerWeddingDemoV10";
import { MandatoryClosingSection, TemplateMemoriesSection, TemplateWishesSection, WishesScrollViewport, sortWishesLatestFirst } from "../shared/v10";
import { MatchaCountdown, MatchaFormalDate, MatchaHero, MatchaLetters, MatchaMap, MatchaMonogram, MatchaOpening, MatchaReadingBackdrop, MatchaSaveDate, MatchaShare, MatchaTitle, MatchaWeddingHeading } from "./MatchaScenes";
import { MATCHA_CEREMONIES, matchaDemo } from "./matchaDemo";
import { isOlivePresentation } from "./olive/oliveRoyaleModel";
import "./creative-invitation.css";
import "../shared/invitation-canvas.css";
import "./creative-fonts.css";

const FONTS = { serif: "Georgia, 'Kantumruy Pro', serif", sans: "'Kantumruy Pro', system-ui, sans-serif", khmer: "'Moul', 'Kantumruy Pro', serif" };
const BREAKPOINTS = [["mobile", "m"], ["tablet", "t"], ["desktop", "d"]];
const OliveRoyaleInvitation = lazy(() => import("./olive/OliveRoyaleInvitation"));
const MATCHA_DEMO_FILM_SOURCES = ["/__local-demo/matcha/film.mp4", "/__local-demo/matcha/film-compat.webm", "/__local-demo/matcha/film.webm"];
const NAV = { EVENT_DETAILS: [CalendarDays, "Details", "កាលបរិច្ឆេទ"], SCHEDULE: [List, "Agenda", "កម្មវិធី"],
  MAP: [MapPin, "Venue", "ទីតាំង"], GALLERY: [Images, "Photos", "រូបថត"], RSVP: [Heart, "RSVP", "វត្តមាន"] };
const BOTANICAL_NAV = { ...NAV, COUNTDOWN: [Timer, "Calendar", "ប្រតិទិន"], BANK_QR: [Gift, "Gifts", "ចំណងដៃ"], STORY: [BookOpen, "Letter", "លិខិត"] };
const PALACE_NAV = { ...BOTANICAL_NAV, WISHES: [Heart, "Wishes", "ពាក្យជូនពរ"], CLOSING: [BookOpen, "Thank you", "អំណរគុណ"] };
const MATCHA_NAV = { GROUP: [BookOpen, "Invitation", "សំបុត្រ"], SCHEDULE: NAV.SCHEDULE, MAP: NAV.MAP, GALLERY: NAV.GALLERY, RSVP: NAV.RSVP, WISHES: [Heart, "Wishes", "ជូនពរ"] };
const MATCHA_SECTION_KEYS = { SCHEDULE: "schedule", MAP: "map", GALLERY: "gallery", RSVP: "rsvp", COUNTDOWN: "countdown", STORY: "story", WISHES: "wishes" };
const MATCHA_DEFAULT_ORDER = ["invitation", "saveTheDate", "countdown", "schedule", "map", "gallery", "story", "rsvp", "wishes"];
const MATCHA_PREVIOUS_CHAPTERS = ["matcha-formal", "matcha-save-date", "matcha-venue", "matcha-program", "matcha-gallery", "matcha-countdown"];
const matchaSection = (node, separateCountdown = false) => node.id === "matcha-formal" ? "invitation"
  : separateCountdown && node.id === "matcha-save-date" ? "saveTheDate" : MATCHA_SECTION_KEYS[node.type];

function orderMatchaSections(nodes, order) {
  const explicitOrder = Array.isArray(order) && order.length;
  const stockChapters = nodes.filter(node => MATCHA_PREVIOUS_CHAPTERS.includes(node.id)).map(node => node.id);
  if (!explicitOrder && stockChapters.join() !== MATCHA_PREVIOUS_CHAPTERS.join()) return nodes;
  const requested = explicitOrder ? order : MATCHA_DEFAULT_ORDER;
  const separateCountdown = nodes.some(node => node.id === "matcha-countdown");
  const key = node => matchaSection(node, separateCountdown);
  const ranked = nodes.filter(node => requested.includes(key(node)))
    .sort((a, b) => requested.indexOf(key(a)) - requested.indexOf(key(b)));
  return nodes.map(node => requested.includes(key(node)) ? ranked.shift() : node);
}

const font = key => key && (FONTS[key] ?? `var(--creative-font-${key})`);
const EDITORIAL_IMAGES = ["asset", "assetTwo", "assetThree", "assetFour", "assetFive", "assetSix", "assetSeven", "assetEight"];
const BOTANICAL_SECTION_REVEALS = ["COUNTDOWN", "MAP", "GALLERY", "BANK_QR", "STORY", "RSVP", "WISHES"];

function galleryImages(content, props, english, useSample, demo) {
  if (content.gallery?.length) return content.gallery;
  if (!useSample) return [];
  return EDITORIAL_IMAGES.map(key => safeCreativeAsset(props[key]))
    .filter(url => url && (demo || !creativeAssetInfo(url)?.demoOnly)).map(url => {
    const asset = creativeAssetInfo(url);
    const photo = ROYAL_GARDEN_DEMO_PHOTOS.find(item => item.src === url);
    return { src: url, thumbnail: photo?.thumbnail, alt: english ? asset?.alt : asset?.altKm };
  });
}

function visibleNodes(nodes, hidden) {
  return nodes.flatMap(node => (node.type !== "CLOSING" && (hidden.has(node.id) || node.style?.hidden)) ? [] : [node, ...visibleNodes(node.children || [], hidden)]);
}

const V10_BASE_DEMO = buildV10WeddingDemoFields();
const DEMO_DATA = {
  en: { ...V10_BASE_DEMO, title: V10_BASE_DEMO.titleEn, guestName: "Sok Vanna & Family", hostName: "Sok & Keo Families",
    groomName: V10_BASE_DEMO.groomEn, brideName: V10_BASE_DEMO.brideEn,
    venueName: V10_BASE_DEMO.venueNameEn, venueAddress: V10_BASE_DEMO.venueAddressEn,
    storyText: V10_BASE_DEMO.messageEn },
  km: { ...V10_BASE_DEMO, title: V10_BASE_DEMO.title, guestName: V10_BASE_DEMO.guestName, hostName: "គ្រួសារ សុខ និង កែវ",
    groomName: V10_BASE_DEMO.groom, brideName: V10_BASE_DEMO.bride,
    venueName: V10_BASE_DEMO.venueName, venueAddress: V10_BASE_DEMO.venueAddress,
    storyText: V10_BASE_DEMO.message },
};
const BOTANICAL_WELCOME_KM = "សូមគោរពអញ្ចើញ";
const LEGACY_BOTANICAL_THANKS = {
  en: "Your presence and blessings mean so much to us. Thank you for being part of this day.",
  km: "វត្តមាន និងពរជ័យរបស់លោកអ្នកមានអត្ថន័យយ៉ាងធំធេងសម្រាប់យើងខ្ញុំ។ សូមអរគុណដែលបានចូលរួមក្នុងថ្ងៃដ៏ពិសេសនេះ។",
};

function botanicalDemo(locale) {
  const floral = KHMER_FLORAL_GOLD_TEMPLATE;
  const wording = floral.localizedContentV1[locale];
  const english = locale === "en";
  return {
    ...V10_BASE_DEMO,
    ...wording,
    groomName: english ? V10_BASE_DEMO.groomEn : V10_BASE_DEMO.groom,
    brideName: english ? V10_BASE_DEMO.brideEn : V10_BASE_DEMO.bride,
    guestName: english ? V10_BASE_DEMO.guestNameEn : V10_BASE_DEMO.guestName,
    eventDate: DEMO_DATES.day2Date,
    eventTime: DEMO_DATES.eventTime,
    eventTimezone: DEFAULT_EVENT_TIMEZONE,
    googleMapUrl: DEMO_VENUE.googleMapsUrl,
    schedule: V10_BASE_DEMO.schedule,
    programDays: V10_BASE_DEMO.programDays,
    eventMenuV1: DEMO_EVENT_MENU_V1,
    gift: DEMO_GIFT_ACCOUNTS,
    demoWishes: DEMO_WISHES,
    storyText: english ? V10_BASE_DEMO.messageEn : V10_BASE_DEMO.message,
    thankYouTitle: english ? DEMO_CLOSING_CONTENT.thankYouTitleEn : DEMO_CLOSING_CONTENT.thankYouTitle,
    thankYouText: english ? DEMO_CLOSING_CONTENT.thankYouTextEn : DEMO_CLOSING_CONTENT.thankYouText,
  };
}

const palaceWishes = sortWishesLatestFirst(DEMO_WISHES).map(w => ({
  id: w.id,
  en: [w.guestNameEn || w.guestName, w.messageEn || w.message],
  km: [w.guestName, w.message],
  respondedAt: w.respondedAt,
}));

const PALACE_DEMO_MAP = {
  directions: DEMO_VENUE.googleMapsUrl,
  pin: "13.102371,103.198222",
};
const ORIGINAL_PALACE_WORDING_KM = "យើងខ្ញុំសូមគោរពអញ្ជើញលោកអ្នកចូលរួមជាភ្ញៀវកិត្តិយសក្នុងពិធីអាពាហ៍ពិពាហ៍របស់យើងខ្ញុំ។";
const PALACE_DEMO_WORDING_KM = V10_BASE_DEMO.message;

function palaceDemo(english) {
  return {
    ...V10_BASE_DEMO,
    title: english ? `${V10_BASE_DEMO.groomEn} & ${V10_BASE_DEMO.brideEn}` : `${V10_BASE_DEMO.groom} និង ${V10_BASE_DEMO.bride}`,
    groomName: english ? V10_BASE_DEMO.groomEn : V10_BASE_DEMO.groom,
    brideName: english ? V10_BASE_DEMO.brideEn : V10_BASE_DEMO.bride,
    groomNameEn: V10_BASE_DEMO.groomEn,
    brideNameEn: V10_BASE_DEMO.brideEn,
    guestName: english ? V10_BASE_DEMO.guestNameEn : V10_BASE_DEMO.guestName,
    groomFather: english ? V10_BASE_DEMO.groomFatherEn : V10_BASE_DEMO.groomFather,
    groomMother: english ? V10_BASE_DEMO.groomMotherEn : V10_BASE_DEMO.groomMother,
    brideFather: english ? V10_BASE_DEMO.brideFatherEn : V10_BASE_DEMO.brideFather,
    brideMother: english ? V10_BASE_DEMO.brideMotherEn : V10_BASE_DEMO.brideMother,
    eventDate: DEMO_DATES.day2Date,
    eventTime: DEMO_DATES.eventTime,
    eventTimezone: DEFAULT_EVENT_TIMEZONE,
    venueName: english ? DEMO_VENUE.nameEn : DEMO_VENUE.nameKm,
    venueAddress: english ? DEMO_VENUE.addressEn : DEMO_VENUE.addressKm,
    googleMapUrl: PALACE_DEMO_MAP.directions,
    programDays: V10_BASE_DEMO.programDays,
    schedule: V10_BASE_DEMO.schedule,
    eventMenuV1: DEMO_EVENT_MENU_V1,
    gift: DEMO_GIFT_ACCOUNTS,
    demoWishes: DEMO_WISHES,
  };
}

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

function creativeNodeStyle({ style, responsive }) {
  const styles = cssValues(style);
  for (const [name, suffix] of BREAKPOINTS) Object.assign(styles, cssValues(responsive?.[name], `-${suffix}`));
  return styles;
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

function BotanicalGift({ content, copy, demo }) {
  if (demo && !content.gift?.length) return <div className="ci-botanical-gift">
    <QrCode size={54} aria-hidden="true" />
    <p>{copy("Gift QR preview", "គំរូ QR ចំណងដៃ")}</p>
  </div>;
  const images = (content.gift || []).filter(item => safeIntroMedia(item.qrImage || item.qrUrl));
  if (!images.length) return <TemplateGift content={content} />;
  return <div className="ci-botanical-gifts">{images.map((item, index) => {
    const url = safeIntroMedia(item.qrImage || item.qrUrl);
    const currency = item.currency === "KHR" || item.currency === "USD" ? item.currency : undefined;
    const label = copy("Wedding gift QR", "QR ចំណងដៃ");
    return <article key={item.id || index} className="ci-botanical-gift">
      {currency && <h3>{currency}</h3>}
      <img src={url} alt={currency ? `${currency} ${label}` : label} width="260" height="260" loading="lazy" />
      {(item.account || item.accountName) && <p>{item.account || item.accountName}</p>}
      <a className="ci-action" href={url} download target="_blank" rel="noopener noreferrer">
        <Download size={16} aria-hidden="true" />{copy("Save gift QR", "រក្សាទុក QR ចំណងដៃ")}
      </a>
    </article>;
  })}</div>;
}

function CreativeNode({ node, context }) {
  const { content, english, copy, hidden, motionOff, editor, selected, onSelect, children, useTemplateLink, reference, demo, palace, matcha, sampleMedia } = context;
  const { id, type, props, style, responsive, motion } = node;
  const fixedPaper = reference && type === "GROUP" && props.editorialPaper;
  const palaceFormal = palace && id === "palace-invitation" && type === "GROUP" &&
    (!content.coupleLayout || content.coupleLayout === "template-default") &&
    node.children?.some(child => child.type === "FAMILY" && !child.style?.hidden && !hidden.has(child.id));
  const ref = useRef(null);
  const inView = useMotionVisibility(ref, motion);
  if (hidden.has(id) || context.supported?.(node) === false || matcha && !editor && content.enabledSections?.[matchaSection(node, context.matchaSeparateCountdown)] === false) return null;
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
  const authoredText = localizedCreativeText(props, english);
  const letterText = reference && id === "garden-thanks" && (!authoredText || authoredText === LEGACY_BOTANICAL_THANKS[english ? "en" : "km"])
    ? content.thankYouText : "";
  const palaceMessage = palace && type === "CUSTOM_TEXT" && id === "palace-wording";
  const palaceLetter = palace && type === "CLOSING";
  const matchaMessage = matcha && id === "matcha-wording";
  const matchaWord = matchaMessage && (content.localizedContentV1?.[english ? "en" : "km"]?.messageText || content.message || content.messageText);
  const hostText = matchaWord || (palaceMessage && content.message !== content.title ? content.message : palaceLetter ? content.thankYouText : "");
  const displayText = demo && !english && palaceMessage && authoredText === ORIGINAL_PALACE_WORDING_KM
    ? PALACE_DEMO_WORDING_KM : authoredText;
  const text = binding || hostText || letterText || displayText;
  if (!context.editor && !context.ending && ["BANK_QR", "WISHES", "CLOSING"].includes(type)) return null;
  const caption = localizedCreativeText(props, english, "caption");
  const asset = safeCreativeAsset(props.asset);
  const photo = safeIntroMedia(content.coverImage);
  const directions = safeIntroMedia(content.googleMapUrl);
  let body = context.renderNode?.({ node, text, caption, asset, photo });
  if (body === undefined) switch (type) {
    case "GROUP": {
      const items = node.children || [];
      const [first, second, ...rest] = items;
      const ordered = palaceFormal && first?.id === "palace-intro-title" && second?.id === "palace-family"
        ? [second, first, ...rest] : items;
      const coupleAfter = ordered.some(child => child.id === "palace-wording" && !child.style?.hidden && !hidden.has(child.id))
        ? "palace-wording" : ordered.find(child => child.type === "FAMILY")?.id;
      body = <div className="ci-group" data-editorial-paper={props.editorialPaper || undefined} data-palace-formal={palaceFormal || undefined}>
        {matcha && id === "matcha-formal" && <MatchaWeddingHeading english={english} />}
        {props.editorialPaper && <BotanicalPaperBirds asset={props.bird} />}
        {ordered.map(child => <Fragment key={child.id}>
          <CreativeNode node={child} context={palaceFormal ? { ...context, palaceFormal: true } : context} />
          {palaceFormal && child.id === coupleAfter && <PalaceCoupleNames content={content} copy={copy} />}
        </Fragment>)}
        {props.bilingual && context.bilingual && <div className="ci-botanical-translation" lang="en">
          {items.map(child => <CreativeNode key={child.id} node={child} context={{ ...context,
            english: true, copy: en => en, translated: true, bilingual: false, editor: false,
            content: context.demo && context.reference ? botanicalDemo("en") : {
              ...content, groomName: content.groomNameEn || content.groomName, brideName: content.brideNameEn || content.brideName,
            },
          }} />)}
        </div>}
      </div>;
      break;
    }
    case "HEADING": body = text && (matcha && id === "matcha-invitation-title" ? <MatchaTitle text={content.matchaWording?.formalHeading || text} />
      : <h2>{context.palaceFormal && id === "palace-intro-title" && text === "សិរីមង្គលអាពាហ៍ពិពាហ៍"
        ? "យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ" : text}</h2>); break;
    case "CUSTOM_TEXT": case "CLOSING": body = text && (palaceLetter ? <>
      <h2>{content.thankYouTitle || copy("With gratitude", "ដោយក្តីដឹងគុណ")}</h2><p>{text}</p>
    </> : palaceMessage ? <>
      {content.messageTitle && <h3>{content.messageTitle}</h3>}<p>{text}</p>
    </> : reference && id === "garden-invitation-message" ? <>
      <h3 className="ci-paper-message-title">{content.messageTitle || copy("Together with our families", "យើងខ្ញុំមានកិត្តិយស សូមគោរពអញ្ជើញ")}</h3>
      <p>{text}</p>
      {context.separateCouple && <BotanicalCouple content={content} copy={copy} />}
    </> : <p>{text}</p>); break;
    case "CUSTOM_IMAGE": body = <BoundImage src={props.coverPhoto ? photo || asset : asset} alt={props.alt} />; break;
    case "VIDEO": body = asset && <video src={asset} controls preload="none" playsInline aria-label={props.alt || copy("Video", "វីដេអូ")} />; break;
    case "AUDIO": body = asset && <audio src={asset} controls preload="none" aria-label={props.alt || copy("Audio", "សំឡេង")} />; break;
    case "DIVIDER": body = palace ? <PalaceDivider /> : <hr />; break;
    case "SPACER": body = <div className="ci-spacer" aria-hidden="true" />; break;
    case "ORNAMENT": body = <div className="ci-ornament"><BoundImage src={asset || "/creative-assets/garden-sprig.webp"} alt="" /></div>; break;
    case "HERO_COVER": body = matcha ? context.showMatchaHero && <MatchaHero key={photo} content={content} english={english} copy={copy} title={text}
      photo={props.coverPhoto !== false ? photo || asset : asset} alt={props.alt} motionOff={motionOff}
      loadVideo={context.loadMatchaVideo}
      videoScene={context.matchaVideoScene} filmPoster={context.matchaFilmPoster} />
      : <header className="ci-hero"><BoundImage src={props.coverPhoto !== false ? photo || asset : asset} alt={props.alt} eager /><h1>{text || content.title || copy("You’re invited", "សូមអញ្ជើញចូលរួម")}</h1>
      {(content.guest?.guestName || content.guestName) && <p>{content.guest?.guestName || content.guestName}</p>}</header>; break;
    case "ORNATE_COVER": body = <OrnateCover props={props} content={content} english={english} copy={copy} photo={photo}
      details={context.details} motionOff={motionOff} />; break;
    case "MONOGRAM": case "TITLE_LOCKUP": {
      const printedNames = english && content.matchaWording?.fullNames?.split(/\s*♥♥\s*/u);
      body = matcha ? <div className="ams-formal-names">
        <div className="ams-couple-columns">
          <div><span>{copy("Groom", "កូនប្រុសនាម")}</span><strong>{printedNames?.length === 2 ? printedNames[0] : content.groomName || content.groom}</strong></div>
          {content.coupleMonogram?.enabled && content.coupleMonogram?.text
            ? <MatchaMonogram content={content} detail />
            : <img className="ams-couple-heart" src="/templates/angkor-matcha-silk/cinematic-hearts.webp" alt="" />}
          <div><span>{copy("Bride", "កូនស្រីនាម")}</span><strong>{printedNames?.length === 2 ? printedNames[1] : content.brideName || content.bride}</strong></div>
        </div>
      </div> : <BotanicalEmblem props={props} content={content} english={english} title={type === "TITLE_LOCKUP"} />;
      break;
    }
    case "PALACE_MONOGRAM": body = palace && <PalaceMonogram node={node} content={content} english={english} copy={copy} />; break;
    case "EVENT_DETAILS": body = reference && id === "garden-date" ? <>
      {(content.eventDate || content.eventTime) && <div className="ci-paper-event-time"><p>{text || copy("The wedding day", "ថ្ងៃមង្គលការ")}</p>
        {content.eventDate && <strong>{formatEventDate(content.eventDate, english)}</strong>}
        {content.eventTime && <strong>{formatEventTime(content.eventTime, english)}</strong>}
        <KhmerLunarDate content={content} english={english} />
      </div>}
      {content.venueName && <div className="ci-paper-venue"><p>{copy("Venue", "ទីកន្លែងប្រារព្ធពិធី")}</p><strong>{content.venueName}</strong>
        {content.venueAddress && <p>{content.venueAddress}</p>}</div>}
    </> : matcha ? <><MatchaFormalDate content={content} english={english} copy={copy} />
      {content.matchaWording?.formalDetails ? <p className="ams-formal-details">{content.matchaWording.formalDetails}</p>
        : <KhmerLunarDate content={content} english={english} />}</>
      : context.palaceFormal && (content.eventDate || content.eventTime) ? <PalaceFormalDate
      content={content} english={english} text={text} /> : (content.eventDate || content.eventTime) && <><h2>{text || copy("When", "កាលបរិច្ឆេទ")}</h2>
      <p>{[content.eventDate && formatEventDate(content.eventDate, english), content.eventTime && formatEventTime(content.eventTime, english)].filter(Boolean).join(" · ")}</p>
      <KhmerLunarDate content={content} english={english} />
      {palace && content.venueName && <p>{content.venueName}</p>}</>; break;
    case "SCHEDULE": body = (content.schedule?.length > 0 || content.programDays?.length > 0) && <><h2>{matcha && demo && english ? "The Wedding Schedule" : text || copy("Program", "កម្មវិធី")}</h2>
      <ProgramTimeline content={content} english={english} idPrefix={id}
        naturalTime={palace || matcha} showDetails={matcha} appearance={reference ? "botanical-road" : palace ? "palace-road" : undefined}
        printedCopy={matcha && Boolean(content.matchaWording)}
        ceremonyArt={matcha ? MATCHA_CEREMONIES : reference ? BOTANICAL_CEREMONY_ART : undefined} /></>; break;
    case "MAP": body = (content.venueName || content.venueAddress) && (matcha ? <MatchaMap content={content} title={demo && english ? "The Venue" : text} props={props} copy={copy} />
      : <CreativeMap content={content} props={props} copy={copy}
      english={english} title={text} previousDirections={directions}
      embedLocation={palace && demo ? PALACE_DEMO_MAP.pin : undefined} />); break;
    case "GALLERY": {
      if (demo && !matcha) break;
      const images = galleryImages(content, props, english, demo || !reference, palace ? demo || sampleMedia : demo);
      body = images.length > 0 && <><h2>{text || copy("Photos", "រូបថត")}</h2><GalleryGrid images={images} useThumbnails={matcha || Boolean(reference && demo)}
        className={context.galleryClass || (matcha ? "ams-gallery" : `ci-gallery${props.editorial ? palace ? " pp-gallery" : " ci-gallery-editorial" : ""}`)}
        lightboxClassName={context.lightboxClass || (matcha ? "ams-gallery-lightbox" : reference || palace ? "ci-botanical-lightbox" : undefined)}
        revealPhotos={matcha && !editor && !motionOff} directionalLightbox={matcha || Boolean(context.galleryClass)} animateLightbox={(reference || palace || matcha) && !motionOff} /></>;
      break;
    }
    case "COUNTDOWN": body = content.eventDate && (matcha ? (id === "matcha-countdown"
      ? <MatchaCountdown content={content} english={english} copy={copy} title={content.saveTheDate?.heading} />
      : context.matchaSeparateCountdown && !context.editor ? null : <><MatchaSaveDate content={content} english={english} copy={copy} title={text} />
        {!context.matchaSeparateCountdown && <MatchaCountdown content={content} english={english} copy={copy} />}</>)
      : palace ? <PalaceCountdown content={content} props={props} copy={copy} english={english} showLunarDate={!context.details} /> : <SaveTheDate english={english} showLunarDate={!context.details}
      content={reference ? { ...content, saveTheDate: { showCalendar: true, showAddToCalendar: true,
        showTime: false, countdownStyle: "circle", ...content.saveTheDate,
        heading: text || content.saveTheDate?.heading || copy("Wedding calendar", "ប្រតិទិនមង្គលការ") } } : content} />); break;
    case "FAMILY": {
      const names = [content.groomFather, content.groomMother, content.brideFather, content.brideMother].filter(Boolean);
      const separateCouple = context.palaceFormal || context.separateCouple && id === "garden-families";
      const showTitle = !separateCouple || context.palaceFormal && text && !["Together with our families", "តាងនាមគ្រួសារយើងខ្ញុំ"].includes(text);
      body = matcha ? names.length > 0 && <div className="ams-families">
        <div>{content.matchaWording?.groomParents && <p className="ams-family-caption">{content.matchaWording.groomParents}</p>}{content.groomFather && <p>{content.groomFather}</p>}{content.groomMother && <p>{content.groomMother}</p>}</div>
        <div>{content.matchaWording?.brideParents && <p className="ams-family-caption">{content.matchaWording.brideParents}</p>}{content.brideFather && <p>{content.brideFather}</p>}{content.brideMother && <p>{content.brideMother}</p>}</div>
      </div> : reference || palace ? <>{showTitle && <h2>{text || copy("Our families", "ក្រុមគ្រួសារ")}</h2>}
        <FamilyNames separateCouple={separateCouple} content={{ ...content, languageMode: english ? "EN" : "KH", family: {
          groomParents: content.family?.groomParents || [content.groomFather, content.groomMother].filter(Boolean),
          brideParents: content.family?.brideParents || [content.brideFather, content.brideMother].filter(Boolean),
        } }} /></> : names.length > 0 && <><h2>{text || copy("Our families", "ក្រុមគ្រួសារ")}</h2><ul className="ci-family">{names.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}</ul></>;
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
      const story = content.storyText || (typeof content.story === "string" ? content.story : "");
      body = (story || caption) && <><h2>{text || copy("Our story", "រឿងរ៉ាវរបស់យើង")}</h2><p>{story || caption}</p></>;
      break;
    }
    case "BANK_QR": body = (demo ? content.gift?.length > 0 || reference || palace || matcha
      : content.enabledSections?.gift !== false && content.gift?.length > 0) && <>
      {text && <h2>{text}</h2>}{caption && <p>{caption}</p>}
      {demo ? <DemoWeddingGift variant={matcha ? "matcha" : palace ? "palace" : reference ? "botanical" : "default"} english={english} heading={false} /> : reference || palace ? <BotanicalGift content={content} copy={copy} demo={demo} /> : <TemplateGift content={content} />}
    </>; break;
    case "RSVP": body = (
      <>
        {(!matcha || editor) && <InvitationMenuSection content={content} english={english} />}
        {children || ((palace || matcha) && demo ? <PublicRsvpForm demo appearance={palace ? "palace" : undefined} languageMode={english ? "en" : "kh"} />
          : content.hasHostContent ? null : <TemplateRsvp useTemplateLink={useTemplateLink} language={english ? "en" : "km"} />)}
      </>
    ); break;
    case "WISHES": body = (!palace || demo || children) && <>
      <h2>{text || copy("Guest wishes", "ពាក្យជូនពរ")}</h2>
      <p>{caption || copy("You can leave a private message with your RSVP.", "អ្នកអាចផ្ញើពាក្យជូនពរឯកជនជាមួយការបញ្ជាក់វត្តមាន។")}</p>
      {palace && demo && (
        <WishesScrollViewport
          items={palaceWishes}
          visibleLimit={4}
          as="ul"
          listClassName="pp-demo-wishes"
          ariaLabel={copy("Example guest wishes", "គំរូពាក្យជូនពរពីភ្ញៀវ")}
          english={english}
          renderItem={(wish) => {
            const [name, message] = wish[english ? "en" : "km"];
            return <li key={wish.id}><Heart size={16} aria-hidden="true" /><blockquote>{message}</blockquote><p>{name}</p></li>;
          }}
        />
      )}
      {palace && context.rsvpId && <a className="ci-action" href={`#design-${context.rsvpId}`}>{localizedCreativeText(props, english, "label") || copy("RSVP and leave a wish", "បញ្ជាក់វត្តមាន និងជូនពរ")}</a>}
    </>; break;
    default: return null;
  }
  if (!body && (!editor || reference)) return null;

  const styles = creativeNodeStyle({ style, responsive });
  if (motion) {
    styles["--ci-duration"] = `${motion.duration ?? 600}ms`;
    styles["--ci-delay"] = `${motion.delay ?? 0}ms`;
    styles["--ci-ease"] = motion.easing || "ease-out";
  }
  const anchor = context.sectionFor?.(node) || (matcha ? Object.hasOwn(MATCHA_NAV, type)
    : context.botanical && Object.hasOwn(palace ? PALACE_NAV : BOTANICAL_NAV, type) || palace && type === "GROUP");
  return <section ref={ref} id={`design-${id}${context.translated ? "-english" : ""}`} tabIndex={anchor ? -1 : undefined}
    className="ci-node" data-creative-node={id} data-creative-type={type}
    data-section-key={context.sectionFor?.(node)}
    data-tx-section={type === "WISHES" ? "wishes" : undefined}
    data-botanical-paper={fixedPaper || undefined}
    data-motion={inView && !motionOff && motion && (motion.trigger !== "open" || context.opened) ? motion.preset : undefined}
    data-selected={editor && selected === id ? "true" : undefined} style={styles}>
    {editor && <button className="ci-select-node" type="button" onClick={() => onSelect(id)} aria-pressed={selected === id}>
      {copy("Select", "ជ្រើសរើស")} {context.labels[type]?.[english ? "en" : "km"] || type}
    </button>}
    {fixedPaper && editor && <div className="ci-botanical-paper-stage" aria-hidden="true" />}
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

export default function CreativeInvitation(props) {
  if (isOlivePresentation(props.document)) {
    return <Suspense fallback={<PageSkeleton layout="public" />}>
      <OliveRoyaleInvitation key={props.sessionScope} {...props} Node={CreativeNode} />
    </Suspense>;
  }
  return <StandardCreativeInvitation {...props} />;
}

function StandardCreativeInvitation({ document, content: supplied = {}, premium = false, language = "en",
  demo = false, editor = false, selected, onSelect, labels = {}, forceOpen, replay = 0, children, useTemplateLink, backLink, backLabel, onLanguageChange,
  palaceSeek, openingSeek, stage, sampleMedia = false, loadMatchaVideo, matchaVideoScene = 0, matchaFilmPoster, ticket, shareUrl, preview = false }) {
  const [demoLocale, setDemoLocale] = useState(null);
  if (demoLocale && demo && !editor) language = demoLocale;
  const english = language.toLowerCase() === "en";
  const bilingual = ["both", "bilingual"].includes(language.toLowerCase());
  const copy = (en, km) => english ? en : km;
  const overrides = compatibleCreativeOverrides(document, supplied.creativeOverrides, premium);
  const theme = { ...document.theme, ...overrides };
  const opening = document.opening?.enabled;
  const gate = document.opening?.style === "ceremonial-gate";
  const botanical = document.opening?.style === "botanical-cinematic";
  const palace = isPalacePresentation(document);
  const matcha = isMatchaPresentation(document);
  const localMatchaDemo = import.meta.env.DEV && matcha && demo;
  const [localMatchaWedding, setLocalMatchaWedding] = useState();
  useEffect(() => {
    if (!localMatchaDemo) return;
    const controller = new AbortController();
    fetch("/__local-demo/matcha/config.json", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (controller.signal.aborted) return;
        setLocalMatchaWedding(data?.common && data.locales?.km && data.locales.en ? data : null);
      })
      .catch(() => { if (!controller.signal.aborted) setLocalMatchaWedding(null); });
    return () => controller.abort();
  }, [localMatchaDemo]);
  const localFilm = localMatchaDemo && localMatchaWedding?.film === MATCHA_DEMO_FILM_SOURCES[0];
  const filmSources = localFilm ? MATCHA_DEMO_FILM_SOURCES : undefined;
  const activeMatchaPoster = localFilm ? localMatchaWedding.poster : matchaFilmPoster;
  const configuredDuration = document.opening?.duration ?? (botanical ? 4300 : matcha ? 4000 : palace ? 8000 : gate ? 1100 : 900);
  const [initialMatchaAnchor] = useState(() => {
    if (!matcha || !demo || editor || typeof window === "undefined") return "";
    const hash = window.location.hash;
    return /^#(?:design-matcha-[a-z0-9-]+|wishes)$/.test(hash) ? hash.slice(1) : "";
  });
  const [phase, setPhase] = useState(initialMatchaAnchor ? "main" : "cover");
  const restoredMatchaAnchor = useRef(false);
  const openingFilm = !editor && Boolean(filmSources || loadMatchaVideo);
  const finishMatchaOpening = useCallback(() => {
    setPhase(current => current === "sequence" ? "main" : current);
  }, []);
  const finishMatchaFilm = useCallback(() => setPhase("main"), []);
  const [scene, setScene] = useState(0);
  const [paused, setPaused] = useState(false);
  const [palaceDetailsPrepared, setPalaceDetailsPrepared] = useState(false);
  const palaceOpenHintId = useId();
  const headingRef = useRef(null);
  const compositionRef = useRef(null);
  const openingButton = useRef(null);
  const skipButton = useRef(null);
  const navigateToContent = useRef(false);
  const closingIds = new Set(creativeComponents(document.components).filter(node => node.type === "CLOSING").map(node => node.id));
  const hidden = new Set((overrides.hidden || []).filter(id => !closingIds.has(id)));
  const visible = visibleNodes(document.components, hidden);
  const coverFocus = Boolean(editor && stage === "cover" && (opening || visible.some(node => ["ORNATE_COVER", "HERO_COVER", "PALACE_STAGE"].includes(node.type))));
  const openingFocus = Boolean(editor && stage === "opening" && opening);
  const heldOpen = forceOpen === true || (editor && !coverFocus && !openingFocus) || (!opening && !coverFocus);
  const motionOff = overrides.motion === false || paused || (editor && !replay && !botanical && !openingFocus);
  const appearing = botanical || palace ? visible : [];
  const introCover = botanical ? appearing.find(node => node.type === "ORNATE_COVER") : undefined;
  const palaceStage = palace ? appearing.find(node => node.type === "PALACE_STAGE") : undefined;
  const palaceMonogram = palaceStage?.children?.find(node => node.type === "PALACE_MONOGRAM" && !node.style?.hidden);
  const reference = introCover?.props.scalloped === true;
  const authoredScenes = appearing.filter(node => node.type === "MONOGRAM" || node.type === "TITLE_LOCKUP");
  const retiredTitle = reference && introCover.id === "garden-cover";
  const introScenes = authoredScenes.filter(node => !retiredTitle || node.id !== "garden-title");
  const duration = retiredTitle && configuredDuration === 27000 ? 15000 : configuredDuration;
  const configuredMusic = supplied.musicUrl || (typeof supplied.music === "string" ? supplied.music : supplied.music?.url);
  // Older Creative Studio drafts saved music:false before botanical invitations had a soundtrack.
  const musicDisabled = supplied.musicTrackId === "none" || Boolean((configuredMusic || matcha) && supplied.enabledSections?.music === false);
  const palaceSound = palace && palaceStage?.props.musicEnabled !== false;
  const documentOpeningAudio = safeCreativeAsset(document.opening?.audioUrl);
  const defaultMusic = reference ? BOTANICAL_MUSIC_URL : documentOpeningAudio || (palaceSound ? palaceStage?.props.musicAsset || PALACE_MUSIC_URL : matcha ? localMatchaWedding?.common?.musicUrl : "");
  const musicSource = (defaultMusic || configuredMusic) && !editor && forceOpen !== true && !musicDisabled
    ? safeIntroMedia(configuredMusic) || safeIntroMedia(defaultMusic) : "";
  const palaceTrack = palace && musicSource ? MUSIC_TRACKS.find(track => safeIntroMedia(track.url) === musicSource) : undefined;
  const [audioRef, music] = useTemplateMusicController(musicSource, palaceSound ? (palaceStage?.props.musicVolume ?? 45) / 100 : undefined);
  const inspection = reference && editor && opening
    ? [introCover, ...authoredScenes].find(node => node.id === selected) : null;
  const palaceInspection = palace && editor && opening && (coverFocus || openingFocus || typeof palaceSeek === "number" ||
    Boolean(selected && (palaceStage?.id === selected || palaceStage?.children?.some(layer => layer.id === selected))));
  const coverVisible = Boolean(inspection) || palaceInspection || coverFocus || openingFocus || !heldOpen && phase !== "main";
  const effectivePhase = openingFocus ? (typeof openingSeek === "number" || replay > 0 ? "sequence" : "cover") : (inspection ? "inspection" : phase);
  const palaceHandoff = palace && !heldOpen && phase === "sequence";
  const palaceTiming = palaceHandoff ? palaceOpeningTiming(duration, palaceStage?.props) : undefined;
  const showDetails = !coverVisible || (palaceHandoff && palaceDetailsPrepared);
  const palacePrepareAt = palaceTiming
    ? Math.max(0, Math.min(palaceTiming.doorEnd, palaceTiming.handoff - 850))
    : undefined;
  const locale = english ? "en" : "km";
  const content = demo ? { ...(matcha ? matchaDemo(english, localMatchaWedding) : reference ? botanicalDemo(locale) : palace ? palaceDemo(english) : DEMO_DATA[locale]), languageMode: english ? "EN" : "KH" } : supplied;
  const firstInterlude = reference ? 2 : 1;
  const numberOfScenes = firstInterlude + introScenes.length;
  const sceneWeight = index => !reference ? 1 : index === 0 ? 2 : index === 1 ? 7.6
    : introScenes[index - firstInterlude]?.type === "MONOGRAM" ? 5.4 : 8.7;
  const timelineWeight = Array.from({ length: numberOfScenes }, (_, index) => sceneWeight(index)).reduce((sum, weight) => sum + weight, 0);
  const durationOf = index => duration * sceneWeight(index) / timelineWeight;
  const sceneDuration = durationOf(scene);
  useEffect(() => {
    if (phase !== "sequence" || heldOpen) return;
    if (matcha) return;
    const timer = setTimeout(() => {
      if (botanical && scene + 1 < numberOfScenes) setScene(index => index + 1);
      else setPhase("main");
    }, botanical ? sceneDuration : duration);
    return () => clearTimeout(timer);
  }, [phase, heldOpen, botanical, matcha, scene, numberOfScenes, duration, sceneDuration]);
  useEffect(() => {
    if (palacePrepareAt === undefined) return;
    // Prepare the hidden details after the button feedback and before the final dissolve.
    const timer = setTimeout(() => startTransition(() => setPalaceDetailsPrepared(true)), palacePrepareAt);
    return () => clearTimeout(timer);
  }, [palacePrepareAt]);
  useEffect(() => {
    if (!coverVisible && navigateToContent.current) {
      navigateToContent.current = false;
      headingRef.current?.focus({ preventScroll: palace });
    }
  }, [coverVisible, palace]);
  useEffect(() => {
    if (!initialMatchaAnchor || restoredMatchaAnchor.current || !showDetails || (localMatchaDemo && localMatchaWedding === undefined)) return;
    const frame = requestAnimationFrame(() => {
      const target = window.document.getElementById(initialMatchaAnchor);
      if (!target) return;
      restoredMatchaAnchor.current = true;
      target.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [initialMatchaAnchor, showDetails, localMatchaDemo, localMatchaWedding]);
  useEffect(() => {
    if (phase === "sequence" || phase === "film") skipButton.current?.focus({ preventScroll: palace });
  }, [phase, palace]);
  useEffect(() => {
    if (!reference || heldOpen || overrides.motion === false || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const assets = creativeComponents(document.components)
      .filter(node => ["ORNATE_COVER", "MONOGRAM", "TITLE_LOCKUP"].includes(node.type))
      .flatMap(node => [node.props.gate, node.props.lantern, node.props.asset, node.props.bird, node.props.glint]);
    const futureArt = [BOTANICAL_CHAPTER_ART.bloomLeft, BOTANICAL_CHAPTER_ART.bloomRight,
      ...Object.values(BOTANICAL_GARDEN_SPRAYS),
      ...assets].map(safeCreativeAsset).filter(Boolean);
    for (const url of new Set(futureArt)) {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = url;
      void image.decode?.().catch(() => {});
    }
  }, [document, heldOpen, overrides.motion, reference]);
  useEffect(() => {
    const composition = compositionRef.current;
    if (!composition || !reference || editor || paused || coverVisible || overrides.motion === false || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(entries => {
      let roadDelay = 0;
      for (const entry of entries) {
        if (entry.target.matches(".kp-timeline > li")) {
          entry.target.toggleAttribute("data-botanical-road-visible", entry.isIntersecting);
          if (entry.isIntersecting && !entry.target.dataset.botanicalArrived) {
            entry.target.style.setProperty("--ci-road-delay", `${roadDelay}ms`);
            roadDelay = Math.min(roadDelay + 105, 420);
          }
        } else if (entry.isIntersecting) {
          observer.unobserve(entry.target);
        }
        if (entry.isIntersecting) entry.target.dataset.botanicalArrived = "true";
      }
    }, { threshold: 0.06 });
    const sections = BOTANICAL_SECTION_REVEALS.map(type => `[data-creative-type="${type}"]`);
    composition.querySelectorAll(sections.join(",")).forEach(section => {
      if (!section.dataset.botanicalArrived) observer.observe(section);
    });
    composition.querySelectorAll(".kp-program--botanical-road .kp-timeline > li").forEach(row => observer.observe(row));
    return () => observer.disconnect();
  }, [coverVisible, editor, overrides.motion, paused, reference, replay]);
  useEffect(() => {
    if (!palace || !showDetails || motionOff || window.CSS?.supports("animation-timeline", "view()") || typeof IntersectionObserver !== "function") return;
    const targets = compositionRef.current?.querySelectorAll(".pp-reading-content h2, .pp-gallery .gallery-item, .pp-agenda-entry");
    if (!targets?.length) return;
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute("data-pp-visible", isIntersecting);
    }, { rootMargin: "-3% 0px -6%" });
    targets.forEach(target => observer.observe(target));
    return () => {
      observer.disconnect();
      targets.forEach(target => target.removeAttribute("data-pp-visible"));
    };
  }, [showDetails, motionOff, palace, replay]);
  const open = (skip = false) => {
    navigateToContent.current = true;
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const audioAllowed = palaceStage?.props.musicOnOpen !== false && document.opening?.audioOnOpen !== false;
    if (!skip && phase === "cover" && music.hasMusic && !music.playing && audioAllowed) void music.play();
    const immediate = skip || (reduce && document.opening?.reducedMotionFallback !== "fade") || overrides.motion === false || duration === 0;
    if (palace && phase === "cover") {
      setPalaceDetailsPrepared(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    setScene(0);
    setPhase(immediate ? "main" : matcha && openingFilm ? "film" : "sequence");
  };
  const matchaSeparateCountdown = matcha && document.components.some(node => node.id === "matcha-countdown");
  const usableNav = node => (matcha && content.enabledSections?.[matchaSection(node, matchaSeparateCountdown)] === false ? false : ({
    GROUP: node.id === "matcha-formal",
    EVENT_DETAILS: Boolean(content.eventDate || content.eventTime),
    COUNTDOWN: Boolean(content.eventDate),
    SCHEDULE: Boolean(content.schedule?.length || content.programDays?.length),
    MAP: Boolean(content.venueName || content.venueAddress),
    GALLERY: (!demo || matcha) && Boolean(galleryImages(content, node.props, english, demo || !reference, palace ? demo || sampleMedia : demo).length),
    BANK_QR: Boolean(content.gift?.length || (reference || palace) && demo),
    STORY: Boolean(content.storyText || content.story || localizedCreativeText(node.props, english, "caption")),
    RSVP: Boolean(children || !content.hasHostContent),
    WISHES: Boolean(matcha || children || demo),
    CLOSING: Boolean(content.thankYouText || localizedCreativeText(node.props, english)),
  })[node.type]);
  const nodeContext = { content, english, copy, hidden, motionOff, botanical: botanical || palace, reference, demo, bilingual, palace,
    matcha, matchaSeparateCountdown, loadMatchaVideo, matchaVideoScene,
    matchaFilmPoster: activeMatchaPoster, showMatchaHero: editor || matchaVideoScene > 0, sampleMedia,
    rsvpId: appearing.find(node => node.type === "RSVP" && usableNav(node))?.id,
    separateCouple: reference && !content.coupleMonogram?.enabled && (!content.coupleLayout || content.coupleLayout === "template-default") &&
      appearing.some(node => node.id === "garden-families") && appearing.some(node => node.id === "garden-invitation-message"),
    details: visible.find(node => node.type === "EVENT_DETAILS" && usableNav(node))?.id,
    editor, selected, onSelect, labels, opened: opening && !coverVisible, children, useTemplateLink };
  const navigation = matcha ? MATCHA_NAV : palace ? PALACE_NAV : botanical ? BOTANICAL_NAV : NAV;
  const nav = document.navigation && (matcha ? visible : botanical || palace ? appearing : creativeComponents(document.components)).filter(node =>
    Object.hasOwn(navigation, node.type) && !hidden.has(node.id) && !node.style?.hidden && (!(botanical || palace || matcha) || usableNav(node)));
  const formalInvitation = palace && appearing.find(node => node.type === "GROUP" && node.children?.some(child => child.type === "FAMILY"));
  const palaceEntries = palace && nav ? [
    ...(formalInvitation ? [{ id: `design-${formalInvitation.id}`, Icon: BookOpen, label: copy("Wedding Invitation", "សិរីមង្គលអាពាហ៍ពិពាហ៍") }] : []),
    ...nav.map(node => ({ id: `design-${node.id}`, Icon: navigation[node.type][0],
      label: (node.type !== "CLOSING" && localizedCreativeText(node.props, english)) || copy(...navigation[node.type].slice(1)) })),
  ] : [];
  const coverName = english ? document.opening?.title : document.opening?.titleKm;
  const originalCover = reference && introCover.id === "garden-cover";
  const titleKm = originalCover && document.opening?.titleKm === "សូមគោរពអញ្ជើញ" ? BOTANICAL_TITLE_KM : document.opening?.titleKm;
  const captionKm = originalCover && introCover.props.captionKm === "ជាមួយក្រុមគ្រួសារយើងខ្ញុំ" ? BOTANICAL_WELCOME_KM : introCover?.props.captionKm;
  const labelKm = originalCover && document.opening?.labelKm === "បើកសំបុត្រអញ្ជើញ" ? BOTANICAL_WELCOME_KM : document.opening?.labelKm;
  const palaceKhmerAction = "សូមគោរពអញ្ចើញ";
  const openLabel = (english ? document.opening?.label : labelKm) || copy("Open invitation",
    palace ? palaceKhmerAction : reference ? BOTANICAL_WELCOME_KM : "បើកសំបុត្រអញ្ជើញ");
  const singleLinePalaceLabel = palace && !english && [palaceKhmerAction, "សូមគោរពអញ្ជើញ"].includes(openLabel.replace(/[\s\u200B]+/gu, ""));
  const openingArt = safeCreativeAsset(gate ? document.opening?.gateArtwork : document.opening?.artwork);
  const eventName = content.title || copy("You’re invited", "សូមអញ្ជើញចូលរួម");
  const guestName = content.guest?.guestName || content.guestName;
  const currentScene = inspection ? (inspection === introCover ? null : inspection)
    : phase === "sequence" ? introScenes[scene - firstInterlude] : null;
  const introOnly = node => reference && [introCover, ...authoredScenes].includes(node) || palace && node.type === "PALACE_STAGE";
  const closingVariant = matcha ? "matcha" : palace ? "palace" : botanical ? "botanical" : "default";
  const authoredEnding = creativeComponents(document.components);
  const paperNode = reference && !editor && document.components.find(node =>
    node.type === "GROUP" && node.props.editorialPaper);
  const originalDamask = paperNode?.style?.texture === "/creative-assets/botanical-heritage-damask-paper.webp"
    && Object.values(paperNode.responsive || {}).every(style => !style?.texture || style.texture === paperNode.style.texture);
  const closingNode = authoredEnding.find(node => node.type === "CLOSING");
  const matchaRsvp = matcha ? visible.find(node => node.type === "RSVP" && usableNav(node)) : null;
  const closingContent = {
    ...content,
    thankYouText: (!demo && content.thankYouText) || localizedCreativeText(closingNode?.props || {}, false) || content.thankYouText,
    thankYouTextEn: (!demo && content.thankYouTextEn) || localizedCreativeText(closingNode?.props || {}, true) || content.thankYouTextEn,
  };
  const giftNodes = !editor && authoredEnding.filter(node => node.type === "BANK_QR").map(node =>
    <CreativeNode key={node.id} node={node} context={{ ...nodeContext, ending: true }} />);
  const matchaBeforeRsvp = matcha && !editor && <>
    <InvitationMenuSection content={content} english={english} theme="dark" className="ams-menu" />
    {giftNodes}
    <MatchaLetters content={content} english={english} copy={copy} />
  </>;
  const ending = <div className="invitation-ending" data-invitation-ending>
    {matcha && ticket && !matchaRsvp && <section className="ams-ticket" data-section-key="ticket">{ticket}</section>}
    {matcha && !matchaRsvp && matchaBeforeRsvp}
    <TemplateMemoriesSection content={content} english={english} variant={closingVariant} />
    {!matcha && giftNodes}
    {!editor && (palace && authoredEnding.some(node => node.type === "WISHES")
      ? authoredEnding.filter(node => node.type === "WISHES").map(node =>
        <CreativeNode key={node.id} node={node} context={{ ...nodeContext, ending: true }} />)
      : (!matcha || authoredEnding.some(node => node.type === "WISHES" && !hidden.has(node.id) && !node.style?.hidden)) &&
        <TemplateWishesSection content={content} english={english} variant={closingVariant} recover={matcha}
          rsvpAnchor={matcha ? (matchaRsvp ? `#design-${matchaRsvp.id}` : null) : undefined} />)}
    {matcha && shareUrl && <MatchaShare url={shareUrl} copy={copy} />}
    <MandatoryClosingSection content={matcha ? {
      ...closingContent, thankYouTitle: copy("Thank you", "សូមអរគុណ"), thankYouTitleEn: "Thank you",
    } : closingContent} english={english} variant={closingVariant} showMessage={matcha || demo ? false : undefined} />
  </div>;
  const authoredNodes = matcha && !editor ? orderMatchaSections(document.components, content.sectionOrder) : document.components;
  const invitationNodes = authoredNodes.filter(node => !introOnly(node)).map(node => {
    const rendered = <CreativeNode key={node.id} node={node} context={nodeContext} />;
    if (node.id === matchaRsvp?.id && (!editor || ticket)) return <div key={node.id}>
      {ticket && <section className="ams-ticket" id="matcha-ticket" data-section-key="ticket">{ticket}</section>}
      {matchaBeforeRsvp}
      {rendered}
    </div>;
    return rendered;
  });
  const palaceButtonArtwork = palace && (safeCreativeAsset(palaceStage?.props.buttonArtwork) || "/creative-assets/pink-palace-open-plate.webp");
  const palaceTogglePause = palace && overrides.motion !== false ? () => setPaused(value => !value) : undefined;
  const openButton = <button ref={openingButton} type="button" className={`ci-action ci-open${palace ? " pp-open" : ""}${matcha ? " ams-open" : ""}`}
    aria-describedby={palace ? palaceOpenHintId : undefined}
    disabled={Boolean(inspection) || palaceInspection || phase !== "cover"} onClick={() => open()}>
    {reference && <img className="ci-opening-button-plate" src={BOTANICAL_CHAPTER_ART.open} alt="" decoding="async" />}
    {reference ? <span className="ci-botanical-play" aria-hidden="true"><Play size={13} fill="currentColor" /></span> : null}
    {matcha && <span className="ams-open-disc" aria-hidden="true"><Play size={19} fill="currentColor" /></span>}
    {palace && <>
      <img className="pp-open-art" src={palaceButtonArtwork} alt="" decoding="async" draggable={false} />
      <span className="pp-open-sheen" aria-hidden="true" />
    </>}
    <span data-single-line={singleLinePalaceLabel || undefined}>{singleLinePalaceLabel ? palaceKhmerAction : openLabel}</span>
    {palace ? <PalaceOpenIcon /> : !reference && !matcha && <ArrowDown size={15} aria-hidden="true" />}
  </button>;
  const renderShot = (node, coverScene) => node ? <div key={node.id} className="ci-botanical-interlude" data-type={node.type} style={cssValues(node.style)}>
    <BotanicalEmblem props={node.props} content={content} english={english} title={node.type === "TITLE_LOCKUP"} interlude={reference}
      garden={introCover.props.asset} butterfly={introCover.props.butterfly} />
  </div> : <OrnateCover props={{ ...(reference ? { text: document.opening?.title, textKm: titleKm } : {}),
    ...introCover.props, captionKm, asset: !reference && openingArt || introCover.props.asset }} content={content}
    english={english} copy={copy} photo={safeIntroMedia(content.coverImage)} scene={coverScene} motionOff={motionOff || Boolean(inspection)}>
    {(coverScene === "welcome" || coverScene === "transition") && openButton}
  </OrnateCover>;
  const matchaDock = Object.keys(MATCHA_NAV);
  const links = nav && (matcha ? nav.slice().sort((a, b) => matchaDock.indexOf(a.type) - matchaDock.indexOf(b.type)) : nav).map((node, index) => {
    const [Icon, en, km] = navigation[node.type];
    return <a key={node.id} href={matcha && node.type === "WISHES" ? "#wishes" : `#design-${node.id}`} style={reference ? { "--ci-menu-delay": `${Math.min(index, 6) * 22}ms` } : undefined}>
      <Icon size={16} aria-hidden="true" /><span>{copy(en, km)}</span>
    </a>;
  });
  if (localMatchaDemo && localMatchaWedding === undefined) {
    return <PageSkeleton layout="public" label="កំពុងផ្ទុកគំរូ… / Loading template…" />;
  }
  return <main className="creative-invitation" data-template-renderer="creative" data-botanical={botanical || undefined}
    data-matcha={matcha || undefined} data-matcha-border={matcha ? overrides.border : undefined}
    data-palace={palace || undefined}
    data-palace-handoff={palaceHandoff || undefined}
    data-creative-editor={editor || undefined}
    data-botanical-reference={reference || undefined} data-paused={motionOff || undefined} lang={english ? "en" : "km"} style={{
    "--ci-theme-background": theme.background, "--ci-theme-color": theme.color, "--ci-accent": theme.accent,
    "--ci-theme-font": font(theme.font),
    "--ams-user-accent": matcha ? overrides.accent : undefined,
    "--pp-custom-accent": palace && theme.accent !== "#67263e" ? theme.accent : undefined,
    "--pp-handoff-delay": palaceTiming ? `${palaceTiming.handoff}ms` : undefined,
    "--pp-handoff-fade": palaceTiming ? `${palaceTiming.fade}ms` : undefined,
  }}>
    {music.hasMusic && <audio ref={audioRef} src={musicSource} loop={palaceStage?.props.musicLoop !== false} preload="none" />}
    {palace && !editor && <PalaceControls copy={copy} english={english}
      onLanguageChange={onLanguageChange} music={music} audioRef={audioRef}
      backAction={demo && backLink && !forceOpen ? <Link className="pp-back-link" to={backLink}><ArrowLeft size={16} aria-hidden="true" /><span>{backLabel || copy("Back", "ត្រឡប់ក្រោយ")}</span></Link> : null}
      openingSkip={palaceHandoff && <button type="button" ref={skipButton} onClick={() => open(true)}
        aria-label={copy("Skip opening", "រំលងការបើក")} title={copy("Skip opening", "រំលងការបើក")}>
        <SkipForward size={17} aria-hidden="true" />
      </button>}
      coverMotion={coverVisible && phase === "cover" && palaceTogglePause ? { paused, toggle: palaceTogglePause } : undefined}
      title={configuredMusic && !demo ? supplied.musicTitle || palaceTrack?.name : palaceTrack?.name || palaceStage?.props.musicTitle}
      artist={configuredMusic && !demo ? supplied.musicArtist : defaultMusic === PALACE_MUSIC_URL ? undefined : palaceStage?.props.musicArtist} />}
    {!palace && demo && backLink && !editor && !forceOpen && <Link className="ci-floating-back" to={backLink}>
      <ArrowLeft size={16} aria-hidden="true" /><span>{backLabel || copy("Back", "ត្រឡប់ក្រោយ")}</span>
    </Link>}
    {reference && !editor && onLanguageChange && <button type="button" className="ci-botanical-locale"
      aria-label={copy("Read in Khmer", "អានជាភាសាអង់គ្លេស")}
      onClick={() => onLanguageChange(english ? "km" : "en")}><Languages size={17} aria-hidden="true" /><span aria-hidden="true">{english ? "EN" : "KH"}</span></button>}
    {matcha && !editor && ((onLanguageChange || demo) || music.hasMusic || coverVisible) && <div className="ams-top-controls">
      {coverVisible && phase !== "cover" && <button className="ams-open-skip" type="button" ref={skipButton} onClick={() => open(true)}>
        <SkipForward size={14} aria-hidden="true" />
        <span>{phase === "film" ? copy("Skip film", "រំលងវីដេអូ") : copy("Skip opening", "រំលងការបើក")}</span>
      </button>}
      {(onLanguageChange || demo) && <button type="button" className="ams-locale"
        aria-label={copy("Read in Khmer", "អានជាភាសាអង់គ្លេស")} onClick={() => (onLanguageChange || setDemoLocale)(english ? "km" : "en")}>
        <span aria-hidden="true">{english ? "ខ្មែរ" : "EN"}</span>
      </button>}
      {(!coverVisible || phase !== "cover") && <BotanicalMusicButton copy={copy} music={music} />}
    </div>}
    {coverVisible && <div className={botanical ? "ci-opening ci-botanical-opening" : "ci-opening"} data-phase={effectivePhase}
      data-cover-exit={document.opening?.coverExit || undefined}
      data-particle-effect={document.opening?.particleEffect || undefined}
      id={inspection ? `design-${inspection.id}` : undefined}
      style={{
        "--ci-open-duration": `${duration}ms`,
        "--ci-open-delay": `${document.opening?.delay ?? 0}ms`,
        "--ci-open-easing": document.opening?.easing || "ease-out",
        ...(typeof openingSeek === "number" ? { "--ci-open-seek": `-${openingSeek}ms` } : {}),
        ...(reference ? { "--ci-scene-duration": `${sceneDuration}ms`, "--ci-cover-paper": openingArt ? `url("${encodeURI(openingArt)}")` : undefined } : {}),
      }}>
      {document.opening?.particleEffect && document.opening.particleEffect !== "none" && effectivePhase === "sequence" && (
        <div className="ci-open-particles" data-effect={document.opening.particleEffect} aria-hidden="true" />
      )}
      {matcha ? <>
        <MatchaOpening opening={document.opening || {}} content={content} copy={copy} english={english}
          phase={effectivePhase} duration={duration} seek={openingSeek} editor={editor} preview={preview || editor || demo} motion={!motionOff && !editor}
          onFinish={finishMatchaOpening} onFilmEnd={finishMatchaFilm} loadFilm={openingFilm ? loadMatchaVideo : undefined}
          filmSources={openingFilm ? filmSources : undefined} action={openButton}
        />
      </> : palace ? <PalaceOpening stage={palaceStage} opening={document.opening} content={content} english={english} copy={copy}
        phase={phase} seek={palaceInspection ? palaceSeek : undefined} editor={editor} motion={!editor && !motionOff && !palaceHandoff}
        action={<div className="pp-open-action">
          {openButton}
          <span className="pp-open-hint" id={palaceOpenHintId}>
            <Pointer size={18} aria-hidden="true" />
            {copy("Tap to open", "សូមចុចបើក")}
          </span>
        </div>} />
        : botanical && introCover ? <>
        {!reference && phase === "cover" && coverName && <p className="ci-botanical-greeting">{coverName}</p>}
        {reference && !inspection ? <div className="ci-botanical-shots">
          {(scene > 0 ? [scene - 1, scene] : [scene]).map(index => (
            <div key={index} className="ci-botanical-shot" data-outgoing={index !== scene || undefined}
              aria-hidden={index !== scene || undefined} inert={index !== scene || undefined}
              style={{ "--ci-scene-duration": `${durationOf(index)}ms` }}
              data-shot={index === 0 ? "approach" : index === 1 ? "garden" : introScenes[index - firstInterlude]?.type}>
              {renderShot(introScenes[index - firstInterlude], index === 0 ? (phase === "cover" ? "welcome" : "transition") : "landscape")}
            </div>
          ))}
        </div> : renderShot(currentScene, inspection || phase === "cover" ? "welcome" : "landscape")}
      </> : <>{gate ? <CeremonialGate artwork={openingArt} greeting={coverName} english={english}
        eventName={eventName} guestName={guestName} duration={duration} /> : <>
        {openingArt && <img className="ci-opening-ornament" src={openingArt} alt="" fetchPriority="high" />}
        <h1>{coverName || eventName}</h1>
        {guestName && <p>{guestName}</p>}
      </>}{openButton}</>}
      {!matcha && !inspection && !palaceInspection && (!palace || editor) && (!(reference || palace) || phase === "sequence") && <button ref={skipButton} type="button" className="ci-skip" onClick={() => open(true)}>{copy("Skip opening", "រំលងការបើក")}</button>}
      {reference && phase === "sequence" && <div className="ci-botanical-opening-music"><BotanicalMusicButton copy={copy} music={music} /></div>}
    </div>}
    {showDetails && <>
      <div tabIndex={-1} ref={headingRef} className={palace ? "ci-focus sr-only" : "ci-focus"} role="region"
        aria-hidden={palaceHandoff || undefined} aria-label={copy("Invitation content", "ខ្លឹមសារសំបុត្រអញ្ជើញ")} />
      {(reference || palace) && <h1 className="sr-only" aria-hidden={palaceHandoff || undefined}>{eventName}</h1>}
      {reference && !editor && !heldOpen && overrides.motion !== false &&
        <BotanicalGardenLife bird={introCover.props.bird} butterfly={introCover.props.butterfly} glint={introCover.props.glint} />}
      <div ref={compositionRef} className="ci-composition" key={replay} inert={palaceHandoff || undefined}
        data-invitation-canvas data-botanical-canvas={Boolean(paperNode) || undefined}
        data-content-entrance={document.opening?.contentEntrance || undefined}
        data-revealed={reference && !heldOpen && phase === "main" && overrides.motion !== false || undefined}>
        {palace ? <>
          <PalaceReadingFrame stage={palaceStage} motion={!editor && !motionOff} />
          <div className="pp-reading-content" data-scroll-effects={!editor && !motionOff || undefined}>
            <div className="pp-content-monogram"><PalaceMonogram node={palaceMonogram} content={content} english={english} copy={copy} /></div>
            {invitationNodes}
            {ending}
          </div>
        </> : matcha ? <div className="ams-reading">
          <MatchaReadingBackdrop />
          <div className="ams-reading-content">
            {!editor && <h1 className="sr-only">{eventName}</h1>}
            {invitationNodes}{ending}
          </div>
        </div> : <>
          {paperNode && <div className="invitation-canvas__frame ci-botanical-paper-stage" data-invitation-frame
            data-botanical-damask={originalDamask || undefined} style={creativeNodeStyle(paperNode)} aria-hidden="true" />}
          {invitationNodes}
          {ending}
        </>}
      </div>
      {!palaceHandoff && opening && !heldOpen && <button className="ci-skip ci-replay" type="button" onClick={() => {
        setScene(0);
        if (matcha && music.hasMusic) music.pause();
        if (matcha && demo && window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        setPhase("cover");
        requestAnimationFrame(() => { openingButton.current?.focus(); window.scrollTo(0, 0); });
      }}>{copy("Replay opening", "បើកម្ដងទៀត")}</button>}
      {!palaceHandoff && useTemplateLink && <footer className="ci-footer"><Link className="ci-action" to={useTemplateLink}>{copy("Use this template", "ប្រើគំរូនេះ")}</Link>
        <Link to={backLink || "/templates"}>{copy("Browse templates", "មើលគំរូ")}</Link></footer>}
      {!editor && !palaceHandoff && (palace ? (palaceTogglePause || palaceEntries.length > 0) && <PalaceNavigation copy={copy} paused={paused} togglePause={palaceTogglePause}
        entries={palaceEntries} />
        : !!nav?.length && (botanical ? <BotanicalNavigation copy={copy} paused={paused}
        togglePause={reference ? () => setPaused(value => !value) : undefined} canPause={overrides.motion !== false} music={music}>{links}</BotanicalNavigation>
        : <nav className="ci-nav" aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}>{links}</nav>))}
      {!palace && !matcha && !(botanical && nav?.length) && !editor && music.hasMusic && <div className="ci-botanical-controls"><BotanicalMusicButton copy={copy} music={music} /></div>}
    </>}
  </main>;
}
