import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import PropTypes from "prop-types";
import InvitationMenuSection from "../../shared/menu/InvitationMenuSection";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { QRCode } from "react-qr-code";
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  Home,
  Mail,
  MapPin,
  Menu,
  MessageSquareHeart,
  Music2,
  Pause,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { isTrustedPreviewMessage, postPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";
import { InvitationLocaleContext } from "../../shared/invitationLocaleContext";
import { guestLocale } from "../../shared/localizedContent";
import { useTemplateMusicController } from "../../experience/hooks/useTemplateMusicController";
import { formatEventDate, formatEventTime, resolveEvent } from "../../shared/eventDateTime";
import { AddToCalendar, EventCalendar, WeddingCountdown } from "../../shared/SaveTheDate";
import ProgramTimeline from "../../shared/ProgramTimeline";
import { rsvpService } from "@/features/rsvp/api/rsvpApi";
import GoldenResidenceOpening from "./GoldenResidenceOpening";
import GoldenResidenceSpatialStage from "./GoldenResidenceSpatialStage";
import {
  BlessingAltarDecor,
  DiningPlaceCard,
  GoldenBlessingTreeCanopy,
  GoldenWallClock,
  VirtualHouseTour,
} from "./GoldenResidenceScenes";
import DemoWeddingGift from "../../shared/v10/DemoWeddingGift";
import MandatoryClosingSection from "../../shared/v10/MandatoryClosingSection";
import WishesScrollViewport from "../../shared/v10/WishesScrollViewport";
import { normalizeGoldenResidenceContent } from "./goldenResidenceModel";
import "./golden-residence.css";

const GOOGLE_FONT_HREFS = [
  "https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Moul&display=swap",
];

function ensureGoldenFonts() {
  if (typeof document === "undefined") return;
  GOOGLE_FONT_HREFS.forEach((href, idx) => {
    const id = `gr-font-${idx}`;
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
  });
}

function DemoRsvpForm({ english, onAddDemoWish, onConfirm }) {
  const [form, setForm] = useState({
    guestName: "",
    phone: "",
    responseStatus: "ATTENDING",
    attendeeCount: 2,
    message: "",
    wishPublicConsent: true,
  });
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.guestName.trim()) {
      setError(english ? "Please enter your name." : "សូមបញ្ចូលឈ្មោះរបស់លោកអ្នក។");
      return;
    }
    setError("");
    setSubmitted(true);
    onConfirm?.();
    if (form.message.trim() && form.wishPublicConsent) {
      onAddDemoWish?.({
        id: `demo-${Date.now()}`,
        guestName: form.guestName.trim(),
        message: form.message.trim(),
        respondedAt: new Date().toISOString(),
        wishPublicConsent: true,
        wishApproved: true,
      });
    }
  };

  if (submitted) {
    return (
      <div className="gr-rsvp-success" role="status">
        <div className="gr-rsvp-success-badge">
          <Check size={22} aria-hidden="true" />
        </div>
        <h3>{english ? "Thank You for Confirming!" : "សូមអរគុណសម្រាប់ការបញ្ជាក់!"}</h3>
        <p>
          {english
            ? `${form.guestName} — Preview confirmation recorded locally.`
            : `${form.guestName} — នេះជាការសាកល្បងលើគំរូប៉ុណ្ណោះ (មិនទាន់ផ្ញើទៅម៉ាស៊ីនមេទេ)។`}
        </p>
        <button
          type="button"
          className="gr-btn gr-btn--outline"
          onClick={() => setSubmitted(false)}
        >
          {english ? "Edit Preview Response" : "កែប្រែការឆ្លើយតបគំរូ"}
        </button>
      </div>
    );
  }

  return (
    <form className="gr-demo-rsvp" onSubmit={handleSubmit} noValidate>
      <div className="gr-demo-rsvp-row">
        <label className="gr-field">
          <span>{english ? "Guest Name" : "ឈ្មោះភ្ញៀវ"}</span>
          <input
            type="text"
            value={form.guestName}
            onChange={(e) => setForm((prev) => ({ ...prev, guestName: e.target.value }))}
            placeholder={english ? "e.g. Mr. Sokha & Family" : "ឧ. លោក សុខា ព្រមទាំងគ្រួសារ"}
            required
          />
        </label>
        <label className="gr-field">
          <span>{english ? "Phone Number" : "លេខទូរស័ព្ទ"}</span>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
            placeholder="012 345 678"
          />
        </label>
      </div>

      <fieldset className="gr-attendance-group">
        <legend>{english ? "Attendance" : "ការចូលរួម"}</legend>
        <div className="gr-attendance-pills">
          {[
            ["ATTENDING", "ចូលរួម", "Will Attend"],
            ["NOT_ATTENDING", "មិនអាចចូលរួម", "Unable to Attend"],
          ].map(([val, kmText, enText]) => (
            <label key={val} className={`gr-pill-choice${form.responseStatus === val ? " is-active" : ""}`}>
              <input
                type="radio"
                name="grDemoStatus"
                value={val}
                checked={form.responseStatus === val}
                onChange={() => setForm((prev) => ({ ...prev, responseStatus: val }))}
              />
              <span>{english ? enText : kmText}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {form.responseStatus === "ATTENDING" && (
        <label className="gr-field">
          <span>{english ? "Number of Guests" : "ចំនួនភ្ញៀវចូលរួម"}</span>
          <input
            type="number"
            min="1"
            max="12"
            value={form.attendeeCount}
            onChange={(e) => setForm((prev) => ({ ...prev, attendeeCount: Math.max(1, Number(e.target.value) || 1) }))}
          />
        </label>
      )}

      <label className="gr-field">
        <span>{english ? "Blessing / Note for Hosts" : "សារជូនពរ និងមតិបន្ថែម"}</span>
        <textarea
          rows="3"
          value={form.message}
          onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
          placeholder={english ? "Share your warm housewarming wishes…" : "សរសេរពាក្យជូនពរដល់ម្ចាស់ផ្ទះថ្មី…"}
        />
      </label>

      <label className="gr-consent-check">
        <input
          type="checkbox"
          checked={form.wishPublicConsent}
          onChange={(e) => setForm((prev) => ({ ...prev, wishPublicConsent: e.target.checked }))}
        />
        <span>
          {english
            ? "Allow hosts to display my wish on the public blessing wall"
            : "អនុញ្ញាតឱ្យម្ចាស់ផ្ទះបង្ហាញសារជូនពររបស់ខ្ញុំជាសាធារណៈ"}
        </span>
      </label>

      {error && (
        <p className="gr-form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="gr-btn gr-btn--gold">
        <Send size={16} aria-hidden="true" />
        <span>{english ? "Confirm Attendance" : "បញ្ជាក់ការចូលរួម"}</span>
      </button>
    </form>
  );
}

DemoRsvpForm.propTypes = {
  english: PropTypes.bool,
  onAddDemoWish: PropTypes.func,
  onConfirm: PropTypes.func,
};

export default function GoldenResidenceLayout({
  tpl = {},
  content = {},
  liveData = null,
  preview = false,
  previewStartClosed = false,
  previewChannel,
  previewGateCommand,
  isHostedInvitation = false,
  showBack = true,
  backTo = "/templates",
  backLabel,
  useTemplateLink,
  showActions = true,
  children,
}) {
  const { slug: routeSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const reducedMotion = usePrefersReducedMotion();

  const mergedBase = useMemo(
    () => ({ ...tpl, ...content, ...(isHostedInvitation ? { hasHostContent: true } : {}) }),
    [tpl, content, isHostedInvitation]
  );
  const published = !preview && mergedBase.hasHostContent;
  const { defaultLocale, canSwitchLanguage } = useMemo(() => {
    const localeSource = { ...mergedBase, ...liveData };
    const savedLanguage = String(localeSource.languageMode || "km").toLowerCase();
    if (!published || (!localeSource.localizedContentV1 && savedLanguage === "both")) {
      return { defaultLocale: savedLanguage === "en" ? "en" : "km", canSwitchLanguage: true };
    }
    return {
      defaultLocale: guestLocale(localeSource),
      canSwitchLanguage: localeSource.localizedContentV1?.enabledLocales?.includes("km") === true
        && guestLocale(localeSource, "en") === "en",
    };
  }, [mergedBase, liveData, published]);
  const requestedLanguage = searchParams.get("lang")?.toLowerCase();
  const requestedLocale = requestedLanguage === "en" || requestedLanguage === "km" ? requestedLanguage : undefined;
  const initialLang = canSwitchLanguage && requestedLocale ? requestedLocale : defaultLocale;

  const [selectedLocale, setLocale] = useState(initialLang);
  useEffect(() => {
    setLocale(initialLang);
  }, [initialLang]);

  const locale = canSwitchLanguage ? selectedLocale : initialLang;
  const en = locale === "en";
  const t = useCallback((kmText, enText) => (en ? enText : kmText), [en]);
  const model = useMemo(
    () => normalizeGoldenResidenceContent(mergedBase, liveData, locale),
    [mergedBase, liveData, locale]
  );

  // Fonts
  useEffect(() => {
    ensureGoldenFonts();
  }, []);

  // Preview channel listener (Admin Studio / Builder)
  const rootRef = useRef(null);
  const channel = useMemo(() => previewChannel || readEmbeddedPreviewChannel(), [previewChannel]);

  // Gate state (never replays on scroll or normal rerender)
  const startClosed = preview ? Boolean(previewStartClosed) : previewStartClosed === false && Boolean(channel) ? false : true;
  const [gateCompleted, setGateCompleted] = useState(!startClosed);
  const [portalEntered, setPortalEntered] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [replaySignal, setReplaySignal] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [navOpen, setNavOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [copiedAccount, setCopiedAccount] = useState("");
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [liveWishes, setLiveWishes] = useState([]);
  const [demoWishes, setDemoWishes] = useState(() => model.wishes);
  const [rsvpConfirmed, setRsvpConfirmed] = useState(false);

  // Music controller
  const [musicAudioRef, music] = useTemplateMusicController(model.musicSource);
  const musicRef = useRef(music);
  useEffect(() => {
    musicRef.current = music;
  }, [music]);
  const musicDelayTimerRef = useRef(null);
  const clearMusicDelay = useCallback(() => {
    if (musicDelayTimerRef.current !== null) {
      window.clearTimeout(musicDelayTimerRef.current);
      musicDelayTimerRef.current = null;
    }
  }, []);
  useEffect(() => () => clearMusicDelay(), [clearMusicDelay]);

  // Keep demo wishes synced when model resets
  useEffect(() => {
    if (!model.isHosted && Array.isArray(model.wishes)) {
      setDemoWishes(model.wishes);
    }
  }, [model.isHosted, model.wishes]);

  // Fetch approved public wishes when hosted
  const rsvpChildProps = useMemo(() => {
    const first = Children.toArray(children).find(
      (child) => isValidElement(child) && typeof child.type !== "string" && child.props?.slug
    );
    return first ? first.props : {};
  }, [children]);

  const publicSlug =
    rsvpChildProps.slug || routeSlug || mergedBase.invitationSlug || liveData?.slug || mergedBase.slug;
  const loadLiveWishes = useCallback(() => {
    if (!model.isHosted || !publicSlug) return;
    const token =
      rsvpChildProps.inviteToken ||
      searchParams.get("token") ||
      searchParams.get("i") ||
      searchParams.get("links") ||
      undefined;
    const accessToken = rsvpChildProps.accessToken || searchParams.get("accessToken") || undefined;
    rsvpService
      .publicWishes(publicSlug, { token, accessToken })
      .then((list) => {
        if (Array.isArray(list)) setLiveWishes(list);
      })
      .catch(() => {});
  }, [model.isHosted, publicSlug, rsvpChildProps.inviteToken, rsvpChildProps.accessToken, searchParams]);

  useEffect(() => {
    loadLiveWishes();
  }, [loadLiveWishes]);

  // Event timing
  const eventResolved = useMemo(() => resolveEvent(model), [model]);

  useEffect(() => {
    if (!previewGateCommand) return;
    clearMusicDelay();
    if (previewGateCommand.open) {
      setGateCompleted(true);
    } else {
      setGateCompleted(false);
      setReplaySignal((s) => s + 1);
      musicRef.current.pause();
    }
  }, [previewGateCommand, clearMusicDelay]);

  useEffect(() => {
    if (!channel) return undefined;
    postPreviewMessage({ type: "PREVIEW_READY" }, channel);
    const handler = (event) => {
      if (!isTrustedPreviewMessage(event, channel)) return;
      if (event.data?.type === "SCROLL_TO_SECTION") {
        setGateCompleted(true);
        const key = event.data.sectionKey;
        window.setTimeout(() => {
          const el = rootRef.current?.querySelector(`[data-section-key="${key}"]`);
          el?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [channel]);

  // Scroll reveal + active room observer (for architectural wayfinder & gentle room reveals)
  useEffect(() => {
    if (!gateCompleted || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const root = rootRef.current;
    if (!root) return undefined;

    const targets = root.querySelectorAll(".gr-reveal");
    let revealObserver = null;
    if (!reducedMotion) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
              entry.target.classList.add("is-visible");
              revealObserver?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.02, rootMargin: "160px 0px 160px 0px" }
      );
      targets.forEach((el) => revealObserver.observe(el));
    } else {
      targets.forEach((el) => el.classList.add("is-visible"));
    }

    const roomNodes = root.querySelectorAll("[data-section-key]");
    const roomObserver = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const key = best?.target?.getAttribute("data-section-key");
        if (key) setActiveSection(key);
      },
      { threshold: [0.15, 0.4, 0.7], rootMargin: "-15% 0px -35% 0px" }
    );
    roomNodes.forEach((node) => roomObserver.observe(node));

    return () => {
      revealObserver?.disconnect();
      roomObserver.disconnect();
    };
  }, [gateCompleted, reducedMotion, model.sectionOrder]);

  // Lightbox keyboard & swipe
  const touchStartX = useRef(null);
  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i + 1) % model.gallery.length);
      if (e.key === "ArrowLeft") setLightboxIdx((i) => (i - 1 + model.gallery.length) % model.gallery.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, model.gallery.length]);

  const handleOpenStart = useCallback(() => {
    clearMusicDelay();
    if (soundEnabled && model.musicSource && !musicRef.current.playing) {
      // Let key unlock click and door swing SFX take focus before gentle music enters
      const musicDelayMs = Math.round((model.animation.durationMs || 6200) * 0.6);
      musicDelayTimerRef.current = window.setTimeout(() => {
        musicDelayTimerRef.current = null;
        void musicRef.current.play();
      }, musicDelayMs);
    }
  }, [clearMusicDelay, soundEnabled, model.musicSource, model.animation.durationMs]);

  const handleOpeningComplete = useCallback(() => {
    clearMusicDelay();
    setGateCompleted(true);
    setPortalEntered(!reducedMotion);
    setActiveSection("hero");
    if (channel) {
      postPreviewMessage({ type: "GATE_STATE_CHANGE", open: true }, channel);
    }
    if (soundEnabled && model.musicSource && !musicRef.current.playing) {
      void musicRef.current.play();
    }
  }, [clearMusicDelay, reducedMotion, channel, soundEnabled, model.musicSource]);

  const handleReplay = useCallback(() => {
    clearMusicDelay();
    setNavOpen(false);
    setPortalEntered(false);
    setGateCompleted(false);
    setReplaySignal((s) => s + 1);
    if (channel) {
      postPreviewMessage({ type: "GATE_STATE_CHANGE", open: false }, channel);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [clearMusicDelay, channel]);

  const handleLanguageChange = useCallback(
    (next) => {
      setLocale(next);
      if (!preview) {
        const params = new URLSearchParams(searchParams);
        params.set("lang", next);
        setSearchParams(params, { replace: true, preventScrollReset: true });
      }
    },
    [preview, searchParams, setSearchParams]
  );

  const handleSaveQr = useCallback((account) => {
    const svg = document.getElementById(`gr-qr-${account.id}`);
    if (account.qrImage) {
      const a = document.createElement("a");
      a.href = account.qrImage;
      a.download = `golden-residence-khqr-${account.currency || "qr"}.png`;
      a.click();
      return;
    }
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `golden-residence-khqr-${account.currency || "qr"}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const handleCopyAccount = useCallback((account) => {
    if (!account?.number || typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(account.number);
    setCopiedAccount(account.id);
    window.setTimeout(() => setCopiedAccount(""), 2200);
  }, []);

  const handleCopyAddress = useCallback(() => {
    const full = [model.venueName, model.venueAddress].filter(Boolean).join(", ");
    if (!full || typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(full);
    setCopiedAddress(true);
    window.setTimeout(() => setCopiedAddress(false), 2200);
  }, [model.venueName, model.venueAddress]);

  const numerals = en ? "latin" : "khmer";
  const formattedDate = eventResolved.validDate
    ? formatEventDate(eventResolved.date, en, numerals, { weekday: "long" })
    : en
      ? model.dateTextEn
      : model.dateText;
  const formattedTime = eventResolved.time ? formatEventTime(eventResolved.time, en, numerals) : "";

  const isSectionEnabled = useCallback(
    (key) => {
      if (model.enabledSections?.[key] === false) return false;
      if (key === "countdown" && model.saveTheDate?.enabled === false) return false;
      if (key === "gift" && model.giftAccounts.length === 0) return false;
      if (key === "gallery" && model.gallery.length === 0) return false;
      if (key === "schedule" && model.scheduleDays.length === 0) return false;
      return true;
    },
    [model.enabledSections, model.saveTheDate?.enabled, model.giftAccounts.length, model.gallery.length, model.scheduleDays.length]
  );

  const visibleSections = useMemo(
    () => model.sectionOrder.filter(isSectionEnabled),
    [model.sectionOrder, isSectionEnabled]
  );

  const navLabels = useMemo(
    () => ({
      hero: t("បរិវេណផ្ទះថ្មី", "Estate Courtyard"),
      invitation: t("ខ្លោងទ្វារស្វាគមន៍", "Entry Foyer"),
      gallery: t("បន្ទប់ទទួលភ្ញៀវ និងផ្ទះ", "Living & Room Tour"),
      hosts: t("កន្លែងប្រារព្ធពិធី", "Blessing Sanctuary"),
      countdown: t("នាឡិកាគេហដ្ឋាន", "Parlor Clock"),
      schedule: t("របៀបវារៈពិធី", "Open-House Schedule"),
      rsvp: t("សាលអាហារ និង RSVP", "Dining & RSVP"),
      map: t("ផ្លូវមកផ្ទះ", "Directions"),
      wishes: t("សួនច្បារ និងពរជ័យ", "Garden Wishes"),
      gift: t("ចំណងដៃ KHQR", "Gift Credenza"),
      closing: t("ផ្ទះពេលរាត្រី", "Night Exit"),
    }),
    [t]
  );

  const displayedWishes = model.isHosted ? liveWishes : demoWishes;

  const rootStyle = {
    "--gr-emerald": model.tokens.emerald,
    "--gr-gold": model.tokens.primary,
    "--gr-ivory": model.tokens.secondary,
    "--gr-wood": model.tokens.wood,
    "--gr-dark": model.tokens.dark,
    "--gr-heading": `"${model.tokens.fontKhmer}", "Cormorant Garamond", serif`,
    "--gr-body": `"${model.tokens.fontKhmerBody}", "Cormorant Garamond", sans-serif`,
    "--gr-paper-bg": `url(${model.assets.paperTexture})`,
    "--gr-ease": model.animation.easing,
  };

  const scrollToSection = (key) => {
    setNavOpen(false);
    const target = rootRef.current?.querySelector(`[data-section-key="${key}"]`);
    target?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  const renderSection = (key) => {
    switch (key) {
      case "hero":
        return (
          <section
            key="hero"
            className="gr-room gr-room--courtyard gr-hero"
            data-section-key="hero"
            data-tx-section="hero"
          >
            {/* Multi-layer architectural estate sky, 3D perspective courtyard floor & villa */}
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.background} alt="" className="gr-room-panorama gr-courtyard-sky" />
              <div className="gr-courtyard-perspective-apron">
                <img src={model.assets.roomGarden} alt="" className="gr-courtyard-floor-tex" />
                <div className="gr-courtyard-floor-fade" />
              </div>
              <div className="gr-courtyard-atmosphere" />
            </div>

            <div className="gr-courtyard-stage">
              {/* Grounded Monumental Villa Facade zooming inward toward open doorway on scroll */}
              <figure className="gr-courtyard-villa-wrap">
                <div className="gr-villa-hearth-aura" aria-hidden="true" />
                <img
                  src={model.assets.house}
                  alt={t("រូបភាពគេហដ្ឋានថ្មី Golden Residence", "Golden Residence New Home")}
                  className="gr-hero-house gr-estate-villa"
                />
              </figure>

              {/* In-World Architectural Estate Placard — asymmetrically anchored, never blocking villa center */}
              <div className="gr-courtyard-placard">
                <div className="gr-hero-badge-row">
                  <span className="gr-hero-milestone-badge">
                    <Home size={14} aria-hidden="true" />
                    <span>{t("ដើរចូលបរិវេណគេហដ្ឋានថ្មី", "Step Into Our New Residence")}</span>
                  </span>
                  {model.isPersonalizedGuest && (
                    <span className="gr-hero-guest-chip">
                      {t(`ស្វាគមន៍៖ ${model.guestName}`, `Welcome: ${model.guestName}`)}
                    </span>
                  )}
                </div>

                <h1 className="gr-hero-title">{model.title}</h1>
                <p className="gr-hero-hosts">{model.hostDisplay}</p>
                <p className="gr-hero-lead">
                  {t(
                    "សូមអញ្ជើញបោះជំហានចូលទស្សនាបន្ទប់ផ្ទះថ្មី និងចូលរួមពិធីប្រសិទ្ធពរជ័យសិរីសួស្តីជាមួយគ្រួសារយើងខ្ញុំ។",
                    "Walk through the courtyard into our newly blessed villa—explore each wing and celebrate this milestone together."
                  )}
                </p>

                <dl className="gr-courtyard-ledger">
                  <div className="gr-ledger-cell">
                    <dt>{t("កាលបរិច្ឆេទ", "Date & Time")}</dt>
                    <dd>
                      <Calendar size={14} aria-hidden="true" />
                      <span>{formattedDate}{formattedTime ? ` · ${formattedTime}` : ""}</span>
                    </dd>
                  </div>
                  {model.venueName && (
                    <div className="gr-ledger-cell">
                      <dt>{t("ទីតាំងផ្ទះ", "Residence")}</dt>
                      <dd>
                        <MapPin size={14} aria-hidden="true" />
                        <span>{model.venueName}</span>
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="gr-hero-actions">
                  <button
                    type="button"
                    className="gr-btn gr-btn--gold"
                    onClick={() => scrollToSection("invitation")}
                  >
                    <span>{t("ដើរចូលក្នុងផ្ទះ", "Walk Inside")}</span>
                    <ChevronDown size={17} aria-hidden="true" />
                  </button>
                  {isSectionEnabled("gallery") && (
                    <button
                      type="button"
                      className="gr-btn gr-btn--outline"
                      onClick={() => scrollToSection("gallery")}
                    >
                      <span>{t("ទស្សនាបន្ទប់ផ្ទះ", "Room Tour")}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        );

      case "invitation":
        return (
          <section
            key="invitation"
            className="gr-room gr-room--foyer gr-invitation"
            data-section-key="invitation"
            data-tx-section="message"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.hostPhoto} alt="" className="gr-room-panorama gr-foyer-backdrop" />
              <div className="gr-room-atmosphere gr-room-atmosphere--foyer" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-foyer-corridor">
                {/* Left 3D perspective architectural portal viewing hosts inside hallway */}
                <figure className="gr-foyer-portal-frame">
                  <div className="gr-foyer-portal-window">
                    <img
                      src={model.assets.hostPhoto}
                      alt={model.hostDisplay}
                      loading="eager"
                    />
                  </div>
                  <figcaption className="gr-foyer-portal-plate">
                    <span className="gr-arch-index">{t("០២ · ខ្លោងទ្វារស្វាគមន៍", "02 · ENTRY FOYER")}</span>
                    <strong>{model.hostDisplay}</strong>
                  </figcaption>
                </figure>

                {/* Right architectural wall panel holding Guest Pass & Host Invitation */}
                <div className="gr-foyer-wall-panel">
                  <div className="gr-arch-header">
                    <span className="gr-arch-index">{t("ស្វាគមន៍ភ្ញៀវចូលផ្ទះថ្មី", "WELCOME TO OUR FOYER")}</span>
                    <h2 className="gr-section-title">{model.messageTitle}</h2>
                    {model.subtitle && <p className="gr-arch-sub">{model.subtitle}</p>}
                  </div>

                  <div className="gr-threshold-pass gr-threshold-pass--brass">
                    <span className="gr-threshold-pass-icon" aria-hidden="true">
                      <Home size={18} />
                    </span>
                    <div className="gr-threshold-pass-copy">
                      <span>{t("ប័ណ្ណស្វាគមន៍ភ្ញៀវកិត្តិយស", "Threshold Key For")}</span>
                      <strong>{model.guestName}</strong>
                    </div>
                  </div>

                  <p className="gr-invitation-body gr-invitation-body--light">{model.messageText}</p>

                  <div className="gr-intro-signature gr-intro-signature--glass">
                    <div>
                      <span className="gr-signature-label">{t("ម្ចាស់គេហដ្ឋានរង់ចាំស្វាគមន៍", "Waiting At The Threshold")}</span>
                      <strong>{model.hostDisplay}</strong>
                    </div>
                    {model.venueName && (
                      <span className="gr-signature-venue">{model.venueName}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case "gallery":
        return (
          <section
            key="gallery"
            className="gr-room gr-room--living gr-gallery"
            data-section-key="gallery"
            data-tx-section="gallery"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.roomLiving} alt="" className="gr-room-panorama" />
              <div className="gr-room-atmosphere gr-room-atmosphere--living" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-arch-header gr-arch-header--split">
                <div>
                  <span className="gr-arch-index">{t("០៣ · បន្ទប់ទទួលភ្ញៀវ និងផ្នែកខាងក្នុង", "03 · LIVING SALON & WING TOUR")}</span>
                  <h2 className="gr-section-title">{t("ទស្សនាបន្ទប់ និងសំណង់គេហដ្ឋានថ្មី", "Walk Through Every Room")}</h2>
                </div>
                <p className="gr-arch-header-note">
                  {t(
                    "រើសបន្ទប់នីមួយៗខាងក្រោម ដើម្បីទស្សនាបន្ទប់ទទួលភ្ញៀវ សាលអាហារ ផ្នែកខាងមុខ និងសួនច្បារ។",
                    "Step from the grand living salon through the dining foyer, facade architecture, and evening garden."
                  )}
                </p>
              </div>
              <VirtualHouseTour
                gallery={model.gallery}
                english={en}
                onOpenLightbox={(originalIdx) => setLightboxIdx(originalIdx)}
              />
            </div>
          </section>
        );

      case "hosts":
        return (
          <section
            key="hosts"
            className="gr-room gr-room--blessing gr-hosts"
            data-section-key="hosts"
            data-tx-section="couple"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.roomLiving} alt="" className="gr-room-panorama gr-panorama--warm" />
              <div className="gr-room-atmosphere gr-room-atmosphere--blessing" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-arch-header gr-arch-header--split">
                <div>
                  <span className="gr-arch-index">{t("០៤ · កន្លែងប្រារព្ធពិធីសិរីសួស្តី", "04 · HOUSE BLESSING SANCTUARY")}</span>
                  <h2 className="gr-section-title">{t("ពិធីសូត្រមន្តប្រសិទ្ធពរជ័យ និងសិរីសួស្តីក្នុងផ្ទះថ្មី", "Sacred Khmer Housewarming Rites")}</h2>
                </div>
                <p className="gr-arch-header-note">
                  {t(
                    "ពិធីឡើងគេហដ្ឋានថ្មីចាប់ផ្តើមពីការសូត្រមន្តប្រោះព្រំទឹកមន្ត ដើម្បីភាពត្រជាក់ត្រជំ និងសិរីមង្គលដល់គ្រួសារ។",
                    "Morning chanting, sacred water blessings, and ancestral harmony resonate inside the main blessing pavilion."
                  )}
                </p>
              </div>

              <div className="gr-ceremony-grid">
                <BlessingAltarDecor english={en} />
                <div className="gr-host-welcome-card">
                  <span className="gr-host-note-tag">{t("សារស្វាគមន៍ពីម្ចាស់ផ្ទះ", "FROM THE HOMEOWNERS")}</span>
                  <h3>{model.hostDisplay}</h3>
                  <p className="gr-host-welcome-quote">{model.hostWelcome}</p>
                  <div className="gr-host-meta">
                    <div>
                      <span>{t("ថ្ងៃប្រារព្ធពិធី", "Ceremony Day")}</span>
                      <strong>{formattedDate}{formattedTime ? ` · ${formattedTime}` : ""}</strong>
                    </div>
                    {model.venueName && (
                      <div>
                        <span>{t("គេហដ្ឋានថ្មី", "New Home")}</span>
                        <strong>{model.venueName}</strong>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case "countdown":
        return (
          <section
            key="countdown"
            className="gr-room gr-room--parlor gr-countdown kp-save-date"
            data-section-key="countdown"
            data-tx-section="countdown"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.roomFacade} alt="" className="gr-room-panorama gr-panorama--dusk" />
              <div className="gr-room-atmosphere gr-room-atmosphere--parlor" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-arch-header gr-arch-header--split">
                <div>
                  <span className="gr-arch-index">{t("០៥ · នាឡិកាគេហដ្ឋាន", "05 · HEARTH PARLOR CLOCK")}</span>
                  <h2 className="gr-section-title">{model.saveTheDate?.heading || t("កាលបរិច្ឆេទពិធីឡើងគេហដ្ឋានថ្មី", "Open House Countdown & Calendar")}</h2>
                  {model.saveTheDate?.subtitle && <p className="gr-section-subtitle kp-save-date-subtitle">{model.saveTheDate.subtitle}</p>}
                </div>
                <div className="gr-date-callout-box">
                  <Calendar size={18} aria-hidden="true" />
                  <div>
                    <span>{t("ពេលវេលាបើកទ្វារស្វាគមន៍", "Doors Open")}</span>
                    <strong>{formattedDate}{formattedTime ? ` · ${formattedTime}` : ""}</strong>
                  </div>
                </div>
              </div>

              {!eventResolved.validDate ? (
                <p className="gr-empty-note">{t("កាលបរិច្ឆេទនឹងត្រូវបានបញ្ជាក់ឆាប់ៗនេះ។", "The celebration date will be announced soon.")}</p>
              ) : (
                <div className="gr-clock-parlor-grid">
                  <GoldenWallClock english={en} reducedMotion={reducedMotion} />
                  <div className="gr-clock-countdown-col gr-hearth-mantel">
                    {model.saveTheDate?.showCountdown !== false && eventResolved.instant !== null && (
                      <WeddingCountdown
                        instant={eventResolved.instant}
                        english={en}
                        numerals={numerals}
                        style={model.saveTheDate?.countdownStyle || "theme"}
                      />
                    )}
                    {(model.saveTheDate?.showCalendar !== false) && (
                      <div className="gr-calendar-wrap">
                        <EventCalendar
                          date={eventResolved.date}
                          english={en}
                          numerals={numerals}
                          navigation={model.saveTheDate?.calendarNavigation}
                        />
                      </div>
                    )}
                    {model.saveTheDate?.showAddToCalendar !== false && (eventResolved.allDay || eventResolved.instant !== null) && (
                      <div className="gr-calendar-cta">
                        <AddToCalendar content={model} english={en} />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case "schedule":
        return (
          <section
            key="schedule"
            className="gr-room gr-room--corridor gr-agenda gr-schedule-split"
            data-section-key="schedule"
            data-tx-section="schedule"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.hostPhoto} alt="" className="gr-room-panorama gr-panorama--corridor" />
              <div className="gr-room-atmosphere gr-room-atmosphere--corridor" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-schedule-grid">
                <aside className="gr-schedule-aside">
                  <span className="gr-arch-index">{t("០៦ · របៀបវារៈក្នុងគេហដ្ឋាន", "06 · OPEN HOUSE TIMELINE")}</span>
                  <h2 className="gr-section-title">{t("លំដាប់កម្មវិធីពេញមួយថ្ងៃ", "Day of Blessings & Open House")}</h2>
                  <p className="gr-schedule-intro">
                    {t(
                      "ពីពិធីសូត្រមន្តចម្រើនព្រះបរិត្តពេលព្រឹក រហូតដល់ការទស្សនាបន្ទប់គេហដ្ឋាន និងភោជនាហារជួបជុំពេលល្ងាច។",
                      "Follow our full housewarming itinerary—from early morning monastic blessings through our midday family luncheon and evening open house."
                    )}
                  </p>
                  <div className="gr-schedule-summary-card">
                    <div>
                      <span>{t("ពេលព្រឹក", "Morning")}</span>
                      <strong>{t("ពិធីសូត្រមន្ត និងប្រោះព្រំទឹកមន្ត", "Monk Chanting & Residence Blessing")}</strong>
                    </div>
                    <div>
                      <span>{t("ថ្ងៃត្រង់ និងល្ងាច", "Midday & Evening")}</span>
                      <strong>{t("ទស្សនាផ្ទះ និងពិសាភោជនាហារ", "Guided Home Tour & Feast")}</strong>
                    </div>
                  </div>
                </aside>

                <div className="gr-schedule-timeline-col">
                  <ProgramTimeline content={model} english={en} days={model.scheduleDays} naturalTime />
                </div>
              </div>
            </div>
          </section>
        );

      case "rsvp":
        return (
          <section
            key="rsvp"
            className="gr-room gr-room--dining gr-rsvp gr-dining-scene"
            data-section-key="rsvp"
            data-tx-section="rsvp"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.roomDining} alt="" className="gr-room-panorama" />
              <div className="gr-room-atmosphere gr-room-atmosphere--dining" />
            </div>

            <div className="gr-container gr-reveal">
              <InvitationMenuSection wedding={false} content={{ ...mergedBase, ...(liveData || {}) }} english={en} theme="dark" />
              <div className="gr-arch-header gr-arch-header--split">
                <div>
                  <span className="gr-arch-index">{t("០៧ · កន្លែងទទួលទានអាហារ និង RSVP", "07 · GRAND DINING HALL & RSVP")}</span>
                  <h2 className="gr-section-title">{t("បញ្ជាក់វត្តមានចូលរួមពិសាភោជនាហារ", "Join Us At The Dining Table")}</h2>
                </div>
                <p className="gr-arch-header-note">
                  {t(
                    "សូមបញ្ជាក់ការចូលរួមរបស់លោកអ្នក ដើម្បីឱ្យម្ចាស់ផ្ទះរៀបចំបដិសណ្ឋារកិច្ច និងតុភោជនាហារក្នុងសាលអាហារយ៉ាងកក់ក្តៅ។",
                    "Confirm your attendance below so we can set your place card and welcome you to our dining hall."
                  )}
                </p>
              </div>

              <div className="gr-dining-split">
                <div className="gr-dining-place-col">
                  <DiningPlaceCard
                    guestName={model.guestName}
                    guest={model.guest}
                    english={en}
                    confirmed={rsvpConfirmed}
                  />
                  <div className="gr-dining-ambient-preview">
                    <img src={model.assets.roomDining} alt={t("សាលទទួលទានអាហារ", "Grand Dining Foyer")} loading="eager" />
                  </div>
                </div>

                <div className="gr-rsvp-card gr-dining-rsvp-console">
                  {children ? (
                    Children.map(children, (child) =>
                      isValidElement(child) && typeof child.type !== "string"
                        ? cloneElement(child, {
                            languageMode: en ? "EN" : "KH",
                            showPublicWishes: false,
                            onRsvpSuccess: () => {
                              setRsvpConfirmed(true);
                              loadLiveWishes();
                            },
                          })
                        : child
                    )
                  ) : (
                    <DemoRsvpForm
                      english={en}
                      onAddDemoWish={(wish) => setDemoWishes((prev) => [wish, ...prev])}
                      onConfirm={() => setRsvpConfirmed(true)}
                    />
                  )}
                </div>
              </div>
            </div>
          </section>
        );

      case "map":
        return (
          <section
            key="map"
            className="gr-room gr-room--gatehouse gr-location"
            data-section-key="map"
            data-tx-section="venue"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.locationPhoto} alt="" className="gr-room-panorama gr-panorama--gatehouse" />
              <div className="gr-room-atmosphere gr-room-atmosphere--gatehouse" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-arch-header gr-arch-header--split">
                <div>
                  <span className="gr-arch-index">{t("០៨ · ការធ្វើដំណើរមកកាន់គេហដ្ឋាន", "08 · GATEHOUSE & DIRECTIONS")}</span>
                  <h2 className="gr-section-title">{t("ផែនទី និងអាសយដ្ឋានគេហដ្ឋានថ្មី", "Navigate To The Courtyard Gate")}</h2>
                </div>
                <p className="gr-arch-header-note">
                  {t(
                    "សូមប្រើផែនទី Google Maps ឬចម្លងអាសយដ្ឋាន ដើម្បីងាយស្រួលធ្វើដំណើរមកកាន់ភូមិគ្រឹះ។",
                    "Tap Get Directions for turn-by-turn navigation or contact the hosts directly upon arrival."
                  )}
                </p>
              </div>

              <div className="gr-location-grid gr-location-grid--glass">
                <div className="gr-location-media">
                  <img src={model.locationPhoto} alt={model.venueName || t("ទីតាំងផ្ទះ", "Residence location")} loading="eager" />
                  <div className="gr-location-pin-badge" aria-hidden="true">
                    <MapPin size={20} />
                  </div>
                </div>
                <div className="gr-location-details">
                  <span className="gr-location-kicker">{t("អាសយដ្ឋានគេហដ្ឋាន", "RESIDENCE ADDRESS")}</span>
                  <h3>{model.venueName || t("ទីតាំងនឹងត្រូវបានជូនដំណឹង", "Venue to be confirmed")}</h3>
                  {model.venueAddress && <p className="gr-location-address">{model.venueAddress}</p>}
                  <div className="gr-contact-list">
                    {model.contact.phone && (
                      <a href={`tel:${model.contact.phone.replace(/\s+/g, "")}`} className="gr-contact-item">
                        <Phone size={16} aria-hidden="true" />
                        <span>{model.contact.phone}</span>
                      </a>
                    )}
                    {model.contact.secondaryPhone && (
                      <a href={`tel:${model.contact.secondaryPhone.replace(/\s+/g, "")}`} className="gr-contact-item">
                        <Phone size={16} aria-hidden="true" />
                        <span>{model.contact.secondaryPhone}</span>
                      </a>
                    )}
                    {model.contact.email && (
                      <a href={`mailto:${model.contact.email}`} className="gr-contact-item">
                        <Mail size={16} aria-hidden="true" />
                        <span>{model.contact.email}</span>
                      </a>
                    )}
                  </div>
                  <div className="gr-location-actions">
                    {model.directionsUrl && (
                      <a
                        href={model.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gr-btn gr-btn--gold"
                      >
                        <MapPin size={17} aria-hidden="true" />
                        <span>{t("បើកផែនទី Google Maps", "Get Directions")}</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                    {(model.venueName || model.venueAddress) && (
                      <button
                        type="button"
                        className="gr-btn gr-btn--outline"
                        onClick={handleCopyAddress}
                      >
                        {copiedAddress ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                        <span>{copiedAddress ? t("បានចម្លងអាសយដ្ឋាន!", "Address Copied!") : t("ចម្លងអាសយដ្ឋាន", "Copy Address")}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case "wishes":
        return (
          <section
            key="wishes"
            className="gr-room gr-room--garden gr-wishes gr-blessing-tree-scene"
            data-section-key="wishes"
            data-tx-section="wishes"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <img src={model.assets.roomGarden} alt="" className="gr-room-panorama" />
              <div className="gr-room-atmosphere gr-room-atmosphere--garden" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-arch-header gr-arch-header--split">
                <div>
                  <span className="gr-arch-index">{t("០៩ · សួនច្បារ និងពរជ័យផ្ទះថ្មី", "09 · GARDEN TERRACE WISHES")}</span>
                  <h2 className="gr-section-title">{t("ពាក្យជូនពរសិរីសួស្តីក្នុងសួនច្បារគេហដ្ឋាន", "Blessings Along The Garden Terrace")}</h2>
                </div>
                <p className="gr-arch-header-note">
                  {t(
                    "ពាក្យប្រសិទ្ធពរជ័យពីមិត្តភក្តិ និងសាច់ញាតិ ត្រូវបានរក្សាទុកជាអនុស្សាវរីយ៍លើសួនច្បារផ្ទះថ្មី។",
                    "Warm wishes and blessings shared by relatives and friends under the sunset Champa courtyard."
                  )}
                </p>
              </div>

              <GoldenBlessingTreeCanopy english={en} />

              {displayedWishes.length > 0 ? (
                <WishesScrollViewport
                  items={displayedWishes}
                  visibleLimit={4}
                  as="div"
                  listClassName="gr-wishes-grid"
                  ariaLabel={t("ពាក្យជូនពរសិរីសួស្តីក្នុងសួនច្បារគេហដ្ឋាន", "Blessings Along The Garden Terrace")}
                  english={en}
                  renderItem={(wish, idx) => (
                    <article
                      key={wish.rsvpId || wish.id || idx}
                      className="gr-wish-card gr-terrace-note"
                    >
                      <MessageSquareHeart size={18} className="gr-wish-icon" aria-hidden="true" />
                      <p className="gr-wish-text">{wish.message || wish.content}</p>
                      <footer className="gr-wish-author">
                        <Users size={14} aria-hidden="true" />
                        <span>{wish.guestName || t("ភ្ញៀវកិត្តិយស", "Honored Guest")}</span>
                      </footer>
                    </article>
                  )}
                />
              ) : (
                <p className="gr-empty-note">
                  {t(
                    "មិនទាន់មានសារជូនពរដែលបានអនុញ្ញាតឱ្យបង្ហាញជាសាធារណៈនៅឡើយទេ។ សូមសរសេរសារជូនពរតាមរយៈទម្រង់ RSVP ខាងលើ។",
                    "Approved guest wishes will appear here once shared by the hosts."
                  )}
                </p>
              )}

              {isSectionEnabled("rsvp") && (
                <div className="gr-wishes-cta">
                  <button
                    type="button"
                    className="gr-btn gr-btn--gold"
                    onClick={() => scrollToSection("rsvp")}
                  >
                    <MessageSquareHeart size={16} aria-hidden="true" />
                    <span>{t("សរសេរពាក្យជូនពរតាមរយៈ RSVP", "Leave a Housewarming Wish")}</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        );

      case "gift":
        return (
          <section
            key="gift"
            className="gr-room gr-room--credenza gr-gift"
            data-section-key="gift"
            data-tx-section="gift"
          >
            <div className="gr-room-backdrop" aria-hidden="true">
              <div className="gr-room-atmosphere gr-room-atmosphere--credenza" />
            </div>

            <div className="gr-container gr-reveal">
              <div className="gr-arch-header gr-arch-header--split">
                <div>
                  <span className="gr-arch-index">{t("១០ · ចំណងដៃឌីជីថល", "10 · RECEPTION CONSOLE CREDENZA")}</span>
                  <h2 className="gr-section-title">{t("ចំណងដៃឡើងផ្ទះថ្មីតាមរយៈ KHQR", "Digital Housewarming Gift QR")}</h2>
                </div>
                <p className="gr-arch-header-note">
                  {t(
                    "ប្រសិនបើលោកអ្នកមានបំណងផ្ញើចំណងដៃអបអរសាទរផ្ទះថ្មី សូមប្រើប្រាស់ KHQR ខាងក្រោម។",
                    "For guests wishing to send a housewarming blessing from afar, KHQR details are shared below."
                  )}
                </p>
              </div>
              {!model.isHosted ? (
                <DemoWeddingGift
                  variant="royal-garden"
                  english={locale === "en"}
                  heading={false}
                  isWeddingDemo={false}
                />
              ) : (
              <div className="gr-gift-grid">
                {model.giftAccounts.map((acc) => (
                  <div key={acc.id || acc.currency} className="gr-khqr-card">
                    <div className="gr-khqr-header">
                      <span className="gr-khqr-badge">KHQR</span>
                      <span className="gr-khqr-currency">{acc.note || acc.currency || "USD"}</span>
                    </div>
                    <div className="gr-khqr-code-box">
                      {acc.qrImage ? (
                        <img src={acc.qrImage} alt={`${acc.bank} KHQR`} loading="lazy" />
                      ) : (
                        <QRCode
                          id={`gr-qr-${acc.id}`}
                          value={acc.qrValue || [acc.bank, acc.account, acc.number].filter(Boolean).join("|")}
                          size={168}
                        />
                      )}
                    </div>
                    <p className="gr-khqr-bank">{acc.bank}</p>
                    {acc.account && <p className="gr-khqr-account">{acc.account}</p>}
                    {acc.number && <p className="gr-khqr-number">{acc.number}</p>}
                    <div className="gr-khqr-actions">
                      <button
                        type="button"
                        className="gr-btn gr-btn--gold"
                        onClick={() => handleSaveQr(acc)}
                      >
                        <Download size={15} aria-hidden="true" />
                        <span>{t("រក្សាទុក QR", "Save QR")}</span>
                      </button>
                      {acc.number && (
                        <button
                          type="button"
                          className="gr-btn gr-btn--outline"
                          onClick={() => handleCopyAccount(acc)}
                        >
                          {copiedAccount === acc.id ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                          <span>{copiedAccount === acc.id ? t("បានចម្លង!", "Copied!") : t("ចម្លងលេខគណនី", "Copy Number")}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          </section>
        );

      case "closing":
        return (
          <footer
            key="closing"
            className="gr-room gr-room--night gr-closing"
            data-section-key="closing"
            data-tx-section="closing"
          >
            <img
              src={model.assets.houseNight}
              alt={t("ទិដ្ឋភាពគេហដ្ឋានពេលរាត្រី", "Golden Residence at Twilight")}
              className="gr-closing-bg"
              loading="eager"
            />
            <div className="gr-closing-overlay" aria-hidden="true" />
            <div className="gr-night-windows-glow" aria-hidden="true" />
            <div className="gr-night-embers" aria-hidden="true">
              <span className="gr-ember gr-ember--1" />
              <span className="gr-ember gr-ember--2" />
              <span className="gr-ember gr-ember--3" />
              <span className="gr-ember gr-ember--4" />
              <span className="gr-ember gr-ember--5" />
            </div>
            <img src={model.assets.lantern} alt="" className="gr-closing-lantern gr-closing-lantern--l" aria-hidden="true" loading="lazy" />
            <img src={model.assets.lantern} alt="" className="gr-closing-lantern gr-closing-lantern--r" aria-hidden="true" loading="lazy" />
            <div className="gr-container gr-closing-content gr-reveal">
              <div className="gr-closing-plaque">
                <span className="gr-arch-index">{t("១១ · ចាកចេញពីផ្ទះពេលរាត្រី", "11 · TWILIGHT RESIDENCE FAREWELL")}</span>
                <h2 className="gr-section-title">{model.thankYouTitle}</h2>
                <p className="gr-closing-guest">{model.guestName}</p>
                <p className="gr-closing-text">{model.thankYouText}</p>
                <div className="gr-closing-actions">
                  <button
                    type="button"
                    className="gr-btn gr-btn--gold"
                    onClick={handleReplay}
                    data-testid="golden-residence-replay-btn"
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    <span>{t("ទស្សនាការបើកទ្វារ 3D ម្តងទៀត", "Replay 3D Door Opening")}</span>
                  </button>
                  {!preview && showActions && useTemplateLink && (
                    <Link to={useTemplateLink} className="gr-btn gr-btn--outline">
                      <Sparkles size={16} aria-hidden="true" />
                      <span>{t("ប្រើគំរូនេះ", "Use This Template")}</span>
                    </Link>
                  )}
                </div>
              </div>
              <MandatoryClosingSection
                content={{
                  ...tpl,
                  ...content,
                  thankYouTitle: model.thankYouTitle,
                  thankYouText: model.thankYouText,
                }}
                english={locale === "en"}
                variant="emerald"
                isWedding={false}
                showHeading={false}
                showBrandLogo={tpl?.showBrandMark !== false}
              />
            </div>
          </footer>
        );

      default:
        return null;
    }
  };

  return (
    <InvitationLocaleContext.Provider value={locale}>
      <div
        ref={rootRef}
        className={`gr-root${preview ? " gr-root--preview" : ""}${gateCompleted ? " is-open" : ""}`}
        style={rootStyle}
        lang={locale}
        data-template-renderer="housewarming-golden-residence"
      >
        {/* Demo top bar */}
        {!preview && showBack && !model.isHosted && gateCompleted && (
          <div className="gr-topbar">
            <Link to={backTo} className="gr-topbar-link">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{backLabel || t("ត្រឡប់ក្រោយ", "All Templates")}</span>
            </Link>
            {showActions && useTemplateLink && (
              <Link to={useTemplateLink} className="gr-topbar-cta">
                <Sparkles size={15} aria-hidden="true" />
                <span>{t("ប្រើគំរូនេះ", "Use Template")}</span>
              </Link>
            )}
          </div>
        )}

        {/* Interactive Real-Time 3D Door Opening */}
        {!gateCompleted && (
          <GoldenResidenceOpening
            model={model}
            content={mergedBase}
            english={en}
            preview={preview}
            startClosed={!gateCompleted}
            soundEnabled={soundEnabled}
            onToggleSound={() => {
              setSoundEnabled((prev) => {
                const next = !prev;
                if (!next && music.playing) music.pause();
                return next;
              });
            }}
            onOpenStart={handleOpenStart}
            onComplete={handleOpeningComplete}
            replaySignal={replaySignal}
          />
        )}

        {/* Continuous Scroll-Driven 3D/2.5D Residence Walkthrough */}
        {gateCompleted && (
          <GoldenResidenceSpatialStage
            activeSection={activeSection}
            visibleSections={visibleSections}
            english={en}
            reducedMotion={reducedMotion}
            assets={model.assets}
            onNavigate={scrollToSection}
            portalEntered={portalEntered}
          >
            {visibleSections.map((key) => renderSection(key))}
          </GoldenResidenceSpatialStage>
        )}

        {/* Floating Music, Language & Quick Nav Controls */}
        {gateCompleted && (
          <div className="gr-dock-anchor">
            {navOpen && (
              <nav className="gr-quick-drawer" aria-label={t("លោតទៅកាន់ផ្នែក", "Jump to section")}>
                {visibleSections.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className="gr-quick-link"
                    onClick={() => scrollToSection(key)}
                  >
                    {navLabels[key] || key}
                  </button>
                ))}
              </nav>
            )}
            <div className="gr-floating-dock" role="region" aria-label={t("ឧបករណ៍បញ្ជាសំបុត្រអញ្ជើញ", "Invitation controls")}>
              {model.musicSource && (
                <button
                  type="button"
                  className="gr-dock-btn"
                  onClick={() => void music.toggle()}
                  aria-label={music.playing ? t("ផ្អាកតន្ត្រី", "Pause music") : t("ចាក់តន្ត្រី", "Play music")}
                >
                  {music.playing ? <Pause size={16} aria-hidden="true" /> : <Music2 size={16} aria-hidden="true" />}
                </button>
              )}
              {canSwitchLanguage && (
                <button
                  type="button"
                  className="gr-dock-btn"
                  onClick={() => handleLanguageChange(en ? "km" : "en")}
                  aria-label={en ? "ប្តូរជាភាសាខ្មែរ" : "Switch to English"}
                >
                  <Globe2 size={16} aria-hidden="true" />
                  <span className="gr-dock-lang">{en ? "ខ្មែរ" : "EN"}</span>
                </button>
              )}
              <button
                type="button"
                className="gr-dock-btn"
                onClick={() => setNavOpen((v) => !v)}
                aria-expanded={navOpen}
                aria-label={t("ម៉ឺនុយផ្នែក", "Section menu")}
              >
                {navOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}

        {/* Fullscreen Gallery Lightbox */}
        {lightboxIdx !== null && model.gallery[lightboxIdx] && (
          <div
            className="gr-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={t("មើលរូបភាពពេញអេក្រង់", "Fullscreen gallery viewer")}
            onTouchStart={(e) => {
              touchStartX.current = e.touches?.[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const endX = e.changedTouches?.[0]?.clientX;
              if (touchStartX.current != null && endX != null) {
                const dx = endX - touchStartX.current;
                if (dx < -40) setLightboxIdx((i) => (i + 1) % model.gallery.length);
                if (dx > 40) setLightboxIdx((i) => (i - 1 + model.gallery.length) % model.gallery.length);
              }
              touchStartX.current = null;
            }}
          >
            <button
              type="button"
              className="gr-lightbox-close"
              onClick={() => setLightboxIdx(null)}
              aria-label={t("បិទ", "Close")}
            >
              <X size={22} />
            </button>
            <button
              type="button"
              className="gr-lightbox-nav gr-lightbox-nav--prev"
              onClick={() => setLightboxIdx((i) => (i - 1 + model.gallery.length) % model.gallery.length)}
              aria-label={t("រូបមុន", "Previous photo")}
            >
              <ChevronLeft size={26} />
            </button>
            <figure className="gr-lightbox-figure">
              <img
                src={model.gallery[lightboxIdx].src}
                alt={model.gallery[lightboxIdx].alt}
              />
              <figcaption>
                <span>{model.gallery[lightboxIdx].caption || model.gallery[lightboxIdx].alt}</span>
                <span className="gr-lightbox-counter">
                  {lightboxIdx + 1} / {model.gallery.length}
                </span>
              </figcaption>
            </figure>
            <button
              type="button"
              className="gr-lightbox-nav gr-lightbox-nav--next"
              onClick={() => setLightboxIdx((i) => (i + 1) % model.gallery.length)}
              aria-label={t("រូបបន្ទាប់", "Next photo")}
            >
              <ChevronRight size={26} />
            </button>
          </div>
        )}

        <audio
          ref={musicAudioRef}
          src={model.musicSource || undefined}
          loop
          preload="none"
        />
      </div>
    </InvitationLocaleContext.Provider>
  );
}

GoldenResidenceLayout.propTypes = {
  tpl: PropTypes.object,
  content: PropTypes.object,
  liveData: PropTypes.object,
  preview: PropTypes.bool,
  previewStartClosed: PropTypes.bool,
  previewChannel: PropTypes.string,
  previewGateCommand: PropTypes.object,
  isHostedInvitation: PropTypes.bool,
  showBack: PropTypes.bool,
  backTo: PropTypes.string,
  backLabel: PropTypes.string,
  useTemplateLink: PropTypes.string,
  showActions: PropTypes.bool,
  children: PropTypes.node,
};
