import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import * as THREE from "three";
import { QRCode } from "react-qr-code";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  FastForward,
  Gift,
  Heart,
  Image as ImageIcon,
  MessageSquareHeart,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import CoverBackground from "../../shared/Openings/CoverBackground";
import { formatNumerals } from "../../shared/eventDateTime";
import {
  SUNRISE_STATIONS,
  createAngkorSunriseScene,
  detectWebGLSupport,
  evaluateSunrisePose,
  getSunriseCameraFov,
} from "./sunriseGeometry";
import templateManifest from "./template.json";

const FALLBACK_TEMPLE_SILHOUETTE_SRC = "/templates/angkor-sunrise-3d/temple-silhouette.svg";

function AngkorLotusCrest({ className = "asr-gate-crest" }) {
  return (
    <svg className={className} viewBox="0 0 180 38" fill="none" aria-hidden="true">
      <path d="M12 22H62M118 22H168" stroke="currentColor" strokeWidth="1.4" opacity="0.65" />
      <path
        d="M90 4C94 12 96 19 90 27C84 19 86 12 90 4Z"
        fill="currentColor"
        opacity="0.92"
      />
      <path
        d="M90 27C81 24 75 18 72 11C79 13 85 19 90 27Z"
        fill="currentColor"
        opacity="0.72"
      />
      <path
        d="M90 27C99 24 105 18 108 11C101 13 95 19 90 27Z"
        fill="currentColor"
        opacity="0.72"
      />
      <circle cx="60" cy="22" r="2.4" fill="currentColor" />
      <circle cx="120" cy="22" r="2.4" fill="currentColor" />
    </svg>
  );
}

AngkorLotusCrest.propTypes = {
  className: PropTypes.string,
};

function AngkorCornerFiligree({ className }) {
  return (
    <svg className={className} viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <path
        d="M6 50V18C6 11.4 11.4 6 18 6H50"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M14 42V22C14 17.6 17.6 14 22 14H42"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeDasharray="3 3"
        opacity="0.72"
      />
      <polygon points="15,15 22,11 18,18 11,22" fill="currentColor" opacity="0.88" />
    </svg>
  );
}

AngkorCornerFiligree.propTypes = {
  className: PropTypes.string,
};

export default function AngkorSunrise3DStage({
  model,
  english = false,
  isOpen = false,
  onOpen,
  onSkip,
  musicPlaying = false,
  hasMusic = false,
  onToggleMusic,
  reducedMotion = false,
  webglSupported,
  coverContent,
  onSelectGalleryImage,
  onSaveQr,
  onJumpToFlat,
  formattedDate = "",
  formattedTime = "",
  displayedWishes,
  replaySignal = 0,
}) {
  const t = useCallback((km, en) => (english ? en : km), [english]);
  const numerals = english ? "latin" : "khmer";

  const [detectedWebGL, setDetectedWebGL] = useState(() => {
    if (webglSupported === false || reducedMotion) return false;
    if (webglSupported === true) return true;
    return detectWebGLSupport();
  });

  useEffect(() => {
    if (webglSupported === false || reducedMotion) {
      setDetectedWebGL(false);
    } else if (webglSupported === true) {
      setDetectedWebGL(true);
    }
  }, [webglSupported, reducedMotion]);

  const canRun3D = detectedWebGL && webglSupported !== false && !reducedMotion;

  const [activeStationIdx, setActiveStationIdx] = useState(-1);
  const [stationVisible, setStationVisible] = useState(false);
  const [gallerySlideIdx, setGallerySlideIdx] = useState(0);
  const [wishSlideIdx, setWishSlideIdx] = useState(0);
  const [templeSource, setTempleSource] = useState(() => (canRun3D ? "loading" : "procedural"));
  const [modelLoadProgress, setModelLoadProgress] = useState(0);

  const trackRef = useRef(null);
  const stageWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneCtxRef = useRef(null);
  const isVisibleRef = useRef(true);
  const tabHiddenRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  const aspectRef = useRef(16 / 9);
  const activeStationIdxRef = useRef(-1);
  const stationVisibleRef = useRef(false);
  const targetProgressRef = useRef(0);
  const smoothedProgressRef = useRef(0);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  // Reset journey progress when replayed or gate closes
  useEffect(() => {
    if (!isOpen || replaySignal > 0) {
      if (!isOpen) {
        targetProgressRef.current = 0;
        smoothedProgressRef.current = 0;
        activeStationIdxRef.current = -1;
        stationVisibleRef.current = false;
        setActiveStationIdx(-1);
        setStationVisible(false);
      }
    }
  }, [isOpen, replaySignal]);

  // Lock page scroll ONLY while cover gate is closed
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (!isOpen) {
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
  }, [isOpen]);

  // Read manual guest scroll progress from the 460svh sticky track — ZERO auto-play!
  const syncProgressFromScroll = useCallback(() => {
    if (!isOpenRef.current) return;
    const track = trackRef.current;
    if (!track || typeof window === "undefined") return;
    const rect = track.getBoundingClientRect();
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const scrolled = Math.max(0, Math.min(scrollable, -rect.top));
    targetProgressRef.current = scrolled / scrollable;
  }, []);

  useEffect(() => {
    if (!isOpen || !canRun3D) return undefined;
    syncProgressFromScroll();
    window.addEventListener("scroll", syncProgressFromScroll, { passive: true });
    window.addEventListener("resize", syncProgressFromScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncProgressFromScroll);
      window.removeEventListener("resize", syncProgressFromScroll);
    };
  }, [isOpen, canRun3D, syncProgressFromScroll]);

  const handleOpenGate = useCallback(() => {
    if (isOpenRef.current) return;
    targetProgressRef.current = 0;
    smoothedProgressRef.current = 0;
    onOpen?.();
  }, [onOpen]);

  const handleSkip = useCallback(() => {
    onSkip?.();
  }, [onSkip]);

  // Clicking any of the 5 station dots scrolls manually to that station
  const scrollToStation = useCallback(
    (stationIndex) => {
      const clamped = Math.max(0, Math.min(SUNRISE_STATIONS.length - 1, stationIndex));
      const p = SUNRISE_STATIONS[clamped].centerT;
      targetProgressRef.current = p;
      activeStationIdxRef.current = clamped;
      stationVisibleRef.current = true;
      setActiveStationIdx(clamped);
      setStationVisible(true);

      const track = trackRef.current;
      if (track && typeof window !== "undefined") {
        const trackTop = track.getBoundingClientRect().top + window.scrollY;
        const scrollable = Math.max(0, track.offsetHeight - window.innerHeight);
        window.scrollTo({
          top: Math.round(trackTop + scrollable * p),
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
    },
    [reducedMotion]
  );

  const handleNextStation = useCallback(() => {
    if (activeStationIdx < 0) {
      scrollToStation(0);
      return;
    }
    if (activeStationIdx >= SUNRISE_STATIONS.length - 1) {
      onJumpToFlat?.();
      return;
    }
    scrollToStation(activeStationIdx + 1);
  }, [activeStationIdx, scrollToStation, onJumpToFlat]);

  const galleryUrlsKey = useMemo(
    () =>
      (model?.gallery || [])
        .slice(0, 3)
        .map((g) => g.thumbnail || g.src || "")
        .join("|"),
    [model?.gallery]
  );

  // Initialize Three.js Angkor Sunrise world with CC0 GLB temple when WebGL is available
  useEffect(() => {
    if (!canRun3D) {
      setTempleSource("procedural");
      setModelLoadProgress(100);
      return undefined;
    }
    const canvas = canvasRef.current;
    const wrap = stageWrapRef.current;
    if (!canvas || !wrap) return undefined;

    let isEffectActive = true;
    setTempleSource("loading");
    setModelLoadProgress(0);

    let ctx = null;
    try {
      const computed = window.getComputedStyle(wrap);
      const palette = {
        primary: computed.getPropertyValue("--tpl-primary").trim() || undefined,
        secondary: computed.getPropertyValue("--tpl-secondary").trim() || undefined,
        background: computed.getPropertyValue("--tpl-bg").trim() || undefined,
        accent: computed.getPropertyValue("--tpl-accent").trim() || undefined,
      };
      const urls = galleryUrlsKey ? galleryUrlsKey.split("|").filter(Boolean) : [];
      ctx = createAngkorSunriseScene(canvas, palette, urls, {
        onLoadProgress: (pct) => {
          if (!isEffectActive) return;
          const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
          setModelLoadProgress(clamped);
        },
        onModelReady: ({ source } = {}) => {
          if (!isEffectActive) return;
          setModelLoadProgress(100);
          setTempleSource(source === "glb" ? "glb" : "procedural");
        },
      });
      sceneCtxRef.current = ctx;
    } catch {
      setTempleSource("procedural");
      setDetectedWebGL(false);
      return undefined;
    }

    const resize = () => {
      const width = Math.max(1, wrap.clientWidth);
      const height = Math.max(1, wrap.clientHeight);
      const aspect = width / height;
      aspectRef.current = aspect;
      const smallPhone = window.innerWidth <= 480;
      ctx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallPhone ? 1.5 : 2));
      ctx.renderer.setSize(width, height, false);
      ctx.camera.aspect = aspect;
      ctx.camera.fov = getSunriseCameraFov(aspect);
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
            { threshold: 0.02 }
          )
        : null;
    visibilityObserver?.observe(wrap);

    const handleVisChange = () => {
      tabHiddenRef.current = Boolean(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisChange);

    let rafId = 0;
    let lastNow = performance.now();
    const startNow = lastNow;
    let lowFpsStreak = 0;
    let allowAmbientMotion = !ctx.lowEnd;

    const initialPose = evaluateSunrisePose(0, {
      isGate: !isOpenRef.current,
      aspect: aspectRef.current,
    });
    const smoothPos = new THREE.Vector3(...initialPose.pos);
    const smoothLook = new THREE.Vector3(...initialPose.lookAt);
    const targetPosVec = new THREE.Vector3(...initialPose.pos);
    const targetLookVec = new THREE.Vector3(...initialPose.lookAt);

    const tick = (now) => {
      rafId = window.requestAnimationFrame(tick);
      if (tabHiddenRef.current || !isVisibleRef.current) {
        lastNow = now;
        return;
      }

      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      const elapsedSec = (now - startNow) / 1000;

      if (rawDt > 0.065) {
        lowFpsStreak += 1;
        if (lowFpsStreak > 20) allowAmbientMotion = false;
      } else {
        lowFpsStreak = Math.max(0, lowFpsStreak - 1);
      }

      // Framerate-independent exponential damping driven strictly by manual scroll progress
      const targetP = isOpenRef.current ? targetProgressRef.current : 0;
      const progressAlpha = 1 - Math.exp(-7.5 * dt);
      const diff = targetP - smoothedProgressRef.current;
      smoothedProgressRef.current =
        Math.abs(diff) < 0.00025 ? targetP : smoothedProgressRef.current + diff * progressAlpha;

      const pose = evaluateSunrisePose(smoothedProgressRef.current, {
        isGate: !isOpenRef.current,
        aspect: aspectRef.current,
      });

      const camAlpha = 1 - Math.exp(-10.5 * dt);
      targetPosVec.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      targetLookVec.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
      smoothPos.lerp(targetPosVec, camAlpha);
      smoothLook.lerp(targetLookVec, camAlpha);

      ctx.camera.position.copy(smoothPos);
      ctx.camera.lookAt(smoothLook);

      if (isOpenRef.current) {
        if (pose.stationIndex !== activeStationIdxRef.current) {
          activeStationIdxRef.current = pose.stationIndex;
          setActiveStationIdx(pose.stationIndex);
        }
        if (pose.stationArrived !== stationVisibleRef.current) {
          stationVisibleRef.current = pose.stationArrived;
          setStationVisible(pose.stationArrived);
        }
      }

      ctx.updateAmbient(elapsedSec, smoothedProgressRef.current, allowAmbientMotion);
      ctx.renderer.render(ctx.scene, ctx.camera);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      isEffectActive = false;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisChange);
      ctx.dispose();
      sceneCtxRef.current = null;
    };
  }, [
    canRun3D,
    galleryUrlsKey,
    model?.tokens?.primary,
    model?.tokens?.secondary,
    model?.tokens?.background,
  ]);

  const stationMeta = useMemo(
    () => [
      { id: "program", label: t("ខ្លោងទ្វារ · កម្មវិធី", "Gopura · Program"), icon: Calendar },
      { id: "khqr", label: t("សាលាឆ្វេង · KHQR", "Left Pavilion · KHQR"), icon: Gift },
      { id: "gallery", label: t("ជញ្ជាំងរូបភាព", "Gallery Wall"), icon: ImageIcon },
      { id: "wishes", label: t("សាលាស្តាំ · ពាក្យជូនពរ", "Right Pavilion · Wishes"), icon: MessageSquareHeart },
      { id: "towers", label: t("កំពូលប្រាំអង្គរ", "Five Angkor Towers"), icon: Sun },
    ],
    [t]
  );

  const resolvedDate =
    formattedDate || (english ? model?.dateTextEn || model?.dateText : model?.dateText) || "";
  const resolvedTime = formattedTime || model?.eventTime || "";
  const resolvedCoverContent = coverContent || model?.coverContent || {};
  const wishesList = Array.isArray(displayedWishes) ? displayedWishes : model?.wishes || [];

  const activeSchedulePreview = (model?.flatScheduleItems || []).slice(0, 4);
  const activeGift = (model?.giftAccounts || [])[0] || null;
  const galleryItems = model?.gallery || [];
  const activePhoto = galleryItems[gallerySlideIdx % Math.max(1, galleryItems.length)] || null;
  const activeWish = wishesList[wishSlideIdx % Math.max(1, wishesList.length)] || null;

  const isScrollTrackActive = isOpen && canRun3D;
  const stagePhase = !isOpen
    ? "gate"
    : !canRun3D
      ? "fallback-hero"
      : activeStationIdx >= 0
        ? "station"
        : "causeway";

  return (
    <div
      ref={trackRef}
      className={`asr-scroll-track${isScrollTrackActive ? " is-scrollable" : ""}${!canRun3D ? " is-fallback" : ""}`}
      data-testid="angkor-sunrise-track"
      data-autoplay="false"
    >
      <section
        ref={stageWrapRef}
        className={`asr-stage-shell${!isOpen ? " is-gate" : " is-open"}${!canRun3D ? " is-fallback" : ""}`}
        data-testid="angkor-sunrise-stage"
        data-stage-phase={stagePhase}
        data-webgl-fallback={canRun3D ? "false" : "true"}
        data-temple-source={canRun3D ? templeSource : "procedural"}
        aria-label={t("អង្គរពេលព្រឹក ៣ឌី", "Angkor Sunrise 3D")}
      >
        {/* 3D WebGL Sunrise Canvas (strictly omitted when WebGL unavailable or reduced-motion) */}
        {canRun3D ? (
          <canvas
            ref={canvasRef}
            className="asr-canvas"
            data-testid="angkor-sunrise-canvas"
            aria-hidden="true"
          />
        ) : (
          <div className="asr-fallback-backdrop" data-testid="angkor-sunrise-fallback">
            <img
              src={FALLBACK_TEMPLE_SILHOUETTE_SRC}
              alt=""
              className="asr-fallback-silhouette"
              data-testid="angkor-sunrise-fallback-silhouette"
              aria-hidden="true"
            />
          </div>
        )}

        {/* Always-Visible Top Controls: Music Toggle & Skip to Flat Invitation */}
        <div className="asr-stage-topbar">
          <div className="asr-stage-topbar-left">
            {hasMusic && (
              <button
                type="button"
                className="asr-control-pill"
                onClick={onToggleMusic}
                aria-pressed={musicPlaying}
                aria-label={musicPlaying ? t("បិទតន្ត្រី", "Mute music") : t("បើកតន្ត្រី", "Play music")}
                data-testid="angkor-sunrise-music-btn"
              >
                {musicPlaying ? (
                  <Volume2 size={16} aria-hidden="true" />
                ) : (
                  <VolumeX size={16} aria-hidden="true" />
                )}
                <span>{musicPlaying ? t("តន្ត្រី", "Music") : t("បិទសំឡេង", "Muted")}</span>
              </button>
            )}
          </div>
          <button
            type="button"
            className="asr-control-pill asr-control-pill--skip"
            onClick={handleSkip}
            data-testid="angkor-sunrise-skip-btn"
          >
            <span>{t("រំលង", "Skip")}</span>
            <FastForward size={15} aria-hidden="true" />
          </button>
        </div>

        {/* Cover Gate Overlay (Dawn scene visible around framed CoverBackground card) */}
        {!isOpen && (
          <div className="asr-gate-overlay" data-testid="angkor-sunrise-gate-overlay">
            <div className="asr-gate-card" data-testid="angkor-sunrise-gate">
              <AngkorCornerFiligree className="asr-corner asr-corner--tl" />
              <AngkorCornerFiligree className="asr-corner asr-corner--tr" />
              <AngkorCornerFiligree className="asr-corner asr-corner--bl" />
              <AngkorCornerFiligree className="asr-corner asr-corner--br" />

              {/* Framed shared <CoverBackground> card */}
              <div className="asr-gate-photo-frame">
                <CoverBackground
                  content={resolvedCoverContent}
                  templateDefault={templateManifest.cover}
                  className="asr-cover-bg"
                  priority={true}
                />
                <div className="asr-gate-photo-scrim" aria-hidden="true" />
              </div>

              <div className="asr-gate-body">
                <AngkorLotusCrest />

                <p className="asr-gate-kicker">{model?.title}</p>
                <p className="asr-gate-subtitle">{model?.subtitle}</p>

                <h1 className="asr-gate-names" data-testid="angkor-sunrise-cover-names">
                  <span className="asr-gate-name-line">{model?.groomName}</span>
                  <span className="asr-gate-amp" aria-hidden="true">
                    &amp;
                  </span>
                  <span className="asr-gate-name-line">{model?.brideName}</span>
                </h1>

                {resolvedDate && (
                  <p className="asr-gate-date" data-testid="angkor-sunrise-cover-date">
                    {resolvedDate}
                    {resolvedTime ? ` · ${resolvedTime}` : ""}
                  </p>
                )}

                {model?.guestName && (
                  <div className="asr-gate-guest">
                    <span className="asr-gate-guest-label">
                      {t("សូមគោរពអញ្ជើញ", "Cordially Inviting")}
                    </span>
                    <strong>{model.guestName}</strong>
                  </div>
                )}

                <button
                  type="button"
                  className="asr-open-btn"
                  onClick={handleOpenGate}
                  data-testid="angkor-sunrise-open-btn"
                >
                  <Sparkles size={17} aria-hidden="true" />
                  <span>{t("បើកធៀប", "Open Invitation")}</span>
                </button>

                {canRun3D && templeSource === "loading" && (
                  <div
                    className="asr-gate-load-status"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={modelLoadProgress}
                    aria-label={t("កំពុងផ្ទុកប្រាសាទអង្គរ 3D", "Loading Angkor Wat 3D")}
                    data-testid="angkor-sunrise-model-progress"
                  >
                    <span className="asr-gate-load-label">
                      {t("កំពុងផ្ទុកប្រាសាទអង្គរ 3D", "Loading Angkor Wat 3D")} ·{" "}
                      {formatNumerals(String(modelLoadProgress), numerals)}%
                    </span>
                    <div className="asr-gate-load-track" aria-hidden="true">
                      <div
                        className="asr-gate-load-fill"
                        style={{ width: `${modelLoadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* WebGL-Off / Reduced-Motion Dawn Hero Card once opened */}
        {isOpen && !canRun3D && (
          <div className="asr-fallback-hero-wrap" data-testid="angkor-sunrise-fallback-hero">
            <div className="asr-fallback-hero-card">
              <div className="asr-fallback-cover-thumb">
                <CoverBackground
                  content={resolvedCoverContent}
                  templateDefault={templateManifest.cover}
                  className="asr-cover-bg"
                  priority={true}
                />
              </div>
              <AngkorLotusCrest />
              <p className="asr-gate-kicker">{model?.title}</p>
              <h1 className="asr-gate-names">
                <span className="asr-gate-name-line">{model?.groomName}</span>
                <span className="asr-gate-amp" aria-hidden="true">
                  &amp;
                </span>
                <span className="asr-gate-name-line">{model?.brideName}</span>
              </h1>
              {resolvedDate && (
                <p className="asr-gate-date">
                  {resolvedDate}
                  {resolvedTime ? ` · ${resolvedTime}` : ""}
                </p>
              )}
              {model?.venueName && <p className="asr-fallback-venue">{model.venueName}</p>}
              <button
                type="button"
                className="asr-open-btn asr-open-btn--compact"
                onClick={() => onJumpToFlat?.()}
                data-testid="angkor-sunrise-fallback-enter-btn"
              >
                <span>{t("ចូលទស្សនាធៀបពេញ", "View Full Invitation")}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Manual Scroll Prompt at Causeway Entrance (Zero Auto-Play) */}
        {isOpen && canRun3D && activeStationIdx < 0 && (
          <div
            className="asr-scroll-hint"
            role="status"
            aria-live="polite"
            data-testid="angkor-sunrise-scroll-hint"
          >
            <span>
              {t(
                "អូសចុះក្រោមដើម្បីដើរលើស្ពាននាគឆ្ពោះទៅប្រាសាទអង្គរ",
                "Scroll down to walk the Naga causeway toward Angkor"
              )}
            </span>
            <ChevronDown size={16} className="asr-scroll-chevron" aria-hidden="true" />
          </div>
        )}

        {/* Crisp HTML Station Overlay Cards synced strictly to Guest Scroll */}
        {isOpen && canRun3D && activeStationIdx >= 0 && (
          <div
            className={`asr-station-overlay${stationVisible ? " is-visible" : ""}`}
            data-testid={`angkor-sunrise-station-${stationMeta[activeStationIdx]?.id}`}
            role="region"
            aria-live="polite"
          >
            {/* Station 1: Entrance Gopura Gate — Program Schedule */}
            {activeStationIdx === 0 && (
              <div className="asr-station-card">
                <div className="asr-station-badge">
                  <Calendar size={15} aria-hidden="true" />
                  <span>
                    {t("ស្ថានីយទី ១ · ខ្លោងទ្វារចូលអង្គរ", "Station 1 · Entrance Gopura Gate")}
                  </span>
                </div>
                <h2 className="asr-station-title">{t("កម្មវិធីមង្គលអាពាហ៍ពិពាហ៍", "Wedding Program")}</h2>
                {activeSchedulePreview.length > 0 ? (
                  <ul className="asr-station-schedule-list">
                    {activeSchedulePreview.map((item) => (
                      <li key={item.id}>
                        <span className="asr-station-time">
                          {formatNumerals(item.time || "", numerals)}
                        </span>
                        <span className="asr-station-item-title">
                          {(english ? item.titleEn || item.title : item.titleKm || item.title) || ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="asr-station-empty">
                    {resolvedDate}
                    {resolvedTime ? ` · ${resolvedTime}` : ""}
                  </p>
                )}
              </div>
            )}

            {/* Station 2: Left Pavilion — Real KHQR Bank Card + Save QR */}
            {activeStationIdx === 1 && (
              <div className="asr-station-card asr-station-card--center">
                <div className="asr-station-badge">
                  <Gift size={15} aria-hidden="true" />
                  <span>
                    {t("ស្ថានីយទី ២ · សាលាឆ្វេង ចំណងដៃ KHQR", "Station 2 · Left Pavilion · KHQR")}
                  </span>
                </div>
                <h2 className="asr-station-title">{t("ចំណងដៃអបអរសាទរ", "Wedding Gift · KHQR")}</h2>
                {activeGift ? (
                  <div className="asr-station-khqr">
                    <div className="asr-station-qr-box">
                      {activeGift.qrImage ? (
                        <img src={activeGift.qrImage} alt={activeGift.bank || "KHQR"} />
                      ) : (
                        <QRCode
                          id={`asr-stage-qr-${activeGift.id}`}
                          value={activeGift.qrValue || activeGift.number || activeGift.account || "KHQR"}
                          size={112}
                          fgColor="currentColor"
                          bgColor="transparent"
                        />
                      )}
                    </div>
                    <div className="asr-station-khqr-meta">
                      <strong>{activeGift.bank}</strong>
                      <span>{activeGift.account}</span>
                      {activeGift.number && <code>{activeGift.number}</code>}
                    </div>
                    <button
                      type="button"
                      className="asr-mini-pill asr-mini-pill--save"
                      onClick={() => onSaveQr?.(activeGift)}
                      data-testid="angkor-sunrise-station-save-qr"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>{t("រក្សាទុក QR", "Save QR")}</span>
                    </button>
                  </div>
                ) : (
                  <p className="asr-station-empty">
                    {t(
                      "វត្តមានរបស់លោកអ្នកគឺជាចំណងដៃដ៏មានតម្លៃបំផុត។",
                      "Your presence is the greatest gift of all."
                    )}
                  </p>
                )}
              </div>
            )}

            {/* Station 3: Gallery Wall — Real Photos Card (Clickable -> Lightbox) */}
            {activeStationIdx === 2 && (
              <div className="asr-station-card asr-station-card--center">
                <div className="asr-station-badge">
                  <ImageIcon size={15} aria-hidden="true" />
                  <span>
                    {t("ស្ថានីយទី ៣ · ជញ្ជាំងចម្លាក់រូបភាព", "Station 3 · Carved Gallery Wall")}
                  </span>
                </div>
                {activePhoto ? (
                  <>
                    <button
                      type="button"
                      className="asr-station-photo-btn"
                      onClick={() =>
                        onSelectGalleryImage?.(gallerySlideIdx % Math.max(1, galleryItems.length))
                      }
                      data-testid="angkor-sunrise-station-photo-btn"
                    >
                      <figure className="asr-station-figure">
                        <img src={activePhoto.thumbnail || activePhoto.src} alt={activePhoto.alt} />
                        {activePhoto.caption && <figcaption>{activePhoto.caption}</figcaption>}
                      </figure>
                    </button>
                    {galleryItems.length > 1 && (
                      <div className="asr-station-mini-nav">
                        <button
                          type="button"
                          className="asr-mini-pill"
                          onClick={() =>
                            setGallerySlideIdx((i) => (i - 1 + galleryItems.length) % galleryItems.length)
                          }
                        >
                          {t("រូបមុន", "Prev")}
                        </button>
                        <span>
                          {(gallerySlideIdx % galleryItems.length) + 1} / {galleryItems.length}
                        </span>
                        <button
                          type="button"
                          className="asr-mini-pill"
                          onClick={() => setGallerySlideIdx((i) => (i + 1) % galleryItems.length)}
                        >
                          {t("រូបបន្ទាប់", "Next")}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="asr-station-empty">
                    {model?.groomName} &amp; {model?.brideName}
                  </p>
                )}
              </div>
            )}

            {/* Station 4: Right Pavilion — Real Guest Wishes Card */}
            {activeStationIdx === 3 && (
              <div className="asr-station-card">
                <div className="asr-station-badge">
                  <MessageSquareHeart size={15} aria-hidden="true" />
                  <span>
                    {t("ស្ថានីយទី ៤ · សាលាស្តាំ ពាក្យជូនពរ", "Station 4 · Right Pavilion · Wishes")}
                  </span>
                </div>
                <h2 className="asr-station-title">
                  {t("ពាក្យជូនពរពីភ្ញៀវកិត្តិយស", "Warmest Blessings")}
                </h2>
                {activeWish ? (
                  <>
                    <blockquote className="asr-station-wish">
                      <p>“{activeWish.message}”</p>
                      <footer>— {activeWish.guestName}</footer>
                    </blockquote>
                    {wishesList.length > 1 && (
                      <div className="asr-station-mini-nav">
                        <button
                          type="button"
                          className="asr-mini-pill"
                          onClick={() =>
                            setWishSlideIdx((i) => (i - 1 + wishesList.length) % wishesList.length)
                          }
                        >
                          {t("សារមុន", "Prev")}
                        </button>
                        <span>
                          {(wishSlideIdx % wishesList.length) + 1} / {wishesList.length}
                        </span>
                        <button
                          type="button"
                          className="asr-mini-pill"
                          onClick={() => setWishSlideIdx((i) => (i + 1) % wishesList.length)}
                        >
                          {t("សារបន្ទាប់", "Next")}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="asr-station-empty">
                    {t(
                      "សូមផ្ញើពាក្យជូនពរដល់គូស្វាមីភរិយាថ្មីក្នុងទំព័រធៀប។",
                      "Leave your heartfelt blessing inside the invitation."
                    )}
                  </p>
                )}
              </div>
            )}

            {/* Station 5: Final Rise Centering All 5 Angkor Towers */}
            {activeStationIdx === 4 && (
              <div className="asr-station-card asr-station-card--finale">
                <div className="asr-station-badge">
                  <Heart size={15} aria-hidden="true" />
                  <span>{t("អរុណោទ័យកំពូលប្រាំអង្គរ", "Five Towers at Angkor Sunrise")}</span>
                </div>
                <h2 className="asr-station-finale-names">
                  <span>{model?.groomName}</span>
                  <span className="asr-gate-amp" aria-hidden="true">
                    &amp;
                  </span>
                  <span>{model?.brideName}</span>
                </h2>
                {resolvedDate && (
                  <p className="asr-station-finale-date">
                    {resolvedDate}
                    {resolvedTime ? ` · ${resolvedTime}` : ""}
                  </p>
                )}
                {model?.venueName && <p className="asr-station-finale-venue">{model.venueName}</p>}
                <button
                  type="button"
                  className="asr-open-btn asr-open-btn--compact"
                  onClick={() => onJumpToFlat?.()}
                  data-testid="angkor-sunrise-enter-btn"
                >
                  <span>{t("ចូលទស្សនាធៀបពេញ", "Enter Full Invitation")}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Always-Visible Bottom 5 Clickable Station Dots & Next Control once open */}
        {isOpen && canRun3D && (
          <div className="asr-tour-dock" data-testid="angkor-sunrise-tour-dock">
            <div
              className="asr-station-dots"
              role="tablist"
              aria-label={t("ស្ថានីយអង្គរពេលព្រឹក 3D", "Angkor Sunrise 3D Stations")}
            >
              {stationMeta.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  role="tab"
                  aria-selected={activeStationIdx === idx}
                  aria-label={st.label}
                  title={st.label}
                  className={`asr-dot-btn${activeStationIdx === idx ? " is-active" : ""}`}
                  onClick={() => scrollToStation(idx)}
                  data-testid={`angkor-sunrise-dot-${st.id}`}
                />
              ))}
            </div>
            <button
              type="button"
              className="asr-next-btn"
              onClick={handleNextStation}
              data-testid="angkor-sunrise-next-btn"
            >
              <span>
                {activeStationIdx >= SUNRISE_STATIONS.length - 1
                  ? t("ចូលធៀប", "Enter")
                  : t("បន្ទាប់", "Next")}
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

AngkorSunrise3DStage.propTypes = {
  model: PropTypes.object.isRequired,
  english: PropTypes.bool,
  isOpen: PropTypes.bool,
  onOpen: PropTypes.func,
  onSkip: PropTypes.func,
  musicPlaying: PropTypes.bool,
  hasMusic: PropTypes.bool,
  onToggleMusic: PropTypes.func,
  reducedMotion: PropTypes.bool,
  webglSupported: PropTypes.bool,
  coverContent: PropTypes.object,
  onSelectGalleryImage: PropTypes.func,
  onSaveQr: PropTypes.func,
  onJumpToFlat: PropTypes.func,
  formattedDate: PropTypes.string,
  formattedTime: PropTypes.string,
  displayedWishes: PropTypes.array,
  replaySignal: PropTypes.number,
};
