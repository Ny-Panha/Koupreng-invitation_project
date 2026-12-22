import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import * as THREE from "three";
import { QRCode } from "react-qr-code";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FastForward,
  Gift,
  Heart,
  Image as ImageIcon,
  Maximize2,
  MessageSquareHeart,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import CoverBackground from "../../shared/Openings/CoverBackground";
import { formatNumerals } from "../../shared/eventDateTime";
import {
  HALL_SIGN_COLORS,
  TOUR_STOPS,
  createKhmerGrandHallScene,
  detectWebGLSupport,
  ensureKhmerSignFontsLoaded,
  evaluateTourPose,
  getHallCameraFov,
  getStationAspectPullback,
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
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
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
      <polygon points="16,16 24,12 20,20 12,24" fill="currentColor" opacity="0.9" />
    </svg>
  );
}

KhmerCornerOrnament.propTypes = {
  className: PropTypes.string,
};

function KhmerTopFinial() {
  return (
    <svg className="kgh-gate-finial" viewBox="0 0 180 34" fill="none" aria-hidden="true">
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
  onSelectGalleryImage,
  onSaveQr,
  webglSupported,
  forceWebGLFallback = false,
  replaySignal = 0,
}) {
  const t = useCallback((km, en) => (english ? en : km), [english]);
  const numerals = english ? "latin" : "khmer";

  const [webglReady, setWebglReady] = useState(() => {
    if (forceWebGLFallback) return false;
    return typeof webglSupported === "boolean" ? webglSupported : detectWebGLSupport();
  });
  const [initFailed, setInitFailed] = useState(false);

  useEffect(() => {
    if (forceWebGLFallback || webglSupported === false) {
      setWebglReady(false);
    } else if (webglSupported === true) {
      setInitFailed(false);
      setWebglReady(true);
    }
  }, [forceWebGLFallback, webglSupported]);

  // phase: "gate" | "curtain" | "glide" | "tour" | "fading"
  const [phase, setPhase] = useState("gate");
  const [curtainsParted, setCurtainsParted] = useState(false);
  const [activeStationIdx, setActiveStationIdx] = useState(-1);
  const [stationVisible, setStationVisible] = useState(false);
  const [giftSlideIdx, setGiftSlideIdx] = useState(0);
  const [gallerySlideIdx, setGallerySlideIdx] = useState(0);
  const [wishSlideIdx, setWishSlideIdx] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const [sceneVersion, setSceneVersion] = useState(0);

  const trackRef = useRef(null);
  const stageWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const qrSourceRef = useRef(null);
  const sceneCtxRef = useRef(null);
  const aspectRef = useRef(16 / 9);
  const isVisibleRef = useRef(true);
  const tabHiddenRef = useRef(typeof document !== "undefined" ? Boolean(document.hidden) : false);
  const phaseRef = useRef("gate");
  const activeStationIdxRef = useRef(-1);
  const stationVisibleRef = useRef(false);
  const targetProgressRef = useRef(0);
  const smoothedProgressRef = useRef(0);

  const canRun3D = webglReady && webglSupported !== false && !forceWebGLFallback;
  const fallbackReason = canRun3D
    ? "none"
    : forceWebGLFallback
      ? "forced"
      : initFailed
        ? "init-error"
        : "no-webgl2";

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
    phaseRef.current = phase;
  }, [phase]);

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
  }, []);

  useEffect(() => {
    if (phase === "gate" || phase === "fading" || !canRun3D) return undefined;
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
  }, [phase, canRun3D, syncProgressFromScroll]);

  const handleSkip = useCallback(() => {
    onSkipToFlatPages?.();
  }, [onSkipToFlatPages]);

  const handleOpenGate = useCallback(() => {
    if (phaseRef.current !== "gate") return;
    // Beat 0.0s: start music immediately inside user click gesture
    onStartMusic?.();

    if (!canRun3D) {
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

    phaseRef.current = "curtain";
    targetProgressRef.current = 0;
    smoothedProgressRef.current = 0;
    setPhase("curtain");
    onGateOpened?.();

    window.setTimeout(() => {
      setCurtainsParted(true);
    }, 180);
    window.setTimeout(() => {
      if (phaseRef.current === "curtain") {
        phaseRef.current = "glide";
        setPhase("glide");
      }
    }, 1350);
  }, [canRun3D, reducedMotion, onStartMusic, onGateOpened, onSkipToFlatPages]);

  // Clicking a station dot or Next smoothly scrolls the guest to that station
  const scrollToStation = useCallback(
    (stationIndex) => {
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
    },
    [reducedMotion]
  );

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

  // Initialize Three.js 3D Hall with live CanvasTextures when WebGL2 is available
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
      setSceneVersion((v) => v + 1);
    } catch (err) {
      console.warn("[KhmerGrandHall3D] WebGL scene init failed:", err);
      setInitFailed(true);
      setWebglReady(false);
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
      ctx.camera.fov = getHallCameraFov(aspect);
      ctx.camera.updateProjectionMatrix();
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
    let disposed = false;
    let rafId = 0;
    let lastNow = performance.now();
    let lowFpsStreak = 0;
    let disableAmbientSway = ctx.lowEnd;

    const initialPose = evaluateTourPose(SCROLL_START_SEC);
    const smoothPos = new THREE.Vector3(...initialPose.pos);
    const smoothLook = new THREE.Vector3(...initialPose.lookAt);
    const targetPosVec = new THREE.Vector3(...initialPose.pos);
    const targetLookVec = new THREE.Vector3(...initialPose.lookAt);
    const offsetVec = new THREE.Vector3();

    const shouldRunRaf = () => !disposed && !tabHiddenRef.current && isVisibleRef.current;

    const stopRaf = () => {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const tick = (now) => {
      rafId = 0;
      if (!shouldRunRaf()) return;

      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (rawDt > 0.065) {
        lowFpsStreak += 1;
        if (lowFpsStreak > 20) disableAmbientSway = true;
      } else {
        lowFpsStreak = Math.max(0, lowFpsStreak - 1);
      }

      const currentPhase = phaseRef.current;
      if (currentPhase !== "gate" && currentPhase !== "fading") {
        const progressAlpha = 1 - Math.exp(-7.5 * dt);
        const diff = targetProgressRef.current - smoothedProgressRef.current;
        smoothedProgressRef.current =
          Math.abs(diff) < 0.00025
            ? targetProgressRef.current
            : smoothedProgressRef.current + diff * progressAlpha;

        const mappedSec = SCROLL_START_SEC + smoothedProgressRef.current * SCROLL_SPAN_SEC;
        const pose = evaluateTourPose(mappedSec);

        targetLookVec.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
        targetPosVec.set(pose.pos[0], pose.pos[1], pose.pos[2]);

        // Aspect-aware pullback & slight vertical headroom so every 3D board clears bottom pills on desktop & mobile
        if (pose.stationIndex >= 0) {
          const pull = getStationAspectPullback(pose.stationIndex, aspectRef.current);
          offsetVec.subVectors(targetPosVec, targetLookVec).multiplyScalar(pull.distanceScale);
          targetLookVec.y += pull.lookOffsetY;
          targetPosVec.copy(targetLookVec).add(offsetVec);
          targetPosVec.y += pull.lookOffsetY * 0.28;
        }

        const camAlpha = 1 - Math.exp(-10.5 * dt);
        smoothPos.lerp(targetPosVec, camAlpha);
        smoothLook.lerp(targetLookVec, camAlpha);

        ctx.camera.position.copy(smoothPos);
        ctx.camera.lookAt(smoothLook);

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
      }

      if (!reducedMotion && !disableAmbientSway && ctx.chandeliers?.length) {
        const sway = Math.sin(now * 0.0008) * 0.015;
        ctx.chandeliers.forEach((ch, idx) => {
          ch.rotation.y = sway * (idx % 2 === 0 ? 1 : -1);
        });
      }

      ctx.renderer.render(ctx.scene, ctx.camera);

      if (shouldRunRaf()) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startRaf = () => {
      if (rafId || !shouldRunRaf()) return;
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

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

    startRaf();

    return () => {
      disposed = true;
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

  const scheduleItems = useMemo(
    () => (Array.isArray(model.flatScheduleItems) ? model.flatScheduleItems : []),
    [model.flatScheduleItems]
  );
  const giftAccounts = useMemo(
    () => (Array.isArray(model.giftAccounts) ? model.giftAccounts : []),
    [model.giftAccounts]
  );
  const galleryItems = useMemo(
    () => (Array.isArray(model.gallery) ? model.gallery : []),
    [model.gallery]
  );
  const wishesList = useMemo(
    () => (Array.isArray(displayedWishes) ? displayedWishes : []),
    [displayedWishes]
  );

  const safeGiftIdx = giftAccounts.length ? giftSlideIdx % giftAccounts.length : 0;
  const safeGalleryIdx = galleryItems.length ? gallerySlideIdx % galleryItems.length : 0;
  const safeWishIdx = wishesList.length ? wishSlideIdx % wishesList.length : 0;

  const activeGift = giftAccounts[safeGiftIdx] || null;
  const activePhoto = galleryItems[safeGalleryIdx] || null;
  const activeWish = wishesList[safeWishIdx] || null;
  const activeQrValue = activeGift
    ? activeGift.qrValue || activeGift.number || activeGift.account || "KHQR"
    : "";

  // Sync Station 1: Program Easel CanvasTexture
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!canRun3D || !ctx?.updateProgramSign) return;
    const coupleFooter = [model?.groomName, model?.brideName].filter(Boolean).join(" & ");
    ctx.updateProgramSign({
      english,
      badgeText: t("ស្ថានីយទី ១ · កម្មវិធីមង្គលការ", "Station 1 · Wedding Program"),
      headingText: t("របៀបវារៈពិធី", "Wedding Program"),
      items: scheduleItems.map((item) => ({
        time: formatNumerals(item.time || "", numerals),
        title: (english ? item.titleEn || item.title : item.titleKm || item.title) || "",
      })),
      dateText: formattedDate,
      timeText: formattedTime,
      footerText: formattedDate || coupleFooter,
    });
  }, [
    canRun3D,
    sceneVersion,
    fontsReady,
    english,
    numerals,
    scheduleItems,
    formattedDate,
    formattedTime,
    model?.groomName,
    model?.brideName,
    t,
  ]);

  // Sync Station 2: KHQR Plaque CanvasTexture (rasterizes offscreen SVG QRCode or uploaded qrImage)
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!canRun3D || !ctx?.updateKhqrSign) return;
    const basePayload = {
      english,
      badgeText: t("ស្ថានីយទី ២ · ចំណងដៃ KHQR", "Station 2 · KHQR Gift"),
      headingText: t("ចំណងដៃអបអរសាទរ", "Wedding Gift"),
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
      currency: activeGift.currency || "",
      account: activeGift.account || "",
      number: activeGift.number || "",
      note: activeGift.note || "",
      qrImageUrl: activeGift.qrImage || "",
      qrDataUrl,
    });
  }, [canRun3D, sceneVersion, fontsReady, english, activeGift, activeQrValue, t]);

  // Sync Station 3: Gallery Easel CanvasTexture (full-res portrait inside gold double mat)
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!canRun3D || !ctx?.updateGallerySign) return;
    const total = galleryItems.length;
    const counterText =
      total > 1
        ? `${formatNumerals(String(safeGalleryIdx + 1), numerals)} / ${formatNumerals(String(total), numerals)}`
        : "";
    const coupleText = [model?.groomName, model?.brideName].filter(Boolean).join(" & ");
    const caption = activePhoto
      ? activePhoto.caption || (english ? activePhoto.captionEn : activePhoto.captionKm) || ""
      : "";

    ctx.updateGallerySign({
      english,
      badgeText: t("ស្ថានីយទី ៣ · រូបភាពគូស្នេហ៍", "Station 3 · Portrait Gallery"),
      src: activePhoto?.src || activePhoto?.thumbnail || "",
      caption,
      counterText,
      coupleText,
    });
  }, [
    canRun3D,
    sceneVersion,
    fontsReady,
    english,
    numerals,
    galleryItems.length,
    safeGalleryIdx,
    activePhoto,
    model?.groomName,
    model?.brideName,
    t,
  ]);

  // Sync Station 4: Wishes Monitor CanvasTexture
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
      badgeText: t("ស្ថានីយទី ៤ · ផ្ទាំងពាក្យជូនពរ", "Station 4 · Guest Wishes"),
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

  const isScrollTrackActive = phase !== "gate" && phase !== "fading" && canRun3D;
  const ActiveStationIcon = activeStationIdx >= 0 ? stationMeta[activeStationIdx]?.icon : null;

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
        {/* 3D WebGL2 Hall Canvas (omitted when WebGL2 unavailable or reduced-motion) */}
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
                aria-label={
                  musicPlaying ? t("បិទតន្ត្រី", "Mute music") : t("បើកតន្ត្រី", "Play music")
                }
                data-testid="khmer-grand-hall-music-btn"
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
                      <span className="kgh-gate-guest-label">
                        {t("សូមគោរពអញ្ជើញ", "Cordially Inviting")}
                      </span>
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
          <div
            className="kgh-glide-banner"
            role="status"
            aria-live="polite"
            data-testid="khmer-grand-hall-scroll-hint"
          >
            <span>
              {t("អូសចុះក្រោមដើម្បីដើរចូលសាល 3D", "Scroll down to walk through the 3D Hall")}
            </span>
            <ChevronDown size={16} className="kgh-scroll-chevron" aria-hidden="true" />
          </div>
        )}

        {/* Offscreen Real QRCode SVG Source for 3D KHQR Plaque Rasterization & Save QR */}
        {canRun3D && activeGift && !activeGift.qrImage && (
          <div ref={qrSourceRef} className="kgh-sr-qr-source" aria-hidden="true">
            <QRCode
              id={`kgh-stage-qr-${activeGift.id}`}
              value={activeQrValue}
              size={512}
              level="M"
              fgColor={HALL_SIGN_COLORS.qrFg}
              bgColor={HALL_SIGN_COLORS.qrBg}
            />
          </div>
        )}

        {/* Compact Bottom Pill Controls (ZERO opaque cards covering the 3D easels/tables!) */}
        {phase === "tour" && activeStationIdx >= 0 && (
          <div
            className={`kgh-station-overlay${stationVisible ? " is-visible" : ""}${activeStationIdx === 4 ? " kgh-station-overlay--finale" : ""}`}
            data-testid={`khmer-grand-hall-station-${stationMeta[activeStationIdx]?.id}`}
            role="region"
            aria-live="polite"
          >
            {/* Station 1: Program — Rendered directly on 3D Easel; subtle station pill only */}
            {activeStationIdx === 0 && (
              <>
                <div className="kgh-sr-only">
                  <h2>{t("របៀបវារៈពិធី", "Wedding Program")}</h2>
                  <ul>
                    {scheduleItems.map((item, idx) => (
                      <li key={item.id || idx}>
                        {formatNumerals(item.time || "", numerals)}{" "}
                        {(english ? item.titleEn || item.title : item.titleKm || item.title) || ""}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="kgh-station-controls" data-testid="khmer-grand-hall-program-controls">
                  <span className="kgh-stage-label-pill">
                    {ActiveStationIcon && <ActiveStationIcon size={14} aria-hidden="true" />}
                    <span>{t("ស្ថានីយទី ១ · កម្មវិធីមង្គលការ", "Station 1 · Wedding Program")}</span>
                  </span>
                </div>
              </>
            )}

            {/* Station 2: KHQR — Rendered directly on 3D Table Plaque; compact Bank + Save QR pills */}
            {activeStationIdx === 1 && (
              <>
                <div className="kgh-sr-only">
                  <h2>{t("ចំណងដៃអបអរសាទរ", "Wedding Gift · KHQR")}</h2>
                  {activeGift && (
                    <p>
                      {activeGift.bank} · {activeGift.account} · {activeGift.number}
                    </p>
                  )}
                </div>
                {activeGift && (
                  <div className="kgh-station-controls" data-testid="khmer-grand-hall-khqr-controls">
                    {giftAccounts.length > 1 &&
                      giftAccounts.map((acct, idx) => {
                        const shortBank = String(acct.bank || "KHQR").split("·")[0].trim();
                        const label = acct.currency ? `${shortBank} · ${acct.currency}` : shortBank;
                        return (
                          <button
                            key={acct.id || idx}
                            type="button"
                            className={`kgh-stage-pill${idx === safeGiftIdx ? " is-active" : ""}`}
                            aria-pressed={idx === safeGiftIdx}
                            onClick={() => setGiftSlideIdx(idx)}
                            data-testid={`khmer-grand-hall-khqr-bank-${idx}`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    <button
                      type="button"
                      className="kgh-stage-pill kgh-stage-pill--accent"
                      onClick={() => onSaveQr?.(activeGift)}
                      data-testid="khmer-grand-hall-station-save-qr"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>{t("រក្សាទុក QR", "Save QR")}</span>
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Station 3: Gallery — Rendered directly on 3D Gold-Matted Easel; compact Prev/Counter/Next/Zoom pills */}
            {activeStationIdx === 2 && (
              <>
                <div className="kgh-sr-only">
                  <h2>{t("ផ្ទាំងរូបភាពគូស្នេហ៍", "Portrait Gallery")}</h2>
                  {activePhoto && <p>{activePhoto.caption || activePhoto.alt}</p>}
                </div>
                {galleryItems.length > 0 && (
                  <div
                    className="kgh-station-controls"
                    data-testid="khmer-grand-hall-gallery-controls"
                  >
                    {galleryItems.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="kgh-stage-pill"
                          onClick={() =>
                            setGallerySlideIdx(
                              (i) => (i - 1 + galleryItems.length) % galleryItems.length
                            )
                          }
                          data-testid="khmer-grand-hall-gallery-prev"
                        >
                          <ChevronLeft size={14} aria-hidden="true" />
                          <span>{t("រូបមុន", "Prev")}</span>
                        </button>
                        <span
                          className="kgh-stage-counter"
                          data-testid="khmer-grand-hall-gallery-counter"
                        >
                          {safeGalleryIdx + 1} / {galleryItems.length}
                        </span>
                        <button
                          type="button"
                          className="kgh-stage-pill"
                          onClick={() => setGallerySlideIdx((i) => (i + 1) % galleryItems.length)}
                          data-testid="khmer-grand-hall-gallery-next"
                        >
                          <span>{t("រូបបន្ទាប់", "Next")}</span>
                          <ChevronRight size={14} aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="kgh-stage-pill kgh-stage-pill--accent"
                      onClick={() => onSelectGalleryImage?.(safeGalleryIdx)}
                      data-testid="khmer-grand-hall-gallery-zoom"
                    >
                      <Maximize2 size={14} aria-hidden="true" />
                      <span>{t("ពង្រីក", "Zoom")}</span>
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Station 4: Wishes — Rendered directly on 3D Landscape Monitor; compact Prev/Counter/Next pills */}
            {activeStationIdx === 3 && (
              <>
                <div className="kgh-sr-only">
                  <h2>{t("ពាក្យជូនពរពីភ្ញៀវកិត្តិយស", "Warmest Blessings")}</h2>
                  {activeWish && (
                    <p>
                      {activeWish.message} — {activeWish.guestName || activeWish.author}
                    </p>
                  )}
                </div>
                {wishesList.length > 1 && (
                  <div className="kgh-station-controls" data-testid="khmer-grand-hall-wish-controls">
                    <button
                      type="button"
                      className="kgh-stage-pill"
                      onClick={() =>
                        setWishSlideIdx((i) => (i - 1 + wishesList.length) % wishesList.length)
                      }
                      data-testid="khmer-grand-hall-wish-prev"
                    >
                      <ChevronLeft size={14} aria-hidden="true" />
                      <span>{t("សារមុន", "Prev")}</span>
                    </button>
                    <span className="kgh-stage-counter" data-testid="khmer-grand-hall-wish-counter">
                      {safeWishIdx + 1} / {wishesList.length}
                    </span>
                    <button
                      type="button"
                      className="kgh-stage-pill"
                      onClick={() => setWishSlideIdx((i) => (i + 1) % wishesList.length)}
                      data-testid="khmer-grand-hall-wish-next"
                    >
                      <span>{t("សារបន្ទាប់", "Next")}</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Station 5: Grand Stage Finale — Glowing Antique-Gold Couple Names Centered Over Velvet Arch */}
            {activeStationIdx === 4 && (
              <div className="kgh-finale-banner" data-testid="khmer-grand-hall-finale-banner">
                <div className="kgh-finale-scrim" aria-hidden="true" />
                <div className="kgh-finale-center">
                  <p className="kgh-finale-kicker">
                    <Heart size={14} aria-hidden="true" />
                    <span>{t("ឆាកមង្គលអាពាហ៍ពិពាហ៍", "Grand Wedding Stage")}</span>
                  </p>
                  <h2 className="kgh-finale-names">
                    <span className="kgh-finale-name-part">{model.groomName}</span>
                    <span className="kgh-finale-amp" aria-hidden="true">
                      &amp;
                    </span>
                    <span className="kgh-finale-name-part">{model.brideName}</span>
                  </h2>
                  {(formattedDate || model.venueName) && (
                    <p className="kgh-finale-meta">
                      {[formattedDate, formattedTime].filter(Boolean).join(" · ")}
                      {model.venueName && (
                        <>
                          {(formattedDate || formattedTime) && (
                            <span className="kgh-finale-meta-sep"> · </span>
                          )}
                          <span>{model.venueName}</span>
                        </>
                      )}
                    </p>
                  )}
                </div>
                <div className="kgh-finale-cta">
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
              </div>
            )}
          </div>
        )}

        {/* Always-visible Bottom Station Dots & Next Button */}
        {phase !== "gate" && phase !== "fading" && (
          <div className="kgh-tour-dock" data-testid="khmer-grand-hall-tour-dock">
            <div
              className="kgh-station-dots"
              role="tablist"
              aria-label={t("ស្ថានីយក្នុងសាល 3D", "3D Hall Stations")}
            >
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
  onSelectGalleryImage: PropTypes.func,
  onSaveQr: PropTypes.func,
  webglSupported: PropTypes.bool,
  forceWebGLFallback: PropTypes.bool,
  replaySignal: PropTypes.number,
};
