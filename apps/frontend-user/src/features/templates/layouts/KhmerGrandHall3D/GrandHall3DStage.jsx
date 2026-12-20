import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { QRCode } from "react-qr-code";
import {
  Calendar,
  ChevronRight,
  FastForward,
  Gift,
  Heart,
  Image as ImageIcon,
  MessageSquareHeart,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import CoverBackground from "../../shared/Openings/CoverBackground";
import { formatNumerals } from "../../shared/eventDateTime";
import {
  TOUR_STOPS,
  TOUR_TOTAL_SECONDS,
  createKhmerGrandHallScene,
  detectWebGLSupport,
  evaluateTourPose,
} from "./hallGeometry";
import templateManifest from "./template.json";

function KhmerCornerOrnament({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 58V18C6 11.4 11.4 6 18 6H58"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M14 50V22C14 17.6 17.6 14 22 14H50"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="3 3"
        opacity="0.75"
      />
      <polygon
        points="16,16 24,12 20,20 12,24"
        fill="currentColor"
        opacity="0.9"
      />
    </svg>
  );
}

KhmerCornerOrnament.propTypes = {
  className: PropTypes.string,
};

function KhmerTopFinial() {
  return (
    <svg
      className="kgh-gate-finial"
      viewBox="0 0 180 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 17H66M114 17H172"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity="0.7"
      />
      <polygon
        points="90,3 106,17 90,31 74,17"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
      />
      <polygon points="90,9 98,17 90,25 82,17" fill="currentColor" />
      <circle cx="64" cy="17" r="2.6" fill="currentColor" />
      <circle cx="116" cy="17" r="2.6" fill="currentColor" />
    </svg>
  );
}

export default function GrandHall3DStage({
  model,
  english = false,
  reducedMotion = false,
  formattedDate = "",
  formattedTime = "",
  displayedWishes = [],
  musicPlaying = false,
  hasMusic = false,
  onToggleMusic,
  onStartMusic,
  onEnterFlatPages,
  onGatePhaseChange,
  forceWebGLFallback = false,
  replaySignal = 0,
}) {
  const t = useCallback((km, en) => (english ? en : km), [english]);
  const numerals = english ? "latin" : "khmer";

  const [webglReady, setWebglReady] = useState(() => {
    if (forceWebGLFallback || reducedMotion) return false;
    return detectWebGLSupport();
  });

  // phase: "gate" | "curtain" | "glide" | "tour" | "fading"
  const [phase, setPhase] = useState("gate");
  const [curtainsParted, setCurtainsParted] = useState(false);
  const [activeStationIdx, setActiveStationIdx] = useState(-1);
  const [stationVisible, setStationVisible] = useState(false);
  const [autoTourPaused, setAutoTourPaused] = useState(false);
  const [gallerySlideIdx, setGallerySlideIdx] = useState(0);
  const [wishSlideIdx, setWishSlideIdx] = useState(0);

  const stageWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneCtxRef = useRef(null);
  const isVisibleRef = useRef(true);
  const tabHiddenRef = useRef(false);
  const tourElapsedRef = useRef(0);
  const phaseRef = useRef("gate");
  const activeStationIdxRef = useRef(-1);
  const autoPausedRef = useRef(false);
  const manualTargetTimeRef = useRef(null);
  const completedRef = useRef(false);

  const canRun3D = webglReady && !reducedMotion && !forceWebGLFallback;

  useEffect(() => {
    phaseRef.current = phase;
    onGatePhaseChange?.(phase);
  }, [phase, onGatePhaseChange]);

  useEffect(() => {
    autoPausedRef.current = autoTourPaused;
  }, [autoTourPaused]);

  useEffect(() => {
    activeStationIdxRef.current = activeStationIdx;
  }, [activeStationIdx]);

  // Reset when replayed
  useEffect(() => {
    if (replaySignal === 0) return;
    completedRef.current = false;
    tourElapsedRef.current = 0;
    manualTargetTimeRef.current = null;
    setPhase("gate");
    setCurtainsParted(false);
    setActiveStationIdx(-1);
    setStationVisible(false);
    setAutoTourPaused(false);
  }, [replaySignal]);

  // Lock page scroll ONLY while cover gate is closed
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (phase === "gate") {
      const prevBody = document.body.style.overflow;
      const prevHtml = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevBody;
        document.documentElement.style.overflow = prevHtml;
      };
    }
    return undefined;
  }, [phase]);

  // Cycle gallery photos & wishes when those stations are visible
  useEffect(() => {
    if (phase !== "tour" || !stationVisible) return undefined;
    if (activeStationIdx === 2 && model.gallery.length > 1) {
      const id = window.setInterval(() => {
        setGallerySlideIdx((i) => (i + 1) % model.gallery.length);
      }, 1500);
      return () => window.clearInterval(id);
    }
    if (activeStationIdx === 3 && displayedWishes.length > 1) {
      const id = window.setInterval(() => {
        setWishSlideIdx((i) => (i + 1) % displayedWishes.length);
      }, 1900);
      return () => window.clearInterval(id);
    }
    return undefined;
  }, [phase, stationVisible, activeStationIdx, model.gallery.length, displayedWishes.length]);

  const finishTour = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onEnterFlatPages?.();
  }, [onEnterFlatPages]);

  const handleSkip = useCallback(() => {
    finishTour();
  }, [finishTour]);

  const handleOpenGate = useCallback(() => {
    if (phaseRef.current !== "gate") return;
    // Beat 0.0s: start music immediately inside user gesture
    onStartMusic?.();

    if (!canRun3D) {
      // Fallback: curtain fades straight to flat hero without 3D canvas
      setCurtainsParted(true);
      if (reducedMotion) {
        finishTour();
        return;
      }
      setPhase("fading");
      window.setTimeout(() => {
        finishTour();
      }, 520);
      return;
    }

    tourElapsedRef.current = 0;
    setPhase("curtain");
    // Beat 0.2s - 1.4s: curtains part smoothly
    window.setTimeout(() => {
      setCurtainsParted(true);
    }, 180);
  }, [canRun3D, reducedMotion, finishTour, onStartMusic]);

  const jumpToStation = useCallback((stationIndex) => {
    const clamped = Math.max(0, Math.min(TOUR_STOPS.length - 1, stationIndex));
    const stop = TOUR_STOPS[clamped];
    setCurtainsParted(true);
    setAutoTourPaused(true);
    setPhase("tour");
    // Jump smoothly into the arrival window of the chosen station
    tourElapsedRef.current = stop.startSec + 0.12;
    manualTargetTimeRef.current = stop.startSec + Math.min(1.4, (stop.endSec - stop.startSec) * 0.45);
    setActiveStationIdx(clamped);
    setStationVisible(true);
  }, []);

  const handleNextStation = useCallback(() => {
    if (activeStationIdx < 0) {
      jumpToStation(0);
      return;
    }
    if (activeStationIdx >= TOUR_STOPS.length - 1) {
      finishTour();
      return;
    }
    jumpToStation(activeStationIdx + 1);
  }, [activeStationIdx, jumpToStation, finishTour]);

  // Initialize Three.js 3D Hall when WebGL is available
  useEffect(() => {
    if (!canRun3D) return undefined;
    const canvas = canvasRef.current;
    const wrap = stageWrapRef.current;
    if (!canvas || !wrap) return undefined;

    let ctx = null;
    try {
      const computed = window.getComputedStyle(wrap);
      const palette = {
        primary: computed.getPropertyValue("--tpl-primary").trim() || undefined,
        secondary: computed.getPropertyValue("--tpl-secondary").trim() || undefined,
        background: computed.getPropertyValue("--tpl-bg").trim() || undefined,
      };
      ctx = createKhmerGrandHallScene(canvas, palette);
      sceneCtxRef.current = ctx;
    } catch {
      setWebglReady(false);
      return undefined;
    }

    const resize = () => {
      const width = Math.max(1, wrap.clientWidth);
      const height = Math.max(1, wrap.clientHeight);
      const smallPhone = window.innerWidth <= 480;
      ctx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallPhone ? 1.5 : 2));
      ctx.renderer.setSize(width, height, false);
      ctx.camera.aspect = width / height;
      ctx.camera.updateProjectionMatrix();
    };
    resize();

    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(wrap);
    window.addEventListener("resize", resize);

    const visibilityObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              isVisibleRef.current = Boolean(entry?.isIntersecting);
            },
            { threshold: 0.05 }
          )
        : null;
    visibilityObserver?.observe(wrap);

    const handleVisChange = () => {
      tabHiddenRef.current = Boolean(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisChange);

    let rafId = 0;
    let lastNow = performance.now();
    let lowFpsStreak = 0;
    let disableAmbientSway = ctx.lowEnd;

    const tick = (now) => {
      rafId = window.requestAnimationFrame(tick);
      if (tabHiddenRef.current || !isVisibleRef.current) {
        lastNow = now;
        return;
      }

      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.1, Math.max(0.001, rawDt));

      // Lightweight FPS health check: drop ambient sway on struggling devices
      if (rawDt > 0.065) {
        lowFpsStreak += 1;
        if (lowFpsStreak > 20) disableAmbientSway = true;
      } else {
        lowFpsStreak = Math.max(0, lowFpsStreak - 1);
      }

      const currentPhase = phaseRef.current;
      if (currentPhase !== "gate" && currentPhase !== "fading") {
        if (!autoPausedRef.current) {
          tourElapsedRef.current += dt;
        } else if (manualTargetTimeRef.current !== null && tourElapsedRef.current < manualTargetTimeRef.current) {
          tourElapsedRef.current = Math.min(manualTargetTimeRef.current, tourElapsedRef.current + dt * 1.35);
        }

        const elapsed = tourElapsedRef.current;
        const pose = evaluateTourPose(elapsed);

        ctx.camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
        ctx.camera.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);

        if (pose.phase !== currentPhase) {
          setPhase(pose.phase);
        }
        if (pose.stationIndex !== activeStationIdxRef.current) {
          activeStationIdxRef.current = pose.stationIndex;
          setActiveStationIdx(pose.stationIndex);
        }
        setStationVisible(pose.stationArrived);

        if (!autoPausedRef.current && elapsed >= TOUR_TOTAL_SECONDS) {
          finishTour();
          return;
        }
      }

      // Gentle ambient chandelier shimmer
      if (!disableAmbientSway && ctx.chandeliers?.length) {
        const sway = Math.sin(now * 0.0008) * 0.015;
        ctx.chandeliers.forEach((ch, idx) => {
          ch.rotation.y = sway * (idx % 2 === 0 ? 1 : -1);
        });
      }

      ctx.renderer.render(ctx.scene, ctx.camera);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisChange);
      ctx.dispose();
      sceneCtxRef.current = null;
    };
  }, [canRun3D, model.tokens.primary, model.tokens.secondary, model.tokens.background, finishTour]);

  const stationMeta = useMemo(
    () => [
      { id: "program", label: t("កម្មវិធី", "Program"), icon: Calendar },
      { id: "khqr", label: t("ចំណងដៃ KHQR", "KHQR Gift"), icon: Gift },
      { id: "gallery", label: t("រូបភាព", "Gallery"), icon: ImageIcon },
      { id: "wishes", label: t("ពាក្យជូនពរ", "Wishes"), icon: MessageSquareHeart },
      { id: "stage", label: t("ឆាកមង្គល", "Grand Stage"), icon: Sparkles },
    ],
    [t]
  );

  const activeSchedulePreview = model.flatScheduleItems.slice(0, 4);
  const activeGift = model.giftAccounts[0] || null;
  const activePhoto = model.gallery[gallerySlideIdx % Math.max(1, model.gallery.length)] || null;
  const activeWish = displayedWishes[wishSlideIdx % Math.max(1, displayedWishes.length)] || null;

  return (
    <section
      ref={stageWrapRef}
      className={`kgh-stage-shell${phase === "gate" ? " is-gate" : " is-tour"}${phase === "fading" ? " is-fading" : ""}`}
      data-testid="khmer-grand-hall-stage"
      data-stage-phase={phase}
      data-webgl-fallback={canRun3D ? "false" : "true"}
      aria-label={t("សាលមង្គលការ ៣ឌី", "Khmer Grand Hall 3D")}
    >
      {/* 3D WebGL Hall Canvas (skipped entirely when WebGL unavailable or reduced-motion) */}
      {canRun3D ? (
        <canvas
          ref={canvasRef}
          className="kgh-hall-canvas"
          data-testid="khmer-grand-hall-canvas"
          aria-hidden="true"
        />
      ) : (
        <div
          className="kgh-hall-fallback-bg"
          data-testid="khmer-grand-hall-fallback"
          aria-hidden="true"
        />
      )}

      {/* Always-visible Top Controls: Music Toggle + Skip Button */}
      <div className="kgh-stage-topbar">
        <div className="kgh-stage-topbar-left">
          {hasMusic && (
            <button
              type="button"
              className="kgh-control-pill"
              onClick={onToggleMusic}
              aria-pressed={musicPlaying}
              aria-label={musicPlaying ? t("បិទតន្ត្រី", "Mute music") : t("បើកតន្ត្រី", "Play music")}
              data-testid="khmer-grand-hall-music-btn"
            >
              {musicPlaying ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
              <span>{musicPlaying ? t("តន្ត្រី", "Music") : t("បិទសំឡេង", "Muted")}</span>
            </button>
          )}
        </div>
        <button
          type="button"
          className="kgh-control-pill kgh-control-pill--skip"
          onClick={handleSkip}
          data-testid="khmer-grand-hall-skip-btn"
        >
          <span>{t("រំលង", "Skip")}</span>
          <FastForward size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Theatre Curtains & Cover Gate */}
      <div
        className={`kgh-curtain-layer${curtainsParted ? " is-parted" : ""}${phase === "tour" ? " is-hidden" : ""}`}
        data-testid="khmer-grand-hall-curtains"
      >
        {/* Shared Universal CoverBackground strictly behind the velvet curtains */}
        <CoverBackground
          content={model.coverContent}
          templateDefault={templateManifest.cover}
          className="kgh-cover-bg"
          priority={true}
        />

        {/* Two Velvet Cloth Curtain Planes */}
        <div className="kgh-curtain-wing kgh-curtain-wing--left" aria-hidden="true">
          <div className="kgh-curtain-pleats" />
          <div className="kgh-curtain-gold-edge" />
        </div>
        <div className="kgh-curtain-wing kgh-curtain-wing--right" aria-hidden="true">
          <div className="kgh-curtain-pleats" />
          <div className="kgh-curtain-gold-edge" />
        </div>

        {/* Cover Gate Ceremonial Medallion — Couple Names + Date Readable on First Frame */}
        {phase === "gate" && (
          <div className="kgh-gate-card-wrap">
            <div className="kgh-gate-card" data-testid="khmer-grand-hall-gate">
              <KhmerCornerOrnament className="kgh-corner kgh-corner--tl" />
              <KhmerCornerOrnament className="kgh-corner kgh-corner--tr" />
              <KhmerCornerOrnament className="kgh-corner kgh-corner--bl" />
              <KhmerCornerOrnament className="kgh-corner kgh-corner--br" />

              <KhmerTopFinial />

              <p className="kgh-gate-kicker">{model.title}</p>
              <p className="kgh-gate-subtitle">{model.subtitle}</p>

              <h1 className="kgh-gate-names" data-testid="khmer-grand-hall-cover-names">
                <span className="kgh-gate-name-line">{model.groomName}</span>
                <span className="kgh-gate-amp" aria-hidden="true">
                  &amp;
                </span>
                <span className="kgh-gate-name-line">{model.brideName}</span>
              </h1>

              {formattedDate && (
                <p className="kgh-gate-date" data-testid="khmer-grand-hall-cover-date">
                  {formattedDate}
                  {formattedTime ? ` · ${formattedTime}` : ""}
                </p>
              )}

              {model.guestName && (
                <div className="kgh-gate-guest">
                  <span className="kgh-gate-guest-label">{t("សូមគោរពអញ្ជើញ", "Cordially Inviting")}</span>
                  <strong>{model.guestName}</strong>
                </div>
              )}

              <button
                type="button"
                className="kgh-open-btn"
                onClick={handleOpenGate}
                data-testid="khmer-grand-hall-open-btn"
              >
                <Sparkles size={17} aria-hidden="true" />
                <span>{t("បើកធៀប", "Open Invitation")}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Carpet Glide Caption */}
      {phase === "glide" && (
        <div className="kgh-glide-banner" role="status" aria-live="polite">
          <span>{t("សូមស្វាគមន៍មកកាន់សាលមង្គលការ", "Welcome to the Grand Wedding Hall")}</span>
        </div>
      )}

      {/* HTML Station Overlay Cards Synced to Camera Arrival (Never baked into 3D textures) */}
      {phase === "tour" && activeStationIdx >= 0 && (
        <div
          className={`kgh-station-overlay${stationVisible ? " is-visible" : ""}`}
          data-testid={`khmer-grand-hall-station-${stationMeta[activeStationIdx]?.id}`}
          role="region"
          aria-live="polite"
        >
          {/* Station 1: Program Easel */}
          {activeStationIdx === 0 && (
            <div className="kgh-station-card">
              <div className="kgh-station-badge">
                <Calendar size={15} aria-hidden="true" />
                <span>{t("ស្ថានីយទី ១ · កម្មវិធីមង្គលការ", "Station 1 · Wedding Program")}</span>
              </div>
              <h2 className="kgh-station-title">{t("របៀបវារៈពិធី", "Ceremony Schedule")}</h2>
              {activeSchedulePreview.length > 0 ? (
                <ul className="kgh-station-schedule-list">
                  {activeSchedulePreview.map((item) => (
                    <li key={item.id}>
                      <span className="kgh-station-time">
                        {formatNumerals(item.time || "", numerals)}
                      </span>
                      <span className="kgh-station-item-title">
                        {(english ? item.titleEn || item.title : item.titleKm || item.title) || ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="kgh-station-empty">
                  {formattedDate}
                  {formattedTime ? ` · ${formattedTime}` : ""}
                </p>
              )}
            </div>
          )}

          {/* Station 2: KHQR Gift Table */}
          {activeStationIdx === 1 && (
            <div className="kgh-station-card kgh-station-card--center">
              <div className="kgh-station-badge">
                <Gift size={15} aria-hidden="true" />
                <span>{t("ស្ថានីយទី ២ · តុចំណងដៃ KHQR", "Station 2 · KHQR Gift Table")}</span>
              </div>
              <h2 className="kgh-station-title">{t("ចំណងដៃអបអរសាទរ", "Wedding Gift · KHQR")}</h2>
              {activeGift ? (
                <div className="kgh-station-khqr">
                  <div className="kgh-station-qr-box">
                    {activeGift.qrImage ? (
                      <img src={activeGift.qrImage} alt={activeGift.bank || "KHQR"} />
                    ) : (
                      <QRCode
                        value={activeGift.qrValue || activeGift.number || activeGift.account || "KHQR"}
                        size={112}
                        fgColor="currentColor"
                        bgColor="transparent"
                      />
                    )}
                  </div>
                  <div className="kgh-station-khqr-meta">
                    <strong>{activeGift.bank}</strong>
                    <span>{activeGift.account}</span>
                    {activeGift.number && <code>{activeGift.number}</code>}
                  </div>
                </div>
              ) : (
                <p className="kgh-station-empty">
                  {t("វត្តមានរបស់លោកអ្នកគឺជាចំណងដៃដ៏មានតម្លៃបំផុត។", "Your presence is the greatest gift of all.")}
                </p>
              )}
            </div>
          )}

          {/* Station 3: Gallery Easel */}
          {activeStationIdx === 2 && (
            <div className="kgh-station-card kgh-station-card--center">
              <div className="kgh-station-badge">
                <ImageIcon size={15} aria-hidden="true" />
                <span>{t("ស្ថានីយទី ៣ · ផ្ទាំងរូបភាពគូស្នេហ៍", "Station 3 · Portrait Gallery")}</span>
              </div>
              {activePhoto ? (
                <figure className="kgh-station-polaroid">
                  <img src={activePhoto.thumbnail || activePhoto.src} alt={activePhoto.alt} />
                  {activePhoto.caption && <figcaption>{activePhoto.caption}</figcaption>}
                </figure>
              ) : (
                <p className="kgh-station-empty">
                  {model.groomName} &amp; {model.brideName}
                </p>
              )}
            </div>
          )}

          {/* Station 4: Wishes Monitor */}
          {activeStationIdx === 3 && (
            <div className="kgh-station-card">
              <div className="kgh-station-badge">
                <MessageSquareHeart size={15} aria-hidden="true" />
                <span>{t("ស្ថានីយទី ៤ · ផ្ទាំងពាក្យជូនពរ", "Station 4 · Guestbook Wishes")}</span>
              </div>
              <h2 className="kgh-station-title">{t("ពាក្យជូនពរពីភ្ញៀវកិត្តិយស", "Warmest Blessings")}</h2>
              {activeWish ? (
                <blockquote className="kgh-station-wish">
                  <p>“{activeWish.message}”</p>
                  <footer>— {activeWish.guestName}</footer>
                </blockquote>
              ) : (
                <p className="kgh-station-empty">
                  {t("សូមផ្ញើពាក្យជូនពរដល់គូស្វាមីភរិយាថ្មីក្នុងទំព័រធៀប។", "Leave your heartfelt blessing inside the invitation.")}
                </p>
              )}
            </div>
          )}

          {/* Station 5: Stage Backdrop Finale */}
          {activeStationIdx === 4 && (
            <div className="kgh-station-card kgh-station-card--stage">
              <div className="kgh-station-badge">
                <Heart size={15} aria-hidden="true" />
                <span>{t("ឆាកមង្គលអាពាហ៍ពិពាហ៍", "Grand Wedding Stage")}</span>
              </div>
              <h2 className="kgh-station-stage-names">
                <span>{model.groomName}</span>
                <span className="kgh-gate-amp" aria-hidden="true">&amp;</span>
                <span>{model.brideName}</span>
              </h2>
              <p className="kgh-station-stage-date">
                {formattedDate}
                {formattedTime ? ` · ${formattedTime}` : ""}
              </p>
              {model.venueName && <p className="kgh-station-stage-venue">{model.venueName}</p>}
              <button
                type="button"
                className="kgh-open-btn kgh-open-btn--compact"
                onClick={finishTour}
                data-testid="khmer-grand-hall-enter-btn"
              >
                <span>{t("ចូលទស្សនាធៀបពេញ", "Enter Full Invitation")}</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Always-visible Bottom Station Dots & Next Button during Tour */}
      {phase !== "gate" && phase !== "fading" && (
        <div className="kgh-tour-dock" data-testid="khmer-grand-hall-tour-dock">
          <div className="kgh-station-dots" role="tablist" aria-label={t("ស្ថានីយក្នុងសាល 3D", "3D Hall Stations")}>
            {stationMeta.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={activeStationIdx === idx}
                aria-label={st.label}
                title={st.label}
                className={`kgh-dot-btn${activeStationIdx === idx ? " is-active" : ""}`}
                onClick={() => jumpToStation(idx)}
                data-testid={`khmer-grand-hall-dot-${st.id}`}
              />
            ))}
          </div>
          <button
            type="button"
            className="kgh-next-btn"
            onClick={handleNextStation}
            data-testid="khmer-grand-hall-next-btn"
          >
            <span>
              {activeStationIdx >= TOUR_STOPS.length - 1
                ? t("ចូលធៀប", "Enter")
                : t("បន្ទាប់", "Next")}
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}

GrandHall3DStage.propTypes = {
  model: PropTypes.object.isRequired,
  english: PropTypes.bool,
  reducedMotion: PropTypes.bool,
  formattedDate: PropTypes.string,
  formattedTime: PropTypes.string,
  displayedWishes: PropTypes.array,
  musicPlaying: PropTypes.bool,
  hasMusic: PropTypes.bool,
  onToggleMusic: PropTypes.func,
  onStartMusic: PropTypes.func,
  onEnterFlatPages: PropTypes.func,
  onGatePhaseChange: PropTypes.func,
  forceWebGLFallback: PropTypes.bool,
  replaySignal: PropTypes.number,
};
