import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, Heart, Languages, Phone, Volume2, VolumeX } from "lucide-react";
import { Link } from "react-router-dom";
import PublicRsvpForm from "../../../invitations/PublicRsvpForm";
import GalleryGrid from "../../shared/Gallery/GalleryGrid";
import FamilyNames from "../../shared/FamilyNames";
import SaveTheDate, { WeddingCountdown } from "../../shared/SaveTheDate";
import KhmerLunarDate from "../../shared/KhmerLunarDate";
import { formatEventDate, formatEventTime, resolveEvent } from "../../shared/eventDateTime";
import { MandatoryClosingSection, TemplateMemoriesSection, TemplateWishesSection } from "../../shared/v10";
import { useTemplateMusicController } from "../../experience/hooks/useTemplateMusicController";
import { safeIntroMedia } from "../../shared/cinematicIntro";
import { compatibleCreativeOverrides, creativeComponents, localizedCreativeText, safeCreativeAsset } from "../creativeDocument";
import OliveOpening from "./OliveOpening";
import OliveFilm from "./OliveFilm";
import { OLIVE_CODE, OLIVE_MEDIA, oliveDemo, oliveMonogram, oliveNames, oliveSection, oliveText, orderOliveSections } from "./oliveRoyaleModel";
import "./olive-royale.css";

function OlivePhoto({ src, demo, alt, eager = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className="olive-portrait-placeholder" aria-hidden="true" />;
  const responsive = demo && src === `${OLIVE_MEDIA}/portrait.webp`;
  return <img className="olive-portrait-image" src={src} alt={alt} width={820} height={1040}
    srcSet={responsive ? `${OLIVE_MEDIA}/portrait-small.webp 420w, ${src} 820w` : undefined}
    sizes={responsive ? "(max-width: 740px) 86vw, (max-width: 1280px) 50vw, 650px" : undefined}
    loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined}
    decoding="async" onError={() => setFailed(true)} />;
}

export default function OliveRoyaleInvitation({ Node, document, content: supplied = {}, premium, language = "en",
  demo, editor, stage, openingSeek, selected, onSelect, labels = {}, forceOpen, replay, preview, children, ticket,
  sessionScope, backLink, backLabel, onLanguageChange, useTemplateLink, loadOliveVideo, oliveFilmPoster, oliveVideoScene }) {
  const [sampleLocale, setSampleLocale] = useState(null);
  const english = (sampleLocale || language).toLowerCase() === "en";
  const copy = (en, km) => oliveText(english, en, km);
  const content = demo ? oliveDemo(english) : supplied;
  const settings = compatibleCreativeOverrides(document, supplied.creativeOverrides, premium);
  const theme = { ...document.theme, ...settings };
  const root = useRef(null);
  const heroTitle = useRef(null);
  const shouldAnimate = settings.motion !== false && !editor && !preview;
  const none = content.enabledSections || {};
  const names = oliveNames(content, english);
  const monogram = oliveMonogram(content, english);
  const showNames = content.hideCoupleNameOnCover !== true;
  const heading = names.length && showNames ? names.join(" & ") : content.title || copy("Wedding invitation", "សំបុត្រអញ្ជើញអាពាហ៍ពិពាហ៍");
  const guest = content.guest?.guestName || content.guest?.name || content.guestName;
  const event = resolveEvent(content);
  const date = event.validDate ? formatEventDate(event.date, english, undefined, { weekday: "long" }) : null;
  const hidden = new Set(settings.hidden || []);
  const enabled = node => editor || node.type === "CLOSING" || (!hidden.has(node.id) && !node.style?.hidden && none[oliveSection(node)] !== false);
  const authored = document.components.filter(enabled);
  const all = creativeComponents(authored).filter(enabled);
  const hero = all.find(node => node.type === "HERO_COVER");
  const formal = all.find(node => node.id === "olive-formal") || all.find(node => node.type === "EVENT_DETAILS");
  const schedule = all.find(node => node.type === "SCHEDULE");
  const map = all.find(node => node.type === "MAP");
  const rsvp = all.find(node => node.type === "RSVP" && (children || demo || preview));
  const closing = all.find(node => node.type === "CLOSING");
  const alternateNames = !english && names.length && [content.groomNameEn || content.groomEn || content.localizedContentV1?.en?.groomName,
    content.brideNameEn || content.brideEn || content.localizedContentV1?.en?.brideName].filter(Boolean).join(" & ");
  const alternateIsPublished = demo || content.localizedContentV1?.enabledLocales?.includes("en") || language.toLowerCase() === "both";
  const sessionKey = !preview && !editor && (sessionScope || demo)
    ? `koupreng:${OLIVE_CODE}:intro:${sessionScope || window.location.pathname}` : null;
  const configuredMusic = supplied.musicUrl || (typeof supplied.music === "string" ? supplied.music : supplied.music?.url);
  const documentOpeningAudio = safeCreativeAsset(document.opening?.audioUrl);
  const musicDisabled = supplied.musicTrackId === "none" || supplied.enabledSections?.music === false;
  const musicSource = !editor && forceOpen !== true && !musicDisabled
    ? safeIntroMedia(configuredMusic) || safeIntroMedia(documentOpeningAudio) : "";
  const [audioRef, music] = useTemplateMusicController(musicSource);

  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (editor || preview || !/^(?:design-[a-z0-9_-]+|wishes)$/i.test(anchor)) return;
    const frame = requestAnimationFrame(() => window.document.getElementById(anchor)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [editor, preview]);

  useEffect(() => {
    const textile = root.current?.querySelector(".olive-date-textile");
    if (!shouldAnimate || !textile || typeof IntersectionObserver === "undefined"
        || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let disposed = false;
    let media;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .65) return;
      observer.disconnect();
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        media = gsap.matchMedia();
        media.add("(prefers-reduced-motion: no-preference)", () => {
          gsap.fromTo(textile, { yPercent: 4 }, { yPercent: -4, ease: "none",
            scrollTrigger: { trigger: textile.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        }, root.current);
      }).catch(() => {}); // The static textile remains visible.
    }, { threshold: .65 });
    observer.observe(textile.parentElement);
    return () => { disposed = true; observer.disconnect(); media?.revert(); };
  }, [shouldAnimate, none.saveTheDate, none.countdown]);

  const renderNode = ({ node, text, caption, asset, photo }) => {
    const { id, props, type } = node;
    if (!enabled(node)) return null;
    switch (type) {
      case "HERO_COVER": {
        const portrait = (props.coverPhoto !== false ? photo : "") || asset;
        const simpleTitle = text || copy("A Timeless Love Story", "រឿងស្នេហ៍អមតៈ");
        return <header className="olive-hero" data-preview-section="cover">
          {id === hero?.id && <OliveOpening opening={document.opening} content={content} english={english}
            editor={editor} preview={preview} forceOpen={forceOpen || editor && stage === "content"} stage={stage}
            seek={openingSeek} replay={replay} motion={settings.motion !== false} sessionKey={sessionKey} heroRef={heroTitle} />}
          <div className="olive-hero-copy">
            {monogram && <span className="olive-monogram" aria-hidden="true">{monogram}</span>}
            <p className="olive-greeting" lang={english ? undefined : "km"}>{english ? simpleTitle : text || "សិរីសួស្តី"}</p>
            <h1 ref={heroTitle} tabIndex={-1}>{heading}</h1>
            {showNames && alternateIsPublished && alternateNames && alternateNames !== heading && <p className="olive-alternate" lang="en">{alternateNames}</p>}
            {date && <time className="olive-date-line" dateTime={event.date}>{date}</time>}
            {formal && formal.id !== id && <a className="olive-hero-link" href={`#design-${formal.id}`}>
              {copy("Read the invitation", "អានសំបុត្រអញ្ជើញ")}<ArrowDown size={17} aria-hidden="true" />
            </a>}
          </div>
          <div className="olive-hero-photo">
            <OlivePhoto key={portrait} src={portrait} demo={demo} alt={props.alt || copy("Wedding portrait", "រូបថតអាពាហ៍ពិពាហ៍")} eager />
          </div>
        </header>;
      }
      case "COUNTDOWN":
        if (id === "olive-save-date") {
          if (!event.validDate || content.saveTheDate?.enabled === false) return null;
          const textile = safeCreativeAsset(document.opening.artwork) || `${OLIVE_MEDIA}/ivory-silk.webp`;
          return <div className="olive-save-date">
            <img className="olive-date-textile" src={textile} alt="" width={975} height={650} loading="lazy" />
            <SaveTheDate english={english} content={{ ...content, saveTheDate: {
              showAddToCalendar: true, ...content.saveTheDate, heading: content.saveTheDate?.heading || text,
              showTime: content.saveTheDate?.showTime === true, showCountdown: false,
            } }} showLunarDate={false} />
          </div>;
        }
        return event.instant === null || content.showCountdown === false || content.saveTheDate?.showCountdown === false
          ? null : <><h2>{text || copy("Until we say I do", "រាប់ថយក្រោយដល់ថ្ងៃមង្គល")}</h2>
            <WeddingCountdown english={english} instant={event.instant} numerals={content.saveTheDate?.numerals || (english ? "latin" : "khmer")}
              style={content.saveTheDate?.countdownStyle} animate={shouldAnimate} completed={localizedCreativeText(props, english, "completed")} /></>;
      case "HEADING":
        if (id === "olive-formal-heading") return <h2>{content.messageTitle || text}</h2>;
        return undefined;
      case "CUSTOM_TEXT":
        if (id !== "olive-wording") return undefined;
        return <>{guest && <p className="olive-guest">{guest}</p>}<p>{content.messageText || content.message || text}</p></>;
      case "FAMILY": {
        const groomParents = content.family?.groomParents?.length ? content.family.groomParents : [content.groomFather, content.groomMother].filter(Boolean);
        const brideParents = content.family?.brideParents?.length ? content.family.brideParents : [content.brideFather, content.brideMother].filter(Boolean);
        return groomParents.length || brideParents.length || content.familyGroupsV1?.length
          ? <FamilyNames separateCouple content={{ ...content, family: { groomParents, brideParents }, languageMode: english ? "EN" : "KH" }} /> : null;
      }
      case "EVENT_DETAILS": {
        const phone = typeof content.contact?.phone === "string" ? content.contact.phone.trim() : "";
        const dialable = /^\+?[\d ().-]{5,30}$/.test(phone) ? phone.replace(/[^+\d]/g, "") : "";
        if (!date && !content.eventTime && !content.venueName && !dialable) return null;
        return <><h2>{text || copy("The wedding day", "ថ្ងៃមង្គលការ")}</h2>
          {date && <p><time dateTime={event.date}>{date}</time></p>}
          {content.eventTime && <p>{formatEventTime(content.eventTime, english)}</p>}
          {date && <KhmerLunarDate content={content} english={english} />}
          {content.venueName && <p>{content.venueName}</p>}
          {dialable && <a className="olive-toplink" href={`tel:${dialable}`}><Phone size={16} aria-hidden="true" />{phone}</a>}
        </>;
      }
      case "STORY": {
        const chapters = (content.storyChapters || (Array.isArray(content.story) ? content.story : [])).filter(chapter => chapter?.title || chapter?.text || chapter?.date || chapter?.image);
        const story = content.storyText || (typeof content.story === "string" ? content.story : "") || caption;
        return story || chapters.length ? <><h2>{text || copy("Our story", "រឿងរ៉ាវរបស់យើង")}</h2>
          {story && <p>{story}</p>}
          {chapters.length > 0 && <ol className="olive-story">{chapters.map((chapter, index) => {
            const image = safeCreativeAsset(chapter.image);
            return <li key={chapter.id || index}>
              {image && <img src={image} alt="" loading="lazy" decoding="async" />}
              {chapter.date && <p>{chapter.date}</p>}
              {chapter.title && <h3>{chapter.title}</h3>}
              {chapter.text && <p>{chapter.text}</p>}
            </li>;
          })}</ol>}
        </> : null;
      }
      case "EVENT_FILM":
      case "VIDEO": {
        const load = type === "EVENT_FILM" ? loadOliveVideo : undefined;
        const sample = demo && type === "EVENT_FILM";
        const source = sample ? `${OLIVE_MEDIA}/sample-film.mp4` : asset;
        if (!load && !source) return null;
        return <OliveFilm key={source || "event-film"} source={source} load={load}
          poster={sample ? `${OLIVE_MEDIA}/hands.webp` : safeCreativeAsset(props.poster) || oliveFilmPoster}
          scene={type === "EVENT_FILM" ? oliveVideoScene : undefined}
          title={sample ? copy("Pre-wedding film preview", "គំរូវីដេអូមុនអាពាហ៍ពិពាហ៍") : text || copy("Pre-wedding film", "វីដេអូមុនអាពាហ៍ពិពាហ៍")} copy={copy} />;
      }
      case "GALLERY":
        if (!demo) return undefined;
        return <><h2>{text || copy("Wedding photographs", "រូបថតអាពាហ៍ពិពាហ៍")}</h2>
          <GalleryGrid images={content.gallery} useThumbnails directionalLightbox className="olive-gallery" lightboxClassName="olive-lightbox" /></>;
      case "RSVP":
        if (demo || preview && !children) return <PublicRsvpForm demo languageMode={english ? "en" : "kh"} />;
        return children ? undefined : null;
      case "WISHES":
        if (content.showPublicWishes === false) return null;
        return <TemplateWishesSection english={english} recover rsvpAnchor={rsvp ? `#design-${rsvp.id}` : null}
          content={{ ...content, demoWishes: content.demoWishes || [], wishesTitleEn: content.wishesTitleEn || props.text, wishesTitleKm: content.wishesTitleKm || props.textKm,
            wishesDescriptionEn: content.wishesDescriptionEn || props.caption, wishesDescriptionKm: content.wishesDescriptionKm || props.captionKm }} />;
      default:
        return undefined;
    }
  };

  const context = { renderNode, sectionFor: oliveSection, content, english, copy, hidden, motionOff: !shouldAnimate, opened: true,
    editor, selected, onSelect, labels, demo, children, ending: true, useTemplateLink, supported: enabled,
    galleryClass: "olive-gallery", lightboxClass: "olive-lightbox" };
  const readNodes = editor ? authored : orderOliveSections(authored, content.sectionOrder);
  const nav = [
    formal && [formal.id, copy("Invitation", "សំបុត្រអញ្ជើញ")],
    schedule && (content.schedule?.length || content.programDays?.length) && [schedule.id, copy("Program", "កម្មវិធី")],
    map && (content.venueName || content.venueAddress) && [map.id, copy("Venue", "ទីតាំង")],
    rsvp && [rsvp.id, copy("RSVP", "បញ្ជាក់វត្តមាន")],
  ].filter(Boolean);
  const closeText = localizedCreativeText(closing?.props || {}, english);
  return <main ref={root} className="creative-invitation olive-royale" data-template-renderer="creative" data-olive-royale
    data-creative-editor={editor || undefined} lang={english ? "en" : "km"} style={{
      "--ci-theme-background": theme.background, "--ci-theme-color": theme.color, "--ci-accent": theme.accent,
      "--ci-theme-font": theme.font && !["serif", "sans", "khmer"].includes(theme.font) ? `var(--creative-font-${theme.font})` : undefined,
    }}>
    {music.hasMusic && <audio ref={audioRef} src={musicSource} loop preload="none" />}
    {!editor && <header className="olive-topline">
      {backLink && <Link className="olive-toplink" to={backLink}><ArrowLeft size={16} aria-hidden="true" />{backLabel || copy("Back", "ត្រឡប់ក្រោយ")}</Link>}
      {!backLink && <span className="olive-top-title">{copy("Wedding invitation", "សំបុត្រអញ្ជើញអាពាហ៍ពិពាហ៍")}</span>}
      <div style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
        {music.hasMusic && <button className="olive-toplink" type="button" aria-pressed={music.isPlaying}
          aria-label={music.isPlaying ? copy("Pause music", "ផ្អាកតន្ត្រី") : copy("Play music", "ចាក់តន្ត្រី")}
          onClick={music.toggle}>
          {music.isPlaying ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
          <span>{music.isPlaying ? copy("Music on", "កំពុងចាក់") : copy("Music", "តន្ត្រី")}</span>
        </button>}
        {(demo || onLanguageChange) && <button className="olive-toplink" type="button" lang={english ? "km" : "en"}
          onClick={() => (onLanguageChange || setSampleLocale)(english ? "km" : "en")}><Languages size={17} aria-hidden="true" />{english ? "ខ្មែរ" : "English"}</button>}
      </div>
    </header>}
    <div className="olive-composition ci-composition" data-invitation-canvas>
      {!hero && !editor && <h1 className="olive-fallback-title">{heading}</h1>}
      {readNodes.filter(node => node.type !== "CLOSING" || editor).map(node => <Node key={node.id} node={node} context={context} />)}
      {ticket && none.ticket !== false && <section className="olive-ticket" data-section-key="ticket">{ticket}</section>}
      {!editor && <>
        <TemplateMemoriesSection english={english} content={content} />
        <div className="olive-closing">
          <Heart className="olive-closing-heart" size={28} aria-hidden="true" />
          {monogram && <span className="olive-monogram" aria-hidden="true">{monogram}</span>}
          <MandatoryClosingSection english={english} content={{
            ...content, dateText: date, dateTextEn: date,
            thankYouText: content.thankYouText || closeText, thankYouTextEn: content.thankYouTextEn || closeText,
          }} showMessage={Boolean(closeText || content.thankYouText || content.thankYouTextEn)} showCouple useSampleSocials={false} />
        </div>
        {!!document.navigation && nav.length > 0 && <nav className="olive-page-links" aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")}>
          {nav.map(([target, label]) => <a key={target} href={`#design-${target}`}>{label}</a>)}
        </nav>}
        {useTemplateLink && <footer className="olive-catalog-action"><Link className="ci-action" to={useTemplateLink}>{copy("Use this template", "ប្រើគំរូនេះ")}</Link></footer>}
      </>}
    </div>
  </main>;
}
