import { memo, useCallback, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import DoorwayEnvironment3D from "./DoorwayEnvironment3D";
import DoubleDoor3D from "./DoubleDoor3D";
import GoldenKey3D from "./GoldenKey3D";
import GoldenParticleStream3D from "./GoldenParticleStream3D";
import {
  DEFAULT_OPENING_DURATION_MS,
  evaluateOpeningPose,
  hasWebGLSupport,
} from "./opening3DMath";
import { useGoldenTextures } from "./useGoldenTextures";

const CANVAS_DPR = [1, 1.25];
const CANVAS_PERFORMANCE = { min: 0.75 };
const CAMERA_CONFIG = { fov: 44, near: 0.1, far: 45, position: [0, 2.02, 7.1] };
const GL_CONFIG = {
  antialias: true,
  stencil: true,
  alpha: false,
  powerPreference: "high-performance",
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.08,
};
const FOG_ARGS = ["#0b241c", 13, 28];
const BG_COLOR_ARGS = ["#0b241c"];

function OpeningChoreographer({
  textures,
  started,
  completed,
  durationMs,
  replaySignal,
  reducedMotion,
  onStageChange,
  onUnlockClick,
  onDoorOpenStart,
  onComplete,
  onPoseSample,
}) {
  const { camera, size } = useThree();
  const lookTarget = useRef(new THREE.Vector3(0, 1.8, 0));
  const elapsedSecRef = useRef(0);
  const lastStageRef = useRef(started ? "settle" : "idle");
  const unlockFiredRef = useRef(false);
  const doorFiredRef = useRef(false);
  const completeFiredRef = useRef(false);
  const callbacksRef = useRef({
    onStageChange,
    onUnlockClick,
    onDoorOpenStart,
    onComplete,
    onPoseSample,
  });
  useEffect(() => {
    callbacksRef.current = {
      onStageChange,
      onUnlockClick,
      onDoorOpenStart,
      onComplete,
      onPoseSample,
    };
  }, [onStageChange, onUnlockClick, onDoorOpenStart, onComplete, onPoseSample]);

  const poseRef = useRef(
    evaluateOpeningPose({
      started: false,
      completed: false,
      progress: 0,
      idleTime: 0,
      aspect: size.width / Math.max(1, size.height),
    })
  );

  useEffect(() => {
    if (!started) {
      elapsedSecRef.current = 0;
      lastStageRef.current = "idle";
      unlockFiredRef.current = false;
      doorFiredRef.current = false;
      completeFiredRef.current = false;
    }
  }, [started, replaySignal]);

  useFrame(({ clock }, delta) => {
    const aspect = size.width / Math.max(1, size.height);
    const totalSec = Math.max(1.2, durationMs / 1000);
    let progress = 0;

    if (started && !completed) {
      // Clamp delta cleanly for high-refresh displays (120/144Hz) while keeping
      // slower software WebGL environments progressing deterministically.
      elapsedSecRef.current += Math.min(Math.max(delta, 0.002), 0.16);
      progress = Math.min(1, Math.max(0, elapsedSecRef.current / totalSec));
    } else if (completed) {
      progress = 1;
    }

    const pose = evaluateOpeningPose({
      started,
      completed,
      progress,
      idleTime: reducedMotion ? 0 : clock.getElapsedTime(),
      aspect,
      fovDeg: camera.fov || 44,
    });

    poseRef.current = pose;

    camera.position.set(pose.camera.pos[0], pose.camera.pos[1], pose.camera.pos[2]);
    lookTarget.current.set(pose.camera.lookAt[0], pose.camera.lookAt[1], pose.camera.lookAt[2]);
    camera.lookAt(lookTarget.current);

    const cb = callbacksRef.current;
    if (cb.onPoseSample) {
      cb.onPoseSample(pose, progress);
    }

    if (pose.stage !== lastStageRef.current) {
      lastStageRef.current = pose.stage;
      cb.onStageChange?.(pose.stage, pose.doorsOpen);
    }

    if (started && !unlockFiredRef.current && progress >= 0.44) {
      unlockFiredRef.current = true;
      cb.onUnlockClick?.();
    }
    if (started && !doorFiredRef.current && progress >= 0.60) {
      doorFiredRef.current = true;
      cb.onDoorOpenStart?.();
    }
    if (started && !completeFiredRef.current && progress >= 1) {
      completeFiredRef.current = true;
      cb.onComplete?.();
    }
  });

  return (
    <>
      <fog attach="fog" args={FOG_ARGS} />
      <DoorwayEnvironment3D textures={textures} poseRef={poseRef} reducedMotion={reducedMotion} />
      <DoubleDoor3D
        doorLeftTex={textures?.doorLeft || null}
        doorRightTex={textures?.doorRight || null}
        poseRef={poseRef}
      />
      <GoldenKey3D poseRef={poseRef} />
      <GoldenParticleStream3D poseRef={poseRef} reducedMotion={reducedMotion} />
    </>
  );
}

OpeningChoreographer.propTypes = {
  textures: PropTypes.object.isRequired,
  started: PropTypes.bool.isRequired,
  completed: PropTypes.bool.isRequired,
  durationMs: PropTypes.number.isRequired,
  replaySignal: PropTypes.number.isRequired,
  reducedMotion: PropTypes.bool,
  onStageChange: PropTypes.func,
  onUnlockClick: PropTypes.func,
  onDoorOpenStart: PropTypes.func,
  onComplete: PropTypes.func,
  onPoseSample: PropTypes.func,
};

const GoldenResidence3DScene = memo(function GoldenResidence3DScene({
  assets,
  started = false,
  completed = false,
  durationMs = DEFAULT_OPENING_DURATION_MS,
  replaySignal = 0,
  reducedMotion = false,
  onStageChange,
  onUnlockClick,
  onDoorOpenStart,
  onComplete,
  onPoseSample,
}) {
  const webglReady = hasWebGLSupport();
  const { ready: texturesReady, textures } = useGoldenTextures(webglReady ? assets : {});
  const contextCanvasRef = useRef(null);

  const handleContextLost = useCallback((event) => {
    event.preventDefault();
  }, []);

  const handleCanvasCreated = useCallback(
    ({ gl }) => {
      const domEl = gl?.domElement;
      if (!domEl) return;
      if (contextCanvasRef.current && contextCanvasRef.current !== domEl) {
        contextCanvasRef.current.removeEventListener("webglcontextlost", handleContextLost);
      }
      contextCanvasRef.current = domEl;
      domEl.addEventListener("webglcontextlost", handleContextLost, false);
    },
    [handleContextLost]
  );

  useEffect(() => {
    return () => {
      contextCanvasRef.current?.removeEventListener("webglcontextlost", handleContextLost);
      contextCanvasRef.current = null;
    };
  }, [handleContextLost]);

  if (!webglReady) {
    return (
      <div
        className="gr-3d-canvas-fallback"
        data-testid="gr-3d-canvas-fallback"
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className="gr-3d-canvas-wrap"
      data-testid="gr-3d-canvas"
      data-textures-ready={texturesReady ? "true" : "false"}
      aria-hidden="true"
    >
      <Canvas
        dpr={CANVAS_DPR}
        performance={CANVAS_PERFORMANCE}
        frameloop={reducedMotion && !started ? "demand" : "always"}
        camera={CAMERA_CONFIG}
        gl={GL_CONFIG}
        shadows={false}
        onCreated={handleCanvasCreated}
      >
        <color attach="background" args={BG_COLOR_ARGS} />
        {texturesReady && (
          <OpeningChoreographer
            textures={textures}
            started={started}
            completed={completed}
            durationMs={durationMs}
            replaySignal={replaySignal}
            reducedMotion={reducedMotion}
            onStageChange={onStageChange}
            onUnlockClick={onUnlockClick}
            onDoorOpenStart={onDoorOpenStart}
            onComplete={onComplete}
            onPoseSample={onPoseSample}
          />
        )}
      </Canvas>
    </div>
  );
});

GoldenResidence3DScene.propTypes = {
  assets: PropTypes.object.isRequired,
  started: PropTypes.bool,
  completed: PropTypes.bool,
  durationMs: PropTypes.number,
  replaySignal: PropTypes.number,
  reducedMotion: PropTypes.bool,
  onStageChange: PropTypes.func,
  onUnlockClick: PropTypes.func,
  onDoorOpenStart: PropTypes.func,
  onComplete: PropTypes.func,
  onPoseSample: PropTypes.func,
};

export default GoldenResidence3DScene;
