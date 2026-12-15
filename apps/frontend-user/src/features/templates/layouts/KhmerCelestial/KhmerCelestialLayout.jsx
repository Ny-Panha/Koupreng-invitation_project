import InvitationMenuSection from "../../shared/menu/InvitationMenuSection";
import {
  MandatoryClosingSection,
  TemplateGuestQrAccessSection,
  TemplateMemoriesSection,
  TemplateWishesSection,
} from "../../shared/v10";
import InvitationLabel from '@/features/templates/shared/InvitationLabel';
import FamilyNames from '@/features/templates/shared/FamilyNames';
import { usesFamilyLayout } from '@/features/templates/shared/invitationFeatures';
import IllustratedMap from '@/features/templates/shared/IllustratedMap';
import GuestSectionNavigation from "../../shared/Controls/GuestSectionNavigation";
import { useCinematicPlayback } from "../../shared/Openings/cinematicOpeningContext";
import { useCinematicOpening } from "../../shared/Openings/cinematicOpeningContext";
import useEventCountdown from '../../../wedding-site/hooks/useCountdown';
import { CALENDAR_FALLBACK_MINUTES, resolveEvent, wallTimeToInstant } from '../../shared/eventDateTime';
import SaveTheDate from '../../shared/SaveTheDate';
import KhmerLunarDate from '../../shared/KhmerLunarDate';
import ProgramTimeline from '../../shared/ProgramTimeline';
import ProgramDetails from "../../shared/ProgramDetails";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  BookOpenText,
  CalendarDays,
  Clock3,
  ExternalLink,
  Flower2,
  Gem,
  HandHeart,
  MapPin,
  Music2,
  PackageOpen,
  RotateCcw,
  Scissors,
  Soup,
  Sparkles,
  UtensilsCrossed,
  UsersRound,
} from "lucide-react";

import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { isTrustedPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";
import TemplateGift from "../../experience/components/sections/TemplateGift";
import TemplateRsvp from "../../experience/components/sections/TemplateRsvp";
import CelestialGallery from "./components/CelestialGallery";
import CelestialOpening from "./components/CelestialOpening";
import CelestialLiveGarden from "./components/CelestialLiveGarden";
import {
  CelestialHeading,
  CelestialImage,
  CelestialReveal,
} from "./components/CelestialSection";
import { KHMER_CELESTIAL_ASSETS } from "./khmerCelestialAssets";
import { celestialElementFont, celestialFont } from "./celestialTypography";
import "./khmer-celestial.css";
import { celestialStudioStyle } from "../../experience/studioStyle";
import CelestialHeritage from './components/CelestialHeritage';
import { CelestialMotion } from './celestialMotion';

const PROGRAM_ICONS = [
  Sparkles,
  UsersRound,
  PackageOpen,
  Gem,
  BookOpenText,
  Scissors,
  HandHeart,
  Soup,
  UtensilsCrossed,
];

const COUNTDOWN_LABELS = [
  ["ថ្ងៃ", "DAYS"],
  ["ម៉ោង", "HOURS"],
  ["នាទី", "MINUTES"],
  ["វិនាទី", "SECONDS"],
];

function LegacyCelestialDate({ content, languageMode }) {
  const count = useEventCountdown(content.machineEventDate || content.targetDate);
  const countdown = { ...count, values: [count.d, count.h, count.m, count.s] };
  const calendarUrl = buildCalendarUrl(content);
  return <>
              <CelestialHeading
                id="kc-countdown-title"
                khmer={countdown.expired ? "ថ្ងៃមង្គលបានមកដល់" : "រាប់ថយក្រោយដល់ថ្ងៃមង្គល"}
                english={countdown.expired ? "The celebration has begun" : "Until the wedding day"}
                eyebrow="SAVE THE DATE"
                languageMode={languageMode}
              />
              <CelestialReveal className="kc-countdown__grid" aria-live="off">
                {countdown.values.map((value, index) => (
                  <div key={COUNTDOWN_LABELS[index][1]}>
                    <strong>{value}</strong>
                    <span>{COUNTDOWN_LABELS[index][0]}</span>
                    <small>{COUNTDOWN_LABELS[index][1]}</small>
                  </div>
                ))}
              </CelestialReveal>
              <CelestialReveal className="kc-countdown__details" delay={0.08}>
                {content.dateText ? <p><CalendarDays aria-hidden="true" /> {content.dateText}</p> : null}
                {content.eventTime ? <p><Clock3 aria-hidden="true" /> {content.eventTime}</p> : null}
                {calendarUrl ? (
                  <a className="kc-button kc-button--outline" href={calendarUrl} target="_blank" rel="noreferrer">
                    <CalendarDays aria-hidden="true" /> Add to calendar
                  </a>
                ) : null}
              </CelestialReveal>
  </>;
}

function buildCalendarUrl(content) {
  const event = resolveEvent(content);
  if (event.instant === null) return '';
  const start = new Date(event.instant);
  const endInstant = content.eventEndTime ? wallTimeToInstant(content.eventEndDate || event.date, content.eventEndTime, event.timezone) : event.instant + CALENDAR_FALLBACK_MINUTES * 60000;
  if (endInstant === null || endInstant <= event.instant) return '';
  const end = new Date(endInstant);
  const calendarDate = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: content.eventTitle || `${content.groom} & ${content.bride} Wedding`,
    dates: `${calendarDate(start)}/${calendarDate(end)}`,
    details: content.message || "Wedding invitation",
    location: [content.venue?.name, content.venue?.address].filter(Boolean).join(", "),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function formatMusicSource(value) {
  if (typeof value === "string") return value;
  return value?.url || "";
}

function firstImage(item) {
  return typeof item === "string" ? item : item?.src || item?.image || item?.url || "";
}

function parentLines(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string" && value.trim()) return value.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  return [];
}

function FamilyGroup({ title, parents, label, name, nameStyle }) {
  return (
    <CelestialReveal as="article" className="kc-family__group">
      <p className="kc-family__side">{title}</p>
      <div className="kc-family__parents">
        {parentLines(parents).map((parent) => <p key={parent}>{parent}</p>)}
      </div>
      <span className="kc-family__sprig" aria-hidden="true"><Flower2 /></span>
      <p className="kc-family__label">{label}</p>
      <h3 style={nameStyle}>{name}</h3>
    </CelestialReveal>
  );
}

export default function KhmerCelestialLayout({
  content,
  showBack = true,
  backTo = "/templates",
  backLabel = "ត្រឡប់ទៅគំរូទាំងអស់",
  preview = false,
  previewStartClosed = false,
  previewChannel,
  previewGateCommand,
  useTemplateLink,
  primaryCtaLabel = "ប្រើគំរូនេះ",
  showActions = true,
  isHostedInvitation = false,
  children,
}) {
  const reducedMotion = usePrefersReducedMotion();
  const startCinematic = useCinematicOpening();
  const [opened, setOpened] = useState(preview && !previewStartClosed);
  const [openTransitionActive, setOpenTransitionActive] = useState(false);
  const [musicState, setMusicState] = useState("idle");
  const mainRef = useRef(null);
  const playback = useCinematicPlayback();
  const heroRef = useRef(null);
  const audioRef = useRef(null);
  const musicUrl = formatMusicSource(content.music)
    || (isHostedInvitation ? "" : KHMER_CELESTIAL_ASSETS.defaultMusic);
  const languageMode = content.languageMode || "both";
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroLogoY = useTransform(heroScrollProgress, [0, 1], [0, -12]);
  const heroLogoScale = useTransform(heroScrollProgress, [0, 1], [1, 0.96]);
  const heroLogoOpacity = useTransform(heroScrollProgress, [0, 0.85], [1, 0.88]);
  const sectionEnabled = useCallback(
    (key) => content.enabledSections?.[key] !== false,
    [content.enabledSections]
  );
  const musicEnabled = Boolean(musicUrl) && sectionEnabled("music");
  const saveData = typeof navigator !== "undefined" && navigator.connection?.saveData === true;
  const transitionEnabled = !reducedMotion && !saveData;
  const names = [content.groom, content.bride].filter(Boolean);
  const hasCoupleNames = names.length > 0;
  const heroAlt = hasCoupleNames
    ? `រូបភាពអាពាហ៍ពិពាហ៍ ${names.join(" និង ")}`
    : (content.title || "រូបភាពអាពាហ៍ពិពាហ៍");

  useEffect(() => {
    if (preview || opened) return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
    };
  }, [opened, preview]);

  useEffect(() => {
    const channel = previewChannel || readEmbeddedPreviewChannel();
    if (!channel) return undefined;
    const onMessage = (event) => {
      if (!isTrustedPreviewMessage(event, channel)) return;
      if (event.data?.type === "TOGGLE_GATE") {
        setOpened(Boolean(event.data.open ?? event.data.isOpen));
      }
      if (event.data?.type === "SCROLL_TO_SECTION") {
        const { sectionKey, blockId } = event.data;
        setOpened(true);

        window.setTimeout(() => {
          let target = null;
          if (blockId) {
            target = document.querySelector(`[data-block-id="${blockId}"]`);
          }
          if (!target && sectionKey) {
            target = document.querySelector(`[data-section-key="${sectionKey}"]`);
          }
          if (!target && sectionKey) {
            const selectorMap = {
              family: '[data-tx-section="couple"], [data-kc-section="family"], .kc-family',
              invitation: '[data-tx-section="message"], .kc-invitation',
              countdown: '[data-tx-section="countdown"], .kc-countdown',
              schedule: '[data-tx-section="schedule"], .kc-schedule',
              map: '[data-tx-section="venue"], [data-tx-section="map"], .kc-venue',
              gallery: '[data-tx-section="gallery"], .kc-gallery',
              story: '[data-tx-section="story"], .kc-story',
              gift: '[data-tx-section="gift"], .kc-gift',
              dressCode: '[data-tx-section="dress"], [data-tx-section="dressCode"], .kc-dress',
              party: '[data-tx-section="party"], .kc-party',
              faq: '[data-tx-section="faq"], .kc-faq',
              rsvp: '[data-tx-section="rsvp"], .kc-rsvp',
              hero: '[data-tx-section="hero"], .kc-hero',
            };
            const fallbackSelector = selectorMap[sectionKey];
            if (fallbackSelector) {
              target = document.querySelector(fallbackSelector);
            }
          }

          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "center" });
            document.querySelectorAll(".studio-highlight-pulse").forEach((el) => {
              el.classList.remove("studio-highlight-pulse");
            });
            target.classList.add("studio-highlight-pulse");
            window.setTimeout(() => {
              target.classList.remove("studio-highlight-pulse");
            }, 2200);
          }
        }, 120);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [previewChannel]);

  useEffect(() => {
    if (!opened || preview) return;
    window.requestAnimationFrame(() => {
      const active = document.activeElement;
      const awaitingFocus = active === document.body || active === document.documentElement || active?.closest('.kc-opening');
      // An immediate calendar action or a parent-editor handoff owns its focus.
      if (awaitingFocus && (window.parent === window || document.hasFocus())) mainRef.current?.focus({ preventScroll: true });
    });
  }, [opened, preview]);

  useEffect(() => {
    if (!openTransitionActive) return undefined;
    const timeout = window.setTimeout(() => setOpenTransitionActive(false), 1500);
    return () => window.clearTimeout(timeout);
  }, [openTransitionActive]);

  useEffect(() => {
    if (!previewGateCommand) return;
    const shouldOpen = Boolean(previewGateCommand.open);
    setOpenTransitionActive(Boolean(previewGateCommand.replay) && transitionEnabled && shouldOpen);
    setOpened(shouldOpen);
    if (!shouldOpen && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setMusicState("paused");
    }
  }, [previewGateCommand, transitionEnabled]);

  const startMusic = useCallback(async () => {
    if (!musicEnabled || !audioRef.current) return;
    try {
      await audioRef.current.play();
      setMusicState("playing");
    } catch (error) {
      setMusicState(error?.name === 'NotAllowedError' ? 'paused' : 'error');
    }
  }, [musicEnabled]);

  const handleOpen = useCallback(() => {
    if (transitionEnabled) setOpenTransitionActive(true);
    setOpened(true);
    startCinematic();
  }, [transitionEnabled, startCinematic]);
  const handleSkip = () => {
    playback.stop();
    setOpenTransitionActive(false);
    setOpened(true);
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  };

  const toggleMusic = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      setMusicState("paused");
      return;
    }
    await startMusic();
  }, [startMusic]);

  const replay = useCallback(() => {
    setOpened(false);
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }, [reducedMotion]);

  const scrollToInvitation = useCallback(() => {
    document.querySelector("[data-kc-section='family']")?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [reducedMotion]);

  const story = Array.isArray(content.story) ? content.story : [];
  const schedule = Array.isArray(content.schedule) ? content.schedule : [];
  const party = Array.isArray(content.party) ? content.party : [];
  const dressColors = Array.isArray(content.dressCode?.colors) ? content.dressCode.colors : [];
  const faq = Array.isArray(content.faq) ? content.faq : [];
  const gift = Array.isArray(content.gift) ? content.gift : [];
  const galleryImages = Array.isArray(content.gallery) ? content.gallery : [];
  const invitationImage = content.couplePhoto || firstImage(galleryImages[1]) || firstImage(galleryImages[0]) || content.coverImage;

  return (
    <CelestialMotion value={content.studioStyle?.motion || 'elegant'}><div className={`kc-root${preview ? " kc-root--preview" : ""}`} data-variant="khmer-celestial"
      data-motion={content.studioStyle?.motion || 'elegant'}
      data-studio-message-size={content.studioStyle?.messageSize || undefined}
      data-studio-message-align={content.studioStyle?.align || undefined}
      data-studio-portrait={Number.isFinite(content.studioStyle?.portraitY) ? true : undefined} style={{
      ...celestialStudioStyle(content.studioStyle),
      "--kc-khmer-display": celestialFont(content.fontKhmer),
      "--kc-english-display": content.fontLatin ? `${JSON.stringify(content.fontLatin)}, Georgia, serif` : undefined,
    }}>
      {musicEnabled ? (
        <audio
          ref={audioRef}
          src={musicUrl}
          preload="none"
          loop
          onPlay={() => setMusicState("playing")}
          onPause={() => setMusicState((state) => state === "error" ? state : "paused")}
          onError={() => setMusicState("error")}
        />
      ) : null}

      <AnimatePresence>
        {!opened ? <CelestialOpening key="opening" content={content} onOpen={handleOpen} onSkip={handleSkip} autoFocus={!preview} /> : null}
      </AnimatePresence>

      {openTransitionActive ? (
        <CelestialLiveGarden
          className="kc-opening__transition"
          variant="transition"
        />
      ) : null}

      <nav className="kc-toolbar" aria-label="Invitation controls" aria-hidden={!opened} inert={!opened}>
        {showBack ? (
          <Link className="kc-toolbar__button" to={backTo} aria-label={backLabel}>
            <ArrowLeft aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        ) : <span />}
        <div className="kc-toolbar__actions">
          {opened && !preview ? (
            <button type="button" className="kc-toolbar__button" onClick={replay} aria-label="បើកគម្របម្តងទៀត">
              <RotateCcw aria-hidden="true" />
              <span>Replay</span>
            </button>
          ) : null}
        </div>
      </nav>

      <main ref={mainRef} className="kc-main" tabIndex={-1} aria-hidden={!opened} inert={!opened}>
        <CelestialLiveGarden className="kc-main__garden" variant="normal" />
        <section ref={heroRef} className="kc-hero" data-tx-section="hero" aria-labelledby="kc-hero-title">
          <CelestialHeritage />
          <motion.img
            className="kc-hero__botanical"
            src={KHMER_CELESTIAL_ASSETS.botanicalFrame}
            alt=""
            aria-hidden="true"
            width="999"
            height="1575"
            initial={reducedMotion ? false : { scale: 1.02, filter: "blur(2px)" }}
            animate={opened ? { scale: 1, filter: "blur(0px)" } : { scale: 1.02, filter: "blur(2px)" }}
            transition={{ duration: reducedMotion ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className="kc-hero__veil" aria-hidden="true" />
          <motion.div
            className="kc-hero__content"
            style={reducedMotion ? undefined : { y: heroLogoY, scale: heroLogoScale, opacity: heroLogoOpacity }}
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
            animate={opened ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 18, scale: 0.985 }}
            transition={{ duration: reducedMotion ? 0 : 0.88, ease: [0.22, 1, 0.36, 1], delay: reducedMotion ? 0 : 0.15 }}
          >
            <p className="kc-hero__eyebrow" style={celestialElementFont(content, "subtitle")}>{content.title || "សិរីសួស្តីអាពាហ៍ពិពាហ៍"}</p>
            {content.showBrandMark !== false && content.brandMark && <img className="kc-hero__brand" src={content.brandMark} alt={languageMode === "en" ? "Custom invitation mark" : "រូបសញ្ញាផ្ទាល់ខ្លួន"} loading="lazy" decoding="async" />}
            <h1 id="kc-hero-title">{content.familyHeading || "គ្រួសារទាំងសងខាង"}</h1>
            <span className="kc-hero__divider" aria-hidden="true"><i />◆<i /></span>
            {content.dateText ? <p className="kc-hero__date" style={celestialElementFont(content, "date")}>{content.dateText}</p> : null}
            <KhmerLunarDate content={content} />
            {content.eventTime ? <p className="kc-hero__time" style={celestialElementFont(content, "time")}>{content.eventTime}</p> : null}
            {content.venue?.name ? <p className="kc-hero__venue">{content.venue.name}</p> : null}
          </motion.div>
          <button type="button" className="kc-hero__scroll" onClick={scrollToInvitation} aria-label={languageMode === "en" ? "សូមអញ្ជើញ · Scroll to family details" : "សូមអញ្ជើញ · រំកិលទៅព័ត៌មានគ្រួសារ"}>
            <span><InvitationLabel value={"សូមអញ្ជើញ"} /></span>
            <ArrowDown aria-hidden="true" />
          </button>
        </section>

        <section className="kc-section kc-family" data-kc-section="family" aria-labelledby="kc-family-title">
          <div className="kc-shell kc-shell--narrow">
            <CelestialHeading
              id="kc-family-title"
              khmer={content.familyHeading || "គ្រួសារទាំងសងខាង"}
              english="Together with our families"
              eyebrow="FAMILY"
              tone="ceremonial"
              languageMode={languageMode}
            />
            {usesFamilyLayout(content) ? <FamilyNames content={content} /> : (<div className="kc-family__grid">
              <FamilyGroup
                title={content.family?.groomTitle || "ខាងកូនប្រុស"}
                parents={content.family?.groomParents || content.couple?.groomParents}
                label={content.family?.groomLabel || "កូនប្រុសនាម"}
                name={content.groom}
                nameStyle={celestialElementFont(content, "couple")}
              />
              <span className="kc-family__seal" aria-hidden="true"><Flower2 /></span>
              <FamilyGroup
                title={content.family?.brideTitle || "ខាងកូនស្រី"}
                parents={content.family?.brideParents || content.couple?.brideParents}
                label={content.family?.brideLabel || "កូនស្រីនាម"}
                name={content.bride}
                nameStyle={celestialElementFont(content, "couple")}
              />
            </div>)}
          </div>
        </section>

        <section className="kc-section kc-invitation" data-kc-section="invitation" aria-labelledby="kc-invitation-title">
          <div className="kc-shell">
            <div className="kc-invitation__layout">
              <CelestialReveal className="kc-invitation__portrait">
                <CelestialImage src={invitationImage} alt={heroAlt} />
              </CelestialReveal>
              <div className="kc-invitation__copy">
                <CelestialHeading
                  id="kc-invitation-title"
                  khmer={content.messageTitle || "មានកិត្តិយសសូមគោរពអញ្ជើញ"}
                  english={content.messageTitle || "With joy and honor"}
                  eyebrow="THE INVITATION"
                  align="left"
                  tone="ceremonial"
                  languageMode={languageMode}
                />
                <CelestialReveal className="kc-invitation__guest">
                  <span>{languageMode === "en" ? "To our guest" : content.isPersonalizedGuest ? "សូមគោរពអញ្ជើញ" : "ជូនចំពោះ"}</span>
                  <strong>{content.guestName}</strong>
                </CelestialReveal>
                <CelestialReveal as="p" className="kc-invitation__message" delay={0.08}>
                  {content.message}
                </CelestialReveal>
              </div>
            </div>
          </div>
        </section>

        {sectionEnabled("countdown") ? (
          <section className="kc-section kc-countdown" data-tx-section="countdown" aria-labelledby={content.saveTheDate ? undefined : 'kc-countdown-title'}>
            <div className="kc-shell kc-shell--narrow">
              {content.saveTheDate ? <SaveTheDate content={content} showLunarDate={false} /> : <>
              <LegacyCelestialDate content={content} languageMode={languageMode} />
              </>}
            </div>
          </section>
        ) : null}

        {sectionEnabled("story") && story.length ? (
          <section className="kc-section kc-story" data-tx-section="story" aria-labelledby="kc-story-title">
            <div className="kc-shell">
              <CelestialHeading id="kc-story-title" khmer="ដំណើរនៃក្ដីស្រឡាញ់" english="Our story" eyebrow="MEMORIES" align="left" languageMode={languageMode} />
              <div className="kc-story__list">
                {story.map((chapter, index) => (
                  <CelestialReveal as="article" className={`kc-story__chapter${chapter.image ? "" : " kc-story__chapter--text-only"}`} key={chapter.id || `${chapter.title}-${index}`}>
                    {chapter.image ? (
                      <div className="kc-story__media">
                        <CelestialImage src={firstImage(chapter.image)} alt={chapter.title || `រឿងរ៉ាវស្នេហា ទី ${index + 1}`} />
                      </div>
                    ) : null}
                    <div className="kc-story__copy">
                      {chapter.kicker ? <p className="kc-story__kicker">{chapter.kicker}</p> : null}
                      <h3>{chapter.title || "ដំណើររបស់យើង"}</h3>
                      {chapter.date ? <time>{chapter.date}</time> : null}
                      <div>{chapter.text}</div>
                    </div>
                  </CelestialReveal>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sectionEnabled("schedule") && schedule.length ? (
          <section className="kc-section kc-schedule" data-tx-section="schedule" aria-labelledby="kc-schedule-title">
            <div className="kc-shell kc-shell--narrow">
              <CelestialHeading
                id="kc-schedule-title"
                khmer={content.scheduleTitle || "កម្មវិធីមង្គលការ"}
                english="The wedding programme"
                eyebrow="CEREMONY"
                languageMode={languageMode}
              />
              {content.scheduleDate ? <CelestialReveal as="p" className="kc-schedule__date">{content.scheduleDate}</CelestialReveal> : null}
              {(content.programDays || content.invitationStyleV1?.program) ? <ProgramTimeline content={content} /> : <div className="kc-schedule__list">
                {schedule.map((item, index) => {
                  const ProgrammeIcon = PROGRAM_ICONS[index % PROGRAM_ICONS.length];
                  return (
                    <CelestialReveal as="article" className="kc-schedule__item" key={item.id || `${item.time}-${index}`} delay={(index % 3) * 0.04}>
                      <div>{item.time}<ProgramDetails item={item} content={content} /></div>
                      <span className="kc-schedule__marker" aria-hidden="true"><ProgrammeIcon /></span>
                      <div>
                        <h3>{item.title}</h3>
                        {item.titleEn ? <p className="kc-schedule__english">{item.titleEn}</p> : null}
                      </div>
                    </CelestialReveal>
                  );
                })}
              </div>
              }
              {content.scheduleEnding ? <CelestialReveal as="p" className="kc-schedule__ending">{content.scheduleEnding}</CelestialReveal> : null}
            </div>
          </section>
        ) : null}

        {sectionEnabled("map") && (content.venue?.name || content.venue?.mapLink) ? (
          <section className="kc-section kc-venue" data-tx-section="map" aria-labelledby="kc-venue-title">
            <div className="kc-shell">
              <IllustratedMap content={content} />
              <div className="kc-venue__layout">
                <CelestialReveal className="kc-venue__media">
                  <CelestialImage src={content.venue.image || content.coverImage} alt={content.venue.name || "ទីតាំងប្រារព្ធពិធី"} />
                  <span className="kc-venue__pin" aria-hidden="true"><MapPin /></span>
                </CelestialReveal>
                <div className="kc-venue__copy">
                  <CelestialHeading id="kc-venue-title" khmer="ទីតាំងប្រារព្ធពិធី" english="The celebration venue" eyebrow="LOCATION" align="left" languageMode={languageMode} />
                  <CelestialReveal>
                    {content.venue.name ? <h3>{content.venue.name}</h3> : null}
                    {content.venue.address ? <p>{content.venue.address}</p> : null}
                    {content.venue.mapLink ? (
                      <a className="kc-button kc-button--gold" href={content.venue.mapLink} target="_blank" rel="noreferrer">
                        <MapPin aria-hidden="true" /><InvitationLabel value={"បើកផែនទី"} /><ExternalLink aria-hidden="true" />
                      </a>
                    ) : null}
                  </CelestialReveal>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {sectionEnabled("gallery") ? <CelestialGallery images={content.gallery} languageMode={languageMode} /> : null}

        {sectionEnabled("party") && party.length ? (
          <section className="kc-section kc-party" data-tx-section="party" aria-labelledby="kc-party-title">
            <div className="kc-shell">
              <CelestialHeading id="kc-party-title" khmer="មនុស្សជាទីស្រឡាញ់" english="With those closest to us" eyebrow="WEDDING PARTY" languageMode={languageMode} />
              <div className="kc-party__grid">
                {party.map((member, index) => (
                  <CelestialReveal as="article" key={member.id || `${member.name}-${index}`} delay={(index % 4) * 0.05}>
                    <CelestialImage src={firstImage(member.image)} alt={member.name || `Wedding party ${index + 1}`} />
                    <p>{member.role}</p>
                    <h3>{member.name}</h3>
                  </CelestialReveal>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sectionEnabled("dressCode") && dressColors.length ? (
          <section className="kc-section kc-dress" data-tx-section="dressCode" aria-labelledby="kc-dress-title">
            <div className="kc-shell kc-shell--narrow">
              <CelestialHeading id="kc-dress-title" khmer="សម្លៀកបំពាក់" english="Ceremonial palette" eyebrow="DRESS CODE" languageMode={languageMode} />
              <CelestialReveal className="kc-dress__content">
                <h3>{content.dressCode.name}</h3>
                {content.dressCode.style ? <p>{content.dressCode.style}</p> : null}
                <div className="kc-dress__colors">
                  {dressColors.map((color, index) => (
                    <div key={`${color.hex}-${index}`}>
                      <span style={{ backgroundColor: color.hex }} aria-hidden="true" />
                      <small>{color.name}</small>
                    </div>
                  ))}
                </div>
                {content.dressCode.description ? <p>{content.dressCode.description}</p> : null}
              </CelestialReveal>
            </div>
          </section>
        ) : null}

        {sectionEnabled("gift") && gift.length ? (
          <div className="kc-gift" data-kc-section="gift">
            <TemplateGift content={content} />
          </div>
        ) : null}

        {sectionEnabled("faq") && faq.length ? (
          <section className="kc-section kc-faq" data-tx-section="faq" aria-labelledby="kc-faq-title">
            <div className="kc-shell kc-shell--narrow">
              <CelestialHeading id="kc-faq-title" khmer="សំណួរញឹកញាប់" english="Guest notes" eyebrow="DETAILS" languageMode={languageMode} />
              <div className="kc-faq__list">
                {faq.map((item, index) => (
                  <CelestialReveal as="details" key={item.id || `${item.q}-${index}`}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </CelestialReveal>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {sectionEnabled("rsvp") ? (
          <>
            <InvitationMenuSection content={content} english={languageMode === "en"} theme="dark" />
            <section className="kc-section kc-rsvp" data-tx-section="rsvp" aria-labelledby="kc-rsvp-title">
              <div className="kc-shell kc-rsvp__layout">
                <CelestialHeading id="kc-rsvp-title" khmer="សូមបញ្ជាក់ការចូលរួម" english="We hope you can join us" eyebrow="RSVP" align="left" languageMode={languageMode} />
                <CelestialReveal className="kc-rsvp__form">
                  {children || <TemplateRsvp useTemplateLink={useTemplateLink} />}
                </CelestialReveal>
              </div>
            </section>
          </>
        ) : null}

        <div className="kc-shell">
          <TemplateWishesSection content={content} english={languageMode === "en"} theme="dark" variant="celestial" rsvpAnchor=".kc-rsvp" />
          <TemplateGuestQrAccessSection content={content} english={languageMode === "en"} theme="dark" variant="celestial" />
          <TemplateMemoriesSection content={content} english={languageMode === "en"} theme="dark" variant="celestial" />
        </div>

        <section className="kc-section kc-closing" aria-label="Closing messages">
          <CelestialLiveGarden className="kc-closing__garden" variant="closing" />
          <img className="kc-closing__botanical" src={KHMER_CELESTIAL_ASSETS.botanicalFrame} alt="" aria-hidden="true" width="999" height="1575" loading="lazy" decoding="async" />
          <div className="kc-shell kc-shell--narrow kc-closing__inner">
            {(!content.hasHostContent || Boolean(content.thankYouText)) && <CelestialReveal as="article" className="kc-closing__note">
              <Flower2 aria-hidden="true" />
              <h2>{content.thankYouTitle || (languageMode === "en" ? "Thank you" : "សេចក្តីថ្លែងអំណរគុណ")}</h2>
              <p>{content.thankYouText ?? content.wish?.message ?? "វត្តមាន និងពរជ័យរបស់លោកអ្នក គឺជាអំណោយដ៏មានតម្លៃសម្រាប់យើងខ្ញុំ។"}</p>
            </CelestialReveal>}
            {(!content.hasHostContent || Boolean(content.apologyText)) && <CelestialReveal as="article" className="kc-closing__note kc-closing__note--apology" delay={0.08}>
              <HandHeart aria-hidden="true" />
              <h2>{content.apologyTitle || (languageMode === "en" ? "Our apologies" : "លិខិតសូមអភ័យទោស")}</h2>
              <p>{content.apologyText ?? "យើងខ្ញុំសូមអភ័យទោសក្នុងករណីពុំបានជូនសំបុត្រអញ្ជើញដោយផ្ទាល់ និងសូមគោរពអញ្ជើញលោកអ្នកចូលរួមដោយមេត្រីភាព។"}</p>
            </CelestialReveal>}
          </div>
        </section>

        <footer className="kc-footer">
          <img className="kc-footer__botanical" src={KHMER_CELESTIAL_ASSETS.botanicalFrame} alt="" aria-hidden="true" width="999" height="1575" loading="lazy" decoding="async" />
          <CelestialReveal>
            <MandatoryClosingSection content={content} english={languageMode === "en"} theme="dark" variant="celestial" />
          </CelestialReveal>
        </footer>

        {showActions && useTemplateLink ? (
          <div className="kc-template-actions">
            <Link className="kc-button kc-button--gold" to={useTemplateLink}>{primaryCtaLabel}</Link>
            <Link className="kc-button kc-button--outline" to={backTo}>{backLabel}</Link>
          </div>
        ) : null}
      </main>

      <GuestSectionNavigation rootRef={mainRef} visible={opened && !playback.active} english={languageMode === "en"} sectionKeys={JSON.stringify(content.enabledSections)} />
      {musicEnabled && opened ? (
        <button
          type="button"
          className={`kc-music-fab${musicState === "playing" ? " is-playing" : ""}`}
          onClick={toggleMusic}
          aria-label={languageMode === "en"
            ? (musicState === "playing" ? "Pause music" : "Play music")
            : (musicState === "playing" ? "ផ្អាកតន្ត្រី" : "បើកតន្ត្រី")}
          aria-pressed={musicState === "playing"}
        >
          <Music2 aria-hidden="true" />
        </button>
      ) : null}
      {musicEnabled && musicState === "error" && (
        <p className="kc-music-error" role="status">
          {languageMode === "en" ? "Music could not play." : "មិនអាចចាក់តន្ត្រីបានទេ។"}
        </p>
      )}
    </div></CelestialMotion>
  );
}
