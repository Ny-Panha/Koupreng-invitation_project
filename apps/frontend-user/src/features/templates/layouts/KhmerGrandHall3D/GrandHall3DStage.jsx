import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import * as THREE from "three";
import { QRCode } from "react-qr-code";
import {
  Calendar,
  ChevronDown,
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
  createKhmerGrandHallScene,
  detectWebGLSupport,
  evaluateTourPose,
} from "./hallGeometry";
import templateManifest from "./template.json";

// Scroll-driven timeline spans from carpet entrance (1.4s) to grand stage push-in (24.5s)
const SCROLL_START_SEC = 1.4;
const SCROLL_END_SEC = 24.5;
const SCROLL_SPAN_SEC = SCROLL_END_SEC - SCROLL_START_SEC;

function stationArrivalSec(stop) {
  return stop.startSec + Math.min(1.45, (stop.endSec - stop.startSec) * 0.52);
}

function stationProgress(index) {
  const stop = TOUR_STOPS[Math.max(0, Math.min(TOUR_STOPS.length - 1, index))];
  return Math.max(0, Math.min(1, (stationArrivalSec(stop) - SCROLL_START_SEC) / SCROLL_SPAN_SEC));
}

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
  onGateOpened,
  onSkipToFlatPages,
  onScrollToFlatPages,
  forceWebGLFallback = false,
  replaySignal = 0,
}) {
  const t = useCallback((km, en) => (english ? en : km), [english]);
  const numerals = english ? "latin" : "khmer";

  const [webglReady, setWebglReady] = useState(() => {
    if (forceWebGLFallback) return false;
    return detectWebGLSupport();
  });
  const [initFailed, setInitFailed] = useState(false);

  useEffect(() => {
    if (forceWebGLFallback) {
      setWebglReady(false);
    }
  }, [forceWebGLFallback]);

  // phase: "gate" | "curtain" | "glide" | "tour" | "fading"
  const [phase, setPhase] = useState("gate");
  const [curtainsParted, setCurtainsParted] = useState(false);
  const [activeStationIdx, setActiveStationIdx] = useState(-1);
  const [stationVisible, setStationVisible] = useState(false);
  const [gallerySlideIdx, setGallerySlideIdx] = useState(0);
  const [wishSlideIdx, setWishSlideIdx] = useState(0);

  const trackRef = useRef(null);
  const stageWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneCtxRef = useRef(null);
  const scheduleStaticRenderRef = useRef(null);
  const isVisibleRef = useRef(true);
  const tabHiddenRef = useRef(typeof document !== "undefined" ? Boolean(document.hidden) : false);
  const phaseRef = useRef("gate");
  const activeStationIdxRef = useRef(-1);
  const stationVisibleRef = useRef(false);
  const targetProgressRef = useRef(0);
  const smoothedProgressRef = useRef(0);

  const canRun3D = webglReady && !forceWebGLFallback;
  const fallbackReason = canRun3D
    ? "none"
    : forceWebGLFallback
      ? "forced"
      : initFailed
        ? "init-error"
        : "no-webgl";

  useEffect(() => {
    phaseRef.current = phase;
    if (reducedMotion && canRun3D) {
      scheduleStaticRenderRef.current?.();
    }
  }, [phase, reducedMotion, canRun3D]);

  // Reset when replayed
  useEffect(() => {
    if (replaySignal === 0) return;
    targetProgressRef.current = 0;
    smoothedProgressRef.current = 0;
    activeStationIdxRef.current = -1;
    stationVisibleRef.current = false;
    phaseRef.current = "gate";
    setPhase("gate");
    setCurtainsParted(false);
    setActiveStationIdx(-1);
    setStationVisible(false);
    if (reducedMotion && canRun3D) {
      scheduleStaticRenderRef.current?.();
    }
  }, [replaySignal, reducedMotion, canRun3D]);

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

  // Read scroll progress from the 3D hall scroll track — ZERO auto-play!
  const syncProgressFromScroll = useCallback(() => {
    if (phaseRef.current === "gate" || phaseRef.current === "fading") return;
    const track = trackRef.current;
    if (!track || typeof window === "undefined") return;
    const rect = track.getBoundingClientRect();
    const viewportH = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
    const scrollable = Math.max(1, track.offsetHeight - viewportH);
    const scrolled = Math.max(0, Math.min(scrollable, -rect.top));
    targetProgressRef.current = scrolled / scrollable;
    if (reducedMotion) {
      scheduleStaticRenderRef.current?.();
    }
  }, [reducedMotion]);

  const isScrollListenerActive = phase !== "gate" && phase !== "fading" && canRun3D;

  useEffect(() => {
    if (!isScrollListenerActive) return undefined;
    syncProgressFromScroll();
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    window.addEventListener("scroll", syncProgressFromScroll, { passive: true });
    window.addEventListener("resize", syncProgressFromScroll, { passive: true });
    window.addEventListener("orientationchange", syncProgressFromScroll, { passive: true });
    vv?.addEventListener("resize", syncProgressFromScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncProgressFromScroll);
      window.removeEventListener("resize", syncProgressFromScroll);
      window.removeEventListener("orientationchange", syncProgressFromScroll);
      vv?.removeEventListener("resize", syncProgressFromScroll);
    };
  }, [isScrollListenerActive, syncProgressFromScroll]);

  const handleSkip = useCallback(() => {
    onSkipToFlatPages?.();
  }, [onSkipToFlatPages]);

  const handleOpenGate = useCallback(() => {
    if (phaseRef.current !== "gate") return;
    // Beat 0.0s: start music immediately inside user click gesture
    onStartMusic?.();

    if (!canRun3D) {
      // Fallback: curtain fades straight to flat hero without 3D canvas
      phaseRef.current = "fading";
      setCurtainsParted(true);
      if (reducedMotion) {
        onSkipToFlatPages?.();
        return;
      }
      setPhase("fading");
      window.setTimeout(() => {
        onSkipToFlatPages?.();
      }, 520);
      return;
    }

    if (reducedMotion) {
      // Static 3D mode: reveal 3D hall immediately with zero curtain transition or ambient animation
      phaseRef.current = "glide";
      targetProgressRef.current = 0;
      smoothedProgressRef.current = 0;
      setCurtainsParted(true);
      setPhase("glide");
      onGateOpened?.();
      scheduleStaticRenderRef.current?.();
      return;
    }

    phaseRef.current = "curtain";
    targetProgressRef.current = 0;
    smoothedProgressRef.current = 0;
    setPhase("curtain");
    onGateOpened?.();

    // Beat 0.2s - 1.4s: curtains part to reveal the 3D Grand Hall entrance,
    // then guest scrolls manually at their own pace (zero auto-play)
    window.setTimeout(() => {
      setCurtainsParted(true);
    }, 180);
    window.setTimeout(() => {
      if (phaseRef.current === "curtain") {
        setPhase("glide");
      }
    }, 1350);
  }, [canRun3D, reducedMotion, onStartMusic, onGateOpened, onSkipToFlatPages]);

  // Clicking a station dot or Next smoothly scrolls the guest to that station
  const scrollToStation = useCallback((stationIndex) => {
    const clamped = Math.max(0, Math.min(TOUR_STOPS.length - 1, stationIndex));
    const p = stationProgress(clamped);
    setCurtainsParted(true);
    targetProgressRef.current = p;
    activeStationIdxRef.current = clamped;
    stationVisibleRef.current = true;
    phaseRef.current = "tour";
    setPhase("tour");
    setActiveStationIdx(clamped);
    setStationVisible(true);

    const track = trackRef.current;
    if (track && typeof window !== "undefined") {
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const viewportH = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
      const scrollable = Math.max(0, track.offsetHeight - viewportH);
      window.scrollTo({
        top: Math.round(trackTop + scrollable * p),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
    if (reducedMotion) {
      scheduleStaticRenderRef.current?.();
    }
  }, [reducedMotion]);

  const handleNextStation = useCallback(() => {
    if (activeStationIdx < 0) {
      scrollToStation(0);
      return;
    }
    if (activeStationIdx >= TOUR_STOPS.length - 1) {
      onScrollToFlatPages?.();
      return;
    }
    scrollToStation(activeStationIdx + 1);
  }, [activeStationIdx, scrollToStation, onScrollToFlatPages]);

  // Initialize Three.js 3D Hall when WebGL is available
  useEffect(() => {
    if (!canRun3D) return undefined;
    const canvas = canvasRef.current;
    const wrap = stageWrapRef.current;
    if (!canvas || !wrap) return undefined;

    let disposed = false;
    let rafId = 0;
    let scheduleStaticRender = () => {};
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
    } catch (err) {
      console.warn("[KhmerGrandHall3D] WebGL scene init failed:", err);
      setInitFailed(true);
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
      if (reducedMotion) {
        scheduleStaticRender();
      }
    };
    resize();

    let lastNow = performance.now();
    let lowFpsStreak = 0;
    let disableAmbientSway = ctx.lowEnd || reducedMotion;

    // Smooth cinema-grade gimbal vectors (instant snap under reducedMotion; strictly scroll-driven)
    const initialPose = evaluateTourPose(SCROLL_START_SEC);
    const smoothPos = new THREE.Vector3(...initialPose.pos);
    const smoothLook = new THREE.Vector3(...initialPose.lookAt);
    const targetPosVec = new THREE.Vector3(...initialPose.pos);
    const targetLookVec = new THREE.Vector3(...initialPose.lookAt);

    const shouldRunRaf = () => !disposed && !tabHiddenRef.current && isVisibleRef.current;

    const stopRaf = () => {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const renderFrame = (now) => {
      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (!reducedMotion) {
        if (rawDt > 0.065) {
          lowFpsStreak += 1;
          if (lowFpsStreak > 20) disableAmbientSway = true;
        } else {
          lowFpsStreak = Math.max(0, lowFpsStreak - 1);
        }
      }

      const currentPhase = phaseRef.current;
      if (currentPhase !== "gate" && currentPhase !== "fading") {
        if (reducedMotion) {
          smoothedProgressRef.current = targetProgressRef.current;
        } else {
          // Framerate-independent exponential damping (consistent silky feel on 60Hz/90Hz/120Hz)
          const progressAlpha = 1 - Math.exp(-7.5 * dt);
          const diff = targetProgressRef.current - smoothedProgressRef.current;
          smoothedProgressRef.current =
            Math.abs(diff) < 0.00025
              ? targetProgressRef.current
              : smoothedProgressRef.current + diff * progressAlpha;
        }

        const mappedSec = SCROLL_START_SEC + smoothedProgressRef.current * SCROLL_SPAN_SEC;
        const pose = evaluateTourPose(mappedSec);

        targetPosVec.set(pose.pos[0], pose.pos[1], pose.pos[2]);
        targetLookVec.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
        if (reducedMotion) {
          smoothPos.copy(targetPosVec);
          smoothLook.copy(targetLookVec);
        } else {
          // Secondary gimbal damping on camera position & lookAt prevents notch jitter on wheel/flick
          const camAlpha = 1 - Math.exp(-10.5 * dt);
          smoothPos.lerp(targetPosVec, camAlpha);
          smoothLook.lerp(targetLookVec, camAlpha);
        }

        ctx.camera.position.copy(smoothPos);
        ctx.camera.lookAt(smoothLook);

        // Only update React phase when scroll moves between carpet glide and stations
        if (currentPhase !== "curtain") {
          const nextPhase = pose.stationIndex >= 0 ? "tour" : "glide";
          if (nextPhase !== currentPhase) {
            phaseRef.current = nextPhase;
            setPhase(nextPhase);
          }
        }
        if (pose.stationIndex !== activeStationIdxRef.current) {
          activeStationIdxRef.current = pose.stationIndex;
          setActiveStationIdx(pose.stationIndex);
        }
        if (pose.stationArrived !== stationVisibleRef.current) {
          stationVisibleRef.current = pose.stationArrived;
          setStationVisible(pose.stationArrived);
        }
      } else if (reducedMotion) {
        smoothPos.set(...initialPose.pos);
        smoothLook.set(...initialPose.lookAt);
        ctx.camera.position.copy(smoothPos);
        ctx.camera.lookAt(smoothLook);
      }

      if (ctx.chandeliers?.length) {
        if (reducedMotion) {
          ctx.chandeliers.forEach((ch) => {
            ch.rotation.y = 0;
          });
        } else if (!disableAmbientSway) {
          const sway = Math.sin(now * 0.0008) * 0.015;
          ctx.chandeliers.forEach((ch, idx) => {
            ch.rotation.y = sway * (idx % 2 === 0 ? 1 : -1);
          });
        }
      }

      ctx.renderer.render(ctx.scene, ctx.camera);
    };

    const tick = (now) => {
      rafId = 0;
      if (!shouldRunRaf()) return;
      renderFrame(now);
      // Reduced-motion renders on demand only (scroll, dot jump, resize) — zero idle loop
      if (!reducedMotion && shouldRunRaf()) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startRaf = () => {
      if (rafId || !shouldRunRaf()) return;
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    scheduleStaticRender = startRaf;
    scheduleStaticRenderRef.current = reducedMotion ? scheduleStaticRender : null;

    let orientRaf = 0;
    const handleOrientationResize = () => {
      if (orientRaf) window.cancelAnimationFrame(orientRaf);
      orientRaf = window.requestAnimationFrame(() => {
        orientRaf = 0;
        resize();
      });
    };
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(wrap);
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", handleOrientationResize);
    vv?.addEventListener("resize", resize);

    const visibilityObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              isVisibleRef.current = Boolean(entry?.isIntersecting);
              if (shouldRunRaf()) startRaf();
              else stopRaf();
            },
            { threshold: 0.02 }
          )
        : null;
    visibilityObserver?.observe(wrap);

    const handleVisChange = () => {
      tabHiddenRef.current = Boolean(document.hidden);
      if (shouldRunRaf()) startRaf();
      else stopRaf();
    };
    document.addEventListener("visibilitychange", handleVisChange);

    if (reducedMotion) {
      renderFrame(performance.now());
    } else {
      startRaf();
    }

    return () => {
      disposed = true;
      scheduleStaticRenderRef.current = null;
      stopRaf();
      if (orientRaf) window.cancelAnimationFrame(orientRaf);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("orientationchange", handleOrientationResize);
      vv?.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisChange);
      ctx.dispose();
      sceneCtxRef.current = null;
    };
  }, [canRun3D, reducedMotion, model.tokens.primary, model.tokens.secondary, model.tokens.background]);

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

  const isScrollTrackActive = phase !== "gate" && phase !== "fading" && canRun3D;

  return (
    <div
      ref={trackRef}
      className={`kgh-hall-scroll-track${isScrollTrackActive ? " is-scrollable" : ""}`}
      data-testid="khmer-grand-hall-track"
      data-autoplay="false"
    >
      <section
        ref={stageWrapRef}
        className={`kgh-stage-shell${phase === "gate" ? " is-gate" : " is-tour"}${phase === "fading" ? " is-fading" : ""}${reducedMotion ? " is-reduced-motion" : ""}`}
        data-testid="khmer-grand-hall-stage"
        data-stage-phase={phase}
        data-webgl-fallback={canRun3D ? "false" : "true"}
        data-fallback-reason={fallbackReason}
        data-ambient-motion={reducedMotion ? "reduced" : "active"}
        aria-label={t("សាលមង្គលការ ៣ឌី", "Khmer Grand Hall 3D")}
      >
        {/* 3D WebGL Hall Canvas (stays mounted as static 3D under reduced-motion; omitted only when WebGL unavailable) */}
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
          className={`kgh-curtain-layer${curtainsParted ? " is-parted" : ""}${phase === "tour" || phase === "glide" ? " is-hidden" : ""}`}
          data-testid="khmer-grand-hall-curtains"
        >
          <CoverBackground
            content={model.coverContent}
            templateDefault={templateManifest.cover}
            className="kgh-cover-bg"
            priority={true}
          />

          <div className="kgh-curtain-wing kgh-curtain-wing--left" aria-hidden="true">
            <div className="kgh-curtain-pleats" />
            <div className="kgh-curtain-gold-edge" />
          </div>
          <div className="kgh-curtain-wing kgh-curtain-wing--right" aria-hidden="true">
            <div className="kgh-curtain-pleats" />
            <div className="kgh-curtain-gold-edge" />
          </div>

          {phase === "gate" && (
            <div className="kgh-gate-card-wrap">
              <div className="kgh-gate-card" data-testid="khmer-grand-hall-gate">
                <KhmerCornerOrnament className="kgh-corner kgh-corner--tl" />
                <KhmerCornerOrnament className="kgh-corner kgh-corner--tr" />
                <KhmerCornerOrnament className="kgh-corner kgh-corner--bl" />
                <KhmerCornerOrnament className="kgh-corner kgh-corner--br" />

                <div className="kgh-gate-photo-frame" aria-hidden="true">
                  <CoverBackground
                    content={model.coverContent}
                    templateDefault={templateManifest.cover}
                    className="kgh-gate-cover-bg"
                    priority={true}
                  />
                  <div className="kgh-gate-photo-scrim" />
                </div>

                <div className="kgh-gate-body">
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
            </div>
          )}
        </div>

        {/* Manual Scroll Prompt at Carpet Entrance */}
        {(phase === "glide" || phase === "curtain") && (
          <div className="kgh-glide-banner" role="status" aria-live="polite" data-testid="khmer-grand-hall-scroll-hint">
            <span>{t("អូសចុះក្រោមដើម្បីដើរចូលសាល 3D", "Scroll down to walk through the 3D Hall")}</span>
            <ChevronDown size={16} className="kgh-scroll-chevron" aria-hidden="true" />
          </div>
        )}

        {/* HTML Station Overlay Cards Synced to Guest Scroll Position */}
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
                  <>
                    <figure className="kgh-station-polaroid">
                      <img src={activePhoto.thumbnail || activePhoto.src} alt={activePhoto.alt} />
                      {activePhoto.caption && <figcaption>{activePhoto.caption}</figcaption>}
                    </figure>
                    {model.gallery.length > 1 && (
                      <div className="kgh-station-mini-nav">
                        <button
                          type="button"
                          className="kgh-mini-pill"
                          onClick={() => setGallerySlideIdx((i) => (i - 1 + model.gallery.length) % model.gallery.length)}
                        >
                          {t("រូបមុន", "Prev")}
                        </button>
                        <span>
                          {gallerySlideIdx + 1} / {model.gallery.length}
                        </span>
                        <button
                          type="button"
                          className="kgh-mini-pill"
                          onClick={() => setGallerySlideIdx((i) => (i + 1) % model.gallery.length)}
                        >
                          {t("រូបបន្ទាប់", "Next")}
                        </button>
                      </div>
                    )}
                  </>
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
                  <>
                    <blockquote className="kgh-station-wish">
                      <p>“{activeWish.message}”</p>
                      <footer>— {activeWish.guestName}</footer>
                    </blockquote>
                    {displayedWishes.length > 1 && (
                      <div className="kgh-station-mini-nav">
                        <button
                          type="button"
                          className="kgh-mini-pill"
                          onClick={() => setWishSlideIdx((i) => (i - 1 + displayedWishes.length) % displayedWishes.length)}
                        >
                          {t("សារមុន", "Prev")}
                        </button>
                        <span>
                          {wishSlideIdx + 1} / {displayedWishes.length}
                        </span>
                        <button
                          type="button"
                          className="kgh-mini-pill"
                          onClick={() => setWishSlideIdx((i) => (i + 1) % displayedWishes.length)}
                        >
                          {t("សារបន្ទាប់", "Next")}
                        </button>
                      </div>
                    )}
                  </>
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
                  onClick={() => onScrollToFlatPages?.()}
                  data-testid="khmer-grand-hall-enter-btn"
                >
                  <span>{t("ចូលទស្សនាធៀបពេញ", "Enter Full Invitation")}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Always-visible Bottom Station Dots & Next Button */}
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
                  onClick={() => scrollToStation(idx)}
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
    </div>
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
  onGateOpened: PropTypes.func,
  onSkipToFlatPages: PropTypes.func,
  onScrollToFlatPages: PropTypes.func,
  forceWebGLFallback: PropTypes.bool,
  replaySignal: PropTypes.number,
};
