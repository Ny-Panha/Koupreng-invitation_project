import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import PropTypes from "prop-types";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { QRCode } from "react-qr-code";
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Globe2,
  Heart,
  HelpCircle,
  MapPin,
  MessageSquareHeart,
  Phone,
  RotateCcw,
  Send,
  Share2,
  Shirt,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import {
  isTrustedPreviewMessage,
  postPreviewMessage,
  readEmbeddedPreviewChannel,
} from "@/shared/preview/previewMessaging";
import { rsvpService } from "@/features/rsvp/api/rsvpApi";
import { InvitationLocaleContext } from "../../shared/invitationLocaleContext";
import { useTemplateMusicController } from "../../experience/hooks/useTemplateMusicController";
import { formatEventDate, formatEventTime, resolveEvent } from "../../shared/eventDateTime";
import { AddToCalendar, EventCalendar, WeddingCountdown } from "../../shared/SaveTheDate";
import DatePresentation from "../../shared/DatePresentation";
import FamilyNames from "../../shared/FamilyNames";
import IllustratedMap from "../../shared/IllustratedMap";
import ProgramTimeline from "../../shared/ProgramTimeline";
import KhmerLunarDate from "../../shared/KhmerLunarDate";
import CoverBackground from "../../shared/Openings/CoverBackground";
import InvitationMenuSection from "../../shared/menu/InvitationMenuSection";
import AngkorSunrise3DStage from "./AngkorSunrise3DStage";
import { detectWebGLSupport } from "./sunriseGeometry";
import { normalizeAngkorSunriseContent } from "./angkorSunrise3dModel";
import templateManifest from "./template.json";
import "./angkor-sunrise-3d.css";

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitReadableParagraphs(rawText) {
  const cleaned = String(rawText || "").trim();
  if (!cleaned) return [];
  const explicit = cleaned
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (explicit.length > 1) return explicit;
  // Break single long block on sentence endings so guests never face a wall of text
  const parts = cleaned
    .split(/(?<=[។.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 1 ? parts : [cleaned];
}

function renderHighlightedNames(paragraph, names) {
  const targets = names
    .map((n) => (typeof n === "string" ? n.trim() : ""))
    .filter((n) => n.length >= 2)
    .sort((a, b) => b.length - a.length);
  if (targets.length === 0) return paragraph;
  const pattern = new RegExp(`(${targets.map(escapeRegExp).join("|")})`, "g");
  const targetSet = new Set(targets);
  return paragraph.split(pattern).map((segment, idx) =>
    targetSet.has(segment) ? (
      <strong key={`${segment}-${idx}`} className="asr-couple-highlight">
        {segment}
      </strong>
    ) : (
      <Fragment key={`txt-${idx}`}>{segment}</Fragment>
    )
  );
}

function WishQuoteOrnament() {
  return (
    <svg
      className="asr-wish-quote-mark"
      viewBox="0 0 36 22"
      width="36"
      height="22"
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M11 4C6.5 5.2 4 8.7 4 13.4C4 16.5 5.8 18.5 8.5 18.5C11.1 18.5 12.8 16.8 12.8 14.3C12.8 12.1 11.4 10.6 9.2 10.6C8.6 10.6 8.1 10.7 7.6 10.9C8 8.3 9.7 6.5 12.4 5.7L11 4Z"
        fill="currentColor"
      />
      <path
        d="M25.5 4C21 5.2 18.5 8.7 18.5 13.4C18.5 16.5 20.3 18.5 23 18.5C25.6 18.5 27.3 16.8 27.3 14.3C27.3 12.1 25.9 10.6 23.7 10.6C23.1 10.6 22.6 10.7 22.1 10.9C22.5 8.3 24.2 6.5 26.9 5.7L25.5 4Z"
        fill="currentColor"
      />
      <path
        d="M31.5 11.5L33.5 9.5L35.5 11.5L33.5 13.5L31.5 11.5Z"
        fill="currentColor"
        fillOpacity="0.65"
      />
    </svg>
  );
}

function RevealBlock({ children, className = "", reducedMotion = false, delay = 0 }) {
  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.52, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

RevealBlock.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  reducedMotion: PropTypes.bool,
  delay: PropTypes.number,
};

function SunriseDivider({ className = "" }) {
  return (
    <div className={`asr-divider${className ? ` ${className}` : ""}`} aria-hidden="true">
      <span className="asr-divider-line" />
      <svg
        className="asr-divider-ornament"
        viewBox="0 0 88 22"
        width="88"
        height="22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Khmer Kbach lotus-diamond filigree in currentColor (zero hex in JSX) */}
        <path
          d="M2 11H24M64 11H86"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M25 11C28 7.5 31 6.5 35 8.5C32 10 31.5 11 31.5 11C31.5 11 32 12 35 13.5C31 15.5 28 14.5 25 11Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
        <path
          d="M63 11C60 7.5 57 6.5 53 8.5C56 10 56.5 11 56.5 11C56.5 11 56 12 53 13.5C57 15.5 60 14.5 63 11Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
        <path
          d="M44 2.5C46.8 6.5 48.2 9 48.2 11C48.2 13 46.8 15.5 44 19.5C41.2 15.5 39.8 13 39.8 11C39.8 9 41.2 6.5 44 2.5Z"
          stroke="currentColor"
          strokeWidth="1.35"
          fill="currentColor"
          fillOpacity="0.22"
        />
        <circle cx="44" cy="11" r="2.2" fill="currentColor" />
        <path
          d="M36 11L40 7.8M52 11L48 7.8M36 11L40 14.2M52 11L48 14.2"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </svg>
      <span className="asr-divider-line asr-divider-line--right" />
    </div>
  );
}

SunriseDivider.propTypes = {
  className: PropTypes.string,
};

function DemoRsvpForm({ english, onAddDemoWish }) {
  const [form, setForm] = useState({
    guestName: "",
    responseStatus: "ATTENDING",
    attendeeCount: 2,
    message: "",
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
    if (form.message.trim()) {
      onAddDemoWish?.({
        id: `asr-demo-wish-${Date.now()}`,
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
      <div className="asr-rsvp-success" role="status" data-testid="asr-rsvp-success">
        <div className="asr-rsvp-success-icon">
          <Check size={22} aria-hidden="true" />
        </div>
        <h3>{english ? "Thank You for Your Response!" : "សូមអរគុណសម្រាប់ការឆ្លើយតប!"}</h3>
        <p>
          {english
            ? `${form.guestName} — Demo response saved locally for this preview.`
            : `${form.guestName} — ការឆ្លើយតបគំរូត្រូវបានកត់ត្រាទុកសម្រាប់ការសាកល្បង។`}
        </p>
        <button
          type="button"
          className="asr-btn asr-btn--outline"
          onClick={() => setSubmitted(false)}
        >
          {english ? "Edit Response" : "កែប្រែការឆ្លើយតប"}
        </button>
      </div>
    );
  }

  return (
    <form
      className="asr-rsvp-form"
      onSubmit={handleSubmit}
      noValidate
      data-testid="asr-demo-rsvp-form"
    >
      <label className="asr-field">
        <span>{english ? "Your Name" : "ឈ្មោះភ្ញៀវកិត្តិយស"}</span>
        <input
          type="text"
          value={form.guestName}
          onChange={(e) => setForm((p) => ({ ...p, guestName: e.target.value }))}
          placeholder={english ? "e.g. Mr. Sokha & Family" : "ឧ. លោក សុខា ព្រមទាំងគ្រួសារ"}
          required
        />
      </label>

      <fieldset className="asr-attendance-group">
        <legend>{english ? "Will you attend?" : "ការបញ្ជាក់ការចូលរួម"}</legend>
        <div className="asr-attendance-options">
          {[
            ["ATTENDING", "ចូលរួម", "Attending", Check],
            ["MAYBE", "មិនទាន់ប្រាកដ", "Not Sure", HelpCircle],
            ["NOT_ATTENDING", "មិនអាចចូលរួម", "Cannot Attend", X],
          ].map(([value, kmText, enText, PillIcon]) => (
            <label
              key={value}
              className={`asr-radio-pill${form.responseStatus === value ? " is-active" : ""}`}
            >
              <input
                type="radio"
                name="asrAttendance"
                value={value}
                checked={form.responseStatus === value}
                onChange={() => setForm((p) => ({ ...p, responseStatus: value }))}
              />
              <PillIcon size={15} className="asr-radio-icon" aria-hidden="true" />
              <span>{english ? enText : kmText}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {form.responseStatus !== "NOT_ATTENDING" && (
        <label className="asr-field">
          <span>{english ? "Number of Guests" : "ចំនួនភ្ញៀវចូលរួម"}</span>
          <input
            type="number"
            min="1"
            max="12"
            value={form.attendeeCount}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                attendeeCount: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
              }))
            }
          />
        </label>
      )}

      <label className="asr-field">
        <span>{english ? "Wedding Wish" : "សារជូនពរដល់គូស្វាមីភរិយា"}</span>
        <textarea
          rows="3"
          value={form.message}
          onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
          placeholder={english ? "Write your warm wishes…" : "សរសេរពាក្យជូនពរដ៏ផ្អែមល្ហែម…"}
        />
      </label>

      {error && (
        <p className="asr-form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="asr-btn asr-btn--primary">
        <Send size={16} aria-hidden="true" />
        <span>{english ? "Send RSVP & Wish" : "ផ្ញើការបញ្ជាក់ និងពាក្យជូនពរ"}</span>
      </button>
    </form>
  );
}

DemoRsvpForm.propTypes = {
  english: PropTypes.bool,
  onAddDemoWish: PropTypes.func,
};

export default function AngkorSunrise3DLayout({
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
  forceWebGLFallback = false,
  children,
}) {
  const { slug: routeSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const reducedMotion = usePrefersReducedMotion();

  const initialLang = useMemo(() => {
    const paramLang = String(searchParams.get("lang") || "").toLowerCase();
    if (paramLang === "en" || paramLang === "km") return paramLang;
    const rawLang = String(
      liveData?.languageMode || content?.languageMode || tpl?.languageMode || "km"
    ).toLowerCase();
    return rawLang === "en" ? "en" : "km";
  }, [searchParams, liveData?.languageMode, content?.languageMode, tpl?.languageMode]);

  const [locale, setLocale] = useState(initialLang);
  useEffect(() => {
    setLocale(initialLang);
  }, [initialLang]);

  const en = locale === "en";
  const t = useCallback((kmText, enText) => (en ? enText : kmText), [en]);

  const mergedBase = useMemo(() => {
    const mergedDesign = {
      ...(tpl?.design || {}),
      ...(content?.design || {}),
    };
    const nextPrimary = content?.primaryColor || content?.design?.primaryColor || "";
    const nextSecondary = content?.secondaryColor || content?.design?.secondaryColor || "";
    const nextBackground = content?.backgroundColor || content?.design?.backgroundColor || "";
    return {
      ...tpl,
      ...content,
      ...(nextPrimary ? { primaryColor: nextPrimary } : {}),
      ...(nextSecondary ? { secondaryColor: nextSecondary } : {}),
      ...(nextBackground ? { backgroundColor: nextBackground } : {}),
      design: mergedDesign,
      ...(isHostedInvitation ? { hasHostContent: true } : {}),
    };
  }, [tpl, content, isHostedInvitation]);

  const normalizedLiveData = useMemo(() => {
    if (!liveData) return null;
    const livePrimary = liveData.primaryColor || liveData.design?.primaryColor || "";
    const liveSecondary = liveData.secondaryColor || liveData.design?.secondaryColor || "";
    const liveBackground = liveData.backgroundColor || liveData.design?.backgroundColor || "";
    return {
      ...liveData,
      ...(livePrimary ? { primaryColor: livePrimary } : {}),
      ...(liveSecondary ? { secondaryColor: liveSecondary } : {}),
      ...(liveBackground ? { backgroundColor: liveBackground } : {}),
    };
  }, [liveData]);

  const model = useMemo(
    () => normalizeAngkorSunriseContent(mergedBase, normalizedLiveData, locale),
    [mergedBase, normalizedLiveData, locale]
  );

  const rootRef = useRef(null);
  const flatMainRef = useRef(null);
  const lightboxCloseBtnRef = useRef(null);
  const channel = useMemo(() => previewChannel ?? readEmbeddedPreviewChannel(), [previewChannel]);

  const startClosed = preview
    ? Boolean(previewStartClosed)
    : previewStartClosed === false && Boolean(channel)
      ? false
      : true;

  const [gateOpened, setGateOpened] = useState(!startClosed);
  const [stageSkipped, setStageSkipped] = useState(!startClosed);
  const [replaySignal, setReplaySignal] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [copiedAccount, setCopiedAccount] = useState("");
  const [copiedShare, setCopiedShare] = useState(false);
  const [liveWishes, setLiveWishes] = useState([]);
  const [demoWishes, setDemoWishes] = useState(() => model.wishes);

  const hasWebGL = useMemo(
    () => !forceWebGLFallback && !reducedMotion && detectWebGLSupport(),
    [forceWebGLFallback, reducedMotion]
  );

  const [musicAudioRef, music] = useTemplateMusicController(model.musicSource);
  const musicRef = useRef(music);
  useEffect(() => {
    musicRef.current = music;
  }, [music]);

  useEffect(() => {
    if (!model.isHosted && Array.isArray(model.wishes)) {
      setDemoWishes(model.wishes);
    }
  }, [model.isHosted, model.wishes]);

  const rsvpChildProps = useMemo(() => {
    const first = Children.toArray(children).find(
      (child) => isValidElement(child) && typeof child.type !== "string" && child.props?.slug
    );
    return first ? first.props : {};
  }, [children]);

  const publicSlug =
    rsvpChildProps.slug ||
    routeSlug ||
    mergedBase.invitationSlug ||
    liveData?.slug ||
    mergedBase.slug;

  const loadLiveWishes = useCallback(() => {
    if (!model.isHosted || !publicSlug) return;
    const token =
      rsvpChildProps.inviteToken ||
      searchParams.get("token") ||
      searchParams.get("i") ||
      searchParams.get("links") ||
      undefined;
    const accessToken =
      rsvpChildProps.accessToken || searchParams.get("accessToken") || undefined;
    rsvpService
      .publicWishes(publicSlug, { token, accessToken })
      .then((list) => {
        if (Array.isArray(list)) setLiveWishes(list);
      })
      .catch(() => {});
  }, [
    model.isHosted,
    publicSlug,
    rsvpChildProps.inviteToken,
    rsvpChildProps.accessToken,
    searchParams,
  ]);

  useEffect(() => {
    loadLiveWishes();
  }, [loadLiveWishes]);

  // Studio / Builder gate command sync
  useEffect(() => {
    if (!previewGateCommand) return;
    if (previewGateCommand.open) {
      setGateOpened(true);
      setStageSkipped(true);
    } else {
      setGateOpened(false);
      setStageSkipped(false);
      setReplaySignal((s) => s + 1);
      musicRef.current.pause();
    }
  }, [previewGateCommand]);

  useEffect(() => {
    if (!channel) return undefined;
    postPreviewMessage({ type: "PREVIEW_READY" }, channel);
    const handler = (event) => {
      if (!isTrustedPreviewMessage(event, channel)) return;
      if (event.data?.type === "SCROLL_TO_SECTION") {
        setGateOpened(true);
        setStageSkipped(true);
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

  // Accessible Lightbox keyboard controls & focus handoff
  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    lightboxCloseBtnRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight" && model.gallery.length > 0) {
        setLightboxIdx((i) => (i + 1) % model.gallery.length);
      }
      if (e.key === "ArrowLeft" && model.gallery.length > 0) {
        setLightboxIdx((i) => (i - 1 + model.gallery.length) % model.gallery.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, model.gallery.length]);

  const handleOpenGate = useCallback(() => {
    if (model.musicSource && !musicRef.current.playing) {
      void musicRef.current.play();
    }
    setGateOpened(true);
    if (channel) {
      postPreviewMessage({ type: "GATE_STATE_CHANGE", open: true }, channel);
    }
  }, [model.musicSource, channel]);

  const handleSkipToFlatPages = useCallback(
    (options) => {
      if (options?.startMusic && model.musicSource && !musicRef.current.playing) {
        void musicRef.current.play();
      }
      setGateOpened(true);
      setStageSkipped(true);
      if (channel) {
        postPreviewMessage({ type: "GATE_STATE_CHANGE", open: true }, channel);
      }
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      }
    },
    [model.musicSource, channel, reducedMotion]
  );

  const handleScrollToFlatPages = useCallback(() => {
    setGateOpened(true);
    if (flatMainRef.current) {
      flatMainRef.current.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  }, [reducedMotion]);

  const handleReplay3D = useCallback(() => {
    setGateOpened(false);
    setStageSkipped(false);
    setReplaySignal((s) => s + 1);
    if (channel) {
      postPreviewMessage({ type: "GATE_STATE_CHANGE", open: false }, channel);
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [channel]);

  const handleSelectGalleryImage = useCallback(
    (idx) => {
      if (typeof idx === "number" && idx >= 0 && idx < model.gallery.length) {
        setLightboxIdx(idx);
      }
    },
    [model.gallery.length]
  );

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
    if (!account) return;
    if (account.qrImage) {
      const a = document.createElement("a");
      a.href = account.qrImage;
      a.download = `angkor-sunrise-khqr-${account.currency || "qr"}.png`;
      a.click();
      return;
    }
    const svg =
      document.getElementById(`asr-qr-${account.id}`) ||
      document.getElementById(`asr-stage-qr-${account.id}`);
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `angkor-sunrise-khqr-${account.currency || "qr"}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const handleCopyAccount = useCallback((account) => {
    if (!account?.number || typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(account.number);
    setCopiedAccount(account.id);
    window.setTimeout(() => setCopiedAccount(""), 2200);
  }, []);

  const handleShare = useCallback(async () => {
    const shareTitle = `${model.groomName} & ${model.brideName} — ${model.title}`;
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title: shareTitle, text: model.subtitle, url: shareUrl });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2400);
      }
    } catch {
      // Guest cancelled native share sheet
    }
  }, [model.groomName, model.brideName, model.title, model.subtitle]);

  const eventResolved = useMemo(() => resolveEvent(model), [model]);
  const numerals = en ? "latin" : "khmer";
  const formattedDate = eventResolved.validDate
    ? formatEventDate(eventResolved.date, en, numerals, { weekday: "long" })
    : en
      ? model.dateTextEn
      : model.dateText;
  const formattedTime = eventResolved.time
    ? formatEventTime(eventResolved.time, en, numerals)
    : "";

  const displayedWishes = model.isHosted ? liveWishes : demoWishes;

  const isSectionEnabled = useCallback(
    (key) => {
      if (model.enabledSections?.[key] === false) return false;
      if (key === "countdown" && model.saveTheDate?.enabled === false) return false;
      if (key === "schedule" && model.scheduleDays.length === 0) return false;
      if (key === "story" && model.storyChapters.length === 0) return false;
      if (key === "gallery" && model.gallery.length === 0) return false;
      if (key === "gift" && model.giftAccounts.length === 0) return false;
      if (key === "wishes" && displayedWishes.length === 0) return false;
      return true;
    },
    [
      model.enabledSections,
      model.saveTheDate?.enabled,
      model.scheduleDays.length,
      model.storyChapters.length,
      model.gallery.length,
      model.giftAccounts.length,
      displayedWishes.length,
    ]
  );

  const visibleSections = useMemo(
    () => model.sectionOrder.filter(isSectionEnabled),
    [model.sectionOrder, isSectionEnabled]
  );

  // Editable token overrides via inline CSS custom properties on the root element ONLY (zero hardcoded hex in JSX)
  const rootStyle = useMemo(() => {
    const s = {};
    if (model.tokens.primary) s["--tpl-primary"] = model.tokens.primary;
    if (model.tokens.secondary) s["--tpl-secondary"] = model.tokens.secondary;
    if (model.tokens.background) s["--tpl-bg"] = model.tokens.background;
    if (model.tokens.fontKhmer) {
      s["--asr-font-heading"] = `"${model.tokens.fontKhmer}", "Moul", serif`;
    }
    if (model.tokens.fontLatin) {
      s["--asr-font-latin"] = `"${model.tokens.fontLatin}", "Cinzel", Georgia, serif`;
    }
    return s;
  }, [model.tokens]);

  const menuContent = useMemo(
    () => ({
      ...mergedBase,
      ...(normalizedLiveData || {}),
      languageMode: en ? "EN" : "KH",
    }),
    [mergedBase, normalizedLiveData, en]
  );

  const hostedRsvpSlot = useMemo(() => {
    if (!children) return null;
    return Children.map(children, (child) => {
      if (isValidElement(child) && typeof child.type !== "string" && child.props?.slug) {
        return cloneElement(child, {
          onSubmitted: () => {
            child.props.onSubmitted?.();
            loadLiveWishes();
          },
        });
      }
      return child;
    });
  }, [children, loadLiveWishes]);

  const hasFamilyContent =
    model.familyGroupsV1?.length > 0 ||
    Boolean(model.coupleLayout) ||
    Boolean(model.coupleMonogram?.enabled) ||
    model.groomParents.length > 0 ||
    model.brideParents.length > 0;

  const apologyText = model.apologyText || "";
  const showHeroCountdown =
    eventResolved.instant !== null &&
    !eventResolved.allDay &&
    model.saveTheDate?.enabled !== false &&
    model.saveTheDate?.showCountdown !== false;
  const heroSectionVisible = visibleSections.includes("hero");
  const invitationParagraphs = useMemo(
    () => splitReadableParagraphs(model.messageText),
    [model.messageText]
  );
  const messageIncludesCoupleName = useMemo(() => {
    const raw = String(model.messageText || "");
    const g = String(model.groomName || "").trim();
    const b = String(model.brideName || "").trim();
    return Boolean((g && raw.includes(g)) || (b && raw.includes(b)));
  }, [model.messageText, model.groomName, model.brideName]);

  const renderSection = (key) => {
    switch (key) {
      case "hero":
        return (
          <section
            key="hero"
            className="asr-section asr-hero"
            data-section-key="hero"
            data-tx-section="hero"
          >
            <RevealBlock reducedMotion={reducedMotion} className="asr-hero-card">
              <div className="asr-hero-cover-mat">
                <div className="asr-hero-cover-frame">
                  <CoverBackground
                    content={model.coverContent}
                    templateDefault={templateManifest.cover}
                    className="asr-hero-cover-bg"
                    priority={false}
                  />
                </div>
              </div>

              <div className="asr-hero-body">
                <p className="asr-eyebrow">{model.title}</p>
                {model.subtitle && <p className="asr-sub-eyebrow">{model.subtitle}</p>}
                <SunriseDivider className="asr-hero-divider" />

                <h1 className="asr-hero-names" data-testid="asr-hero-names">
                  <span className="asr-hero-name-line">{model.groomName}</span>
                  <span className="asr-hero-amp" aria-hidden="true">
                    &amp;
                  </span>
                  <span className="asr-hero-name-line">{model.brideName}</span>
                </h1>

                <div className="asr-hero-meta">
                  {formattedDate && (
                    <p className="asr-hero-date">
                      <Calendar size={15} className="asr-meta-icon" aria-hidden="true" />
                      <span>{formattedDate}</span>
                    </p>
                  )}
                  {formattedTime && (
                    <p className="asr-hero-time">
                      <Clock size={15} className="asr-meta-icon" aria-hidden="true" />
                      <span>{formattedTime}</span>
                    </p>
                  )}
                  {model.venueName && (
                    <p className="asr-hero-venue">
                      <MapPin size={15} className="asr-meta-icon" aria-hidden="true" />
                      <span>{model.venueName}</span>
                    </p>
                  )}
                </div>

                {showHeroCountdown && (
                  <div className="asr-hero-countdown" data-testid="asr-hero-countdown">
                    <WeddingCountdown
                      instant={eventResolved.instant}
                      english={en}
                      numerals={numerals}
                      style="theme"
                    />
                  </div>
                )}
              </div>
            </RevealBlock>
          </section>
        );

      case "invitation":
        return (
          <section
            key="invitation"
            className="asr-section asr-invitation"
            data-section-key="invitation"
            data-tx-section="message"
          >
            <RevealBlock
              reducedMotion={reducedMotion}
              className="asr-paper-card asr-paper-card--center"
            >
              {hasFamilyContent && (
                <div className="asr-family-shared" data-testid="asr-parents-section">
                  <FamilyNames content={model} separateCouple={true} />
                </div>
              )}

              <SunriseDivider />
              <h2 className="asr-section-heading">{model.messageTitle}</h2>

              <div className="asr-invitation-copy">
                {invitationParagraphs.map((para, idx) => (
                  <p key={`inv-p-${idx}`} className="asr-invitation-paragraph">
                    {renderHighlightedNames(para, [model.groomName, model.brideName])}
                  </p>
                ))}
                {!messageIncludesCoupleName && (model.groomName || model.brideName) && (
                  <p className="asr-invitation-couple-line">
                    <strong className="asr-couple-highlight">{model.groomName}</strong>
                    {model.groomName && model.brideName && (
                      <span className="asr-invitation-couple-amp" aria-hidden="true">
                        {" & "}
                      </span>
                    )}
                    <strong className="asr-couple-highlight">{model.brideName}</strong>
                  </p>
                )}
              </div>

              <div className="asr-date-highlight" data-testid="asr-date-card">
                <div className="asr-date-highlight-meta">
                  <strong>{formattedDate}</strong>
                  {formattedTime && (
                    <span className="asr-date-time">
                      <Clock size={14} aria-hidden="true" />
                      {formattedTime}
                    </span>
                  )}
                  {eventResolved.validDate && (
                    <KhmerLunarDate date={eventResolved.date} english={en} />
                  )}
                </div>
              </div>
            </RevealBlock>
          </section>
        );

      case "countdown":
        return (
          <section
            key="countdown"
            className="asr-section asr-countdown"
            data-section-key="countdown"
            data-tx-section="countdown"
          >
            <RevealBlock
              reducedMotion={reducedMotion}
              className="asr-paper-card asr-paper-card--center"
            >
              <p className="asr-kicker">
                <Sun size={14} aria-hidden="true" />
                <span>{t("កំណត់ថ្ងៃមង្គល", "Save The Date")}</span>
              </p>
              <h2 className="asr-section-heading">
                {t("ប្រតិទិនថ្ងៃជ័យមង្គល", "Mark Our Wedding Day")}
              </h2>
              <SunriseDivider />
              {model.saveTheDate?.subtitle && (
                <p className="asr-muted-copy">{model.saveTheDate.subtitle}</p>
              )}
              {!heroSectionVisible && showHeroCountdown && (
                <WeddingCountdown
                  instant={eventResolved.instant}
                  english={en}
                  numerals={numerals}
                  style="theme"
                />
              )}
              {eventResolved.validDate && (
                <div className="asr-calendar-wrap">
                  <DatePresentation
                    content={model}
                    english={en}
                    calendar={
                      <EventCalendar
                        date={eventResolved.date}
                        english={en}
                        numerals={numerals}
                        heartMarker={true}
                      />
                    }
                  />
                </div>
              )}
              {eventResolved.validDate && (
                <div className="asr-calendar-cta">
                  <AddToCalendar content={model} english={en} />
                </div>
              )}
            </RevealBlock>
          </section>
        );

      case "schedule":
        return (
          <section
            key="schedule"
            className="asr-section asr-schedule"
            data-section-key="schedule"
            data-tx-section="schedule"
          >
            <RevealBlock reducedMotion={reducedMotion} className="asr-paper-card">
              <div className="asr-section-header">
                <p className="asr-kicker">
                  <Clock size={14} aria-hidden="true" />
                  <span>{t("កម្មវិធីសិរីមង្គល", "Wedding Program")}</span>
                </p>
                <h2 className="asr-section-heading">
                  {t("របៀបវារៈពិធីមង្គលការ", "Ceremony Schedule")}
                </h2>
                <SunriseDivider />
              </div>
              <ProgramTimeline
                content={model}
                english={en}
                days={model.scheduleDays}
                naturalTime={false}
                showDetails={true}
              />
            </RevealBlock>
          </section>
        );

      case "story":
        return (
          <section
            key="story"
            className="asr-section asr-story"
            data-section-key="story"
            data-tx-section="story"
          >
            <RevealBlock reducedMotion={reducedMotion} className="asr-paper-card">
              <div className="asr-section-header">
                <p className="asr-kicker">
                  <Heart size={14} aria-hidden="true" />
                  <span>{t("រឿងរ៉ាវស្នេហា", "Our Love Story")}</span>
                </p>
                <h2 className="asr-section-heading">
                  {t("ដំណើរស្នេហារបស់យើង", "Chapters Together")}
                </h2>
                <SunriseDivider />
              </div>
              <ol className="asr-story-list">
                {model.storyChapters.map((chapter) => (
                  <li key={chapter.id} className="asr-story-item">
                    {chapter.year && <span className="asr-story-year">{chapter.year}</span>}
                    <div className="asr-story-body">
                      <h3>{chapter.title}</h3>
                      <p>{chapter.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </RevealBlock>
          </section>
        );

      case "gallery":
        return (
          <section
            key="gallery"
            className="asr-section asr-gallery"
            data-section-key="gallery"
            data-tx-section="gallery"
          >
            <RevealBlock
              reducedMotion={reducedMotion}
              className="asr-paper-card asr-paper-card--center"
            >
              <p className="asr-kicker">
                <Sparkles size={14} aria-hidden="true" />
                <span>{t("អនុស្សាវរីយ៍រូបភាព", "Portrait Album")}</span>
              </p>
              <h2 className="asr-section-heading">
                {t("វិចិត្រសាលរូបថតអង្គរ", "Dawn Gallery")}
              </h2>
              <SunriseDivider />
              <div className="asr-gallery-grid">
                {model.gallery.map((photo, idx) => (
                  <button
                    key={`${photo.src}-${idx}`}
                    type="button"
                    className="asr-gallery-tile"
                    onClick={() => setLightboxIdx(idx)}
                    aria-label={photo.alt || t(`បើករូបភាព ${idx + 1}`, `Open photo ${idx + 1}`)}
                    data-testid={`asr-gallery-item-${idx}`}
                  >
                    <span className="asr-gallery-frame">
                      <img
                        src={photo.thumbnail || photo.src}
                        alt={photo.alt}
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                    {photo.caption && (
                      <span className="asr-gallery-caption">{photo.caption}</span>
                    )}
                  </button>
                ))}
              </div>
            </RevealBlock>
          </section>
        );

      case "map":
        return (
          <section
            key="map"
            className="asr-section asr-venue"
            data-section-key="map"
            data-tx-section="venue"
          >
            <RevealBlock
              reducedMotion={reducedMotion}
              className="asr-paper-card asr-paper-card--center"
            >
              <p className="asr-kicker">
                <MapPin size={14} aria-hidden="true" />
                <span>{t("ទីតាំងប្រារព្ធពិធី", "Wedding Venue")}</span>
              </p>
              <h2 className="asr-section-heading">
                {model.venueName || t("ទីតាំងពិធីមង្គលការ", "Ceremony Location")}
              </h2>
              <SunriseDivider />

              <div className="asr-venue-map-card">
                {model.illustratedMap?.enabled && (
                  <div className="asr-illustrated-map-wrap">
                    <IllustratedMap content={model} />
                  </div>
                )}
                {model.sketchMapImage && (
                  <figure className="asr-sketch-map">
                    <img
                      src={model.sketchMapImage}
                      alt={model.venueName || "Venue map"}
                      loading="lazy"
                    />
                  </figure>
                )}
                <div className="asr-venue-address-block">
                  <span className="asr-venue-pin-badge" aria-hidden="true">
                    <MapPin size={18} />
                  </span>
                  {model.venueAddress && <p className="asr-venue-address">{model.venueAddress}</p>}
                </div>
              </div>

              {model.dressCode && (
                <div className="asr-dress-code-chip" data-testid="asr-dress-code">
                  <Shirt size={15} className="asr-dress-code-icon" aria-hidden="true" />
                  <span className="asr-dress-code-label">
                    {t("សម្លៀកបំពាក់", "Dress Code")}:
                  </span>
                  <span className="asr-dress-code-value">{model.dressCode}</span>
                  <span className="asr-dress-swatches" aria-hidden="true">
                    <i className="asr-swatch asr-swatch--gold" />
                    <i className="asr-swatch asr-swatch--ivory" />
                    <i className="asr-swatch asr-swatch--blush" />
                  </span>
                </div>
              )}

              {model.directionsUrl && (
                <div className="asr-venue-cta-wrap">
                  <a
                    href={model.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="asr-btn asr-btn--primary"
                    data-testid="asr-map-link"
                  >
                    <MapPin size={16} aria-hidden="true" />
                    <span>{t("បើកផែនទី Google Maps", "Open in Google Maps")}</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </RevealBlock>
          </section>
        );

      case "rsvp":
        return (
          <Fragment key="rsvp">
            <InvitationMenuSection content={menuContent} english={en} className="asr-menu" />
            <section
              className="asr-section asr-rsvp"
              data-section-key="rsvp"
              data-tx-section="rsvp"
            >
              <RevealBlock reducedMotion={reducedMotion} className="asr-paper-card">
                <div className="asr-section-header">
                  <p className="asr-kicker">
                    <Send size={14} aria-hidden="true" />
                    <span>{t("ការឆ្លើយតបចូលរួម", "RSVP")}</span>
                  </p>
                  <h2 className="asr-section-heading">
                    {t("សូមមេត្តាបញ្ជាក់ការចូលរួម", "Confirm Your Attendance")}
                  </h2>
                  <SunriseDivider />
                </div>
                {hostedRsvpSlot || (
                  <DemoRsvpForm
                    english={en}
                    onAddDemoWish={(wish) => setDemoWishes((prev) => [wish, ...prev])}
                  />
                )}
              </RevealBlock>
            </section>
          </Fragment>
        );

      case "gift":
        return (
          <section
            key="gift"
            className="asr-section asr-gift"
            data-section-key="gift"
            data-tx-section="gift"
          >
            <RevealBlock
              reducedMotion={reducedMotion}
              className="asr-paper-card asr-paper-card--center"
            >
              <p className="asr-kicker">
                <Gift size={15} aria-hidden="true" />
                <span>{t("ចំណងដៃអបអរសាទរ", "Wedding Gift")}</span>
              </p>
              <h2 className="asr-section-heading">{t("ចំណងដៃតាមរយៈ KHQR", "Gift Money · KHQR")}</h2>
              <SunriseDivider />
              <p className="asr-muted-copy">
                {t(
                  "វត្តមានរបស់លោកអ្នកគឺជាកិត្តិយសដ៏ធំធេង។ លោកអ្នកក៏អាចចងដៃតាមរយៈ KHQR ខាងក្រោមផងដែរ។",
                  "Your presence is our greatest blessing. For guests wishing to send a gift digitally, KHQR details are provided below."
                )}
              </p>
              <div className="asr-khqr-grid">
                {model.giftAccounts.map((acc) => (
                  <article key={acc.id} className="asr-khqr-card" data-testid={`asr-khqr-${acc.id}`}>
                    <div className="asr-khqr-header">
                      <strong>{acc.bank}</strong>
                      {acc.currency && <span className="asr-currency-chip">{acc.currency}</span>}
                    </div>
                    <div className="asr-khqr-code-box">
                      {acc.qrImage ? (
                        <img src={acc.qrImage} alt={`${acc.bank} QR`} />
                      ) : (
                        <QRCode
                          id={`asr-qr-${acc.id}`}
                          value={acc.qrValue || acc.number || acc.account || "KHQR"}
                          size={156}
                          fgColor="currentColor"
                          bgColor="transparent"
                        />
                      )}
                    </div>
                    <p className="asr-khqr-account">{acc.account}</p>
                    {acc.number && <p className="asr-khqr-number">{acc.number}</p>}
                    <div className="asr-khqr-actions">
                      <button
                        type="button"
                        className="asr-btn asr-btn--primary asr-btn--sm"
                        onClick={() => handleSaveQr(acc)}
                        data-testid={`asr-save-qr-${acc.id}`}
                      >
                        <Download size={14} aria-hidden="true" />
                        <span>{t("រក្សាទុក QR", "Save QR")}</span>
                      </button>
                      {acc.number && (
                        <button
                          type="button"
                          className="asr-btn asr-btn--outline asr-btn--sm"
                          onClick={() => handleCopyAccount(acc)}
                        >
                          {copiedAccount === acc.id ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            <Copy size={14} aria-hidden="true" />
                          )}
                          <span>
                            {copiedAccount === acc.id
                              ? t("បានចម្លង", "Copied")
                              : t("ចម្លងលេខ", "Copy")}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </RevealBlock>
          </section>
        );

      case "wishes":
        return (
          <section
            key="wishes"
            className="asr-section asr-wishes"
            data-section-key="wishes"
            data-tx-section="wishes"
          >
            <RevealBlock reducedMotion={reducedMotion} className="asr-paper-card">
              <div className="asr-section-header">
                <p className="asr-kicker">
                  <MessageSquareHeart size={15} aria-hidden="true" />
                  <span>{t("សៀវភៅពាក្យជូនពរ", "Guestbook")}</span>
                </p>
                <h2 className="asr-section-heading">
                  {t("ពាក្យជូនពរពីភ្ញៀវកិត្តិយស", "Wishes & Blessings")}
                </h2>
                <SunriseDivider />
              </div>
              <ul className="asr-wishes-list">
                {displayedWishes.map((w) => (
                  <li key={w.id || w.guestName} className="asr-wish-card">
                    <WishQuoteOrnament />
                    <p className="asr-wish-text">{w.message}</p>
                    <footer className="asr-wish-author">— {w.guestName}</footer>
                  </li>
                ))}
              </ul>
            </RevealBlock>
          </section>
        );

      case "closing":
        return (
          <section
            key="closing"
            className="asr-section asr-closing"
            data-section-key="closing"
            data-tx-section="closing"
          >
            <RevealBlock reducedMotion={reducedMotion} className="asr-closing-card">
              <img
                src="/templates/angkor-sunrise-3d/temple-silhouette.svg"
                alt=""
                aria-hidden="true"
                className="asr-closing-silhouette"
                data-testid="asr-closing-silhouette"
                decoding="async"
              />
              <div className="asr-closing-inner">
                <Heart className="asr-closing-heart" size={24} aria-hidden="true" />
                <h2 className="asr-section-heading">{model.thankYouTitle}</h2>
                <SunriseDivider />
                <p className="asr-body-copy asr-closing-thankyou">{model.thankYouText}</p>
                {apologyText && <p className="asr-apology-copy">{apologyText}</p>}

                <p className="asr-closing-couple">
                  {model.groomName} &amp; {model.brideName}
                </p>

                <div className="asr-closing-actions">
                  <button
                    type="button"
                    className="asr-btn asr-btn--primary"
                    onClick={handleShare}
                    data-testid="asr-share-btn"
                  >
                    {copiedShare ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <Share2 size={16} aria-hidden="true" />
                    )}
                    <span>
                      {copiedShare
                        ? t("បានចម្លងតំណភ្ជាប់", "Link Copied")
                        : t("ចែករំលែកធៀប", "Share Invitation")}
                    </span>
                  </button>

                  {model.contact.phone && (
                    <a
                      href={`tel:${model.contact.phone.replace(/\s+/g, "")}`}
                      className="asr-btn asr-btn--outline"
                      data-testid="asr-host-phone"
                    >
                      <Phone size={15} aria-hidden="true" />
                      <span>{model.contact.phone}</span>
                    </a>
                  )}

                  {hasWebGL && (
                    <button
                      type="button"
                      className="asr-btn asr-btn--outline"
                      onClick={handleReplay3D}
                      data-testid="angkor-sunrise-replay-btn"
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                      <span>{t("ទស្សនាអង្គរ 3D ឡើងវិញ", "Replay 3D Sunrise")}</span>
                    </button>
                  )}
                </div>

                {!preview && showActions && useTemplateLink && (
                  <div className="asr-use-template-wrap">
                    <Link to={useTemplateLink} className="asr-btn asr-btn--coral">
                      <Sparkles size={15} aria-hidden="true" />
                      <span>{t("ប្រើគំរូធៀបនេះ", "Use This Template")}</span>
                    </Link>
                  </div>
                )}
              </div>
            </RevealBlock>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <InvitationLocaleContext.Provider value={en ? "EN" : "KH"}>
      <div
        ref={rootRef}
        className={`tpl-angkor-sunrise-3d${preview ? " is-preview" : ""}`}
        data-template-renderer="angkor-sunrise-3d"
        data-testid="angkor-sunrise-root"
        data-tour-finished={gateOpened ? "true" : "false"}
        lang={en ? "en" : "km"}
        style={rootStyle}
      >
        {model.musicSource && (
          <audio ref={musicAudioRef} src={model.musicSource} loop preload="none" />
        )}

        {/* Phase 1: Cover Gate & Scroll-Driven 3D Angkor Sunrise Journey (Zero Auto-Play) */}
        {!stageSkipped && (
          <AngkorSunrise3DStage
            model={model}
            english={en}
            isOpen={gateOpened}
            onOpen={handleOpenGate}
            onSkip={handleSkipToFlatPages}
            musicPlaying={music.playing}
            hasMusic={music.hasMusic}
            onToggleMusic={music.toggle}
            reducedMotion={reducedMotion}
            webglSupported={hasWebGL}
            forceWebGLFallback={forceWebGLFallback}
            coverContent={model.coverContent}
            onSelectGalleryImage={handleSelectGalleryImage}
            onSaveQr={handleSaveQr}
            onJumpToFlat={handleScrollToFlatPages}
            formattedDate={formattedDate}
            formattedTime={formattedTime}
            displayedWishes={displayedWishes}
            replaySignal={replaySignal}
          />
        )}

        {/* Phase 2: Flat Editorial Invitation Pages (immediately below 3D stage once opened) */}
        {gateOpened && (
          <div className="asr-flat-surface">
            <header className="asr-flat-topbar">
              <div className="asr-flat-topbar-left">
                {showBack && !preview && (
                  <Link to={backTo} className="asr-flat-pill">
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>{backLabel || t("ត្រឡប់ក្រោយ", "Back")}</span>
                  </Link>
                )}
              </div>
              <div className="asr-flat-topbar-right">
                <button
                  type="button"
                  className="asr-flat-pill"
                  onClick={() => handleLanguageChange(en ? "km" : "en")}
                  aria-label={en ? "Switch to Khmer" : "Switch to English"}
                  data-testid="asr-lang-toggle"
                >
                  <Globe2 size={15} aria-hidden="true" />
                  <span>{en ? "ខ្មែរ" : "EN"}</span>
                </button>
                {music.hasMusic && (
                  <button
                    type="button"
                    className="asr-flat-pill"
                    onClick={music.toggle}
                    aria-pressed={music.playing}
                    aria-label={
                      music.playing ? t("បិទតន្ត្រី", "Mute music") : t("បើកតន្ត្រី", "Play music")
                    }
                  >
                    {music.playing ? (
                      <Volume2 size={15} aria-hidden="true" />
                    ) : (
                      <VolumeX size={15} aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </header>

            <div className="asr-heritage-folio">
              <main
                ref={flatMainRef}
                className="asr-flat-main"
                data-testid="angkor-sunrise-flat-pages"
              >
                {visibleSections.map((key) => renderSection(key))}
              </main>
            </div>
          </div>
        )}

        {/* Accessible Gallery Lightbox Dialog */}
        {lightboxIdx !== null && model.gallery[lightboxIdx] && (
          <div
            className="asr-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={t("ពង្រីករូបភាព", "Photo viewer")}
            data-testid="asr-lightbox"
            onClick={() => setLightboxIdx(null)}
          >
            <div className="asr-lightbox-inner" onClick={(e) => e.stopPropagation()}>
              <button
                ref={lightboxCloseBtnRef}
                type="button"
                className="asr-lightbox-close"
                onClick={() => setLightboxIdx(null)}
                aria-label={t("បិទ", "Close")}
                data-testid="asr-lightbox-close"
              >
                <X size={20} aria-hidden="true" />
              </button>

              {model.gallery.length > 1 && (
                <button
                  type="button"
                  className="asr-lightbox-nav asr-lightbox-nav--prev"
                  onClick={() =>
                    setLightboxIdx((i) => (i - 1 + model.gallery.length) % model.gallery.length)
                  }
                  aria-label={t("រូបភាពមុន", "Previous photo")}
                  data-testid="asr-lightbox-prev"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>
              )}

              <img
                src={model.gallery[lightboxIdx].src}
                alt={model.gallery[lightboxIdx].alt}
                className="asr-lightbox-img"
              />

              {model.gallery[lightboxIdx].caption && (
                <p className="asr-lightbox-caption">{model.gallery[lightboxIdx].caption}</p>
              )}
              <p className="asr-lightbox-counter">
                {lightboxIdx + 1} / {model.gallery.length}
              </p>

              {model.gallery.length > 1 && (
                <button
                  type="button"
                  className="asr-lightbox-nav asr-lightbox-nav--next"
                  onClick={() => setLightboxIdx((i) => (i + 1) % model.gallery.length)}
                  aria-label={t("រូបភាពបន្ទាប់", "Next photo")}
                  data-testid="asr-lightbox-next"
                >
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </InvitationLocaleContext.Provider>
  );
}

AngkorSunrise3DLayout.propTypes = {
  tpl: PropTypes.object,
  content: PropTypes.object,
  liveData: PropTypes.object,
  preview: PropTypes.bool,
  previewStartClosed: PropTypes.bool,
  previewChannel: PropTypes.oneOfType([PropTypes.bool, PropTypes.object, PropTypes.string]),
  previewGateCommand: PropTypes.object,
  isHostedInvitation: PropTypes.bool,
  showBack: PropTypes.bool,
  backTo: PropTypes.string,
  backLabel: PropTypes.string,
  useTemplateLink: PropTypes.string,
  showActions: PropTypes.bool,
  forceWebGLFallback: PropTypes.bool,
  children: PropTypes.node,
};
