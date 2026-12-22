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
  MapPin,
  MessageSquareHeart,
  Phone,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { isTrustedPreviewMessage, postPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";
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
import { rsvpService } from "@/features/rsvp/api/rsvpApi";
import GrandHall3DStage from "./GrandHall3DStage";
import { detectWebGLSupport } from "./hallGeometry";
import { normalizeKhmerGrandHallContent } from "./khmerGrandHall3dModel";
import templateManifest from "./template.json";
import "./khmer-grand-hall-3d.css";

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
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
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

function SectionDivider() {
  return (
    <div className="kgh-divider" aria-hidden="true">
      <span className="kgh-divider-line" />
      <span className="kgh-divider-diamond" />
      <span className="kgh-divider-line" />
    </div>
  );
}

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
        id: `demo-wish-${Date.now()}`,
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
      <div className="kgh-rsvp-success" role="status" data-testid="kgh-rsvp-success">
        <div className="kgh-rsvp-success-icon">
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
          className="kgh-btn kgh-btn--outline"
          onClick={() => setSubmitted(false)}
        >
          {english ? "Edit Response" : "កែប្រែការឆ្លើយតប"}
        </button>
      </div>
    );
  }

  return (
    <form className="kgh-rsvp-form" onSubmit={handleSubmit} noValidate data-testid="kgh-demo-rsvp-form">
      <label className="kgh-field">
        <span>{english ? "Your Name" : "ឈ្មោះភ្ញៀវកិត្តិយស"}</span>
        <input
          type="text"
          value={form.guestName}
          onChange={(e) => setForm((p) => ({ ...p, guestName: e.target.value }))}
          placeholder={english ? "e.g. Mr. Sokha & Family" : "ឧ. លោក សុខា ព្រមទាំងគ្រួសារ"}
          required
        />
      </label>

      <fieldset className="kgh-attendance-group">
        <legend>{english ? "Will you attend?" : "ការបញ្ជាក់ការចូលរួម"}</legend>
        <div className="kgh-attendance-options">
          {[
            ["ATTENDING", "ចូលរួម", "Attending"],
            ["MAYBE", "មិនទាន់ប្រាកដ", "Not Sure"],
            ["NOT_ATTENDING", "មិនអាចចូលរួម", "Cannot Attend"],
          ].map(([value, kmText, enText]) => (
            <label
              key={value}
              className={`kgh-radio-pill${form.responseStatus === value ? " is-active" : ""}`}
            >
              <input
                type="radio"
                name="kghAttendance"
                value={value}
                checked={form.responseStatus === value}
                onChange={() => setForm((p) => ({ ...p, responseStatus: value }))}
              />
              <span>{english ? enText : kmText}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {form.responseStatus !== "NOT_ATTENDING" && (
        <label className="kgh-field">
          <span>{english ? "Number of Guests" : "ចំនួនភ្ញៀវចូលរួម"}</span>
          <input
            type="number"
            min="1"
            max="12"
            value={form.attendeeCount}
            onChange={(e) =>
              setForm((p) => ({ ...p, attendeeCount: Math.max(1, Math.min(12, Number(e.target.value) || 1)) }))
            }
          />
        </label>
      )}

      <label className="kgh-field">
        <span>{english ? "Wedding Wish" : "សារជូនពរដល់គូស្វាមីភរិយា"}</span>
        <textarea
          rows="3"
          value={form.message}
          onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
          placeholder={english ? "Write your warm wishes…" : "សរសេរពាក្យជូនពរដ៏ផ្អែមល្ហែម…"}
        />
      </label>

      {error && (
        <p className="kgh-form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="kgh-btn kgh-btn--primary">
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

export default function KhmerGrandHall3DLayout({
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
    const rawLang = String(liveData?.languageMode || content?.languageMode || tpl?.languageMode || "km").toLowerCase();
    return rawLang === "en" ? "en" : "km";
  }, [searchParams, liveData?.languageMode, content?.languageMode, tpl?.languageMode]);

  const [locale, setLocale] = useState(initialLang);
  useEffect(() => {
    setLocale(initialLang);
  }, [initialLang]);

  const en = locale === "en";
  const t = useCallback((kmText, enText) => (en ? enText : kmText), [en]);

  const mergedBase = useMemo(
    () => ({ ...tpl, ...content, ...(isHostedInvitation ? { hasHostContent: true } : {}) }),
    [tpl, content, isHostedInvitation]
  );

  const model = useMemo(
    () => normalizeKhmerGrandHallContent(mergedBase, liveData, locale),
    [mergedBase, liveData, locale]
  );

  const rootRef = useRef(null);
  const channel = useMemo(() => previewChannel ?? readEmbeddedPreviewChannel(), [previewChannel]);

  const startClosed = preview
    ? Boolean(previewStartClosed)
    : previewStartClosed === false && Boolean(channel)
      ? false
      : true;

  const [gateOpened, setGateOpened] = useState(!startClosed);
  const [hallSkipped, setHallSkipped] = useState(!startClosed);
  const [replaySignal, setReplaySignal] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [copiedAccount, setCopiedAccount] = useState("");
  const [copiedShare, setCopiedShare] = useState(false);
  const [liveWishes, setLiveWishes] = useState([]);
  const [demoWishes, setDemoWishes] = useState(() => model.wishes);
  const flatMainRef = useRef(null);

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

  // Preview gate commands from Studio / Builder
  useEffect(() => {
    if (!previewGateCommand) return;
    if (previewGateCommand.open) {
      setGateOpened(true);
      setHallSkipped(true);
    } else {
      setGateOpened(false);
      setHallSkipped(false);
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
        setHallSkipped(true);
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

  // Lightbox keyboard navigation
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

  const handleStartMusic = useCallback(() => {
    if (model.musicSource && !musicRef.current.playing) {
      void musicRef.current.play();
    }
  }, [model.musicSource]);

  const handleGateOpened = useCallback(() => {
    setGateOpened(true);
    if (channel) {
      postPreviewMessage({ type: "GATE_STATE_CHANGE", open: true }, channel);
    }
  }, [channel]);

  const handleSkipToFlatPages = useCallback(() => {
    setGateOpened(true);
    setHallSkipped(true);
    if (channel) {
      postPreviewMessage({ type: "GATE_STATE_CHANGE", open: true }, channel);
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }
  }, [channel, reducedMotion]);

  const handleScrollToFlatPages = useCallback(() => {
    setGateOpened(true);
    if (flatMainRef.current) {
      flatMainRef.current.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
  }, [reducedMotion]);

  const handleReplay3D = useCallback(() => {
    setGateOpened(false);
    setHallSkipped(false);
    setReplaySignal((s) => s + 1);
    if (channel) {
      postPreviewMessage({ type: "GATE_STATE_CHANGE", open: false }, channel);
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [channel]);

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
    if (account.qrImage) {
      const a = document.createElement("a");
      a.href = account.qrImage;
      a.download = `khmer-grand-hall-khqr-${account.currency || "qr"}.png`;
      a.click();
      return;
    }
    const svg =
      document.getElementById(`kgh-stage-qr-${account.id}`) ||
      document.getElementById(`kgh-qr-${account.id}`);
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `khmer-grand-hall-khqr-${account.currency || "qr"}.svg`;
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
      // User cancelled native share sheet
    }
  }, [model.groomName, model.brideName, model.title, model.subtitle]);

  const eventResolved = useMemo(() => resolveEvent(model), [model]);
  const numerals = en ? "latin" : "khmer";
  const formattedDate = eventResolved.validDate
    ? formatEventDate(eventResolved.date, en, numerals, { weekday: "long" })
    : en
      ? model.dateTextEn
      : model.dateText;
  const formattedTime = eventResolved.time ? formatEventTime(eventResolved.time, en, numerals) : "";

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

  // Dynamic CSS custom properties only when host customized colors/fonts
  const rootStyle = useMemo(() => {
    const s = {};
    if (model.tokens.primary) s["--tpl-primary"] = model.tokens.primary;
    if (model.tokens.secondary) s["--tpl-secondary"] = model.tokens.secondary;
    if (model.tokens.background) s["--tpl-bg"] = model.tokens.background;
    if (model.tokens.fontKhmer) {
      s["--kgh-font-heading"] = `"${model.tokens.fontKhmer}", "Moul", serif`;
    }
    if (model.tokens.fontLatin) {
      s["--kgh-font-latin"] = `"${model.tokens.fontLatin}", "Cinzel", Georgia, serif`;
    }
    return s;
  }, [model.tokens]);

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

  const renderSection = (key) => {
    switch (key) {
      case "hero":
        return (
          <section
            key="hero"
            className="kgh-section kgh-hero"
            data-section-key="hero"
            data-tx-section="hero"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-hero-card">
              <div className="kgh-hero-media">
                <CoverBackground
                  content={model.coverContent}
                  templateDefault={templateManifest.cover}
                  className="kgh-hero-cover-bg"
                  priority={false}
                />
                <div className="kgh-hero-media-scrim" aria-hidden="true" />
              </div>
              <div className="kgh-hero-body">
                <p className="kgh-eyebrow">{model.title}</p>
                <p className="kgh-sub-eyebrow">{model.subtitle}</p>
                <SectionDivider />
                <h1 className="kgh-hero-names" data-testid="kgh-hero-names">
                  <span>{model.groomName}</span>
                  <span className="kgh-hero-amp" aria-hidden="true">
                    &amp;
                  </span>
                  <span>{model.brideName}</span>
                </h1>
                {formattedDate && (
                  <p className="kgh-hero-date">
                    <Calendar size={16} aria-hidden="true" />
                    <span>
                      {formattedDate}
                      {formattedTime ? ` · ${formattedTime}` : ""}
                    </span>
                  </p>
                )}
                {model.venueName && (
                  <p className="kgh-hero-venue">
                    <MapPin size={15} aria-hidden="true" />
                    <span>{model.venueName}</span>
                  </p>
                )}
                {eventResolved.instant !== null && !eventResolved.allDay && (
                  <div className="kgh-hero-countdown">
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
            className="kgh-section kgh-invitation"
            data-section-key="invitation"
            data-tx-section="message"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card">
              {(model.familyGroupsV1?.length > 0 || model.coupleLayout) ? (
                <div className="kgh-family-shared" data-testid="kgh-parents-section">
                  <FamilyNames content={model} separateCouple={true} />
                </div>
              ) : (model.groomParents.length > 0 || model.brideParents.length > 0) ? (
                <div className="kgh-parents-grid" data-testid="kgh-parents-section">
                  {model.groomParents.length > 0 && (
                    <div className="kgh-parent-col">
                      <span className="kgh-parent-role">{t("មាតាបិតាកូនប្រុស", "Groom's Parents")}</span>
                      {model.groomParents.map((p, i) => (
                        <strong key={`gp-${i}`}>{p}</strong>
                      ))}
                    </div>
                  )}
                  {model.brideParents.length > 0 && (
                    <div className="kgh-parent-col">
                      <span className="kgh-parent-role">{t("មាតាបិតាកូនស្រី", "Bride's Parents")}</span>
                      {model.brideParents.map((p, i) => (
                        <strong key={`bp-${i}`}>{p}</strong>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              <SectionDivider />
              <h2 className="kgh-section-heading">{model.messageTitle}</h2>
              <p className="kgh-body-copy">{model.messageText}</p>

              <div className="kgh-date-highlight" data-testid="kgh-date-card">
                <div className="kgh-date-highlight-meta">
                  <strong>{formattedDate}</strong>
                  {formattedTime && (
                    <span className="kgh-date-time">
                      <Clock size={14} aria-hidden="true" />
                      {formattedTime}
                    </span>
                  )}
                  {eventResolved.validDate && <KhmerLunarDate date={eventResolved.date} english={en} />}
                </div>
                {eventResolved.validDate && (
                  <div className="kgh-calendar-cta">
                    <AddToCalendar content={model} english={en} />
                  </div>
                )}
              </div>
            </RevealBlock>
          </section>
        );

      case "countdown":
        return (
          <section
            key="countdown"
            className="kgh-section kgh-countdown"
            data-section-key="countdown"
            data-tx-section="countdown"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card kgh-paper-card--center">
              <p className="kgh-kicker">{t("កំណត់ថ្ងៃមង្គល", "Save The Date")}</p>
              <h2 className="kgh-section-heading">{t("រាប់ថយក្រោយដល់ថ្ងៃជ័យមង្គល", "Counting Down to Forever")}</h2>
              {eventResolved.instant !== null && !eventResolved.allDay && (
                <WeddingCountdown
                  instant={eventResolved.instant}
                  english={en}
                  numerals={numerals}
                  style="theme"
                />
              )}
              {eventResolved.validDate && (
                <div className="kgh-calendar-wrap">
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
            </RevealBlock>
          </section>
        );

      case "schedule":
        return (
          <section
            key="schedule"
            className="kgh-section kgh-schedule"
            data-section-key="schedule"
            data-tx-section="schedule"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card">
              <p className="kgh-kicker">{t("កម្មវិធីសិរីមង្គល", "Wedding Program")}</p>
              <h2 className="kgh-section-heading">{t("របៀបវារៈពិធីមង្គលការ", "Ceremony Schedule")}</h2>
              <SectionDivider />
              <ProgramTimeline
                content={model}
                english={en}
                days={model.scheduleDays}
                naturalTime={false}
              />
            </RevealBlock>
          </section>
        );

      case "story":
        return (
          <section
            key="story"
            className="kgh-section kgh-story"
            data-section-key="story"
            data-tx-section="story"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card">
              <p className="kgh-kicker">{t("រឿងរ៉ាវស្នេហា", "Our Love Story")}</p>
              <h2 className="kgh-section-heading">{t("ដំណើរស្នេហារបស់យើង", "Chapters Together")}</h2>
              <SectionDivider />
              <ol className="kgh-story-list">
                {model.storyChapters.map((chapter) => (
                  <li key={chapter.id} className="kgh-story-item">
                    {chapter.year && <span className="kgh-story-year">{chapter.year}</span>}
                    <div className="kgh-story-body">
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
            className="kgh-section kgh-gallery"
            data-section-key="gallery"
            data-tx-section="gallery"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card">
              <p className="kgh-kicker">{t("អនុស្សាវរីយ៍រូបភាព", "Portrait Album")}</p>
              <h2 className="kgh-section-heading">{t("វិចិត្រសាលរូបថត", "Polaroid Gallery")}</h2>
              <SectionDivider />
              <div className="kgh-polaroid-grid">
                {model.gallery.map((photo, idx) => (
                  <button
                    key={`${photo.src}-${idx}`}
                    type="button"
                    className={`kgh-polaroid-card kgh-polaroid-card--tilt-${idx % 3}`}
                    onClick={() => setLightboxIdx(idx)}
                    aria-label={photo.alt || t(`បើករូបភាព ${idx + 1}`, `Open photo ${idx + 1}`)}
                  >
                    <span className="kgh-polaroid-frame">
                      <img
                        src={photo.thumbnail || photo.src}
                        alt={photo.alt}
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                    {photo.caption && <span className="kgh-polaroid-caption">{photo.caption}</span>}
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
            className="kgh-section kgh-venue"
            data-section-key="map"
            data-tx-section="venue"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card kgh-paper-card--center">
              <p className="kgh-kicker">{t("ទីតាំងប្រារព្ធពិធី", "Wedding Venue")}</p>
              <h2 className="kgh-section-heading">{model.venueName || t("ទីតាំងពិធីមង្គលការ", "Ceremony Location")}</h2>
              {model.venueAddress && <p className="kgh-venue-address">{model.venueAddress}</p>}
              {model.illustratedMap?.enabled && (
                <div className="kgh-illustrated-map-wrap">
                  <IllustratedMap content={model} />
                </div>
              )}
              {model.sketchMapImage && (
                <figure className="kgh-sketch-map">
                  <img src={model.sketchMapImage} alt={model.venueName || "Venue map"} loading="lazy" />
                </figure>
              )}
              {model.directionsUrl && (
                <a
                  href={model.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kgh-btn kgh-btn--primary"
                  data-testid="kgh-map-link"
                >
                  <MapPin size={16} aria-hidden="true" />
                  <span>{t("បើកផែនទី Google Maps", "Open in Google Maps")}</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </RevealBlock>
          </section>
        );

      case "rsvp":
        return (
          <section
            key="rsvp"
            className="kgh-section kgh-rsvp"
            data-section-key="rsvp"
            data-tx-section="rsvp"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card">
              <p className="kgh-kicker">{t("ការឆ្លើយតបចូលរួម", "RSVP")}</p>
              <h2 className="kgh-section-heading">{t("សូមមេត្តាបញ្ជាក់ការចូលរួម", "Confirm Your Attendance")}</h2>
              <SectionDivider />
              {hostedRsvpSlot || (
                <DemoRsvpForm
                  english={en}
                  onAddDemoWish={(wish) => setDemoWishes((prev) => [wish, ...prev])}
                />
              )}
            </RevealBlock>
          </section>
        );

      case "gift":
        return (
          <section
            key="gift"
            className="kgh-section kgh-gift"
            data-section-key="gift"
            data-tx-section="gift"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card kgh-paper-card--center">
              <p className="kgh-kicker">
                <Gift size={15} aria-hidden="true" />
                <span>{t("ចំណងដៃអបអរសាទរ", "Wedding Gift")}</span>
              </p>
              <h2 className="kgh-section-heading">{t("ចំណងដៃតាមរយៈ KHQR", "Gift Money · KHQR")}</h2>
              <p className="kgh-muted-copy">
                {t(
                  "វត្តមានរបស់លោកអ្នកគឺជាកិត្តិយសដ៏ធំធេង។ លោកអ្នកក៏អាចចងដៃតាមរយៈ KHQR ខាងក្រោមផងដែរ។",
                  "Your presence is our greatest blessing. For guests wishing to send a gift digitally, KHQR details are provided below."
                )}
              </p>
              <div className="kgh-khqr-grid">
                {model.giftAccounts.map((acc) => (
                  <article key={acc.id} className="kgh-khqr-card" data-testid={`kgh-khqr-${acc.id}`}>
                    <div className="kgh-khqr-header">
                      <strong>{acc.bank}</strong>
                      {acc.currency && <span className="kgh-currency-chip">{acc.currency}</span>}
                    </div>
                    <div className="kgh-khqr-code-box">
                      {acc.qrImage ? (
                        <img src={acc.qrImage} alt={`${acc.bank} QR`} />
                      ) : (
                        <QRCode
                          id={`kgh-qr-${acc.id}`}
                          value={acc.qrValue || acc.number || acc.account || "KHQR"}
                          size={156}
                          fgColor="currentColor"
                          bgColor="transparent"
                        />
                      )}
                    </div>
                    <p className="kgh-khqr-account">{acc.account}</p>
                    {acc.number && <p className="kgh-khqr-number">{acc.number}</p>}
                    <div className="kgh-khqr-actions">
                      <button
                        type="button"
                        className="kgh-btn kgh-btn--primary kgh-btn--sm"
                        onClick={() => handleSaveQr(acc)}
                        data-testid={`kgh-save-qr-${acc.id}`}
                      >
                        <Download size={14} aria-hidden="true" />
                        <span>{t("រក្សាទុក QR", "Save QR")}</span>
                      </button>
                      {acc.number && (
                        <button
                          type="button"
                          className="kgh-btn kgh-btn--outline kgh-btn--sm"
                          onClick={() => handleCopyAccount(acc)}
                        >
                          {copiedAccount === acc.id ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                          <span>{copiedAccount === acc.id ? t("បានចម្លង", "Copied") : t("ចម្លងលេខ", "Copy")}</span>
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
            className="kgh-section kgh-wishes"
            data-section-key="wishes"
            data-tx-section="wishes"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-paper-card">
              <p className="kgh-kicker">
                <MessageSquareHeart size={15} aria-hidden="true" />
                <span>{t("សៀវភៅពាក្យជូនពរ", "Guestbook")}</span>
              </p>
              <h2 className="kgh-section-heading">{t("ពាក្យជូនពរពីភ្ញៀវកិត្តិយស", "Wishes & Blessings")}</h2>
              <SectionDivider />
              <ul className="kgh-wishes-list">
                {displayedWishes.map((w) => (
                  <li key={w.id || w.guestName} className="kgh-wish-card">
                    <p className="kgh-wish-text">“{w.message}”</p>
                    <footer className="kgh-wish-author">— {w.guestName}</footer>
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
            className="kgh-section kgh-closing"
            data-section-key="closing"
            data-tx-section="closing"
          >
            <RevealBlock reducedMotion={reducedMotion} className="kgh-closing-card">
              <Heart className="kgh-closing-heart" size={24} aria-hidden="true" />
              <h2 className="kgh-section-heading">{model.thankYouTitle}</h2>
              <p className="kgh-body-copy">{model.thankYouText}</p>

              <p className="kgh-closing-couple">
                {model.groomName} &amp; {model.brideName}
              </p>

              <div className="kgh-closing-actions">
                <button
                  type="button"
                  className="kgh-btn kgh-btn--primary"
                  onClick={handleShare}
                  data-testid="kgh-share-btn"
                >
                  {copiedShare ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                  <span>
                    {copiedShare
                      ? t("បានចម្លងតំណភ្ជាប់", "Link Copied")
                      : t("ចែករំលែកធៀប", "Share Invitation")}
                  </span>
                </button>

                {model.contact.phone && (
                  <a
                    href={`tel:${model.contact.phone.replace(/\s+/g, "")}`}
                    className="kgh-btn kgh-btn--outline"
                    data-testid="kgh-host-phone"
                  >
                    <Phone size={15} aria-hidden="true" />
                    <span>{model.contact.phone}</span>
                  </a>
                )}

                {hasWebGL && (
                  <button
                    type="button"
                    className="kgh-btn kgh-btn--outline"
                    onClick={handleReplay3D}
                    data-testid="khmer-grand-hall-replay-btn"
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t("ទស្សនាសាល 3D ឡើងវិញ", "Replay 3D Hall")}</span>
                  </button>
                )}
              </div>

              {!preview && showActions && useTemplateLink && (
                <div className="kgh-use-template-wrap">
                  <Link to={useTemplateLink} className="kgh-btn kgh-btn--gold">
                    <Sparkles size={15} aria-hidden="true" />
                    <span>{t("ប្រើគំរូធៀបនេះ", "Use This Template")}</span>
                  </Link>
                </div>
              )}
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
        className={`tpl-khmer-grand-hall-3d${preview ? " is-preview" : ""}`}
        data-template-renderer="khmer-grand-hall-3d"
        data-tour-finished={gateOpened ? "true" : "false"}
        lang={en ? "en" : "km"}
        style={rootStyle}
      >
        {model.musicSource && (
          <audio ref={musicAudioRef} src={model.musicSource} loop preload="none" />
        )}

        {/* Phase 1: Cover Gate & Scroll-Driven 3D Hall (Zero Auto-Play) */}
        {!hallSkipped && (
          <GrandHall3DStage
            model={model}
            english={en}
            reducedMotion={reducedMotion}
            formattedDate={formattedDate}
            formattedTime={formattedTime}
            displayedWishes={displayedWishes}
            musicPlaying={music.playing}
            hasMusic={music.hasMusic}
            onToggleMusic={music.toggle}
            onStartMusic={handleStartMusic}
            onGateOpened={handleGateOpened}
            onSkipToFlatPages={handleSkipToFlatPages}
            onScrollToFlatPages={handleScrollToFlatPages}
            onSelectGalleryImage={(idx) => setLightboxIdx(idx)}
            onSaveQr={handleSaveQr}
            webglSupported={hasWebGL}
            forceWebGLFallback={forceWebGLFallback}
            replaySignal={replaySignal}
          />
        )}

        {/* Phase 2: Flat Editorial Invitation Pages (immediately below 3D hall once opened) */}
        {gateOpened && (
          <div className="kgh-flat-surface">
            <header className="kgh-flat-topbar">
              <div className="kgh-flat-topbar-left">
                {showBack && !preview && (
                  <Link to={backTo} className="kgh-flat-pill">
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>{backLabel || t("ត្រឡប់ក្រោយ", "Back")}</span>
                  </Link>
                )}
              </div>
              <div className="kgh-flat-topbar-right">
                <button
                  type="button"
                  className="kgh-flat-pill"
                  onClick={() => handleLanguageChange(en ? "km" : "en")}
                  aria-label={en ? "Switch to Khmer" : "Switch to English"}
                  data-testid="kgh-lang-toggle"
                >
                  <Globe2 size={15} aria-hidden="true" />
                  <span>{en ? "ខ្មែរ" : "EN"}</span>
                </button>
                {music.hasMusic && (
                  <button
                    type="button"
                    className="kgh-flat-pill"
                    onClick={music.toggle}
                    aria-pressed={music.playing}
                    aria-label={music.playing ? t("បិទតន្ត្រី", "Mute music") : t("បើកតន្ត្រី", "Play music")}
                  >
                    {music.playing ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
                  </button>
                )}
              </div>
            </header>

            <div className="kgh-heritage-folio">
              <main ref={flatMainRef} className="kgh-flat-main" data-testid="khmer-grand-hall-flat-pages">
                {visibleSections.map((key) => renderSection(key))}
              </main>
            </div>
          </div>
        )}

        {/* Polaroid Lightbox Dialog */}
        {lightboxIdx !== null && model.gallery[lightboxIdx] && (
          <div
            className="kgh-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={t("ពង្រីករូបភាព", "Photo viewer")}
            onClick={() => setLightboxIdx(null)}
          >
            <div className="kgh-lightbox-inner" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="kgh-lightbox-close"
                onClick={() => setLightboxIdx(null)}
                aria-label={t("បិទ", "Close")}
              >
                <X size={20} aria-hidden="true" />
              </button>

              {model.gallery.length > 1 && (
                <button
                  type="button"
                  className="kgh-lightbox-nav kgh-lightbox-nav--prev"
                  onClick={() => setLightboxIdx((i) => (i - 1 + model.gallery.length) % model.gallery.length)}
                  aria-label={t("រូបភាពមុន", "Previous photo")}
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>
              )}

              <img
                src={model.gallery[lightboxIdx].src}
                alt={model.gallery[lightboxIdx].alt}
                className="kgh-lightbox-img"
              />

              {model.gallery[lightboxIdx].caption && (
                <p className="kgh-lightbox-caption">{model.gallery[lightboxIdx].caption}</p>
              )}

              {model.gallery.length > 1 && (
                <button
                  type="button"
                  className="kgh-lightbox-nav kgh-lightbox-nav--next"
                  onClick={() => setLightboxIdx((i) => (i + 1) % model.gallery.length)}
                  aria-label={t("រូបភាពបន្ទាប់", "Next photo")}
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

KhmerGrandHall3DLayout.propTypes = {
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
