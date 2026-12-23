import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import * as THREE from "three";
import { QRCode } from "react-qr-code";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FastForward,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import CoverBackground from "../../shared/Openings/CoverBackground";
import { formatNumerals } from "../../shared/eventDateTime";
import {
  GOLD_DUST_CAP_DESKTOP,
  SUNRISE_SIGN_COLORS,
  SUNRISE_STATIONS,
  createAngkorSunriseScene,
  detectWebGLSupport,
  ensureKhmerSignFontsLoaded,
  evaluateSunrisePose,
  getGoldDustCap,
  getSunriseCameraFov,
} from "./sunriseGeometry";
import templateManifest from "./template.json";
import "./angkor-sunrise-gallery-carousel.css";

const FALLBACK_TEMPLE_SILHOUETTE_SRC = "/templates/angkor-sunrise-3d/temple-silhouette.svg";
const GALLERY_SWIPE_LOCK_PX = 10;
const GALLERY_SWIPE_THRESHOLD_PX = 36;
const GALLERY_DRAG_CLAMP_PX = 180;

function getCircularSlideOffset(index, activeIndex, total) {
  if (total <= 1) return 0;
  let offset = index - activeIndex;
  if (total === 2) return offset;
  const half = total / 2;
  while (offset > half) offset -= total;
  while (offset < -half) offset += total;
  if (offset === half) return -half;
  return offset;
}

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
  forceWebGLFallback = false,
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

  const [detectedWebGL, setDetectedWebGL] = useState(() =>
    typeof webglSupported === "boolean" ? webglSupported : detectWebGLSupport()
  );
  const [initFailed, setInitFailed] = useState(false);

  useEffect(() => {
    if (webglSupported === false) {
      setDetectedWebGL(false);
    } else if (webglSupported === true) {
      setInitFailed(false);
      setDetectedWebGL(true);
    }
  }, [webglSupported]);

  const canRun3D = detectedWebGL && webglSupported !== false && !forceWebGLFallback;
  const [motionOverride, setMotionOverride] = useState(false);
  const effectiveReducedMotion = reducedMotion && !motionOverride;
  const fallbackReason = canRun3D
    ? "none"
    : forceWebGLFallback
      ? "forced"
      : initFailed
        ? "init-error"
        : "no-webgl2";

  const [activeStationIdx, setActiveStationIdx] = useState(-1);
  const [stationVisible, setStationVisible] = useState(false);
  const [giftSlideIdx, setGiftSlideIdx] = useState(0);
  const [gallerySlideIdx, setGallerySlideIdx] = useState(0);
  const [wishSlideIdx, setWishSlideIdx] = useState(0);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const [galleryDragOffsetPx, setGalleryDragOffsetPx] = useState(0);
  const [failedGalleryUrls, setFailedGalleryUrls] = useState(() => ({}));
  const [fontsReady, setFontsReady] = useState(false);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [templeSource, setTempleSource] = useState(() => (canRun3D ? "loading" : "procedural"));
  const [modelLoadProgress, setModelLoadProgress] = useState(0);
  const [dustCount, setDustCount] = useState(() =>
    typeof window !== "undefined" ? getGoldDustCap(window.innerWidth) : GOLD_DUST_CAP_DESKTOP
  );

  const trackRef = useRef(null);
  const stageWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const qrSourceRef = useRef(null);
  const sceneCtxRef = useRef(null);
  const scheduleStaticRenderRef = useRef(null);
  const isVisibleRef = useRef(true);
  const tabHiddenRef = useRef(typeof document !== "undefined" ? Boolean(document.hidden) : false);
  const isOpenRef = useRef(isOpen);
  const openedAtElapsedRef = useRef(0);
  const aspectRef = useRef(16 / 9);
  const activeStationIdxRef = useRef(-1);
  const stationVisibleRef = useRef(false);
  const targetProgressRef = useRef(0);
  const smoothedProgressRef = useRef(0);
  const galleryDragRef = useRef(null);
  const suppressGalleryClickRef = useRef(false);

  useEffect(() => {
    let active = true;
    void ensureKhmerSignFontsLoaded().then(() => {
      if (active) setFontsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const wasOpen = isOpenRef.current;
    isOpenRef.current = isOpen;
    if (!wasOpen && isOpen) {
      openedAtElapsedRef.current = -1;
    }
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
    if (effectiveReducedMotion && canRun3D) {
      scheduleStaticRenderRef.current?.();
    }
  }, [isOpen, replaySignal, effectiveReducedMotion, canRun3D]);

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

  // Read manual guest scroll progress from the 460dvh sticky track — ZERO auto-play!
  const syncProgressFromScroll = useCallback(() => {
    if (!isOpenRef.current) return;
    const track = trackRef.current;
    if (!track || typeof window === "undefined") return;
    const rect = track.getBoundingClientRect();
    // Skip keyboard/viewport resize churn once guest has scrolled past the 3D track into the flat RSVP form.
    if (rect.bottom <= 0) return;
    const viewportH = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
    const scrollable = Math.max(1, track.offsetHeight - viewportH);
    const scrolled = Math.max(0, Math.min(scrollable, -rect.top));
    targetProgressRef.current = scrolled / scrollable;
    if (effectiveReducedMotion) {
      scheduleStaticRenderRef.current?.();
    }
  }, [effectiveReducedMotion]);

  useEffect(() => {
    if (!isOpen || !canRun3D) return undefined;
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
  }, [isOpen, canRun3D, syncProgressFromScroll]);

  const handleOpenGate = useCallback(() => {
    if (isOpenRef.current) return;
    isOpenRef.current = true;
    openedAtElapsedRef.current = -1;
    if (!canRun3D) {
      onSkip?.({ startMusic: true });
      return;
    }
    targetProgressRef.current = 0;
    smoothedProgressRef.current = 0;
    onOpen?.();
  }, [canRun3D, onOpen, onSkip]);

  // Ensure fallback never leaves a duplicate hero mounted even if WebGL fails after opening.
  useEffect(() => {
    if (isOpen && !canRun3D) {
      onSkip?.();
    }
  }, [isOpen, canRun3D, onSkip]);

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
        const viewportH = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
        const scrollable = Math.max(0, track.offsetHeight - viewportH);
        window.scrollTo({
          top: Math.round(trackTop + scrollable * p),
          behavior: effectiveReducedMotion ? "auto" : "smooth",
        });
      }
      if (effectiveReducedMotion) {
        scheduleStaticRenderRef.current?.();
      }
    },
    [effectiveReducedMotion]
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
    let rafId = 0;
    let scheduleStaticRender = () => {};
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
      const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1024;
      ctx = createAngkorSunriseScene(canvas, palette, [], {
        reducedMotion: effectiveReducedMotion,
        viewportWidth,
        onLoadProgress: (pct) => {
          if (!isEffectActive) return;
          const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
          setModelLoadProgress(clamped);
        },
        onModelReady: ({ source } = {}) => {
          if (!isEffectActive) return;
          setModelLoadProgress(100);
          setTempleSource(source === "glb" ? "glb" : "procedural");
          if (effectiveReducedMotion) {
            scheduleStaticRender();
          }
        },
        onSignUpdated: () => {
          if (isEffectActive && effectiveReducedMotion) {
            scheduleStaticRender();
          }
        },
      });
      sceneCtxRef.current = ctx;
      setDustCount(
        effectiveReducedMotion
          ? 0
          : typeof ctx.particleCount === "number"
            ? ctx.particleCount
            : getGoldDustCap(viewportWidth)
      );
      setSceneVersion((v) => v + 1);
    } catch (err) {
      console.warn("[AngkorSunrise3D] WebGL scene init failed:", err);
      setInitFailed(true);
      setTempleSource("procedural");
      setDetectedWebGL(false);
      return undefined;
    }

    let lastW = 0;
    let lastH = 0;
    let lastDpr = 0;
    const resize = () => {
      const width = Math.max(1, wrap.clientWidth);
      const height = Math.max(1, wrap.clientHeight);
      const smallPhone = window.innerWidth <= 480;
      const dpr = Math.min(window.devicePixelRatio || 1, smallPhone ? 1.5 : 2);
      // Skip expensive WebGL backbuffer reallocations when mobile keyboard only shrinks visualViewport.
      if (width === lastW && height === lastH && dpr === lastDpr) return;
      lastW = width;
      lastH = height;
      lastDpr = dpr;
      const aspect = width / height;
      aspectRef.current = aspect;
      ctx.renderer.setPixelRatio(dpr);
      ctx.renderer.setSize(width, height, false);
      ctx.camera.aspect = aspect;
      ctx.camera.fov = getSunriseCameraFov(aspect);
      ctx.camera.updateProjectionMatrix();
      if (effectiveReducedMotion) {
        scheduleStaticRender();
      }
    };
    resize();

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

    let lastNow = performance.now();
    let activeElapsedSec = 0;
    const allowAmbientMotion = !effectiveReducedMotion;

    const initialPose = evaluateSunrisePose(0, {
      isGate: !isOpenRef.current,
      aspect: aspectRef.current,
      idleTimeSec: 0,
      reducedMotion: effectiveReducedMotion,
    });
    const smoothPos = new THREE.Vector3(...initialPose.pos);
    const smoothLook = new THREE.Vector3(...initialPose.lookAt);
    const targetPosVec = new THREE.Vector3(...initialPose.pos);
    const targetLookVec = new THREE.Vector3(...initialPose.lookAt);

    const renderFrame = (now) => {
      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      if (allowAmbientMotion) {
        activeElapsedSec += dt;
      }

      // Framerate-independent exponential damping (instant snap under effectiveReducedMotion; strictly scroll-driven)
      const targetP = isOpenRef.current ? targetProgressRef.current : 0;
      if (effectiveReducedMotion) {
        smoothedProgressRef.current = targetP;
      } else {
        const progressAlpha = 1 - Math.exp(-7.5 * dt);
        const diff = targetP - smoothedProgressRef.current;
        smoothedProgressRef.current =
          Math.abs(diff) < 0.00025 ? targetP : smoothedProgressRef.current + diff * progressAlpha;
      }

      // Record opening moment inside active timeline for smooth camera blend out of gate idle push-in
      if (isOpenRef.current && openedAtElapsedRef.current < 0) {
        openedAtElapsedRef.current = activeElapsedSec;
      }

      const pose = evaluateSunrisePose(smoothedProgressRef.current, {
        isGate: !isOpenRef.current,
        aspect: aspectRef.current,
        idleTimeSec: allowAmbientMotion && !isOpenRef.current ? activeElapsedSec : 0,
        reducedMotion: effectiveReducedMotion,
      });

      if (effectiveReducedMotion) {
        smoothPos.set(pose.pos[0], pose.pos[1], pose.pos[2]);
        smoothLook.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
      } else {
        const sinceOpen = isOpenRef.current ? activeElapsedSec - openedAtElapsedRef.current : 0;
        const camStiffness = isOpenRef.current && sinceOpen >= 0 && sinceOpen < 1.1 ? 4.8 : 10.5;
        const camAlpha = 1 - Math.exp(-camStiffness * dt);
        targetPosVec.set(pose.pos[0], pose.pos[1], pose.pos[2]);
        targetLookVec.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
        smoothPos.lerp(targetPosVec, camAlpha);
        smoothLook.lerp(targetLookVec, camAlpha);
      }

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

      ctx.updateAmbient(
        allowAmbientMotion ? activeElapsedSec : 0,
        smoothedProgressRef.current,
        allowAmbientMotion,
        {
          reducedMotion: effectiveReducedMotion,
          dt: allowAmbientMotion ? dt : 0,
          activeStationIndex: isOpenRef.current ? pose.stationIndex : -1,
          stationArrived: isOpenRef.current ? pose.stationArrived : false,
        }
      );
      ctx.renderer.render(ctx.scene, ctx.camera);
    };

    const tick = (now) => {
      rafId = 0;
      if (!isEffectActive || tabHiddenRef.current || !isVisibleRef.current) {
        return;
      }
      renderFrame(now);
      // Reduced-motion renders on demand only (scroll, dot jump, resize, asset/sign update) — zero idle loop
      if (!effectiveReducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (isEffectActive && !rafId && isVisibleRef.current && !tabHiddenRef.current) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    scheduleStaticRender = startLoop;
    scheduleStaticRenderRef.current = effectiveReducedMotion ? scheduleStaticRender : null;

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const visibilityObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              const visible = Boolean(entry?.isIntersecting);
              isVisibleRef.current = visible;
              if (visible) startLoop();
              else stopLoop();
            },
            { threshold: 0.02 }
          )
        : null;
    visibilityObserver?.observe(wrap);

    const handleVisChange = () => {
      const hidden = Boolean(document.hidden);
      tabHiddenRef.current = hidden;
      if (hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", handleVisChange);

    if (effectiveReducedMotion) {
      // Paint static initial frame synchronously so first screenshot/frame is crisp immediately
      renderFrame(performance.now());
    } else {
      startLoop();
    }

    return () => {
      isEffectActive = false;
      scheduleStaticRenderRef.current = null;
      stopLoop();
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
  }, [
    canRun3D,
    effectiveReducedMotion,
    model?.tokens?.primary,
    model?.tokens?.secondary,
    model?.tokens?.background,
  ]);

  const stationMeta = useMemo(
    () => [
      { id: "program", label: t("ខ្លោងទ្វារ · កម្មវិធី", "Gopura · Program") },
      { id: "khqr", label: t("សាលាឆ្វេង · KHQR", "Left Pavilion · KHQR") },
      { id: "gallery", label: t("វិចិត្រសាលរូបភាព", "Gallery") },
      { id: "wishes", label: t("សាលាស្តាំ · ពាក្យជូនពរ", "Right Pavilion · Wishes") },
      { id: "towers", label: t("កំពូលប្រាំអង្គរ", "Five Angkor Towers") },
    ],
    [t]
  );

  const resolvedDate =
    formattedDate || (english ? model?.dateTextEn || model?.dateText : model?.dateText) || "";
  const resolvedTime = formattedTime || model?.eventTime || "";
  const resolvedCoverContent = coverContent || model?.coverContent || {};

  const rawFlatSchedule = model?.flatScheduleItems;
  const rawSchedule = model?.schedule;
  const rawGiftAccounts = model?.giftAccounts;
  const rawGift = model?.gift;
  const rawGallery = model?.gallery;
  const rawWishes = model?.wishes;

  const scheduleItems = useMemo(() => {
    const src =
      Array.isArray(rawFlatSchedule) && rawFlatSchedule.length > 0
        ? rawFlatSchedule
        : Array.isArray(rawSchedule)
          ? rawSchedule
          : [];
    return src.slice(0, 5);
  }, [rawFlatSchedule, rawSchedule]);

  const giftAccounts = useMemo(() => {
    if (Array.isArray(rawGiftAccounts) && rawGiftAccounts.length > 0) {
      return rawGiftAccounts;
    }
    return Array.isArray(rawGift) ? rawGift : [];
  }, [rawGiftAccounts, rawGift]);

  const galleryItems = useMemo(
    () => (Array.isArray(rawGallery) ? rawGallery : []),
    [rawGallery]
  );

  const wishesList = useMemo(
    () => (Array.isArray(displayedWishes) ? displayedWishes : Array.isArray(rawWishes) ? rawWishes : []),
    [displayedWishes, rawWishes]
  );

  const safeGiftIdx = giftAccounts.length > 0 ? giftSlideIdx % giftAccounts.length : 0;
  const safeGalleryIdx =
    galleryItems.length > 0
      ? ((gallerySlideIdx % galleryItems.length) + galleryItems.length) % galleryItems.length
      : 0;
  const safeWishIdx = wishesList.length > 0 ? wishSlideIdx % wishesList.length : 0;

  const activeGift = giftAccounts[safeGiftIdx] || null;
  const activePhoto = galleryItems[safeGalleryIdx] || null;
  const activeWish = wishesList[safeWishIdx] || null;
  const activeQrValue = activeGift
    ? activeGift.qrValue || activeGift.number || activeGift.account || "KHQR"
    : "";

  const goGalleryPrev = useCallback(() => {
    const total = galleryItems.length;
    if (total <= 1) return;
    setGallerySlideIdx((i) => (i - 1 + total) % total);
  }, [galleryItems.length]);

  const goGalleryNext = useCallback(() => {
    const total = galleryItems.length;
    if (total <= 1) return;
    setGallerySlideIdx((i) => (i + 1) % total);
  }, [galleryItems.length]);

  const visibleGallerySlides = useMemo(() => {
    const total = galleryItems.length;
    if (total === 0) return [];
    const slides = [];
    for (let idx = 0; idx < total; idx += 1) {
      const offset = getCircularSlideOffset(idx, safeGalleryIdx, total);
      // Mount active 3 visible cards + up to 1 off-stage buffer card per side for silky gliding
      if (Math.abs(offset) <= 2) {
        const item = galleryItems[idx] || {};
        const src = item.src || item.url || item.thumbnail || "";
        const caption =
          item.caption || (english ? item.captionEn || item.captionKm : item.captionKm || item.captionEn) || "";
        const alt = item.alt || caption || `${t("រូបភាពមង្គលការ", "Wedding photo")} ${idx + 1}`;
        let roleClass = offset < 0 ? "is-far-prev" : "is-far-next";
        let testId = undefined;
        if (offset === -1) {
          roleClass = "is-prev";
          testId = "angkor-sunrise-gallery-slide-prev";
        } else if (offset === 0) {
          roleClass = "is-center";
          testId = "angkor-sunrise-gallery-slide-center";
        } else if (offset === 1) {
          roleClass = "is-next";
          testId = "angkor-sunrise-gallery-slide-next";
        }
        slides.push({ idx, offset, src, caption, alt, roleClass, testId });
      }
    }
    return slides;
  }, [galleryItems, safeGalleryIdx, english, t]);

  useEffect(() => {
    if (activeStationIdx !== 2) {
      galleryDragRef.current = null;
      suppressGalleryClickRef.current = false;
      setIsDraggingGallery(false);
      setGalleryDragOffsetPx(0);
    }
  }, [activeStationIdx]);

  const resetGalleryDrag = useCallback(() => {
    galleryDragRef.current = null;
    setIsDraggingGallery(false);
    setGalleryDragOffsetPx(0);
  }, []);

  const handleGalleryPointerDown = useCallback((event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    suppressGalleryClickRef.current = false;
    galleryDragRef.current = {
      pointerId: event.pointerId ?? "default",
      startX: event.clientX ?? 0,
      startY: event.clientY ?? 0,
      locked: null,
    };
  }, []);

  const handleGalleryPointerMove = useCallback(
    (event) => {
      const drag = galleryDragRef.current;
      const pid = event.pointerId ?? "default";
      if (!drag || drag.pointerId !== pid) return;

      const dx = (event.clientX ?? 0) - drag.startX;
      const dy = (event.clientY ?? 0) - drag.startY;

      if (drag.locked === null) {
        if (Math.abs(dx) > GALLERY_SWIPE_LOCK_PX && Math.abs(dx) > Math.abs(dy)) {
          drag.locked = "x";
          suppressGalleryClickRef.current = true;
          try {
            event.currentTarget.setPointerCapture?.(event.pointerId);
          } catch {
            // Ignore synthetic events without active pointer capture target
          }
          setIsDraggingGallery(true);
        } else if (Math.abs(dy) > GALLERY_SWIPE_LOCK_PX && Math.abs(dy) >= Math.abs(dx)) {
          // Vertical scroll gesture wins; never hijack page scroll
          drag.locked = "y";
          return;
        } else {
          return;
        }
      }

      if (drag.locked === "x") {
        const resistance = galleryItems.length <= 1 ? 0.2 : 1;
        const clamped = Math.max(
          -GALLERY_DRAG_CLAMP_PX,
          Math.min(GALLERY_DRAG_CLAMP_PX, dx * resistance)
        );
        setGalleryDragOffsetPx(clamped);
      }
    },
    [galleryItems.length]
  );

  const handleGalleryPointerUp = useCallback(
    (event) => {
      const drag = galleryDragRef.current;
      const pid = event.pointerId ?? "default";
      if (!drag || drag.pointerId !== pid) return;

      const dx = (event.clientX ?? 0) - drag.startX;
      const wasHorizontal = drag.locked === "x";
      resetGalleryDrag();

      if (wasHorizontal && galleryItems.length > 1) {
        if (dx <= -GALLERY_SWIPE_THRESHOLD_PX) {
          goGalleryNext();
        } else if (dx >= GALLERY_SWIPE_THRESHOLD_PX) {
          goGalleryPrev();
        }
      }
    },
    [galleryItems.length, goGalleryNext, goGalleryPrev, resetGalleryDrag]
  );

  const handleGalleryPointerCancel = useCallback(
    (event) => {
      const drag = galleryDragRef.current;
      const pid = event.pointerId ?? "default";
      if (!drag || drag.pointerId !== pid) return;
      suppressGalleryClickRef.current = false;
      resetGalleryDrag();
    },
    [resetGalleryDrag]
  );

  const handleGalleryKeyDown = useCallback(
    (event) => {
      if (galleryItems.length <= 1) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goGalleryPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goGalleryNext();
      }
    },
    [galleryItems.length, goGalleryPrev, goGalleryNext]
  );

  const handleGallerySlideClick = useCallback(
    (offset) => {
      if (suppressGalleryClickRef.current) {
        suppressGalleryClickRef.current = false;
        return;
      }
      if (offset === -1) {
        goGalleryPrev();
      } else if (offset === 1) {
        goGalleryNext();
      } else if (offset === 0) {
        onSelectGalleryImage?.(safeGalleryIdx);
      }
    },
    [goGalleryPrev, goGalleryNext, onSelectGalleryImage, safeGalleryIdx]
  );

  const handleGalleryImageError = useCallback((src) => {
    if (!src) return;
    setFailedGalleryUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  // Sync Station 1: 3D Program Sign Canvas Texture
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!canRun3D || !ctx?.updateProgramSign) return;
    const coupleFooter = [model?.groomName, model?.brideName].filter(Boolean).join(" & ");
    ctx.updateProgramSign({
      english,
      badgeText: t("ស្ថានីយទី ១ · កម្មវិធីមង្គល", "Station 1 · Wedding Program"),
      headingText: t("កម្មវិធីមង្គលអាពាហ៍ពិពាហ៍", "Wedding Program"),
      items: scheduleItems.map((item) => ({
        time: formatNumerals(item.time || "", numerals),
        title: (english ? item.titleEn || item.title : item.titleKm || item.title) || "",
      })),
      dateText: resolvedDate,
      timeText: resolvedTime,
      footerText: resolvedDate || coupleFooter,
    });
  }, [
    canRun3D,
    sceneVersion,
    fontsReady,
    english,
    numerals,
    scheduleItems,
    resolvedDate,
    resolvedTime,
    model?.groomName,
    model?.brideName,
    t,
  ]);

  // Sync Station 2: 3D KHQR Sign Canvas Texture (rasterizing real SVG QRCode or uploaded qrImage)
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!canRun3D || !ctx?.updateKhqrSign) return;
    const basePayload = {
      english,
      badgeText: t("ស្ថានីយទី ២ · សាលាឆ្វេង KHQR", "Station 2 · Left Pavilion · KHQR"),
      headingText: t("ចំណងដៃអបអរសាទរ", "Wedding Gift · KHQR"),
      emptyText: t(
        "វត្តមានរបស់លោកអ្នកគឺជាចំណងដៃដ៏មានតម្លៃបំផុត។",
        "Your presence is the greatest gift of all."
      ),
    };

    if (!activeGift) {
      ctx.updateKhqrSign({ ...basePayload, hasGift: false });
      return;
    }

    let qrDataUrl = "";
    if (!activeGift.qrImage) {
      const svgEl = qrSourceRef.current?.querySelector("svg");
      if (svgEl && typeof XMLSerializer !== "undefined") {
        const clone = svgEl.cloneNode(true);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.setAttribute("width", "512");
        clone.setAttribute("height", "512");
        const serialized = new XMLSerializer().serializeToString(clone);
        qrDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
      }
    }

    ctx.updateKhqrSign({
      ...basePayload,
      hasGift: true,
      bank: activeGift.bank || "KHQR",
      account: activeGift.account || "",
      number: activeGift.number || "",
      note: activeGift.note || activeGift.currency || "",
      qrImageUrl: activeGift.qrImage || "",
      qrDataUrl,
    });
  }, [canRun3D, sceneVersion, fontsReady, english, activeGift, activeQrValue, t]);

  // Sync Station 4: 3D Right Pavilion Wishes Sign Canvas Texture
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!canRun3D || !ctx?.updateWishesSign) return;
    const total = wishesList.length;
    const counterText =
      total > 1
        ? `${t("ពាក្យជូនពរ", "Wish")} ${formatNumerals(String(safeWishIdx + 1), numerals)} / ${formatNumerals(String(total), numerals)}`
        : "";

    ctx.updateWishesSign({
      english,
      badgeText: t("ស្ថានីយទី ៤ · សាលាស្តាំ ពាក្យជូនពរ", "Station 4 · Right Pavilion · Wishes"),
      headingText: t("ពាក្យជូនពរពីភ្ញៀវកិត្តិយស", "Warmest Blessings"),
      message: activeWish?.message || "",
      author: activeWish?.guestName || activeWish?.author || "",
      counterText,
      emptyText: t(
        "សូមផ្ញើពាក្យជូនពរដល់គូស្វាមីភរិយាថ្មីក្នុងទំព័រធៀប។",
        "Leave your heartfelt blessing inside the invitation."
      ),
    });
  }, [canRun3D, sceneVersion, fontsReady, english, numerals, wishesList, safeWishIdx, activeWish, t]);

  const isScrollTrackActive = isOpen && canRun3D;
  const stagePhase = !isOpen
    ? "gate"
    : !canRun3D
      ? "fallback"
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
        className={`asr-stage-shell${!isOpen ? " is-gate" : " is-open"}${!canRun3D ? " is-fallback" : ""}${effectiveReducedMotion ? " is-reduced-motion" : ""}`}
        data-testid="angkor-sunrise-stage"
        data-stage-phase={stagePhase}
        data-webgl-fallback={canRun3D ? "false" : "true"}
        data-fallback-reason={fallbackReason}
        data-temple-source={canRun3D ? templeSource : "procedural"}
        data-ambient-motion={effectiveReducedMotion ? "reduced" : "active"}
        data-dust-count={canRun3D && !effectiveReducedMotion ? dustCount : 0}
        aria-label={t("អង្គរពេលព្រឹក ៣ឌី", "Angkor Sunrise 3D")}
      >
        {/* 3D WebGL2 Sunrise Canvas (stays mounted as static 3D under reduced-motion; omitted only when WebGL2 unavailable) */}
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
            {reducedMotion && canRun3D && (
              <button
                type="button"
                className="asr-control-pill"
                onClick={() => setMotionOverride((prev) => !prev)}
                aria-pressed={motionOverride}
                aria-label={
                  motionOverride
                    ? t("បិទចលនា 3D", "Pause 3D motion")
                    : t("បើកចលនា 3D", "Play 3D motion")
                }
                data-testid="angkor-sunrise-motion-btn"
              >
                {motionOverride ? (
                  <Pause size={15} aria-hidden="true" />
                ) : (
                  <Play size={15} aria-hidden="true" />
                )}
                <span>{motionOverride ? t("បិទចលនា", "Pause") : t("បើកចលនា", "Motion")}</span>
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

        {/* Offscreen Real QRCode SVG Source for 3D KHQR Sign Rasterization & Save QR Download */}
        {canRun3D && activeGift && !activeGift.qrImage && (
          <div ref={qrSourceRef} className="asr-sr-qr-source" aria-hidden="true">
            <QRCode
              id={`asr-stage-qr-${activeGift.id}`}
              value={activeQrValue}
              size={512}
              level="M"
              fgColor={SUNRISE_SIGN_COLORS.qrFg}
              bgColor={SUNRISE_SIGN_COLORS.qrBg}
            />
          </div>
        )}

        {/* Station Controls & Floating 3-Photo Gallery Carousel (ZERO floating HTML cards at Stations 1,2,4,5!) */}
        {isOpen && canRun3D && activeStationIdx >= 0 && (
          <div
            className={`asr-station-overlay${stationVisible ? " is-visible" : ""}${activeStationIdx === 2 ? " asr-station-overlay--gallery" : ""}${activeStationIdx === 4 ? " asr-station-overlay--finale" : ""}`}
            data-testid={`angkor-sunrise-station-${stationMeta[activeStationIdx]?.id}`}
            role="region"
            aria-live="polite"
          >
            {/* Station 1: Program — Displayed purely on 3D Carved Entrance Sign (sr-only summary) */}
            {activeStationIdx === 0 && (
              <div className="asr-sr-only">
                <h2>{t("កម្មវិធីមង្គលអាពាហ៍ពិពាហ៍", "Wedding Program")}</h2>
                <ul>
                  {scheduleItems.map((item, idx) => (
                    <li key={item.id || idx}>
                      {formatNumerals(item.time || "", numerals)}{" "}
                      {(english ? item.titleEn || item.title : item.titleKm || item.title) || ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Station 2: KHQR — Displayed on 3D Left Pavilion Sign; ONLY compact Save/Bank pills below */}
            {activeStationIdx === 1 && (
              <>
                <div className="asr-sr-only">
                  <h2>{t("ចំណងដៃអបអរសាទរ", "Wedding Gift · KHQR")}</h2>
                  {activeGift && (
                    <p>
                      {activeGift.bank} · {activeGift.account} · {activeGift.number}
                    </p>
                  )}
                </div>
                {activeGift && (
                  <div
                    className="asr-station-controls"
                    data-testid="angkor-sunrise-khqr-controls"
                  >
                    {giftAccounts.length > 1 &&
                      giftAccounts.map((acct, idx) => {
                        const shortBank = String(acct.bank || "KHQR").split("·")[0].trim();
                        const label = acct.currency ? `${shortBank} · ${acct.currency}` : shortBank;
                        return (
                          <button
                            key={acct.id || idx}
                            type="button"
                            className={`asr-stage-pill${idx === safeGiftIdx ? " is-active" : ""}`}
                            aria-pressed={idx === safeGiftIdx}
                            onClick={() => setGiftSlideIdx(idx)}
                            data-testid={`angkor-sunrise-khqr-bank-${idx}`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    <button
                      type="button"
                      className="asr-stage-pill asr-stage-pill--accent"
                      onClick={() => onSaveQr?.(activeGift)}
                      data-testid="angkor-sunrise-station-save-qr"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>{t("រក្សាទុក QR", "Save QR")}</span>
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Station 3: Floating 3-Photo Horizontal Carousel over Open Angkor Wat Temple & Dawn Moat */}
            {activeStationIdx === 2 && (
              <>
                <div className="asr-sr-only">
                  <h2>{t("វិចិត្រសាលរូបភាព", "Gallery")}</h2>
                  {activePhoto && (
                    <p>
                      {activePhoto.caption ||
                        (english ? activePhoto.captionEn : activePhoto.captionKm) ||
                        activePhoto.alt}
                    </p>
                  )}
                </div>
                {galleryItems.length > 0 && (
                  <>
                    <div
                      className={`asr-gallery-carousel${isDraggingGallery ? " is-dragging" : ""}`}
                      style={{ "--asr-drag-x": `${galleryDragOffsetPx}px` }}
                      role="region"
                      aria-roledescription="carousel"
                      aria-label={t("វិចិត្រសាលរូបភាព", "Photo gallery carousel")}
                      tabIndex={0}
                      onKeyDown={handleGalleryKeyDown}
                      onPointerDown={handleGalleryPointerDown}
                      onPointerMove={handleGalleryPointerMove}
                      onPointerUp={handleGalleryPointerUp}
                      onPointerCancel={handleGalleryPointerCancel}
                      data-testid="angkor-sunrise-gallery-carousel"
                    >
                      <div className="asr-gallery-carousel-track">
                        {visibleGallerySlides.map((slide) => {
                          const isCenter = slide.offset === 0;
                          const isOffStage = Math.abs(slide.offset) > 1;
                          const imgFailed = !slide.src || Boolean(failedGalleryUrls[slide.src]);
                          const slideAriaLabel =
                            slide.offset === -1
                              ? `${t("មើលរូបមុន", "Show previous photo")}: ${slide.alt}`
                              : slide.offset === 1
                                ? `${t("មើលរូបបន្ទាប់", "Show next photo")}: ${slide.alt}`
                                : `${t("ពង្រីករូបភាព", "Open photo preview")}: ${slide.alt}`;
                          return (
                            <button
                              key={`asr-gal-${slide.idx}`}
                              type="button"
                              className={`asr-gallery-slide ${slide.roleClass}`}
                              onClick={() => handleGallerySlideClick(slide.offset)}
                              aria-label={slideAriaLabel}
                              aria-current={isCenter ? "true" : undefined}
                              aria-hidden={isOffStage ? "true" : undefined}
                              tabIndex={isOffStage ? -1 : 0}
                              data-slide-index={slide.idx}
                              data-testid={slide.testId}
                            >
                              <span className="asr-gallery-slide-media">
                                {!imgFailed && (
                                  <img
                                    src={slide.src}
                                    alt={isOffStage ? "" : slide.alt}
                                    className="asr-gallery-slide-img"
                                    draggable={false}
                                    loading="eager"
                                    decoding="async"
                                    onError={() => handleGalleryImageError(slide.src)}
                                  />
                                )}
                              </span>
                              {slide.caption && (
                                <span className="asr-gallery-slide-caption">{slide.caption}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className="asr-station-controls"
                      data-testid="angkor-sunrise-gallery-controls"
                    >
                      {galleryItems.length > 1 && (
                        <>
                          <button
                            type="button"
                            className="asr-stage-pill"
                            onClick={goGalleryPrev}
                            data-testid="angkor-sunrise-gallery-prev"
                          >
                            <ChevronLeft size={14} aria-hidden="true" />
                            <span>{t("រូបមុន", "Prev")}</span>
                          </button>
                          <span
                            className="asr-stage-counter"
                            data-testid="angkor-sunrise-gallery-counter"
                          >
                            {safeGalleryIdx + 1} / {galleryItems.length}
                          </span>
                          <button
                            type="button"
                            className="asr-stage-pill"
                            onClick={goGalleryNext}
                            data-testid="angkor-sunrise-gallery-next"
                          >
                            <span>{t("រូបបន្ទាប់", "Next")}</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="asr-stage-pill asr-stage-pill--accent"
                        onClick={() => onSelectGalleryImage?.(safeGalleryIdx)}
                        data-testid="angkor-sunrise-station-photo-btn"
                      >
                        <Maximize2 size={14} aria-hidden="true" />
                        <span>{t("ពង្រីក", "Zoom")}</span>
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {/* Station 4: Wishes — Displayed on 3D Right Pavilion Sign; ONLY compact Prev/Next pills below */}
            {activeStationIdx === 3 && (
              <>
                <div className="asr-sr-only">
                  <h2>{t("ពាក្យជូនពរពីភ្ញៀវកិត្តិយស", "Warmest Blessings")}</h2>
                  {activeWish && (
                    <p>
                      {activeWish.message} — {activeWish.guestName || activeWish.author}
                    </p>
                  )}
                </div>
                {wishesList.length > 1 && (
                  <div
                    className="asr-station-controls"
                    data-testid="angkor-sunrise-wish-controls"
                  >
                    <button
                      type="button"
                      className="asr-stage-pill"
                      onClick={() =>
                        setWishSlideIdx((i) => (i - 1 + wishesList.length) % wishesList.length)
                      }
                      data-testid="angkor-sunrise-wish-prev"
                    >
                      <ChevronLeft size={14} aria-hidden="true" />
                      <span>{t("សារមុន", "Prev")}</span>
                    </button>
                    <span
                      className="asr-stage-counter"
                      data-testid="angkor-sunrise-wish-counter"
                    >
                      {safeWishIdx + 1} / {wishesList.length}
                    </span>
                    <button
                      type="button"
                      className="asr-stage-pill"
                      onClick={() => setWishSlideIdx((i) => (i + 1) % wishesList.length)}
                      data-testid="angkor-sunrise-wish-next"
                    >
                      <span>{t("សារបន្ទាប់", "Next")}</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Station 5: Final Rise — Large Golden Couple Names Centered Over Temple + Date Below */}
            {activeStationIdx === 4 && (
              <div className="asr-finale-banner" data-testid="angkor-sunrise-finale-banner">
                <div className="asr-finale-center">
                  <p className="asr-finale-kicker">
                    {t("អរុណោទ័យកំពូលប្រាំអង្គរ", "Five Towers at Angkor Sunrise")}
                  </p>
                  <h2 className="asr-finale-names">
                    <span className="asr-finale-name-part">{model?.groomName}</span>
                    <span className="asr-finale-amp" aria-hidden="true">
                      &amp;
                    </span>
                    <span className="asr-finale-name-part">{model?.brideName}</span>
                  </h2>
                  {(resolvedDate || model?.venueName) && (
                    <p className="asr-finale-meta">
                      {[resolvedDate, resolvedTime].filter(Boolean).join(" · ")}
                      {model?.venueName && (
                        <>
                          {(resolvedDate || resolvedTime) && <span className="asr-finale-meta-sep"> · </span>}
                          <span>{model.venueName}</span>
                        </>
                      )}
                    </p>
                  )}
                </div>
                <div className="asr-finale-cta">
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
  forceWebGLFallback: PropTypes.bool,
  coverContent: PropTypes.object,
  onSelectGalleryImage: PropTypes.func,
  onSaveQr: PropTypes.func,
  onJumpToFlat: PropTypes.func,
  formattedDate: PropTypes.string,
  formattedTime: PropTypes.string,
  displayedWishes: PropTypes.array,
  replaySignal: PropTypes.number,
};
