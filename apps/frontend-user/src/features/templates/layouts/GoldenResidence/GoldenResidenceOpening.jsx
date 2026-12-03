import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { KeyRound, SkipForward, Sparkles, Volume2, VolumeX } from "lucide-react";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { safeImageUrl } from "../../shared/invitationFeatures";
import GoldenResidence3DScene from "./opening3d/GoldenResidence3DScene";
import { DEFAULT_OPENING_DURATION_MS, hasWebGLSupport, OPENING_PHASES } from "./opening3d/opening3DMath";

/**
 * Real-Time 3D Interactive Opening for Golden Residence (Three.js + React Three Fiber).
 * Stages over durationMs (default 6200ms):
 *  - idle: hovering sculpted 3D golden key + animated S-curve 3D golden particles
 *  - settle -> align -> insert -> turn -> click -> withdraw (doors remain closed)
 *  - doors: left & right 3D mahogany doors swing open inward around brass hinges
 *  - push -> reveal: 3D camera advances physically through the open doorway into the home
 */
export default function GoldenResidenceOpening({
  model,
  content = {},
  english = false,
  preview = false,
  startClosed = true,
  soundEnabled = true,
  onToggleSound,
  onComplete,
  onOpenStart,
  replaySignal = 0,
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [started, setStarted] = useState(false);
  const [stage, setStage] = useState(startClosed ? "idle" : "completed");
  const [doorsOpen, setDoorsOpen] = useState(!startClosed);
  const [localReplay, setLocalReplay] = useState(0);

  const timersRef = useRef([]);
  const unlockAudioRef = useRef(null);
  const doorAudioRef = useRef(null);
  const completedRef = useRef(!startClosed);
  const lastReplayRef = useRef(replaySignal);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    if (replaySignal !== lastReplayRef.current) {
      lastReplayRef.current = replaySignal;
      clearTimers();
      completedRef.current = false;
      setStarted(false);
      setStage("idle");
      setDoorsOpen(false);
      setLocalReplay((s) => s + 1);
    }
  }, [replaySignal, clearTimers]);

  useEffect(() => {
    completedRef.current = stage === "completed";
  }, [stage]);

  // Lock page scroll while cover gate is active in non-preview mode
  useEffect(() => {
    if (preview || stage === "completed" || typeof document === "undefined") {
      return undefined;
    }
    const prevOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [preview, stage]);

  const finishOpening = useCallback(() => {
    clearTimers();
    if (completedRef.current) return;
    completedRef.current = true;
    setStarted(false);
    setStage("completed");
    setDoorsOpen(true);
    onComplete?.();
  }, [clearTimers, onComplete]);

  const playSfx = useCallback(
    (ref, volume = 0.7) => {
      if (!soundEnabled || !ref.current) return;
      try {
        ref.current.currentTime = 0;
        ref.current.volume = volume;
        void ref.current.play().catch(() => {});
      } catch {
        // Ignore browser autoplay block
      }
    },
    [soundEnabled]
  );

  const durationMs = model.animation?.durationMs || DEFAULT_OPENING_DURATION_MS;

  const handleOpen = useCallback(() => {
    if (started || stage !== "idle") return;
    onOpenStart?.();

    if (reducedMotion) {
      finishOpening();
      return;
    }

    setStarted(true);
    setStage("settle");
    setDoorsOpen(false);

    // Non-WebGL test fallback (Happy DOM / JSDOM) advances stages deterministically
    if (!hasWebGLSupport()) {
      for (const phase of OPENING_PHASES) {
        if (phase.name === "settle") continue;
        const ms = Math.round(phase.start * durationMs);
        timersRef.current.push(
          window.setTimeout(() => {
            setStage(phase.name);
            if (phase.name === "click") playSfx(unlockAudioRef, 0.78);
            if (phase.name === "doors") {
              setDoorsOpen(true);
              playSfx(doorAudioRef, 0.62);
            }
          }, ms)
        );
      }
      timersRef.current.push(window.setTimeout(() => finishOpening(), durationMs));
    }
  }, [started, stage, reducedMotion, durationMs, onOpenStart, playSfx, finishOpening]);

  const sceneAssets = useMemo(() => {
    const customBg = safeImageUrl(
      content.coverBackgroundImage || content.design?.coverBackgroundImage || ""
    );
    return {
      ...model.assets,
      background: customBg || model.assets.background,
    };
  }, [content.coverBackgroundImage, content.design?.coverBackgroundImage, model.assets]);

  const handleStageChange = useCallback((nextStage, nextDoorsOpen) => {
    setStage(nextStage);
    setDoorsOpen(nextDoorsOpen);
  }, []);

  const handleUnlockClick = useCallback(() => {
    playSfx(unlockAudioRef, 0.78);
  }, [playSfx]);

  const handleDoorOpenStart = useCallback(() => {
    playSfx(doorAudioRef, 0.62);
  }, [playSfx]);

  if (stage === "completed") {
    return null;
  }

  const subtitle = english ? "You Are Cordially Invited" : "សូមគោរពអញ្ជើញ";
  const eventTitle = model.title || (english ? "Housewarming Celebration" : "ពិធីសិរីមង្គលឡើងផ្ទះថ្មី");
  const openBtnLabel = english ? "Open Invitation" : "បើកសំបុត្រអញ្ជើញ";
  const skipLabel = english ? "Skip Intro" : "រំលង";

  const hideBottomUi = doorsOpen;

  return (
    <section
      className={`gr-opening gr-opening--${stage}${preview ? " gr-opening--preview" : ""}`}
      data-opening-stage={stage}
      data-doors-open={doorsOpen ? "true" : "false"}
      data-testid="golden-residence-opening"
      aria-label={english ? "Golden Residence 3D Invitation Cover" : "ក្របសំបុត្រអញ្ជើញវិមានមាស 3D"}
    >
      <GoldenResidence3DScene
        assets={sceneAssets}
        started={started}
        completed={false}
        durationMs={durationMs}
        replaySignal={replaySignal + localReplay}
        reducedMotion={reducedMotion}
        onStageChange={handleStageChange}
        onUnlockClick={handleUnlockClick}
        onDoorOpenStart={handleDoorOpenStart}
        onComplete={finishOpening}
      />

      {/* Top right controls: Sound & Skip */}
      <div className="gr-opening-top-controls">
        {onToggleSound && (
          <button
            type="button"
            className="gr-cover-pill-btn"
            onClick={onToggleSound}
            aria-label={soundEnabled ? (english ? "Mute sound" : "បិទសំឡេង") : (english ? "Enable sound" : "បើកសំឡេង")}
          >
            {soundEnabled ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
            <span>{soundEnabled ? (english ? "Sound On" : "មានសំឡេង") : (english ? "Muted" : "បិទសំឡេង")}</span>
          </button>
        )}
        <button
          type="button"
          className="gr-cover-pill-btn"
          onClick={finishOpening}
          data-testid="golden-residence-skip"
        >
          <SkipForward size={15} aria-hidden="true" />
          <span>{skipLabel}</span>
        </button>
      </div>

      {/* Dynamic HTML Typography & Open Button */}
      <div className={`gr-opening-ui${hideBottomUi ? " is-hidden" : ""}`}>
        <div className="gr-opening-copy">
          <p className="gr-opening-kicker">
            <Sparkles size={14} aria-hidden="true" />
            <span>{subtitle}</span>
          </p>
          <h1 className="gr-opening-title">{eventTitle}</h1>
          <div className="gr-opening-guest-plaque">
            <span className="gr-opening-guest-label">
              {english ? "Honored Guest" : "សូមគោរពអញ្ជើញ"}
            </span>
            <strong className="gr-opening-guest-name" data-testid="golden-residence-guest-name">
              {model.guestName}
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="gr-open-btn"
          onClick={handleOpen}
          disabled={started || stage !== "idle"}
          data-testid="golden-residence-open-btn"
        >
          <KeyRound size={18} aria-hidden="true" />
          <span>{openBtnLabel}</span>
        </button>
      </div>

      {/* SFX Audio elements */}
      <audio ref={unlockAudioRef} src={model.assets.unlockSound || undefined} preload="auto" />
      <audio ref={doorAudioRef} src={model.assets.doorOpenSound || undefined} preload="auto" />
    </section>
  );
}

GoldenResidenceOpening.propTypes = {
  model: PropTypes.object.isRequired,
  content: PropTypes.object,
  english: PropTypes.bool,
  preview: PropTypes.bool,
  startClosed: PropTypes.bool,
  soundEnabled: PropTypes.bool,
  onToggleSound: PropTypes.func,
  onComplete: PropTypes.func,
  onOpenStart: PropTypes.func,
  replaySignal: PropTypes.number,
};
