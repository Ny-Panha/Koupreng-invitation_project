import * as THREE from "three";

/**
 * Architectural 3D dimensions (1 unit ≈ 1 meter, Y=0 at marble floor threshold).
 * Derived directly from pixel measurements of door-frame.png (899x1011)
 * and door-left.png / door-right.png (552x1100, 565x1100).
 */
export const ARCH_FRAME_HEIGHT = 4.6;
export const ARCH_FRAME_WIDTH = Number((ARCH_FRAME_HEIGHT * (899 / 1011)).toFixed(3)); // 4.09
export const ARCH_FRAME_FRONT_Z = 0.08;

export const DOOR_WIDTH = 1.125;
export const DOOR_HEIGHT = 3.04;
export const DOOR_THICKNESS = 0.14;
export const DOOR_Z = -0.10; // Center Z of closed door slab (front face at -0.03, back at -0.17)
export const DOOR_FRONT_Z = DOOR_Z + DOOR_THICKNESS / 2; // -0.03
export const DOOR_MAX_OPEN_RAD = THREE.MathUtils.degToRad(102);

// Hinge pivot centers sit on the outer edge of each door leaf
export const LEFT_HINGE_POS = [-DOOR_WIDTH, 0, DOOR_Z];
export const RIGHT_HINGE_POS = [DOOR_WIDTH, 0, DOOR_Z];

// Normalized vertical hinge locations measured on door-left/right.png (from top: 10.9%, 48.1%, 85.4%)
export const HINGE_Y_LEVELS = [
  Number((DOOR_HEIGHT * (1 - 0.854)).toFixed(3)),
  Number((DOOR_HEIGHT * (1 - 0.481)).toFixed(3)),
  Number((DOOR_HEIGHT * (1 - 0.109)).toFixed(3)),
];

// Lockplate & keyhole measured on door-right.png:
// x = 7.1% from center seam; lever at y = 47.3% from top; keyhole at y = 53.6% from top.
const LOCK_FROM_SEAM_X = DOOR_WIDTH * 0.071; // 0.08
export const HANDLE_LOCAL_RIGHT_POS = [
  Number((-DOOR_WIDTH + LOCK_FROM_SEAM_X).toFixed(4)),
  Number((DOOR_HEIGHT * (1 - 0.473)).toFixed(4)),
  Number((DOOR_THICKNESS / 2 + 0.004).toFixed(4)),
];

export const KEYHOLE_LOCAL_RIGHT_POS = [
  Number((-DOOR_WIDTH + LOCK_FROM_SEAM_X).toFixed(4)),
  Number((DOOR_HEIGHT * (1 - 0.536)).toFixed(4)),
  Number((DOOR_THICKNESS / 2 + 0.006).toFixed(4)),
];

// Exact world coordinates of the keyhole opening when right door is closed
export const KEYHOLE_WORLD_POS = [
  Number((RIGHT_HINGE_POS[0] + KEYHOLE_LOCAL_RIGHT_POS[0]).toFixed(4)), // +0.08
  KEYHOLE_LOCAL_RIGHT_POS[1], // ~1.4106
  Number((RIGHT_HINGE_POS[2] + KEYHOLE_LOCAL_RIGHT_POS[2]).toFixed(4)), // -0.024
];

// S-curve 3D spline knots weaving gracefully in X, Y, and Z around the doorway & key
export const S_CURVE_3D_KNOTS = [
  [0.95, 0.25, 1.35],
  [2.15, 0.95, 0.58],
  [1.68, 1.72, -0.34],
  [-1.62, 2.25, -0.34],
  [-2.12, 2.95, 0.58],
  [1.72, 3.62, 0.48],
  [1.24, 4.22, -0.28],
  [-1.12, 4.62, 0.28],
  [0.02, 5.08, -0.06],
];

// Normalized timeline phase boundaries [start, end] over [0, 1]
export const OPENING_PHASES = [
  { name: "settle", start: 0.0, end: 0.06 },
  { name: "align", start: 0.06, end: 0.21 },
  { name: "insert", start: 0.21, end: 0.32 },
  { name: "turn", start: 0.32, end: 0.44 },
  { name: "click", start: 0.44, end: 0.50 },
  { name: "withdraw", start: 0.50, end: 0.60 },
  { name: "doors", start: 0.60, end: 0.80 },
  { name: "push", start: 0.80, end: 0.95 },
  { name: "reveal", start: 0.95, end: 1.0 },
];

export const DEFAULT_OPENING_DURATION_MS = 6200;

let cachedWebGLSupport = null;

export function hasWebGLSupport(probe = null) {
  const win =
    probe && "window" in probe
      ? probe.window
      : typeof window === "undefined"
        ? undefined
        : window;
  const doc =
    probe && "document" in probe
      ? probe.document
      : typeof document === "undefined"
        ? undefined
        : document;
  const nav =
    probe && "navigator" in probe
      ? probe.navigator
      : typeof navigator === "undefined"
        ? undefined
        : navigator;

  if (!win || !doc) return false;
  if (nav && /jsdom|happy-dom/i.test(nav.userAgent || "")) {
    cachedWebGLSupport = null;
    return false;
  }
  if (!probe?.fresh && cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = doc.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { stencil: true }) ||
      canvas.getContext("webgl", { stencil: true }) ||
      canvas.getContext("experimental-webgl", { stencil: true });
    const supported = Boolean(gl);
    if (gl && typeof gl.getExtension === "function") {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    cachedWebGLSupport = supported;
    return supported;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function range01(p, start, end) {
  if (end <= start) return p >= end ? 1 : 0;
  return clamp01((p - start) / (end - start));
}

export function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(t) {
  const x = clamp01(t);
  return x * x * x;
}

export function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpVec3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function getStageAtProgress(progress, started, completed) {
  if (completed) return "completed";
  if (!started) return "idle";
  const p = clamp01(progress);
  for (const phase of OPENING_PHASES) {
    if (p < phase.end) return phase.name;
  }
  return "reveal";
}

/**
 * Responsive idle framing so the entire Khmer marble arch + lanterns fit inside
 * both 390x844 mobile portrait and 1440x900 desktop widescreen above the bottom card.
 */
export function computeIdleCamera(aspect = 1.6, fovDeg = 44) {
  const safeAspect = Math.max(0.35, Math.min(2.6, aspect || 1.6));
  const halfFovRad = THREE.MathUtils.degToRad(fovDeg * 0.5);
  const tanHalf = Math.tan(halfFovRad);

  const isPortrait = safeAspect < 0.85;
  const targetWidth = isPortrait ? 4.42 : 5.2;
  const targetHeight = isPortrait ? 6.4 : 5.45;

  const zForHeight = (targetHeight * 0.5) / tanHalf;
  const zForWidth = (targetWidth * 0.5) / (tanHalf * safeAspect);
  const z = Math.max(zForHeight, zForWidth);

  const y = isPortrait ? 1.52 : 2.02;
  const lookY = isPortrait ? 1.50 : 2.04;

  return {
    pos: [0, y, Number(z.toFixed(3))],
    lookAt: [0, lookY, 0],
  };
}

/**
 * Evaluates full 3D state of key, keyhole cylinder, door swing angles,
 * interior glow, and 3D camera fly-through at normalized timeline progress [0..1].
 */
export function evaluateOpeningPose({
  started = false,
  completed = false,
  progress = 0,
  idleTime = 0,
  aspect = 1.6,
  fovDeg = 44,
}) {
  const stage = getStageAtProgress(progress, started, completed);
  const idleCam = computeIdleCamera(aspect, fovDeg);
  const isPortrait = aspect < 0.85;

  const [kx, ky, kz] = KEYHOLE_WORLD_POS;
  // Floating idle key pose in foreground left-of-center showing bow, house emblem, ribbon & shaft
  const floatBob = Math.sin(idleTime * 1.9) * 0.065;
  const floatSway = Math.sin(idleTime * 1.25) * 0.08;
  const idleKeyPos = [-0.20, 1.54 + floatBob, 1.55];
  const idleKeyRot = [-0.56, 0.72 + floatSway, -0.18];
  const idleKeyScale = isPortrait ? 0.96 : 1.04;

  if (!started) {
    return {
      stage: "idle",
      doorsOpen: false,
      doorAngleRad: 0,
      handleDipRad: 0,
      lockBarrelTurnRad: 0,
      unlockBurst: 0,
      interiorGlow: 0.08,
      revealFade: 0,
      key: {
        visible: true,
        opacity: 1,
        scale: idleKeyScale,
        pos: idleKeyPos,
        rot: idleKeyRot,
      },
      camera: idleCam,
    };
  }

  const p = clamp01(progress);

  // Key positions along mechanical phases:
  // Ready pose right in front of the keyhole, shaft aligned straight along -Z
  const readyPos = [kx, ky, kz + 0.56];
  const readyRot = [0.02, 0.05, 0];
  const insertedPos = [kx, ky, kz - 0.11]; // Tip sits 0.11 units deep inside the 0.14-thick door bore
  const insertedRot = [0, 0, 0];
  const turnedRot = [0, 0, -Math.PI * 0.5]; // 90 deg rotation around Z shaft axis
  const pulledOutPos = [kx, ky, kz + 0.62];
  const awayPos = [kx + 0.42, ky + 0.34, kz + 1.05];

  let keyPos;
  let keyRot;
  let keyScale;
  let keyOpacity = 1;
  let keyVisible = true;
  let lockBarrelTurnRad = 0;

  if (p < 0.06) {
    // Settle: gently calm idle float
    const t = easeOutCubic(range01(p, 0.0, 0.06));
    keyPos = lerpVec3(idleKeyPos, [-0.14, 1.50, 1.12], t);
    keyRot = lerpVec3(idleKeyRot, [0.12, 0.46, -0.22], t);
    keyScale = lerp(idleKeyScale, 0.78, t);
  } else if (p < 0.21) {
    // Align: glide and square up shaft + vertical bit straight with keyhole
    const t = easeInOutCubic(range01(p, 0.06, 0.21));
    keyPos = lerpVec3([-0.14, 1.50, 1.12], readyPos, t);
    keyRot = lerpVec3([0.12, 0.46, -0.22], readyRot, t);
    keyScale = lerp(0.78, 0.62, t);
  } else if (p < 0.32) {
    // Insert: physically push straight into keyhole along -Z
    const t = easeInOutCubic(range01(p, 0.21, 0.32));
    keyPos = lerpVec3(readyPos, insertedPos, t);
    keyRot = lerpVec3(readyRot, insertedRot, t);
    keyScale = 0.62;
  } else if (p < 0.44) {
    // Turn: rotate inserted key and keyhole cylinder 90 degrees together
    const t = easeInOutCubic(range01(p, 0.32, 0.44));
    keyPos = insertedPos;
    keyRot = lerpVec3(insertedRot, turnedRot, t);
    keyScale = 0.62;
    lockBarrelTurnRad = keyRot[2];
  } else if (p < 0.50) {
    // Click: crisp latch release settle
    const t = easeOutBack(range01(p, 0.44, 0.50));
    keyPos = [kx, ky, kz - 0.11 + Math.sin(t * Math.PI) * 0.012];
    keyRot = [0, 0, -Math.PI * 0.5 - Math.sin(t * Math.PI) * 0.04];
    keyScale = 0.62;
    lockBarrelTurnRad = -Math.PI * 0.5;
  } else if (p < 0.60) {
    // Withdraw: turn back slightly, pull straight out of keyhole, glide aside & fade
    const raw = range01(p, 0.50, 0.60);
    lockBarrelTurnRad = -Math.PI * 0.5;
    if (raw < 0.62) {
      const pullT = easeOutCubic(raw / 0.62);
      keyPos = lerpVec3(insertedPos, pulledOutPos, pullT);
      keyRot = lerpVec3(turnedRot, [0, 0, -Math.PI * 0.18], pullT);
      keyScale = 0.62;
      keyOpacity = 1;
    } else {
      const fadeT = easeInCubic((raw - 0.62) / 0.38);
      keyPos = lerpVec3(pulledOutPos, awayPos, fadeT);
      keyRot = lerpVec3([0, 0, -Math.PI * 0.18], [0.15, 0.4, 0.2], fadeT);
      keyScale = lerp(0.62, 0.18, fadeT);
      keyOpacity = 1 - fadeT;
    }
  } else {
    keyVisible = false;
    keyOpacity = 0;
    keyPos = awayPos;
    keyRot = [0.15, 0.4, 0.2];
    keyScale = 0.18;
    lockBarrelTurnRad = -Math.PI * 0.5;
  }

  // Unlock spark burst active during click & start of withdraw
  const unlockBurst = p >= 0.44 && p <= 0.56 ? range01(p, 0.44, 0.56) : 0;

  // Handle dip right on click/unlatch before doors swing
  const handleDipRad =
    p >= 0.45 && p <= 0.65
      ? Math.sin(range01(p, 0.45, 0.65) * Math.PI) * 0.24
      : 0;

  // Doors ONLY open after unlocking sequence finishes (p >= 0.60)
  const doorsOpen = p >= 0.60;
  const doorProgress = easeInOutCubic(range01(p, 0.60, 0.80));
  const doorAngleRad = doorsOpen ? doorProgress * DOOR_MAX_OPEN_RAD : 0;

  // Interior golden illumination grows as doors part
  const interiorGlow =
    p < 0.44
      ? 0.08
      : p < 0.60
        ? lerp(0.08, 0.26, range01(p, 0.44, 0.60))
        : p < 0.82
          ? lerp(0.26, 1.0, range01(p, 0.60, 0.82))
          : 1.0;

  // Camera trajectory:
  // 1) Dolly smoothly into a 3/4 hero angle toward lock during align/insert/turn
  // 2) Re-center cleanly as key withdraws & doors begin swinging open
  // 3) Advance physically THROUGH the open doorway along -Z into the residence interior
  const inspectPos = [isPortrait ? 0.44 : 0.68, 1.56, isPortrait ? 3.95 : 2.68];
  const inspectLook = [0.06, 1.43, 0.04];

  const doorwayCenterPos = [0, 1.62, isPortrait ? 5.10 : 3.85];
  const doorwayCenterLook = [0, 1.62, -2.2];

  const throughDoorPos = [0, 1.62, -2.45];
  const throughDoorLook = [0, 1.62, -5.8];

  let camPos;
  let camLook;

  if (p < 0.24) {
    const t = easeInOutCubic(range01(p, 0.0, 0.24));
    camPos = lerpVec3(idleCam.pos, inspectPos, t);
    camLook = lerpVec3(idleCam.lookAt, inspectLook, t);
  } else if (p < 0.50) {
    // Gentle micro-push while turning & clicking lock
    const t = easeInOutCubic(range01(p, 0.24, 0.50));
    camPos = lerpVec3(inspectPos, [inspectPos[0] * 0.85, 1.53, inspectPos[2] - 0.18], t);
    camLook = inspectLook;
  } else if (p < 0.78) {
    // Re-center onto the grand opening arch as doors swing wide
    const t = easeInOutCubic(range01(p, 0.50, 0.78));
    camPos = lerpVec3([inspectPos[0] * 0.85, 1.53, inspectPos[2] - 0.18], doorwayCenterPos, t);
    camLook = lerpVec3(inspectLook, doorwayCenterLook, t);
  } else {
    // Physical camera fly-through right across the threshold (z = 0) into the house!
    const t = easeInOutCubic(range01(p, 0.78, 0.97));
    camPos = lerpVec3(doorwayCenterPos, throughDoorPos, t);
    camLook = lerpVec3(doorwayCenterLook, throughDoorLook, t);
  }

  const revealFade = p >= 0.93 ? easeInCubic(range01(p, 0.93, 1.0)) : 0;

  return {
    stage,
    doorsOpen,
    doorAngleRad,
    handleDipRad,
    lockBarrelTurnRad,
    unlockBurst,
    interiorGlow,
    revealFade,
    key: {
      visible: keyVisible,
      opacity: keyOpacity,
      scale: keyScale,
      pos: keyPos,
      rot: keyRot,
    },
    camera: {
      pos: camPos,
      lookAt: camLook,
    },
  };
}
