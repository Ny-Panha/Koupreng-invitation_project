import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Three.js Angkor Sunrise 3D scene engine & scroll-driven camera path.
 * Loads the CC0 Angkor Wat GLB temple (/models/angkor-wat.glb) with a matching
 * procedural 5-tower Khmer temple fallback, pale carved sandstone causeway &
 * props, dawn-reflection lotus moat, curved segmented-trunk sugar palms with
 * layered arched pinnate fronds, small refined rising sun, atmospheric FogExp2,
 * max 3 scene lights, capped 56 gold dust motes, and full GPU disposal.
 */

export const ANGKOR_GLB_MODEL_URL = "/models/angkor-wat.glb";
const EXPECTED_GLB_BYTES = 3938264;
const TARGET_TEMPLE_WIDTH = 14.0;
const TEMPLE_Z = -30.5;

export const SUNRISE_DEFAULT_PALETTE = {
  primary: "#B8860B",
  secondary: "#8A5A2B",
  background: "#FFF8EC",
  accent: "#E8875A",
  text: "#33241A",
};

export const SUNRISE_SIGN_COLORS = {
  qrFg: "#111111",
  qrBg: "#FFFFFF",
  parchmentTop: "#FFFDF6",
  parchmentMid: "#FCF2DC",
  parchmentBottom: "#F5E4C3",
  panelBg: "#FFFDF8",
  badgeBg: "#F3E1B6",
  pillBg: "#F4E5C1",
  ink: "#2B1C13",
  inkMuted: "#6F5742",
  heading: "#7A4C1E",
  gold: "#B8860B",
  goldLight: "#F0CD78",
  sandstone: "#8A5A2B",
  coral: "#E8875A",
  white: "#FFFFFF",
};

export const SIGN_CANVAS_WIDTH = 1024;
export const SIGN_CANVAS_HEIGHT = 1280;
export const SIGN_FACE_WIDTH = 1.44;
export const SIGN_FACE_HEIGHT = 1.8;
export const SIGN_FRAME_WIDTH = 1.6;
export const SIGN_FRAME_HEIGHT = 1.96;

export const SIGN_PROPS_CONFIG = {
  program: {
    basePos: [-3.25, 0, 0.2],
    rotY: 0.48,
    localSignCenter: [0, 1.92, 0.085],
  },
  khqr: {
    basePos: [-5.0, 0, -6.4],
    rotY: 1.12,
    localSignCenter: [0, 1.74, 0.56],
  },
  gallery: {
    basePos: [5.2, 0, -10.8],
    rotY: -1.08,
    localSignCenter: [0, 1.74, 0.02],
  },
  wishes: {
    basePos: [5.9, 0, -16.8],
    rotY: -1.12,
    localSignCenter: [0, 1.74, 0.56],
  },
};

export const SUNRISE_GATE_CAMERA = {
  pos: [0, 2.8, 10.6],
  lookAt: [0, 2.0, TEMPLE_Z - 0.8],
  mobilePos: [0, 2.8, 11.4],
  mobileLookAt: [0, 0.9, TEMPLE_Z - 0.8],
};

// Asymmetric desktop cover-gate showcase: frames all 5 GLB Angkor Wat towers in the
// unobstructed right panel (sx ~64..98%) beside the centered 408px cover gate card.
const CLOSED_GATE_DESKTOP = {
  pos: [-14.2, 3.8, -6.4],
  lookAt: [-11.2, 1.9, TEMPLE_Z],
};

// Mobile cover-gate showcase: pitches all 5 GLB stone towers cleanly above the cover card.
const CLOSED_GATE_MOBILE = {
  pos: [0, 2.5, 9.2],
  lookAt: [0, -10.8, TEMPLE_Z - 0.8],
};

export function getSunriseCameraFov(aspect = 16 / 9) {
  return aspect < 0.72 ? 58 : 44;
}

/**
 * Computes exact straight-on camera position & lookAt along a 3D sign's outward normal
 * with zero yaw skew and zero pitch skew, lifting the sign cleanly above bottom controls
 * while fitting both 1440x900 desktop and 390x844 mobile with comfortable side margins.
 */
export function computeSignCameraPose(signSpec, aspect = 16 / 9) {
  const safeAspect = typeof aspect === "number" && aspect > 0 ? aspect : 16 / 9;
  const { basePos, rotY, localSignCenter } = signSpec;
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const [lx, ly, lz] = localSignCenter;

  // World-space center of the front sign plane and its exact unit outward normal (+Z local)
  const wx = basePos[0] + lx * cos + lz * sin;
  const wy = basePos[1] + ly;
  const wz = basePos[2] - lx * sin + lz * cos;
  const nx = sin;
  const nz = cos;

  const isPortrait = safeAspect < 0.72;
  const fovRad = THREE.MathUtils.degToRad(getSunriseCameraFov(safeAspect));
  const halfVisibleHFromW = SIGN_FRAME_WIDTH / (2 * 0.9) / safeAspect;
  const halfVisibleHFromH = SIGN_FRAME_HEIGHT / (2 * 0.7);
  const halfVisibleH = Math.max(halfVisibleHFromW, halfVisibleHFromH);
  const distance = halfVisibleH / Math.tan(fovRad / 2);

  // Shift both camera.y and lookAt.y down identically -> 0-deg pitch, zero keystone skew,
  // and sign projects cleanly in upper-middle viewport above bottom pill controls & dock.
  const dropY = halfVisibleH * (isPortrait ? 0.14 : 0.115);

  return {
    pos: [wx + nx * distance, wy - dropY, wz + nz * distance],
    lookAt: [wx, wy - dropY, wz],
    signWorldCenter: [wx, wy, wz],
    normal: [nx, 0, nz],
    distance,
  };
}

export function getSignWorldPose(stationId, aspect = 16 / 9) {
  const spec = SIGN_PROPS_CONFIG[stationId];
  return spec ? computeSignCameraPose(spec, aspect) : null;
}

const PROGRAM_DESKTOP_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.program, 1440 / 900);
const PROGRAM_MOBILE_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.program, 390 / 844);
const KHQR_DESKTOP_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.khqr, 1440 / 900);
const KHQR_MOBILE_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.khqr, 390 / 844);
const GALLERY_DESKTOP_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.gallery, 1440 / 900);
const GALLERY_MOBILE_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.gallery, 390 / 844);
const WISHES_DESKTOP_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.wishes, 1440 / 900);
const WISHES_MOBILE_POSE = computeSignCameraPose(SIGN_PROPS_CONFIG.wishes, 390 / 844);

export const SUNRISE_STATIONS = [
  {
    id: "program",
    key: "schedule",
    startT: 0.08,
    centerT: 0.16,
    endT: 0.25,
    holdHalfSpan: 0.02,
    cameraPos: PROGRAM_DESKTOP_POSE.pos,
    lookAt: PROGRAM_DESKTOP_POSE.lookAt,
    mobileCameraPos: PROGRAM_MOBILE_POSE.pos,
    mobileLookAt: PROGRAM_MOBILE_POSE.lookAt,
  },
  {
    id: "khqr",
    key: "gift",
    startT: 0.25,
    centerT: 0.36,
    endT: 0.46,
    holdHalfSpan: 0.02,
    cameraPos: KHQR_DESKTOP_POSE.pos,
    lookAt: KHQR_DESKTOP_POSE.lookAt,
    mobileCameraPos: KHQR_MOBILE_POSE.pos,
    mobileLookAt: KHQR_MOBILE_POSE.lookAt,
  },
  {
    id: "gallery",
    key: "gallery",
    startT: 0.46,
    centerT: 0.56,
    endT: 0.66,
    holdHalfSpan: 0.02,
    cameraPos: GALLERY_DESKTOP_POSE.pos,
    lookAt: GALLERY_DESKTOP_POSE.lookAt,
    mobileCameraPos: GALLERY_MOBILE_POSE.pos,
    mobileLookAt: GALLERY_MOBILE_POSE.lookAt,
  },
  {
    id: "wishes",
    key: "wishes",
    startT: 0.66,
    centerT: 0.76,
    endT: 0.85,
    holdHalfSpan: 0.02,
    cameraPos: WISHES_DESKTOP_POSE.pos,
    lookAt: WISHES_DESKTOP_POSE.lookAt,
    mobileCameraPos: WISHES_MOBILE_POSE.pos,
    mobileLookAt: WISHES_MOBILE_POSE.lookAt,
  },
  {
    id: "towers",
    key: "towers",
    startT: 0.85,
    centerT: 0.96,
    endT: 1.0,
    holdHalfSpan: 0.02,
    cameraPos: [0, 4.5, -12.6],
    lookAt: [0, 2.05, TEMPLE_Z - 0.85],
    mobileCameraPos: [0, 4.85, -1.8],
    mobileLookAt: [0, -1.8, TEMPLE_Z - 0.85],
  },
];

export const GOLD_DUST_CAP_DESKTOP = 60;
export const GOLD_DUST_CAP_MOBILE = 30;
export const GOLD_DUST_CAP = GOLD_DUST_CAP_DESKTOP;
export const SUNRISE_DURATION_SEC = 20;
export const PALM_SWAY_MAX_RAD = (2 * Math.PI) / 180;
export const LOTUS_BOB_AMPLITUDE = 0.05;
export const SIGN_ARRIVAL_SCALE_START = 0.96;
export const SIGN_ARRIVAL_DURATION_SEC = 0.55;
export const SIGN_GLOW_DURATION_SEC = 0.95;

export function getGoldDustCap(viewportWidth = 1024) {
  return Number(viewportWidth) <= 480 ? GOLD_DUST_CAP_MOBILE : GOLD_DUST_CAP_DESKTOP;
}

/**
 * Evaluates sunrise progression over the first 20s of active playback and holds cleanly
 * at full bright dawn state afterward (or immediately when reducedMotion is enabled).
 */
export function evaluateSunriseState(elapsedSec = 0, reducedMotion = false) {
  const rawT = reducedMotion
    ? 1
    : Math.max(0, Math.min(1, Number(elapsedSec) / SUNRISE_DURATION_SEC));
  // Gentle ease-out quad: visible dawn progression in first 4s, silky hold at t=20s
  const progress = 1 - (1 - rawT) * (1 - rawT);

  const coralRise = Math.min(1, progress * 1.45);
  const coralSettle = Math.max(0, (progress - 0.55) / 0.45);
  const coralOpacity = Math.max(0.28, Math.min(1, 0.28 + coralRise * 0.72)) * (1 - coralSettle * 0.36);
  const goldOpacity = Math.pow(progress, 1.15) * 0.88;

  return {
    rawT,
    progress,
    isSettled: rawT >= 1,
    sunY: 5.6 + progress * 4.2,
    discOpacity: 0.64 + progress * 0.34,
    innerHaloOpacity: 0.24 + progress * 0.34,
    outerHaloOpacity: 0.16 + progress * 0.2,
    discScale: 4.3 + progress * 1.1,
    innerHaloScale: 11.5 + progress * 5.0,
    outerHaloScale: 24 + progress * 12,
    coralOpacity,
    goldOpacity,
    hemiIntensity: 0.92 + progress * 0.56,
    sunKeyIntensity: 1.2 + progress * 1.15,
    rimIntensity: 0.72 + progress * 0.36,
    exposure: 0.96 + progress * 0.12,
  };
}

/**
 * Evaluates palm crown sway rotation strictly bounded within ±2deg (±0.0349 rad).
 */
export function evaluatePalmSway(elapsedSec = 0, phase = 0, reducedMotion = false) {
  if (reducedMotion) return { rotZ: 0, rotX: 0 };
  return {
    rotZ: Math.sin(elapsedSec * 0.72 + phase) * PALM_SWAY_MAX_RAD,
    rotX: Math.sin(elapsedSec * 0.48 + phase * 1.4 + 0.8) * (PALM_SWAY_MAX_RAD * 0.45),
  };
}

/**
 * Evaluates individual lotus flower bob (±0.05 units) and slow Y-axis rotation.
 */
export function evaluateLotusMotion(elapsedSec = 0, phase = 0, spinDir = 1, reducedMotion = false) {
  if (reducedMotion) return { yOffset: 0, rotYOffset: 0 };
  return {
    yOffset: Math.sin(elapsedSec * 1.05 + phase) * LOTUS_BOB_AMPLITUDE,
    rotYOffset: elapsedSec * 0.12 * spinDir + Math.sin(elapsedSec * 0.38 + phase) * 0.16,
  };
}

/**
 * Evaluates station 3D sign arrival scale (0.96 -> 1.0) and one-shot gold frame emissive pulse.
 */
export function evaluateSignArrivalState(arrivalElapsedSec = 0, isArrived = false, reducedMotion = false) {
  if (reducedMotion) return { scale: 1, glowBoost: 0 };
  if (!isArrived) return { scale: SIGN_ARRIVAL_SCALE_START, glowBoost: 0 };
  const t = Math.max(0, Number(arrivalElapsedSec) || 0);
  const scaleT = Math.min(1, t / SIGN_ARRIVAL_DURATION_SEC);
  const easedScale = 1 - Math.pow(1 - scaleT, 3);
  const scale = SIGN_ARRIVAL_SCALE_START + (1 - SIGN_ARRIVAL_SCALE_START) * easedScale;
  const glowBoost = t < SIGN_GLOW_DURATION_SEC ? Math.sin((t / SIGN_GLOW_DURATION_SEC) * Math.PI) * 0.82 : 0;
  return { scale, glowBoost };
}

/**
 * Gentle slow temple camera push-in idle offset while cover gate is closed.
 */
export function evaluateGateIdleOffset(idleTimeSec = 0, isPortrait = false, reducedMotion = false) {
  if (reducedMotion || idleTimeSec <= 0) {
    return { posOffset: [0, 0, 0], lookOffset: [0, 0, 0] };
  }
  const push = 0.5 - 0.5 * Math.cos(idleTimeSec * 0.28);
  if (isPortrait) {
    return {
      posOffset: [Math.sin(idleTimeSec * 0.16) * 0.18, push * 0.14, -push * 1.5],
      lookOffset: [0, push * 0.25, 0],
    };
  }
  return {
    posOffset: [Math.sin(idleTimeSec * 0.16) * 0.32, push * 0.18, -push * 1.85],
    lookOffset: [Math.sin(idleTimeSec * 0.14) * 0.22, push * 0.12, 0],
  };
}

const MATERIAL_TEXTURE_SLOTS = [
  "map",
  "alphaMap",
  "aoMap",
  "bumpMap",
  "emissiveMap",
  "envMap",
  "lightMap",
  "metalnessMap",
  "normalMap",
  "roughnessMap",
];

/**
 * Ensures locally-bundled Khmer display & body fonts (Moul, Kantumruy Pro, Cinzel)
 * are decoded before rasterizing high-resolution 3D sign Canvas2D textures.
 */
export async function ensureKhmerSignFontsLoaded() {
  if (typeof document === "undefined" || !document.fonts) return false;
  try {
    const tasks = [];
    if (typeof document.fonts.load === "function") {
      tasks.push(document.fonts.load('400 48px "Moul"', "កម្មវិធីមង្គល"));
      tasks.push(document.fonts.load('500 34px "Kantumruy Pro"', "សូមជូនពរ"));
      tasks.push(document.fonts.load('700 34px "Kantumruy Pro"', "០១២៣៤៥៦៧៨៩"));
      tasks.push(document.fonts.load('600 42px "Cinzel"', "ANGKOR"));
    }
    if (document.fonts.ready) {
      tasks.push(document.fonts.ready);
    }
    await Promise.allSettled(tasks);
    return true;
  } catch {
    return false;
  }
}

export function detectWebGLSupport() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const ext = gl.getExtension?.("WEBGL_lose_context");
    ext?.loseContext?.();
    return true;
  } catch {
    return false;
  }
}

export function isLowEndDevice() {
  if (typeof window === "undefined") return true;
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
  const smallScreen = window.innerWidth < 520;
  const lowDpr = (window.devicePixelRatio || 1) < 1.5;
  return cores <= 4 || smallScreen || lowDpr;
}

function makeCanvas(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d") };
}

function pseudoNoise(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function disposeObjectTree(root, extraTextures) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = extraTextures instanceof Set ? extraTextures : new Set();

  root.traverse((obj) => {
    if (obj.geometry) {
      geometries.add(obj.geometry);
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        materials.add(m);
        MATERIAL_TEXTURE_SLOTS.forEach((slot) => {
          if (m[slot]) textures.add(m[slot]);
        });
      });
    }
  });

  geometries.forEach((g) => g.dispose?.());
  textures.forEach((t) => t.dispose?.());
  materials.forEach((m) => m.dispose?.());
}

/**
 * Layered Dawn Sky Dome textures (zero canvas redraw per frame — crossfaded by opacity):
 *   pre-dawn indigo -> rose/coral sunrise -> warm champagne-gold full dawn.
 */
function createPreDawnIndigoSkyTexture() {
  const { canvas, ctx } = makeCanvas(1024, 512);
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#0B0F26");
  grad.addColorStop(0.18, "#161B3D");
  grad.addColorStop(0.34, "#2B2349");
  grad.addColorStop(0.45, "#5A3352");
  grad.addColorStop(0.51, "#8C4A5E");
  grad.addColorStop(0.56, "#4A3248");
  grad.addColorStop(0.72, "#1E1C32");
  grad.addColorStop(1.0, "#0E1224");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle fading dawn stars near indigo zenith
  ctx.fillStyle = "#FFF7E4";
  for (let s = 0; s < 42; s++) {
    const sx = pseudoNoise(s * 17.3 + 2) * 1024;
    const sy = pseudoNoise(s * 9.1 + 5) * 136;
    const sr = 0.65 + pseudoNoise(s * 23.7) * 1.05;
    ctx.globalAlpha = 0.28 + pseudoNoise(s * 4.3) * 0.45;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCoralSkyOverlayTexture(accentHex = "#E8875A") {
  const { canvas, ctx } = makeCanvas(1024, 512);
  if (!ctx) return null;

  ctx.clearRect(0, 0, 1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "rgba(28, 22, 58, 0.0)");
  grad.addColorStop(0.22, "rgba(86, 42, 76, 0.34)");
  grad.addColorStop(0.36, "rgba(176, 78, 92, 0.72)");
  grad.addColorStop(0.455, accentHex);
  grad.addColorStop(0.505, "rgba(246, 168, 118, 0.94)");
  grad.addColorStop(0.565, "rgba(196, 114, 96, 0.68)");
  grad.addColorStop(0.72, "rgba(62, 40, 56, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 14; i++) {
    const cx = pseudoNoise(i * 3.1 + 1.4) * 1024;
    const cy = 152 + pseudoNoise(i * 7.7) * 98;
    const rx = 74 + pseudoNoise(i * 11.3) * 124;
    const ry = 7 + pseudoNoise(i * 5.9) * 13;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, "rgba(255, 194, 152, 0.3)");
    cg.addColorStop(0.6, "rgba(232, 135, 90, 0.12)");
    cg.addColorStop(1, "rgba(232, 135, 90, 0)");
    ctx.fillStyle = cg;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoldDawnSkyOverlayTexture() {
  const { canvas, ctx } = makeCanvas(1024, 512);
  if (!ctx) return null;

  ctx.clearRect(0, 0, 1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "rgba(38, 48, 92, 0.0)");
  grad.addColorStop(0.24, "rgba(104, 74, 96, 0.24)");
  grad.addColorStop(0.37, "rgba(222, 138, 96, 0.56)");
  grad.addColorStop(0.46, "rgba(249, 196, 122, 0.92)");
  grad.addColorStop(0.515, "rgba(255, 234, 174, 0.98)");
  grad.addColorStop(0.565, "rgba(240, 186, 122, 0.7)");
  grad.addColorStop(0.72, "rgba(96, 68, 56, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 16; i++) {
    const cx = pseudoNoise(i * 4.3 + 2.1) * 1024;
    const cy = 158 + pseudoNoise(i * 6.9) * 102;
    const rx = 82 + pseudoNoise(i * 9.7) * 128;
    const ry = 8 + pseudoNoise(i * 5.3) * 14;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, "rgba(255, 240, 196, 0.34)");
    cg.addColorStop(0.55, "rgba(248, 198, 126, 0.12)");
    cg.addColorStop(1, "rgba(248, 198, 126, 0)");
    ctx.fillStyle = cg;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const horizonBand = ctx.createLinearGradient(0, 244, 0, 304);
  horizonBand.addColorStop(0, "rgba(255, 236, 182, 0)");
  horizonBand.addColorStop(0.5, "rgba(255, 244, 206, 0.36)");
  horizonBand.addColorStop(1, "rgba(242, 180, 118, 0)");
  ctx.fillStyle = horizonBand;
  ctx.fillRect(0, 244, 1024, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp small solar disc texture with warm golden edge falloff (refined sun, never a giant blob).
 */
function createSunCoreTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  if (!ctx) return null;
  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 122);
  g.addColorStop(0.0, "rgba(255, 251, 232, 1)");
  g.addColorStop(0.46, "rgba(255, 240, 194, 0.98)");
  g.addColorStop(0.6, "rgba(255, 210, 134, 0.72)");
  g.addColorStop(0.76, "rgba(246, 168, 98, 0.16)");
  g.addColorStop(1.0, "rgba(246, 168, 98, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunHaloTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  if (!ctx) return null;
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0.0, "rgba(255, 240, 196, 0.72)");
  g.addColorStop(0.24, "rgba(255, 206, 136, 0.44)");
  g.addColorStop(0.55, "rgba(240, 146, 98, 0.16)");
  g.addColorStop(1.0, "rgba(232, 135, 90, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCloudTexture() {
  const { canvas, ctx } = makeCanvas(256, 128);
  if (!ctx) return null;

  const puffs = [
    [76, 68, 52],
    [122, 54, 64],
    [172, 66, 50],
    [102, 76, 44],
    [148, 76, 42],
  ];
  puffs.forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y + 6, r * 0.12, x, y, r);
    g.addColorStop(0, "rgba(255, 224, 186, 0.56)");
    g.addColorStop(0.48, "rgba(238, 152, 124, 0.3)");
    g.addColorStop(0.8, "rgba(128, 82, 118, 0.1)");
    g.addColorStop(1, "rgba(128, 82, 118, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial-masked morning mist wisp texture (zero hard canvas edges on all 4 sides).
 */
function createMistTexture() {
  const W = 512;
  const H = 256;
  const { canvas, ctx } = makeCanvas(W, H);
  if (!ctx) return null;

  ctx.clearRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) {
    const cx = 110 + i * 48;
    const cy = H * 0.52 + Math.sin(i * 1.45) * 14;
    const rx = 86 + (i % 2) * 18;
    const ry = 46 + (i % 3) * 8;
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, rx);
    g.addColorStop(0, "rgba(255, 242, 222, 0.56)");
    g.addColorStop(0.5, "rgba(244, 212, 186, 0.22)");
    g.addColorStop(1, "rgba(244, 212, 186, 0)");
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Elliptical destination-in mask guarantees alpha === 0 strictly inside every edge
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.translate(W * 0.5, H * 0.5);
  ctx.scale(1, H / W);
  const mask = ctx.createRadialGradient(0, 0, W * 0.08, 0, 0, W * 0.46);
  mask.addColorStop(0, "rgba(255, 255, 255, 1)");
  mask.addColorStop(0.58, "rgba(255, 255, 255, 0.72)");
  mask.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = mask;
  ctx.beginPath();
  ctx.arc(0, 0, W * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoldDustTexture() {
  const { canvas, ctx } = makeCanvas(64, 64);
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255, 247, 212, 1)");
  g.addColorStop(0.35, "rgba(245, 200, 96, 0.72)");
  g.addColorStop(1, "rgba(232, 135, 90, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rich Reflective Angkor Moat Water Texture:
 * deep twilight indigo-slate flanks -> soft mauve -> warm apricot -> golden central sun axis,
 * with subtle inverted Angkor 5-tower reflection silhouette & silky dawn wavelets (NOT flat red!).
 */
function createMoatReflectionTexture() {
  const { canvas, ctx } = makeCanvas(1024, 512);
  if (!ctx) return null;

  // Deep reflective dawn water gradient across moat width
  const horiz = ctx.createLinearGradient(0, 0, 1024, 0);
  horiz.addColorStop(0.0, "#0F1A34");
  horiz.addColorStop(0.18, "#1A2648");
  horiz.addColorStop(0.32, "#2F3154");
  horiz.addColorStop(0.41, "#5F4960");
  horiz.addColorStop(0.465, "#BA886B");
  horiz.addColorStop(0.5, "#FCE4A6");
  horiz.addColorStop(0.535, "#BA886B");
  horiz.addColorStop(0.59, "#5F4960");
  horiz.addColorStop(0.68, "#2F3154");
  horiz.addColorStop(0.82, "#1A2648");
  horiz.addColorStop(1.0, "#0F1A34");
  ctx.fillStyle = horiz;
  ctx.fillRect(0, 0, 1024, 512);

  // Depth vignette: sunlit near temple horizon (top) to deep indigo reflective foreground (bottom)
  const depth = ctx.createLinearGradient(0, 0, 0, 512);
  depth.addColorStop(0.0, "rgba(255, 224, 168, 0.2)");
  depth.addColorStop(0.34, "rgba(44, 54, 92, 0.14)");
  depth.addColorStop(0.68, "rgba(18, 26, 54, 0.42)");
  depth.addColorStop(1.0, "rgba(10, 16, 36, 0.62)");
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, 1024, 512);

  // Faint inverted 5-tower temple reflection mirrored in upper-center moat water
  ctx.save();
  ctx.fillStyle = "rgba(16, 18, 34, 0.34)";
  [
    [0.44, 24, 48],
    [0.47, 28, 74],
    [0.5, 36, 112],
    [0.53, 28, 74],
    [0.56, 24, 48],
  ].forEach(([txFrac, tw, th]) => {
    const tx = 1024 * txFrac;
    ctx.beginPath();
    ctx.moveTo(tx - tw * 0.6, 8);
    ctx.quadraticCurveTo(tx - tw * 0.3, 8 + th * 0.68, tx, 8 + th);
    ctx.quadraticCurveTo(tx + tw * 0.3, 8 + th * 0.68, tx + tw * 0.6, 8);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();

  // Horizontal wave reflection streaks (cool twilight sky glints on flanks + gold along center axis)
  for (let i = 0; i < 240; i++) {
    const y = (i / 240) * 512;
    const distFromCenter = (pseudoNoise(i * 4.7) - 0.5) * 960;
    const xCenter = 512 + distFromCenter;
    const nearSun = Math.abs(distFromCenter) < 130;
    const len = 30 + pseudoNoise(i * 9.3) * 118;
    ctx.strokeStyle = nearSun
      ? `rgba(255, 238, 188, ${0.2 + pseudoNoise(i * 2.3) * 0.28})`
      : i % 3 === 0
        ? `rgba(128, 152, 206, ${0.09 + pseudoNoise(i * 6.1) * 0.14})`
        : `rgba(18, 24, 48, ${0.18 + pseudoNoise(i * 3.9) * 0.16})`;
    ctx.lineWidth = nearSun ? 1.9 : 1.3;
    ctx.beginPath();
    ctx.moveTo(xCenter - len * 0.5, y);
    ctx.quadraticCurveTo(xCenter, y + Math.sin(i * 1.7) * 2.4, xCenter + len * 0.5, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Seamless tileable grayscale bump texture for real directional specular wave ripples.
 */
function createWaterBumpTexture() {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  if (!ctx) return null;

  const img = ctx.createImageData(S, S);
  const data = img.data;
  for (let y = 0; y < S; y++) {
    const v = (y / S) * Math.PI * 2;
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const w1 = Math.sin(v * 6 + Math.sin(u * 2) * 0.8);
      const w2 = Math.cos(v * 11 - u * 3) * 0.45;
      const w3 = Math.sin(u * 5 + v * 4) * 0.28;
      const val = Math.max(0, Math.min(255, Math.round(128 + (w1 + w2 + w3) * 58)));
      const idx = (y * S + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 12);
  return tex;
}

/**
 * Seamless animated ripple overlay texture drifting over the reflective moat water.
 */
function createMoatRippleOverlayTexture(variant = 1) {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);
  const count = variant === 1 ? 150 : 120;
  for (let i = 0; i < count; i++) {
    const y = (i / count) * 512;
    const xStart = pseudoNoise(i * (5.3 + variant * 2.1)) * 420;
    const len = (variant === 1 ? 42 : 28) + pseudoNoise(i * (11.7 + variant)) * 124;
    const isHighlight = i % 2 === 0;
    if (variant === 1) {
      ctx.strokeStyle = isHighlight
        ? `rgba(255, 236, 192, ${0.18 + pseudoNoise(i * 3.1) * 0.22})`
        : `rgba(12, 18, 42, ${0.22 + pseudoNoise(i * 7.3) * 0.18})`;
      ctx.lineWidth = isHighlight ? 1.8 : 2.1;
    } else {
      ctx.strokeStyle = isHighlight
        ? `rgba(164, 190, 234, ${0.15 + pseudoNoise(i * 4.7) * 0.18})`
        : `rgba(255, 212, 148, ${0.12 + pseudoNoise(i * 6.3) * 0.16})`;
      ctx.lineWidth = isHighlight ? 1.3 : 1.5;
    }
    ctx.beginPath();
    ctx.moveTo(xStart, y);
    ctx.quadraticCurveTo(xStart + len * 0.5, y + Math.sin(i * 1.3 + variant) * 3.0, xStart + len, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(variant === 1 ? 8 : 13, variant === 1 ? 11 : 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunReflectionTexture(tightCore = false) {
  const { canvas, ctx } = makeCanvas(256, 512);
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 512);
  const bars = tightCore ? 110 : 96;
  for (let i = 0; i < bars; i++) {
    const t = i / bars;
    const y = t * 512;
    const spread = tightCore ? 10 + t * 28 : 16 + t * 72;
    const x = 128 + (pseudoNoise(i * (tightCore ? 7.9 : 5.7)) - 0.5) * spread * 0.72;
    const w = tightCore
      ? 10 + (1 - t * 0.3) * 28 * (0.4 + pseudoNoise(i * 13.3) * 0.75)
      : 16 + (1 - t * 0.32) * 52 * (0.45 + pseudoNoise(i * 11.1) * 0.72);
    const alpha =
      (tightCore ? 0.24 : 0.16) + pseudoNoise(i * 7.3 + (tightCore ? 3 : 0)) * (tightCore ? 0.38 : 0.3);
    const env = Math.max(0.08, 1 - Math.abs(t - 0.45) * 0.95);
    const grad = ctx.createLinearGradient(x - w, y, x + w, y);
    grad.addColorStop(0, "rgba(255, 214, 138, 0)");
    grad.addColorStop(0.5, `rgba(255, 246, 204, ${Math.min(0.95, alpha * env)})`);
    grad.addColorStop(1, "rgba(255, 214, 138, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - w, y, w * 2, tightCore ? 2.4 : 3.1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, tightCore ? 3 : 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * True pale weathered Khmer sandstone causeway flagstones:
 * warm buff/grey-tan mineral noise, staggered ashlar stone slabs, crisp carved mortar lines,
 * and subtle aged sage/mineral patina — harmonizing directly with angkor-wat.glb (NOT dark brown wood!).
 */
function createSandstoneCausewayTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  // Pale weathered Angkor sandstone mortar base
  ctx.fillStyle = "#8C8474";
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  // Individual pale weathered Khmer sandstone paving flagstones
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const shade = pseudoNoise(r * 19.3 + c * 7.1);
      const warmShift = pseudoNoise(r * 11.7 + c * 23.3);
      // Pale weathered warm grey-buff Khmer sandstone (matching angkor-wat.glb stone!)
      const red = Math.round(176 + shade * 32 + warmShift * 8);
      const grn = Math.round(168 + shade * 30 + warmShift * 5);
      const blu = Math.round(148 + shade * 28);
      ctx.fillStyle = `rgb(${red}, ${grn}, ${blu})`;
      ctx.fillRect(bx + 2.5, by + 2.5, colW - 5, rowH - 5);

      // Soft warm dawn highlight bevel on top/left slab edge
      ctx.fillStyle = "rgba(255, 250, 236, 0.25)";
      ctx.fillRect(bx + 2.5, by + 2.5, colW - 5, 3.5);
      ctx.fillRect(bx + 2.5, by + 2.5, 3, rowH - 5);

      // Subtle shaded lower bevel
      ctx.fillStyle = "rgba(78, 72, 62, 0.2)";
      ctx.fillRect(bx + 2.5, by + rowH - 5.5, colW - 5, 3);

      // Delicate weathered olive-stone patina near occasional joints
      if (shade > 0.68) {
        ctx.fillStyle = "rgba(116, 128, 96, 0.16)";
        ctx.fillRect(bx + 4, by + rowH - 13, colW * 0.42, 8);
      }

      // Crisp carved sandstone mortar joint
      ctx.strokeStyle = "rgba(74, 68, 58, 0.48)";
      ctx.lineWidth = 2.6;
      ctx.strokeRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);
    }
  }

  // Natural porous sandstone mineral grain & warm-grey flecks
  for (let i = 0; i < 1100; i++) {
    const sx = pseudoNoise(i * 13.1 + 1.7) * 512;
    const sy = pseudoNoise(i * 29.7 + 3.1) * 512;
    const sr = 0.8 + pseudoNoise(i * 5.3) * 2.0;
    const mod = i % 4;
    if (mod === 0) ctx.fillStyle = "rgba(252, 246, 232, 0.22)";
    else if (mod === 1) ctx.fillStyle = "rgba(92, 86, 74, 0.18)";
    else if (mod === 2) ctx.fillStyle = "rgba(138, 134, 114, 0.16)";
    else ctx.fillStyle = "rgba(218, 206, 182, 0.18)";
    ctx.fillRect(sx, sy, sr, sr);
  }

  // Subtle carved pale-sandstone kerb border along outer edges (chiseled stone, NOT brown wood)
  ctx.fillStyle = "rgba(222, 212, 192, 0.34)";
  ctx.fillRect(6, 0, 22, 512);
  ctx.fillRect(484, 0, 22, 512);

  ctx.strokeStyle = "rgba(96, 88, 74, 0.42)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(28, 512);
  ctx.moveTo(484, 0);
  ctx.lineTo(484, 512);
  ctx.stroke();

  // Carved stone lotus diamond medallions incised along the kerb border
  ctx.strokeStyle = "rgba(110, 100, 82, 0.36)";
  ctx.lineWidth = 1.6;
  for (let y = 16; y < 512; y += 32) {
    [17, 495].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.stroke();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Carved Pale Weathered Khmer Sandstone Masonry Texture for Gopura, Naga balustrades,
 * temple terrace, pavilions, and gallery wall — matching angkor-wat.glb stone cleanly.
 */
function createCarvedSandstoneBlockTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  ctx.fillStyle = "#918979";
  ctx.fillRect(0, 0, 512, 512);

  const courses = 10;
  const courseH = 512 / courses;
  const blocks = 5;
  const blockW = 512 / blocks;

  for (let r = 0; r < courses; r++) {
    const y = r * courseH;
    const shift = (r % 2) * (blockW * 0.5);

    for (let c = -1; c <= blocks; c++) {
      const x = c * blockW + shift;
      const tone = pseudoNoise(r * 17.1 + c * 9.7);
      const red = Math.round(172 + tone * 34);
      const grn = Math.round(165 + tone * 32);
      const blu = Math.round(147 + tone * 28);
      ctx.fillStyle = `rgb(${red}, ${grn}, ${blu})`;
      ctx.fillRect(x + 2, y + 2, blockW - 4, courseH - 4);

      // Chiseled sunlit stone upper edge
      ctx.fillStyle = "rgba(255, 250, 238, 0.22)";
      ctx.fillRect(x + 2, y + 2, blockW - 4, 3);

      // Subtle mossy/weathered stone patina patch
      if (tone > 0.74) {
        ctx.fillStyle = "rgba(118, 128, 98, 0.14)";
        ctx.fillRect(x + 4, y + courseH - 12, blockW * 0.48, 7);
      }

      // Recessed sandstone block mortar seam
      ctx.strokeStyle = "rgba(70, 64, 56, 0.46)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(x + 1, y + 1, blockW - 2, courseH - 2);
    }

    // Subtle carved Khmer lotus relief band on two decorative frieze courses
    if (r === 2 || r === 7) {
      const petals = 16;
      const pw = 512 / petals;
      for (let p = 0; p < petals; p++) {
        const px = p * pw + pw * 0.5;
        ctx.strokeStyle = "rgba(86, 78, 66, 0.42)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.36, y + courseH - 5);
        ctx.quadraticCurveTo(px, y + 6, px + pw * 0.36, y + courseH - 5);
        ctx.stroke();

        ctx.strokeStyle = "rgba(248, 240, 220, 0.24)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.24, y + courseH - 6);
        ctx.quadraticCurveTo(px, y + 11, px + pw * 0.24, y + courseH - 6);
        ctx.stroke();
      }
    }
  }

  // Mineral stone speckles
  for (let i = 0; i < 850; i++) {
    const x = pseudoNoise(i * 19.7) * 512;
    const y = pseudoNoise(i * 31.3) * 512;
    ctx.fillStyle =
      i % 3 === 0
        ? "rgba(255, 248, 232, 0.18)"
        : i % 3 === 1
          ? "rgba(74, 68, 58, 0.17)"
          : "rgba(128, 128, 108, 0.14)";
    ctx.fillRect(x, y, 1.8, 1.8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Splits text into Khmer-cluster-safe graphemes so coeng subscripts (\u17D2 + consonant)
 * and dependent vowels/diacritics (\u17B4-\u17DD) are never separated across line breaks.
 */
function splitKhmerClusters(str) {
  const clusters = [];
  const chars = Array.from(String(str || ""));
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const code = ch.charCodeAt(0);
    const isCombining =
      (code >= 0x17b4 && code <= 0x17dd) || (code >= 0x0300 && code <= 0x036f);
    if (clusters.length > 0 && isCombining) {
      clusters[clusters.length - 1] += ch;
      if (code === 0x17d2 && i + 1 < chars.length) {
        clusters[clusters.length - 1] += chars[i + 1];
        i += 1;
      }
    } else {
      clusters.push(ch);
    }
  }
  return clusters;
}

/**
 * Khmer-safe word-wrap helper for Canvas2D using Intl.Segmenter('km', { granularity: 'word' })
 * with graceful fallback to spaces + Khmer grapheme clusters.
 */
export function wrapKhmerText(ctx, text, maxWidth, maxLines = 12) {
  const normalized = String(text || "").replace(/\r\n/g, "\n").trim();
  if (!normalized || maxWidth <= 0) return [];

  let segmenter = null;
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    try {
      segmenter = new Intl.Segmenter("km", { granularity: "word" });
    } catch {
      segmenter = null;
    }
  }

  const measure = (s) => (ctx && typeof ctx.measureText === "function" ? ctx.measureText(s).width : s.length * 16);
  const lines = [];
  const paragraphs = normalized.split("\n");

  const pushWrappedTokens = (tokens) => {
    let current = "";
    for (const rawTok of tokens) {
      const tok = current === "" ? rawTok.replace(/^\s+/, "") : rawTok;
      if (!tok) continue;
      const candidate = current + tok;
      if (measure(candidate) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current.trim()) {
        lines.push(current.trimEnd());
        current = tok.replace(/^\s+/, "");
      } else {
        current = tok.replace(/^\s+/, "");
      }
      // If a single word/token still exceeds maxWidth, split safely by Khmer cluster
      if (measure(current) > maxWidth) {
        const clusters = splitKhmerClusters(current);
        let chunk = "";
        for (const cl of clusters) {
          if (chunk && measure(chunk + cl) > maxWidth) {
            lines.push(chunk);
            chunk = cl;
          } else {
            chunk += cl;
          }
        }
        current = chunk;
      }
    }
    if (current.trim()) {
      lines.push(current.trimEnd());
    }
  };

  for (const para of paragraphs) {
    if (!para.trim()) continue;
    const tokens = segmenter
      ? Array.from(segmenter.segment(para), (seg) => seg.segment)
      : para.split(/(\s+)/);
    pushWrappedTokens(tokens);
  }

  if (lines.length <= maxLines) return lines;

  const trimmed = lines.slice(0, maxLines);
  let last = trimmed[maxLines - 1];
  const ellipsis = "…";
  while (last.length > 1 && measure(last + ellipsis) > maxWidth) {
    const clusters = splitKhmerClusters(last);
    clusters.pop();
    last = clusters.join("").trimEnd();
  }
  trimmed[maxLines - 1] = last ? `${last}${ellipsis}` : ellipsis;
  return trimmed;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawLotusCrest(ctx, cx, cy, scale = 1, goldHex = SUNRISE_SIGN_COLORS.gold, coralHex = SUNRISE_SIGN_COLORS.coral) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Horizontal filigree rules
  ctx.strokeStyle = goldHex;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-165, 6);
  ctx.lineTo(-42, 6);
  ctx.moveTo(42, 6);
  ctx.lineTo(165, 6);
  ctx.stroke();

  // Lotus diamond dots
  ctx.fillStyle = goldHex;
  ctx.globalAlpha = 0.9;
  [-44, 44].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(dx, 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Three stylized Angkor lotus petals
  ctx.fillStyle = goldHex;
  ctx.globalAlpha = 0.96;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.quadraticCurveTo(14, -6, 0, 16);
  ctx.quadraticCurveTo(-14, -6, 0, -24);
  ctx.fill();

  ctx.fillStyle = coralHex;
  ctx.globalAlpha = 0.84;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.quadraticCurveTo(dir * 20, 9, dir * 32, -10);
    ctx.quadraticCurveTo(dir * 14, -3, 0, 15);
    ctx.fill();
  });

  ctx.restore();
}

function drawDiamondDivider(ctx, cx, y, halfLen = 230, goldHex = SUNRISE_SIGN_COLORS.gold, coralHex = SUNRISE_SIGN_COLORS.coral) {
  ctx.save();
  const grad = ctx.createLinearGradient(cx - halfLen, y, cx + halfLen, y);
  grad.addColorStop(0, "rgba(184, 134, 11, 0)");
  grad.addColorStop(0.25, goldHex);
  grad.addColorStop(0.5, coralHex);
  grad.addColorStop(0.75, goldHex);
  grad.addColorStop(1, "rgba(184, 134, 11, 0)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - halfLen, y);
  ctx.lineTo(cx + halfLen, y);
  ctx.stroke();

  ctx.fillStyle = goldHex;
  ctx.beginPath();
  ctx.moveTo(cx, y - 9);
  ctx.lineTo(cx + 9, y);
  ctx.lineTo(cx, y + 9);
  ctx.lineTo(cx - 9, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the shared royal Angkor warm-parchment & antique-gold border frame onto a 1024x1280 sign canvas.
 */
function drawSignParchmentFrame(ctx, W, H, palette = SUNRISE_DEFAULT_PALETTE, options = {}) {
  const gold = palette.primary || SUNRISE_SIGN_COLORS.gold;
  const sandstone = palette.secondary || SUNRISE_SIGN_COLORS.sandstone;
  const coral = palette.accent || SUNRISE_SIGN_COLORS.coral;
  const { badgeText = "", headingText = "", english = false, compactTop = false } = options;

  // Warm luminous dawn parchment gradient (high contrast >12:1 for crisp dark espresso Khmer ink)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, SUNRISE_SIGN_COLORS.parchmentTop);
  bg.addColorStop(0.55, SUNRISE_SIGN_COLORS.parchmentMid);
  bg.addColorStop(1, SUNRISE_SIGN_COLORS.parchmentBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Delicate center radial warm glow
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.35, 30, W * 0.5, H * 0.42, W * 0.62);
  glow.addColorStop(0, "rgba(255, 255, 250, 0.72)");
  glow.addColorStop(0.65, "rgba(248, 226, 178, 0.12)");
  glow.addColorStop(1, "rgba(184, 134, 11, 0.08)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle Angkor lotus watermark in center background
  ctx.save();
  ctx.translate(W * 0.5, H * 0.56);
  ctx.globalAlpha = 0.045;
  ctx.fillStyle = sandstone;
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(42, -138, 0, -248);
    ctx.quadraticCurveTo(-42, -138, 0, -34);
    ctx.fill();
  }
  ctx.restore();

  // Carved Antique-Gold Outer Frame + Inner Sandstone Hairline + Corner Lotus Diamonds
  ctx.strokeStyle = gold;
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.strokeStyle = SUNRISE_SIGN_COLORS.goldLight;
  ctx.lineWidth = 3;
  ctx.strokeRect(27, 27, W - 54, H - 54);

  ctx.strokeStyle = sandstone;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.globalAlpha = 1;

  // Four Khmer corner lotus diamond ornaments
  [
    [38, 38],
    [W - 38, 38],
    [38, H - 38],
    [W - 38, H - 38],
  ].forEach(([cx, cy]) => {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 16);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = SUNRISE_SIGN_COLORS.parchmentTop;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 6, cy);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 6, cy);
    ctx.closePath();
    ctx.fill();
  });

  if (compactTop) {
    return 116;
  }

  // Top lotus crest
  drawLotusCrest(ctx, W * 0.5, 86, 1.0, gold, coral);

  let cursorY = 122;

  // Station badge pill
  if (badgeText) {
    ctx.save();
    ctx.font = '700 29px "Kantumruy Pro", sans-serif';
    const textW = ctx.measureText(badgeText).width;
    const pillW = Math.min(W - 140, textW + 58);
    const pillH = 54;
    const pillX = (W - pillW) * 0.5;
    drawRoundedRectPath(ctx, pillX, cursorY, pillW, pillH, 27);
    ctx.fillStyle = SUNRISE_SIGN_COLORS.badgeBg;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = SUNRISE_SIGN_COLORS.heading;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, W * 0.5, cursorY + pillH * 0.52);
    ctx.restore();
    cursorY += pillH + 22;
  }

  // Heading in Moul (Khmer) or Cinzel (English) with generous headroom so Khmer diacritics never clip
  if (headingText) {
    ctx.save();
    ctx.font = english
      ? '700 46px "Cinzel", Georgia, serif'
      : '400 40px "Moul", "Kantumruy Pro", serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.heading;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const hLines = wrapKhmerText(ctx, headingText, W - 136, 2);
    hLines.forEach((line, idx) => {
      ctx.fillText(line, W * 0.5, cursorY + 50 + idx * 70);
    });
    cursorY += 62 + (hLines.length - 1) * 70 + 18;
    ctx.restore();
  }

  drawDiamondDivider(ctx, W * 0.5, cursorY, 270, gold, coral);
  return cursorY + 28;
}

/**
 * Draws the procedural dawn Angkor artwork inside a target rectangle (fallback before/if a gallery image loads).
 */
function drawGalleryDawnArtwork(ctx, x, y, w, h, variant = 0, palette = SUNRISE_DEFAULT_PALETTE) {
  const coral = palette.accent || SUNRISE_DEFAULT_PALETTE.accent;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const sky = ctx.createLinearGradient(x, y, x, y + h);
  if (variant % 3 === 0) {
    sky.addColorStop(0, "#2A244A");
    sky.addColorStop(0.45, coral);
    sky.addColorStop(0.7, "#F7CD80");
    sky.addColorStop(1, "#5C392A");
  } else if (variant % 3 === 1) {
    sky.addColorStop(0, "#3C2748");
    sky.addColorStop(0.4, "#D66C5A");
    sky.addColorStop(0.68, "#FFE4AA");
    sky.addColorStop(1, "#4E3436");
  } else {
    sky.addColorStop(0, "#1F2242");
    sky.addColorStop(0.45, "#C76D56");
    sky.addColorStop(0.72, "#F9D082");
    sky.addColorStop(1, "#3B2822");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  const sunX = x + w * 0.5;
  const sunY = y + h * (variant % 3 === 1 ? 0.5 : 0.45);
  const sg = ctx.createRadialGradient(sunX, sunY, w * 0.02, sunX, sunY, w * 0.24);
  sg.addColorStop(0, "rgba(255, 250, 224, 0.95)");
  sg.addColorStop(0.4, "rgba(255, 206, 128, 0.45)");
  sg.addColorStop(1, "rgba(255, 206, 128, 0)");
  ctx.fillStyle = sg;
  ctx.fillRect(x, y, w, h);

  // Angkor 5-tower silhouette
  const baseY = y + h * 0.64;
  ctx.fillStyle = "#3E2C24";
  [
    [0.28, 0.055, 0.14],
    [0.38, 0.068, 0.2],
    [0.5, 0.088, 0.28],
    [0.62, 0.068, 0.2],
    [0.72, 0.055, 0.14],
  ].forEach(([txFrac, twFrac, thFrac]) => {
    const tx = x + w * txFrac;
    const tw = w * twFrac;
    const th = h * thFrac;
    ctx.beginPath();
    ctx.moveTo(tx - tw * 0.55, baseY);
    ctx.quadraticCurveTo(tx - tw * 0.32, baseY - th * 0.65, tx, baseY - th);
    ctx.quadraticCurveTo(tx + tw * 0.32, baseY - th * 0.65, tx + tw * 0.55, baseY);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillRect(x + w * 0.2, baseY - h * 0.02, w * 0.6, h * 0.05);

  // Golden moat reflection bands
  ctx.fillStyle = "rgba(255, 222, 160, 0.34)";
  for (let i = 0; i < 14; i++) {
    ctx.fillRect(
      x + w * (0.35 + (i % 4) * 0.03),
      baseY + h * (0.07 + i * 0.017),
      w * (0.22 - (i % 3) * 0.04),
      h * 0.005
    );
  }
  ctx.restore();
}

/**
 * Station 1 (1024x1280): Carved Entrance Program Sign with up to 5 real ceremony schedule items.
 */
function renderProgramSignCanvas(data = {}, palette = SUNRISE_DEFAULT_PALETTE) {
  const { canvas, ctx } = makeCanvas(SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT);
  if (!ctx) return canvas;

  const gold = palette.primary || SUNRISE_SIGN_COLORS.gold;
  const sandstone = palette.secondary || SUNRISE_SIGN_COLORS.sandstone;
  const english = Boolean(data.english);
  const badgeText =
    data.badgeText ||
    (english ? "Station 1 · Wedding Program" : "ស្ថានីយទី ១ · កម្មវិធីមង្គល");
  const headingText =
    data.headingText || (english ? "Wedding Program" : "កម្មវិធីមង្គលអាពាហ៍ពិពាហ៍");

  const startY = drawSignParchmentFrame(ctx, SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT, palette, {
    badgeText,
    headingText,
    english,
  });

  const items = Array.isArray(data.items) ? data.items.slice(0, 5) : [];
  const bottomLimit = SIGN_CANVAS_HEIGHT - 120;

  if (items.length > 0) {
    const slotH = Math.min(172, Math.floor((bottomLimit - startY) / items.length));
    let y = startY + Math.max(6, Math.floor((bottomLimit - startY - slotH * items.length) * 0.4));

    items.forEach((item, idx) => {
      const timeLabel = String(item.time || "").trim();
      const titleLabel = String(item.title || "").trim();

      // Left warm sandstone-gold time pill
      const pillX = 76;
      const pillW = 178;
      const pillH = 66;
      const pillY = y + Math.max(8, (slotH - pillH) * 0.32);

      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 18);
      ctx.fillStyle = sandstone;
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.save();
      ctx.font = '700 34px "Kantumruy Pro", sans-serif';
      ctx.fillStyle = SUNRISE_SIGN_COLORS.parchmentTop;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(timeLabel || "•", pillX + pillW * 0.5, pillY + pillH * 0.52);
      ctx.restore();

      // Right Khmer/EN ceremony title (2-line Khmer-safe wrap, generous line-height)
      ctx.save();
      ctx.font = '600 35px "Kantumruy Pro", sans-serif';
      ctx.fillStyle = SUNRISE_SIGN_COLORS.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const textX = pillX + pillW + 28;
      const maxTextW = SIGN_CANVAS_WIDTH - textX - 76;
      const wrapped = wrapKhmerText(ctx, titleLabel, maxTextW, 2);
      const lineH = 56;
      const blockH = wrapped.length * lineH;
      const baseFirstY = pillY + pillH * 0.5 - blockH * 0.5 + 38;
      wrapped.forEach((line, lIdx) => {
        ctx.fillText(line, textX, baseFirstY + lIdx * lineH);
      });
      ctx.restore();

      // Subtle dashed antique-gold divider between schedule rows
      if (idx < items.length - 1) {
        ctx.save();
        ctx.strokeStyle = gold;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(84, y + slotH - 6);
        ctx.lineTo(SIGN_CANVAS_WIDTH - 84, y + slotH - 6);
        ctx.stroke();
        ctx.restore();
      }

      y += slotH;
    });
  } else {
    // Graceful date/time fallback when hosted schedule is empty
    const fallbackText =
      [data.dateText, data.timeText].filter(Boolean).join(" · ") ||
      (english ? "Wedding Ceremony Schedule" : "កម្មវិធីពិធីមង្គលការ");
    ctx.save();
    ctx.font = '600 40px "Kantumruy Pro", sans-serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const lines = wrapKhmerText(ctx, fallbackText, SIGN_CANVAS_WIDTH - 180, 4);
    const lineH = 66;
    const midY = (startY + bottomLimit) * 0.5 - (lines.length * lineH) * 0.5 + 42;
    lines.forEach((line, i) => {
      ctx.fillText(line, SIGN_CANVAS_WIDTH * 0.5, midY + i * lineH);
    });
    ctx.restore();
  }

  // Subtle footer line (date or couple signature)
  const footerLine = data.footerText || data.dateText || "";
  if (footerLine) {
    ctx.save();
    ctx.font = '600 28px "Kantumruy Pro", sans-serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const fLines = wrapKhmerText(ctx, footerLine, SIGN_CANVAS_WIDTH - 160, 1);
    if (fLines[0]) {
      ctx.fillText(fLines[0], SIGN_CANVAS_WIDTH * 0.5, SIGN_CANVAS_HEIGHT - 74);
    }
    ctx.restore();
  }

  return canvas;
}

/**
 * Station 2 (1024x1280): Left Pavilion KHQR Sign with a REAL large scannable QR code.
 */
function renderKhqrSignCanvas(data = {}, qrImageEl = null, palette = SUNRISE_DEFAULT_PALETTE) {
  const { canvas, ctx } = makeCanvas(SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT);
  if (!ctx) return canvas;

  const gold = palette.primary || SUNRISE_SIGN_COLORS.gold;
  const english = Boolean(data.english);
  const badgeText =
    data.badgeText ||
    (english ? "Station 2 · Left Pavilion · KHQR" : "ស្ថានីយទី ២ · សាលាឆ្វេង KHQR");
  const headingText =
    data.headingText || (english ? "Wedding Gift · KHQR" : "ចំណងដៃអបអរសាទរ");

  const startY = drawSignParchmentFrame(ctx, SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT, palette, {
    badgeText,
    headingText,
    english,
  });

  if (data.hasGift) {
    // Large crisp white quiet-zone square (~540-556px) centered on canvas for effortless scanning
    const cardSize = Math.max(460, Math.min(556, SIGN_CANVAS_HEIGHT - 365 - startY));
    const cardX = Math.round((SIGN_CANVAS_WIDTH - cardSize) * 0.5);
    const cardY = Math.round(startY + 6);

    ctx.save();
    ctx.shadowColor = "rgba(51, 36, 26, 0.16)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawRoundedRectPath(ctx, cardX, cardY, cardSize, cardSize, 26);
    ctx.fillStyle = SUNRISE_SIGN_COLORS.white;
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, cardX, cardY, cardSize, cardSize, 26);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Inner quiet zone (36px padding around crisp 484x484 QR code)
    const pad = 36;
    const qrDrawSize = cardSize - pad * 2;
    if (qrImageEl) {
      const iw = qrImageEl.naturalWidth || qrImageEl.width || 512;
      const ih = qrImageEl.naturalHeight || qrImageEl.height || 512;
      const scale = Math.min(qrDrawSize / iw, qrDrawSize / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = cardX + (cardSize - dw) * 0.5;
      const dy = cardY + (cardSize - dh) * 0.5;
      ctx.save();
      // Keep QR module edges razor-sharp without blurry bilinear smearing
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = SUNRISE_SIGN_COLORS.white;
      ctx.fillRect(cardX + 12, cardY + 12, cardSize - 24, cardSize - 24);
      ctx.drawImage(qrImageEl, dx, dy, dw, dh);
      ctx.restore();
    } else {
      // Crisp geometric placeholder only during the millisecond while SVG image decodes
      ctx.save();
      ctx.fillStyle = SUNRISE_SIGN_COLORS.inkMuted;
      ctx.font = '600 32px "Kantumruy Pro", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(english ? "Loading KHQR…" : "កំពុងបង្ហាញ KHQR…", SIGN_CANVAS_WIDTH * 0.5, cardY + cardSize * 0.5);
      ctx.restore();
    }

    // Bank name, account name, and account number below QR code
    let metaY = cardY + cardSize + 52;
    const bankLine = [data.bank, data.note].filter(Boolean).join(" · ");
    if (bankLine) {
      ctx.save();
      ctx.font = '700 40px "Kantumruy Pro", sans-serif';
      ctx.fillStyle = SUNRISE_SIGN_COLORS.heading;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const bLines = wrapKhmerText(ctx, bankLine, SIGN_CANVAS_WIDTH - 140, 1);
      ctx.fillText(bLines[0] || bankLine, SIGN_CANVAS_WIDTH * 0.5, metaY);
      ctx.restore();
      metaY += 56;
    }

    if (data.account) {
      ctx.save();
      ctx.font = '700 36px "Kantumruy Pro", sans-serif';
      ctx.fillStyle = SUNRISE_SIGN_COLORS.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const aLines = wrapKhmerText(ctx, data.account, SIGN_CANVAS_WIDTH - 140, 1);
      ctx.fillText(aLines[0] || data.account, SIGN_CANVAS_WIDTH * 0.5, metaY);
      ctx.restore();
      metaY += 32;
    }

    if (data.number) {
      ctx.save();
      ctx.font = '700 36px ui-monospace, SFMono-Regular, Menlo, monospace';
      const numW = Math.min(SIGN_CANVAS_WIDTH - 180, ctx.measureText(data.number).width + 64);
      const numH = 58;
      const numX = (SIGN_CANVAS_WIDTH - numW) * 0.5;
      drawRoundedRectPath(ctx, numX, metaY, numW, numH, 16);
      ctx.fillStyle = SUNRISE_SIGN_COLORS.pillBg;
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = SUNRISE_SIGN_COLORS.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(data.number, SIGN_CANVAS_WIDTH * 0.5, metaY + numH * 0.52);
      ctx.restore();
      metaY += numH + 34;
    }

    // Subtle scan cue at bottom
    const scanCue = english
      ? "Scan KHQR directly with your mobile banking app"
      : "ស្កេន KHQR ដោយផ្ទាល់តាមកម្មវិធីធនាគារ";
    ctx.save();
    ctx.font = '500 27px "Kantumruy Pro", sans-serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(scanCue, SIGN_CANVAS_WIDTH * 0.5, Math.min(SIGN_CANVAS_HEIGHT - 66, Math.max(metaY + 8, SIGN_CANVAS_HEIGHT - 74)));
    ctx.restore();
  } else {
    const emptyMsg =
      data.emptyText ||
      (english
        ? "Your presence is the greatest gift of all."
        : "វត្តមានរបស់លោកអ្នកគឺជាចំណងដៃដ៏មានតម្លៃបំផុត។");
    ctx.save();
    ctx.font = '600 42px "Kantumruy Pro", sans-serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const lines = wrapKhmerText(ctx, emptyMsg, SIGN_CANVAS_WIDTH - 180, 4);
    const lineH = 72;
    const baseY = startY + 280;
    lines.forEach((line, i) => {
      ctx.fillText(line, SIGN_CANVAS_WIDTH * 0.5, baseY + i * lineH);
    });
    ctx.restore();
  }

  return canvas;
}

/**
 * Station 3 (1024x1280): Center Hero Gallery Sign displaying the REAL active photo + cream/gold caption strip.
 */
function renderGallerySignCanvas(data = {}, photoImageEl = null, palette = SUNRISE_DEFAULT_PALETTE) {
  const { canvas, ctx } = makeCanvas(SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT);
  if (!ctx) return canvas;

  const gold = palette.primary || SUNRISE_SIGN_COLORS.gold;
  const english = Boolean(data.english);
  const badgeText =
    data.badgeText ||
    (english ? "Station 3 · Carved Gallery Wall" : "ស្ថានីយទី ៣ · ជញ្ជាំងចម្លាក់រូបភាព");

  drawSignParchmentFrame(ctx, SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT, palette, {
    compactTop: true,
  });

  // Compact top header bar: station pill + slide counter
  ctx.save();
  ctx.font = '700 28px "Kantumruy Pro", sans-serif';
  const counterLabel = data.counterText || "";
  const headerLabel = counterLabel ? `${badgeText} · ${counterLabel}` : badgeText;
  const pillW = Math.min(SIGN_CANVAS_WIDTH - 130, ctx.measureText(headerLabel).width + 54);
  const pillH = 50;
  const pillX = (SIGN_CANVAS_WIDTH - pillW) * 0.5;
  const pillY = 62;
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 25);
  ctx.fillStyle = SUNRISE_SIGN_COLORS.badgeBg;
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = SUNRISE_SIGN_COLORS.heading;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(headerLabel, SIGN_CANVAS_WIDTH * 0.5, pillY + pillH * 0.52);
  ctx.restore();

  // Large framed photo aperture (900 x 928px)
  const frameX = 62;
  const frameY = 132;
  const frameW = SIGN_CANVAS_WIDTH - 124;
  const frameH = 928;

  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 20);
  ctx.clip();

  // Always paint warm dawn Angkor artwork first so there is NEVER a black frame while/if image loads
  drawGalleryDawnArtwork(ctx, frameX, frameY, frameW, frameH, data.slideIndex || 0, palette);

  if (photoImageEl) {
    const nw = photoImageEl.naturalWidth || photoImageEl.width || 800;
    const nh = photoImageEl.naturalHeight || photoImageEl.height || 1000;
    if (nw > 0 && nh > 0) {
      const scale = Math.max(frameW / nw, frameH / nh);
      const dw = nw * scale;
      const dh = nh * scale;
      const dx = frameX + (frameW - dw) * 0.5;
      const dy = frameY + (frameH - dh) * 0.5;
      ctx.drawImage(photoImageEl, dx, dy, dw, dh);
    }
  }
  ctx.restore();

  // Crisp gold inner matting frame around photo
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 20);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Bottom cream/gold caption strip
  const capX = 62;
  const capY = 1080;
  const capW = SIGN_CANVAS_WIDTH - 124;
  const capH = 138;
  drawRoundedRectPath(ctx, capX, capY, capW, capH, 16);
  ctx.fillStyle = SUNRISE_SIGN_COLORS.panelBg;
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;

  const captionText =
    data.caption ||
    data.fallbackCouple ||
    (english ? "Wedding Memories" : "អនុស្សាវរីយ៍ថ្ងៃមង្គលការ");
  ctx.save();
  ctx.font = '600 35px "Kantumruy Pro", sans-serif';
  ctx.fillStyle = SUNRISE_SIGN_COLORS.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const capLines = wrapKhmerText(ctx, captionText, capW - 48, 2);
  const lineH = 54;
  const firstY = capY + capH * 0.5 - (capLines.length * lineH) * 0.5 + 37;
  capLines.forEach((line, i) => {
    ctx.fillText(line, SIGN_CANVAS_WIDTH * 0.5, firstY + i * lineH);
  });
  ctx.restore();

  return canvas;
}

/**
 * Flanking gallery frame texture (512x640) showing neighboring photos symmetrically on desktop.
 */
function renderGallerySideCanvas(photoImageEl = null, variant = 0, palette = SUNRISE_DEFAULT_PALETTE) {
  const W = 512;
  const H = 640;
  const { canvas, ctx } = makeCanvas(W, H);
  if (!ctx) return canvas;

  const gold = palette.primary || SUNRISE_SIGN_COLORS.gold;
  ctx.fillStyle = SUNRISE_SIGN_COLORS.parchmentMid;
  ctx.fillRect(0, 0, W, H);

  const pad = 22;
  const iw = W - pad * 2;
  const ih = H - pad * 2;
  ctx.save();
  drawRoundedRectPath(ctx, pad, pad, iw, ih, 12);
  ctx.clip();
  drawGalleryDawnArtwork(ctx, pad, pad, iw, ih, variant, palette);
  if (photoImageEl) {
    const nw = photoImageEl.naturalWidth || photoImageEl.width || 800;
    const nh = photoImageEl.naturalHeight || photoImageEl.height || 1000;
    if (nw > 0 && nh > 0) {
      const scale = Math.max(iw / nw, ih / nh);
      const dw = nw * scale;
      const dh = nh * scale;
      ctx.drawImage(photoImageEl, pad + (iw - dw) * 0.5, pad + (ih - dh) * 0.5, dw, dh);
    }
  }
  ctx.restore();

  ctx.strokeStyle = gold;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, W - 16, H - 16);
  return canvas;
}

/**
 * Station 4 (1024x1280): Right Pavilion Wishes Sign displaying the REAL active guest wish + author.
 */
function renderWishesSignCanvas(data = {}, palette = SUNRISE_DEFAULT_PALETTE) {
  const { canvas, ctx } = makeCanvas(SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT);
  if (!ctx) return canvas;

  const gold = palette.primary || SUNRISE_SIGN_COLORS.gold;
  const coral = palette.accent || SUNRISE_SIGN_COLORS.coral;
  const english = Boolean(data.english);
  const badgeText =
    data.badgeText ||
    (english ? "Station 4 · Right Pavilion · Wishes" : "ស្ថានីយទី ៤ · សាលាស្តាំ ពាក្យជូនពរ");
  const headingText =
    data.headingText || (english ? "Warmest Blessings" : "ពាក្យជូនពរពីភ្ញៀវកិត្តិយស");

  const startY = drawSignParchmentFrame(ctx, SIGN_CANVAS_WIDTH, SIGN_CANVAS_HEIGHT, palette, {
    badgeText,
    headingText,
    english,
  });

  // Ornate parchment quote panel (dynamically sized to guarantee generous author & footer breathing room)
  const panelX = 74;
  const panelY = startY + 12;
  const panelW = SIGN_CANVAS_WIDTH - 148;
  const panelH = Math.max(480, Math.min(668, SIGN_CANVAS_HEIGHT - 252 - panelY));

  ctx.save();
  drawRoundedRectPath(ctx, panelX, panelY, panelW, panelH, 24);
  ctx.fillStyle = SUNRISE_SIGN_COLORS.panelBg;
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.stroke();

  drawRoundedRectPath(ctx, panelX + 12, panelY + 12, panelW - 24, panelH - 24, 16);
  ctx.strokeStyle = coral;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Decorative opening quotation mark
  ctx.save();
  ctx.font = '700 124px Georgia, serif';
  ctx.fillStyle = gold;
  ctx.globalAlpha = 0.28;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("“", panelX + 34, panelY + 112);
  ctx.textAlign = "right";
  ctx.fillText("”", panelX + panelW - 34, panelY + panelH - 22);
  ctx.restore();

  const message = String(data.message || "").trim();
  const author = String(data.author || "").trim();

  if (message) {
    const fontSize = message.length > 170 ? 35 : message.length > 110 ? 39 : 43;
    const lineH = Math.round(fontSize * 1.68);
    ctx.save();
    ctx.font = `500 ${fontSize}px "Kantumruy Pro", sans-serif`;
    ctx.fillStyle = SUNRISE_SIGN_COLORS.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    const maxLines = Math.max(4, Math.floor((panelH - 120) / lineH));
    const lines = wrapKhmerText(ctx, `“${message}”`, panelW - 108, maxLines);
    const totalH = lines.length * lineH;
    const firstY = panelY + panelH * 0.5 - totalH * 0.5 + fontSize * 0.92;
    lines.forEach((line, idx) => {
      ctx.fillText(line, SIGN_CANVAS_WIDTH * 0.5, firstY + idx * lineH);
    });
    ctx.restore();
  } else {
    const emptyMsg =
      data.emptyText ||
      (english
        ? "Leave your heartfelt blessing inside the invitation."
        : "សូមផ្ញើពាក្យជូនពរដល់គូស្វាមីភរិយាថ្មីក្នុងទំព័រធៀប។");
    ctx.save();
    ctx.font = '500 40px "Kantumruy Pro", sans-serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const lines = wrapKhmerText(ctx, emptyMsg, panelW - 120, 4);
    const lineH = 68;
    const firstY = panelY + panelH * 0.5 - (lines.length * lineH) * 0.5 + 40;
    lines.forEach((line, idx) => {
      ctx.fillText(line, SIGN_CANVAS_WIDTH * 0.5, firstY + idx * lineH);
    });
    ctx.restore();
  }

  // Gold lotus divider + Author signature below quote box
  const divY = panelY + panelH + 42;
  drawDiamondDivider(ctx, SIGN_CANVAS_WIDTH * 0.5, divY, 210, gold, coral);

  if (author) {
    ctx.save();
    ctx.font = '700 40px "Kantumruy Pro", sans-serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.heading;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const authorLines = wrapKhmerText(ctx, `— ${author}`, SIGN_CANVAS_WIDTH - 150, 1);
    ctx.fillText(authorLines[0] || `— ${author}`, SIGN_CANVAS_WIDTH * 0.5, divY + 68);
    ctx.restore();
  }

  if (data.counterText) {
    ctx.save();
    ctx.font = '600 28px "Kantumruy Pro", sans-serif';
    ctx.fillStyle = SUNRISE_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(data.counterText, SIGN_CANVAS_WIDTH * 0.5, SIGN_CANVAS_HEIGHT - 68);
    ctx.restore();
  }

  return canvas;
}

/**
 * Procedural fallback Angkor lotus-bud tower (Prasat) — kept visible only while GLB loads
 * or if angkor-wat.glb fails to fetch.
 */
function buildFallbackAngkorTower(scale, templeMat, goldSandstoneMat) {
  const group = new THREE.Group();

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 2.2), templeMat);
  base1.position.y = 0.35;
  group.add(base1);

  const tiers = [
    { rBot: 1.0, rTop: 0.86, h: 0.95, y: 1.15 },
    { rBot: 0.88, rTop: 0.74, h: 0.85, y: 2.02 },
    { rBot: 0.74, rTop: 0.58, h: 0.78, y: 2.8 },
    { rBot: 0.58, rTop: 0.42, h: 0.7, y: 3.5 },
    { rBot: 0.42, rTop: 0.24, h: 0.62, y: 4.12 },
    { rBot: 0.24, rTop: 0.1, h: 0.54, y: 4.66 },
  ];

  tiers.forEach((tier) => {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.rTop, tier.rBot, tier.h, 8),
      templeMat
    );
    body.position.y = tier.y;
    body.rotation.y = Math.PI / 8;
    group.add(body);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.rBot * 1.06, tier.rBot * 1.02, 0.12, 8),
      goldSandstoneMat
    );
    collar.position.y = tier.y - tier.h * 0.44;
    collar.rotation.y = Math.PI / 8;
    group.add(collar);
  });

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 8), goldSandstoneMat);
  spire.position.y = 5.32;
  group.add(spire);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Procedural fallback Angkor temple matched closely to the ~14-unit wide x ~8.2-unit tall GLB footprint.
 */
function buildProceduralFallbackTemple(templeMat, goldSandstoneMat, darkRecessMat) {
  const group = new THREE.Group();

  const plat1 = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.65, 13.6), templeMat);
  plat1.position.set(0, 0.325, 0);
  group.add(plat1);

  const plat2 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.72, 9.6), templeMat);
  plat2.position.set(0, 1.0, -0.4);
  group.add(plat2);

  const plat3 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.75, 6.8), templeMat);
  plat3.position.set(0, 1.72, -0.8);
  group.add(plat3);

  // Outer gallery facade
  const galleryBack = new THREE.Mesh(new THREE.BoxGeometry(13.2, 2.0, 0.8), darkRecessMat);
  galleryBack.position.set(0, 1.65, 4.4);
  group.add(galleryBack);

  const galleryRoof = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.42, 1.5), templeMat);
  galleryRoof.position.set(0, 2.75, 4.4);
  group.add(galleryRoof);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.2), templeMat);
  porch.position.set(0, 1.8, 5.1);
  group.add(porch);

  const porchCrown = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.25, 4), goldSandstoneMat);
  porchCrown.position.set(0, 3.65, 5.1);
  porchCrown.rotation.y = Math.PI / 4;
  group.add(porchCrown);

  const towerSpecs = [
    { x: 0, y: 2.0, z: -0.9, scale: 1.08 },
    { x: -3.5, y: 1.6, z: -0.6, scale: 0.84 },
    { x: 3.5, y: 1.6, z: -0.6, scale: 0.84 },
    { x: -3.1, y: 1.4, z: -3.8, scale: 0.76 },
    { x: 3.1, y: 1.4, z: -3.8, scale: 0.76 },
  ];
  towerSpecs.forEach((spec) => {
    const tower = buildFallbackAngkorTower(spec.scale, templeMat, goldSandstoneMat);
    tower.position.set(spec.x, spec.y, spec.z);
    group.add(tower);
  });

  return group;
}

/**
 * Builds a sculpted pale-sandstone Khmer 7-headed Naga balustrade finial.
 */
function buildNagaFinial(sandstoneMat, goldTrimMat, facingSign = 1) {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.88), sandstoneMat);
  plinth.position.y = 0.22;
  group.add(plinth);

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.78), goldTrimMat);
  plinthCap.position.y = 0.48;
  group.add(plinthCap);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.5, -0.22 * facingSign),
    new THREE.Vector3(0, 0.84, 0.05 * facingSign),
    new THREE.Vector3(0, 1.34, 0.1 * facingSign),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.15, 8, false), sandstoneMat);
  group.add(neck);

  const fanGroup = new THREE.Group();
  fanGroup.position.set(0, 1.48, 0.1 * facingSign);

  const fanShield = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.24, 0.12, 9), sandstoneMat);
  fanShield.rotation.x = Math.PI / 2;
  fanShield.scale.set(1.05, 1, 1.16);
  fanGroup.add(fanShield);

  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.04, 6, 16, Math.PI * 1.25),
    goldTrimMat
  );
  haloRing.rotation.z = -Math.PI * 0.125;
  haloRing.position.z = 0.04 * facingSign;
  fanGroup.add(haloRing);

  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.34;
    const isCenter = i === 0;
    const r = isCenter ? 0.14 : 0.1;
    const h = isCenter ? 0.52 : 0.42 - Math.abs(i) * 0.035;
    const head = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), sandstoneMat);
    head.position.set(Math.sin(angle) * 0.31, Math.cos(angle) * 0.25 - 0.05, 0.1 * facingSign);
    head.rotation.z = -angle;
    head.scale.set(1, 1, 0.65);
    fanGroup.add(head);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(r * 0.45, h * 0.34, 5), goldTrimMat);
    crown.position.set(
      Math.sin(angle) * 0.4,
      Math.cos(angle) * 0.4 + 0.04,
      0.1 * facingSign
    );
    crown.rotation.z = -angle;
    fanGroup.add(crown);
  }

  group.add(fanGroup);
  return group;
}

/**
 * Builds the Open-Sky Ceremonial Entrance Gopura Gateway:
 * twin sculpted pale-sandstone flanking gate towers & colonnade wings framing the
 * causeway with 100% unobstructed open sky down the center on both desktop & mobile.
 */
function buildEntranceGopura(templeMat, goldSandstoneMat, darkRecessMat) {
  const group = new THREE.Group();

  // Twin grand carved flanking Gopura gate towers (no overhead horizontal bar blocking mobile sky!)
  [-4.85, 4.85].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 2.3), templeMat);
    base.position.set(px, 0.35, 0);
    group.add(base);

    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.8, 1.9), templeMat);
    pier.position.set(px, 2.6, 0);
    group.add(pier);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 2.15), goldSandstoneMat);
    cap.position.set(px, 4.62, 0);
    group.add(cap);

    // Corbelled tiered Khmer gate-tower crown + lotus finial atop each flanking pier
    [
      { w: 1.66, h: 0.54, d: 1.78, y: 5.02 },
      { w: 1.24, h: 0.5, d: 1.34, y: 5.54 },
      { w: 0.82, h: 0.44, d: 0.9, y: 6.0 },
    ].forEach((tier) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.d), templeMat);
      slab.position.set(px, tier.y, 0);
      group.add(slab);

      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(tier.w + 0.14, 0.09, tier.d + 0.14),
        goldSandstoneMat
      );
      ridge.position.set(px, tier.y + tier.h * 0.48, 0);
      group.add(ridge);
    });

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 8), goldSandstoneMat);
    finial.position.set(px, 6.72, 0);
    group.add(finial);
  });

  // Side colonnade wing pavilions flanking the twin Gopura gate towers
  [-7.45, 7.45].forEach((wx) => {
    const wingBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.85), templeMat);
    wingBase.position.set(wx, 0.28, 0);
    group.add(wingBase);

    const wingBack = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.75, 0.42), darkRecessMat);
    wingBack.position.set(wx, 1.9, -0.52);
    group.add(wingBack);

    [-1.05, 0, 1.05].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.75, 8), templeMat);
      col.position.set(wx + cx, 1.9, 0.52);
      group.add(col);
    });

    const wingRoof1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.44, 2.1), templeMat);
    wingRoof1.position.set(wx, 3.5, 0);
    group.add(wingRoof1);

    const wingRoof2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.38, 1.45), goldSandstoneMat);
    wingRoof2.position.set(wx, 3.92, 0);
    group.add(wingRoof2);
  });

  return group;
}

/**
 * Shared curved arched pinnate palm frond BufferGeometry (curved rachis + 32 tapered drooping
 * pinnate leaflet blades — realistic tropical palm foliage, NEVER flat straight star spikes!).
 */
function createArchedPinnateFrondGeometry() {
  const positions = [];

  const pushTri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  const spinePoint = (t) => {
    const z = t * 2.95;
    const y = Math.sin(t * Math.PI * 0.76) * 0.72 - t * t * 0.72;
    return [0, y, z];
  };

  // Curved tapering central rachis spine (double-sided ribbon V-ridge)
  const spineSegs = 14;
  for (let i = 0; i < spineSegs; i++) {
    const t0 = i / spineSegs;
    const t1 = (i + 1) / spineSegs;
    const p0 = spinePoint(t0);
    const p1 = spinePoint(t1);
    const w0 = 0.055 * (1 - t0 * 0.72);
    const w1 = 0.055 * (1 - t1 * 0.72);

    const l0 = [-w0, p0[1], p0[2]];
    const r0 = [w0, p0[1], p0[2]];
    const l1 = [-w1, p1[1], p1[2]];
    const r1 = [w1, p1[1], p1[2]];
    pushTri(l0, r0, r1);
    pushTri(l0, r1, l1);
  }

  // 16 pairs of gracefully drooping tapered pinnate leaflet blades along both sides of the arched spine
  const leafletPairs = 16;
  for (let i = 1; i <= leafletPairs; i++) {
    const t = 0.1 + (i / (leafletPairs + 1)) * 0.86;
    const base = spinePoint(t);
    const next = spinePoint(Math.min(1, t + 0.055));
    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const bladeLen = (0.28 + envelope * 0.56) * (1 - t * 0.14);
    const bladeWidth = 0.062 + envelope * 0.042;
    const forwardSweep = bladeLen * (0.28 + t * 0.36);
    const droopMid = bladeLen * (0.14 + t * 0.22);
    const droopTip = bladeLen * (0.44 + t * 0.36);

    [-1, 1].forEach((side) => {
      const rootA = [base[0], base[1], base[2]];
      const rootB = [next[0], next[1], base[2] + bladeWidth * 1.15];
      const midOuter = [
        side * bladeLen * 0.54,
        base[1] + 0.03 - droopMid,
        base[2] + forwardSweep * 0.52 + bladeWidth * 0.42,
      ];
      const midInner = [
        side * bladeLen * 0.48,
        base[1] - droopMid * 0.85,
        base[2] + forwardSweep * 0.46 - bladeWidth * 0.22,
      ];
      const tip = [
        side * bladeLen,
        base[1] - droopTip,
        base[2] + forwardSweep,
      ];

      pushTri(rootA, midInner, midOuter);
      pushTri(rootA, midOuter, rootB);
      pushTri(midInner, tip, midOuter);
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a graceful Cambodian palm tree with a curved segmented tapered ring-bark trunk
 * and 3 layered tiers of arched pinnate fronds.
 */
function buildPalmTree(trunkMat, frondMat, frondLowerMat, sharedFrondGeo, height = 7.8, bend = 0.9, seed = 1) {
  const group = new THREE.Group();

  const bendZ = (pseudoNoise(seed * 7.3) - 0.5) * 0.7;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bend * 0.24, height * 0.32, bendZ * 0.35),
    new THREE.Vector3(bend * 0.68, height * 0.68, bendZ * 0.72),
    new THREE.Vector3(bend, height, bendZ),
  ]);

  // Curved segmented tapered ring-bark trunk (15 overlapping leaf-scar ring segments)
  const segments = 15;
  const upAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const p0 = curve.getPoint(t0);
    const p1 = curve.getPoint(t1);
    const segVec = new THREE.Vector3().subVectors(p1, p0);
    const segLen = segVec.length();
    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);

    const taper = Math.pow(1 - t0, 0.72);
    const rBase = 0.1 + taper * 0.17;
    // Slight ring flare at the bottom of each segment for authentic segmented palm bark silhouette
    const rBot = rBase * 1.14;
    const rTop = Math.max(0.085, rBase * 0.92);

    const segMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, segLen * 1.07, 8),
      trunkMat
    );
    segMesh.position.copy(mid);
    segMesh.quaternion.setFromUnitVectors(upAxis, segVec.normalize());
    group.add(segMesh);
  }

  // Fibrous crownshaft & small cluster beneath the fronds
  const topPos = curve.getPoint(1);
  const crown = new THREE.Group();
  crown.position.copy(topPos);

  const crownBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), trunkMat);
  crownBulb.scale.set(1, 1.25, 1);
  crownBulb.position.y = -0.1;
  crown.add(crownBulb);

  // 3 layered tiers of arched pinnate fronds (lower drooping, mid sweeping, upper upright)
  const tiers = [
    { count: 5, pitch: 0.36, yOff: -0.06, scale: 1.06, yawOff: 0.12, mat: frondLowerMat },
    { count: 5, pitch: 0.04, yOff: 0.08, scale: 0.98, yawOff: 0.75, mat: frondMat },
    { count: 4, pitch: -0.34, yOff: 0.18, scale: 0.76, yawOff: 0.42, mat: frondMat },
  ];

  tiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const jitter = (pseudoNoise(seed * 13.7 + tIdx * 19 + i * 5.3) - 0.5) * 0.24;
      const yaw = (i / tier.count) * Math.PI * 2 + tier.yawOff + jitter;
      const frond = new THREE.Mesh(sharedFrondGeo, tier.mat);
      frond.position.y = tier.yOff;
      frond.rotation.order = "YXZ";
      frond.rotation.y = yaw;
      frond.rotation.x = tier.pitch + jitter * 0.35;
      frond.rotation.z = jitter * 0.28;
      const sc = tier.scale * (0.92 + pseudoNoise(seed * 3.1 + i * 7.7) * 0.18);
      frond.scale.set(sc, sc, sc);
      crown.add(frond);
    }
  });

  group.add(crown);
  group.userData.crown = crown;
  group.userData.phase = seed * 1.37;
  return group;
}

/**
 * Builds Station 1: Carved Pale-Sandstone Program Sign Stand with upright 4:5 (1.44x1.80) plaque face.
 */
function buildProgramStand(templeMat, goldTrimMat, frameMat, signMat) {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 0.78), templeMat);
  plinth.position.y = 0.21;
  group.add(plinth);

  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.84), goldTrimMat);
  plinthTrim.position.y = 0.44;
  group.add(plinthTrim);

  [-0.64, 0.64].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.96, 8), templeMat);
    post.position.set(x, 0.88, 0);
    group.add(post);
  });

  // Centered sign assembly group so station-arrival scale 0.96->1.0 never shifts off posts
  const signGroup = new THREE.Group();
  signGroup.position.set(0, 1.92, 0);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(SIGN_FRAME_WIDTH, SIGN_FRAME_HEIGHT, 0.14),
    frameMat
  );
  signGroup.add(frame);

  // Flush front PlaneGeometry aligned with SIGN_PROPS_CONFIG.program.localSignCenter
  const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_FACE_WIDTH, SIGN_FACE_HEIGHT), signMat);
  signPlane.position.set(0, 0, 0.085);
  signGroup.add(signPlane);
  group.add(signGroup);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.56, 4), templeMat);
  roof.position.set(0, 3.18, 0);
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldTrimMat);
  spire.position.set(0, 3.56, 0);
  group.add(spire);

  group.userData.signGroup = signGroup;
  group.userData.frameMat = frameMat;
  return group;
}

/**
 * Builds Station 2 & 4: Carved Pale-Sandstone Khmer Lotus Pavilion with wide unobstructed columns,
 * raised tiered roof, and upright 4:5 (1.44x1.80) zero-skew KHQR / Wishes sign plaque.
 */
function buildSidePavilion(templeMat, goldTrimMat, frameMat, signMat, mode = "khqr") {
  const group = new THREE.Group();

  const pier = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.78, 3.4), templeMat);
  pier.position.y = -0.35;
  group.add(pier);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.1, 3.54), goldTrimMat);
  trim.position.y = 0.04;
  group.add(trim);

  const colPositions = [
    [-1.48, -1.35],
    [1.48, -1.35],
    [-1.48, 1.35],
    [1.48, 1.35],
  ];
  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 3.04, 8), templeMat);
    col.position.set(cx, 1.56, cz);
    group.add(col);
  });

  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(2.58, 0.9, 4), templeMat);
  roofLower.position.y = 3.52;
  roofLower.rotation.y = Math.PI / 4;
  group.add(roofLower);

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(1.58, 0.84, 4), goldTrimMat);
  roofUpper.position.y = 4.16;
  roofUpper.rotation.y = Math.PI / 4;
  group.add(roofUpper);

  const signGroup = new THREE.Group();
  signGroup.position.set(0, 1.74, 0.49);

  if (mode === "khqr") {
    // Carved sandstone altar plinth beneath upright KHQR sign
    const altar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.7, 0.86), templeMat);
    altar.position.set(0, 0.39, 0.46);
    group.add(altar);

    const altarCloth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.94), goldTrimMat);
    altarCloth.position.set(0, 0.76, 0.46);
    group.add(altarCloth);

    const plaqueFrame = new THREE.Mesh(
      new THREE.BoxGeometry(SIGN_FRAME_WIDTH, SIGN_FRAME_HEIGHT, 0.12),
      frameMat
    );
    signGroup.add(plaqueFrame);

    // Flush upright PlaneGeometry (zero tilt!) aligned with SIGN_PROPS_CONFIG.khqr.localSignCenter
    const plaquePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(SIGN_FACE_WIDTH, SIGN_FACE_HEIGHT),
      signMat
    );
    plaquePlane.position.set(0, 0, 0.07);
    signGroup.add(plaquePlane);
    group.add(signGroup);

    // Traditional Khmer golden Phan bowl placed gracefully beside the sign without overlapping it
    const phanStem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.16, 0.26, 10), goldTrimMat);
    phanStem.position.set(1.06, 0.22, 0.76);
    group.add(phanStem);

    const phanBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.1, 0.18, 12), goldTrimMat);
    phanBowl.position.set(1.06, 0.42, 0.76);
    group.add(phanBowl);
  } else {
    // Carved sandstone lectern pedestal beneath upright Wishes sign
    const lecternBase = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.7, 0.78), templeMat);
    lecternBase.position.set(0, 0.39, 0.46);
    group.add(lecternBase);

    const lecternCap = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.86), goldTrimMat);
    lecternCap.position.set(0, 0.76, 0.46);
    group.add(lecternCap);

    const lecternFrame = new THREE.Mesh(
      new THREE.BoxGeometry(SIGN_FRAME_WIDTH, SIGN_FRAME_HEIGHT, 0.12),
      frameMat
    );
    signGroup.add(lecternFrame);

    // Flush upright PlaneGeometry (zero tilt!) aligned with SIGN_PROPS_CONFIG.wishes.localSignCenter
    const wishesPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(SIGN_FACE_WIDTH, SIGN_FACE_HEIGHT),
      signMat
    );
    wishesPlane.position.set(0, 0, 0.07);
    signGroup.add(wishesPlane);
    group.add(signGroup);

    // Warm golden shrine lantern positioned cleanly outside the sign bounds
    const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.18, 8), goldTrimMat);
    lanternPost.position.set(1.16, 0.65, 0.86);
    group.add(lanternPost);

    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const lanternCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), lanternGlowMat);
    lanternCore.position.set(1.16, 1.34, 0.86);
    group.add(lanternCore);
  }

  group.userData.signGroup = signGroup;
  group.userData.frameMat = frameMat;
  return group;
}

/**
 * Builds Station 3: Carved Sandstone Gallery Wall with a large hero 4:5 (1.44x1.80) center sign
 * symmetrically flanked by two side artwork frames (0.96x1.20) that peek into desktop views.
 */
function buildGalleryCarvedWall(templeMat, goldTrimMat, frameMat, centerMat, leftMat, rightMat) {
  const group = new THREE.Group();

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.78, 1.9), templeMat);
  terrace.position.set(0, -0.35, 0);
  group.add(terrace);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.16, 0.38), templeMat);
  wall.position.set(0, 1.58, -0.3);
  group.add(wall);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.32, 0.96), templeMat);
  cornice.position.set(0, 3.28, -0.18);
  group.add(cornice);

  const corniceGold = new THREE.Mesh(new THREE.BoxGeometry(6.06, 0.09, 1.04), goldTrimMat);
  corniceGold.position.set(0, 3.12, -0.18);
  group.add(corniceGold);

  // Hero Center Gallery Sign (1.44x1.80) aligned with SIGN_PROPS_CONFIG.gallery.localSignCenter
  const signGroup = new THREE.Group();
  signGroup.position.set(0, 1.74, -0.06);

  const centerFrame = new THREE.Mesh(
    new THREE.BoxGeometry(SIGN_FRAME_WIDTH, SIGN_FRAME_HEIGHT, 0.14),
    frameMat
  );
  signGroup.add(centerFrame);

  const centerPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(SIGN_FACE_WIDTH, SIGN_FACE_HEIGHT),
    centerMat
  );
  centerPlane.position.set(0, 0, 0.08);
  signGroup.add(centerPlane);
  group.add(signGroup);

  // Symmetrical flanking left & right gallery frames
  [
    [-1.68, leftMat],
    [1.68, rightMat],
  ].forEach(([fx, mat]) => {
    const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.34, 0.1), goldTrimMat);
    outerFrame.position.set(fx, 1.74, -0.08);
    group.add(outerFrame);

    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.2), mat);
    artPlane.position.set(fx, 1.74, -0.02);
    group.add(artPlane);
  });

  group.userData.signGroup = signGroup;
  group.userData.frameMat = frameMat;
  return group;
}

/**
 * Builds a botanical notched circular lily pad geometry resting flat on water.
 */
function createNotchedLilyPadGeometry() {
  const shape = new THREE.Shape();
  const radius = 0.44;
  const notchHalfAngle = 0.2;
  shape.moveTo(0, 0);
  shape.absarc(0, 0, radius, notchHalfAngle, Math.PI * 2 - notchHalfAngle, false);
  shape.lineTo(0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: false,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Builds a multi-tier cupped lotus petal geometry (8 outer spreading petals + 6 inner cupped petals).
 */
function createLayeredLotusPetalsGeometry() {
  const positions = [];
  const pushTri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  const addRing = (count, baseR, len, halfW, liftY, tiltRad, yawOff) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + yawOff;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const perpX = -sin;
      const perpZ = cos;

      const midOut = baseR + Math.sin(tiltRad) * len * 0.56;
      const tipOut = baseR + Math.sin(tiltRad) * len;
      const midY = liftY + Math.cos(tiltRad) * len * 0.54;
      const tipY = liftY + Math.cos(tiltRad) * len * 0.96;

      const root = [cos * baseR, liftY, sin * baseR];
      const left = [cos * midOut + perpX * halfW, midY, sin * midOut + perpZ * halfW];
      const right = [cos * midOut - perpX * halfW, midY, sin * midOut - perpZ * halfW];
      const tip = [cos * tipOut, tipY, sin * tipOut];

      pushTri(root, right, left);
      pushTri(left, right, tip);
    }
  };

  // Outer spreading cupped petals + inner upright blossom layer
  addRing(8, 0.05, 0.34, 0.11, 0.02, 1.06, 0);
  addRing(6, 0.04, 0.28, 0.09, 0.04, 0.54, Math.PI / 6);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Instanced Pink & White Layered Lotus Blossoms resting on green notched lily pads across the moat.
 */
function buildInstancedLotusMoat(scene) {
  const lotusGroup = new THREE.Group();
  const totalPads = 64;
  const pinkCount = 30;
  const whiteCount = 18;
  const blossomTotal = pinkCount + whiteCount;

  const padGeo = createNotchedLilyPadGeometry();
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e42,
    roughness: 0.68,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const petalGeo = createLayeredLotusPetalsGeometry();
  const pinkPetalMat = new THREE.MeshStandardMaterial({
    color: 0xf7a4b9,
    emissive: 0x622436,
    emissiveIntensity: 0.22,
    roughness: 0.46,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const whitePetalMat = new THREE.MeshStandardMaterial({
    color: 0xfff8f1,
    emissive: 0x5c4434,
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const coreGeo = new THREE.SphereGeometry(0.068, 7, 6);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf5c84c,
    emissive: 0xb8860b,
    emissiveIntensity: 0.32,
    roughness: 0.35,
    metalness: 0.0,
  });

  const pads = new THREE.InstancedMesh(padGeo, padMat, totalPads);
  const pinkLotuses = new THREE.InstancedMesh(petalGeo, pinkPetalMat, pinkCount);
  const whiteLotuses = new THREE.InstancedMesh(petalGeo, whitePetalMat, whiteCount);
  const cores = new THREE.InstancedMesh(coreGeo, coreMat, blossomTotal);

  const dummy = new THREE.Object3D();
  const padEntries = [];
  const blossomEntries = [];
  let pinkIdx = 0;
  let whiteIdx = 0;
  let coreIdx = 0;

  for (let i = 0; i < totalPads; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    // Cluster gracefully near both sides of the causeway and outward across the moat
    const x = side * (3.7 + pseudoNoise(i * 7.1 + 1.3) * 10.2);
    const z = 9.2 - (i / totalPads) * 28.5 + (pseudoNoise(i * 11.3) - 0.5) * 2.2;
    const scale = 0.78 + pseudoNoise(i * 13.7) * 0.52;
    const rotY = pseudoNoise(i * 5.9) * Math.PI * 2;
    const phase = pseudoNoise(i * 17.3 + 2.7) * Math.PI * 2;
    const spinDir = i % 2 === 0 ? 1 : -1;
    // Seated cleanly above water/ripple/shimmer planes so ±0.05 bob stays on the surface
    const baseY = -0.508;

    padEntries.push({ index: i, baseX: x, baseY, baseZ: z, baseRotY: rotY, scale, phase, spinDir });

    dummy.position.set(x, baseY, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(scale, 1, scale);
    dummy.updateMatrix();
    pads.setMatrixAt(i, dummy.matrix);

    if (coreIdx < blossomTotal) {
      const isPink = pinkIdx < pinkCount && (i % 5 !== 0 || whiteIdx >= whiteCount);
      const bRotY = rotY + 0.4;
      const bScale = scale * 0.96;
      const cScale = scale * 0.95;
      const meshIdx = isPink ? pinkIdx++ : whiteIdx++;
      blossomEntries.push({
        isPink,
        meshIdx,
        coreIdx,
        baseX: x,
        baseY,
        baseZ: z,
        baseRotY: bRotY,
        scale: bScale,
        coreScale: cScale,
        coreOffsetY: 0.14 * scale,
        phase,
        spinDir,
      });

      dummy.position.set(x, baseY + 0.025, z);
      dummy.rotation.set(0, bRotY, 0);
      dummy.scale.setScalar(bScale);
      dummy.updateMatrix();

      if (isPink) {
        pinkLotuses.setMatrixAt(meshIdx, dummy.matrix);
      } else {
        whiteLotuses.setMatrixAt(meshIdx, dummy.matrix);
      }

      dummy.position.set(x, baseY + 0.14 * scale, z);
      dummy.scale.setScalar(cScale);
      dummy.updateMatrix();
      cores.setMatrixAt(coreIdx++, dummy.matrix);
    }
  }

  pads.instanceMatrix.needsUpdate = true;
  pinkLotuses.instanceMatrix.needsUpdate = true;
  whiteLotuses.instanceMatrix.needsUpdate = true;
  cores.instanceMatrix.needsUpdate = true;

  lotusGroup.add(pads, pinkLotuses, whiteLotuses, cores);
  scene.add(lotusGroup);
  return {
    group: lotusGroup,
    pads,
    pinkLotuses,
    whiteLotuses,
    cores,
    padEntries,
    blossomEntries,
    dummy,
  };
}

/**
 * Normalizes the loaded GLB Angkor Wat root:
 * centers X & Z to (0, _, 0), scales uniformly to TARGET_TEMPLE_WIDTH (~14 units),
 * places base cleanly at y = 0, faces +Z natively toward causeway viewer, and
 * ensures opaque DoubleSide non-metallic matte stone materials under dawn light.
 */
function normalizeAngkorGlbRoot(root) {
  root.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(root);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const widthX = Math.max(rawSize.x || 0, 0.001);
  const uniformScale = TARGET_TEMPLE_WIDTH / widthX;

  root.scale.setScalar(uniformScale);
  root.position.set(
    -rawCenter.x * uniformScale,
    -rawBox.min.y * uniformScale,
    -rawCenter.z * uniformScale
  );
  // Verified from GLB geometry: front steps & outer gallery porch face +Z natively toward viewer
  root.rotation.y = 0;

  root.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = false;
    child.receiveShadow = false;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((mat) => {
      if (!mat) return;
      mat.transparent = false;
      mat.opacity = 1;
      mat.depthWrite = true;
      mat.side = THREE.DoubleSide;
      if ("metalness" in mat) {
        mat.metalness = 0;
      }
      if ("roughness" in mat) {
        mat.roughness = Math.max(0.76, typeof mat.roughness === "number" ? mat.roughness : 0.86);
      }
      if (mat.color && typeof mat.color.setHex === "function") {
        mat.color.setHex(0xfffaf0);
      }
      if ("emissive" in mat && mat.emissive && typeof mat.emissive.setHex === "function") {
        mat.emissive.setHex(0x2c2018);
        mat.emissiveIntensity = 0.24;
      }
      mat.needsUpdate = true;
    });
  });

  root.updateMatrixWorld(true);
  return root;
}

/**
 * Builds the entire Angkor Sunrise 3D world and returns scene, camera, renderer,
 * animation handles, and complete dispose().
 */
export function createAngkorSunriseScene(
  canvas,
  palette = {},
  galleryImageUrls = [],
  options = {}
) {
  const mergedPalette = {
    primary: palette.primary || SUNRISE_DEFAULT_PALETTE.primary,
    secondary: palette.secondary || SUNRISE_DEFAULT_PALETTE.secondary,
    background: palette.background || SUNRISE_DEFAULT_PALETTE.background,
    accent: palette.accent || SUNRISE_DEFAULT_PALETTE.accent,
  };

  const {
    modelUrl = ANGKOR_GLB_MODEL_URL,
    onLoadProgress,
    onModelReady,
    loader: customLoader,
    reducedMotion = false,
    viewportWidth,
  } = options || {};

  const lowEnd = isLowEndDevice();
  const resolvedWidth =
    typeof viewportWidth === "number"
      ? viewportWidth
      : typeof window !== "undefined"
        ? window.innerWidth
        : 1024;
  const isSmallPhone = resolvedWidth <= 480;
  const maxDpr = isSmallPhone ? 1.5 : 2;
  const dustCount = getGoldDustCap(resolvedWidth);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowEnd,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = reducedMotion ? 1.08 : 0.96;
  renderer.shadowMap.enabled = false;

  const fogPreDawnColor = new THREE.Color("#4A3A5A");
  const fogDawnColor = new THREE.Color("#C8947A");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1D1B34");
  // Warm misty dawn atmospheric fog interpolated cleanly during sunrise
  scene.fog = new THREE.FogExp2(reducedMotion ? "#C8947A" : "#4A3A5A", 0.0092);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.15, 190);
  camera.position.set(...SUNRISE_GATE_CAMERA.pos);
  camera.lookAt(...SUNRISE_GATE_CAMERA.lookAt);

  // STRICT MAX 3 LIGHTS TOTAL (intensities follow sunrise 0->20s curve):
  const initialSunrise = evaluateSunriseState(0, reducedMotion);
  // 1) Warm dawn HemisphereLight (sky apricot-gold above, soft stone-earth bounce below)
  const hemiLight = new THREE.HemisphereLight(0xffe7c8, 0x5c473e, initialSunrise.hemiIntensity);
  scene.add(hemiLight);

  // 2) Warm low-angle DirectionalLight raking obliquely across GLB temple relief & sandstone causeway
  const sunKeyLight = new THREE.DirectionalLight(0xffc07d, initialSunrise.sunKeyIntensity);
  sunKeyLight.position.set(16, 13, 18);
  scene.add(sunKeyLight);

  // 3) Subtle warm sunrise rim fill light from behind the temple silhouette
  const rimFillLight = new THREE.DirectionalLight(0xff9b6a, initialSunrise.rimIntensity);
  rimFillLight.position.set(-8, 8, -42);
  scene.add(rimFillLight);

  // Track procedural textures & unmount state for clean async cleanup
  let isDisposed = false;
  const managedTextures = new Set();
  const trackTex = (tex) => {
    if (tex) managedTextures.add(tex);
    return tex;
  };

  // 1. Layered Dawn Sky Domes (Indigo -> Coral -> Gold crossfade via opacity ONLY, zero canvas redraws!)
  const skyIndigoTex = trackTex(createPreDawnIndigoSkyTexture());
  const skyDomeIndigo = new THREE.Mesh(
    new THREE.SphereGeometry(138, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyIndigoTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDomeIndigo);

  const skyCoralTex = trackTex(createCoralSkyOverlayTexture(mergedPalette.accent));
  const skyCoralMat = new THREE.MeshBasicMaterial({
    map: skyCoralTex,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    opacity: initialSunrise.coralOpacity,
  });
  const skyDomeCoral = new THREE.Mesh(new THREE.SphereGeometry(136, 32, 20), skyCoralMat);
  scene.add(skyDomeCoral);

  const skyGoldTex = trackTex(createGoldDawnSkyOverlayTexture());
  const skyGoldMat = new THREE.MeshBasicMaterial({
    map: skyGoldTex,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    opacity: initialSunrise.goldOpacity,
  });
  const skyDomeGold = new THREE.Mesh(new THREE.SphereGeometry(134, 32, 20), skyGoldMat);
  scene.add(skyDomeGold);

  const sunGroup = new THREE.Group();
  sunGroup.position.set(0, initialSunrise.sunY, -72);

  const sunHaloTex = trackTex(createSunHaloTexture());
  const outerHaloMat = new THREE.SpriteMaterial({
    map: sunHaloTex,
    color: new THREE.Color(mergedPalette.accent),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    fog: false,
    opacity: initialSunrise.outerHaloOpacity,
  });
  const outerHalo = new THREE.Sprite(outerHaloMat);
  outerHalo.position.z = -1.2;
  outerHalo.scale.set(initialSunrise.outerHaloScale, initialSunrise.outerHaloScale * 0.44, 1);
  outerHalo.renderOrder = 1;
  sunGroup.add(outerHalo);

  const innerHaloMat = new THREE.SpriteMaterial({
    map: sunHaloTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    fog: false,
    opacity: initialSunrise.innerHaloOpacity,
  });
  const innerHalo = new THREE.Sprite(innerHaloMat);
  innerHalo.position.z = -0.6;
  innerHalo.scale.set(initialSunrise.innerHaloScale, initialSunrise.innerHaloScale, 1);
  innerHalo.renderOrder = 2;
  sunGroup.add(innerHalo);

  const sunCoreTex = trackTex(createSunCoreTexture());
  const sunDiscMat = new THREE.SpriteMaterial({
    map: sunCoreTex,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    opacity: initialSunrise.discOpacity,
  });
  const sunDisc = new THREE.Sprite(sunDiscMat);
  sunDisc.position.z = 0;
  // Refined small rising sun tucked naturally behind the central GLB Angkor spire
  sunDisc.scale.set(initialSunrise.discScale, initialSunrise.discScale, 1);
  sunDisc.renderOrder = 3;
  sunGroup.add(sunDisc);
  scene.add(sunGroup);

  // Soft drifting dawn clouds
  const cloudTex = trackTex(createCloudTexture());
  const clouds = [];
  const cloudSpecs = [
    [-30, 17, -64, 22, 8.5, 0.32],
    [-11, 21, -70, 26, 9.5, 0.26],
    [15, 18, -66, 22, 8.5, 0.3],
    [32, 16, -60, 20, 7.8, 0.35],
    [-20, 13.5, -54, 17, 6.5, 0.24],
    [22, 14.5, -52, 18, 7.0, 0.25],
  ];
  const cloudGeo = new THREE.PlaneGeometry(1, 1);
  cloudSpecs.forEach(([cx, cy, cz, w, h, speed]) => {
    const mat = new THREE.MeshBasicMaterial({
      map: cloudTex,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 0.62,
    });
    const mesh = new THREE.Mesh(cloudGeo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(w, h, 1);
    scene.add(mesh);
    clouds.push({ mesh, baseX: cx, speed });
  });

  // 2. Reflective Dawn Moat Water + Procedural Bump Map + Dual Scrolling Ripple Layers + Shimmering Sun Streak
  const waterReflectTex = trackTex(createMoatReflectionTexture());
  const waterBumpTex = trackTex(createWaterBumpTexture());
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterReflectTex,
    bumpMap: waterBumpTex,
    bumpScale: 0.09,
    roughness: 0.22,
    metalness: 0.28,
    emissive: new THREE.Color("#18233E"),
    emissiveIntensity: 0.16 + initialSunrise.progress * 0.08,
  });
  const moatWater = new THREE.Mesh(new THREE.PlaneGeometry(136, 106), waterMat);
  moatWater.rotation.x = -Math.PI / 2;
  moatWater.position.set(0, -0.58, -22);
  scene.add(moatWater);

  const rippleTexA = trackTex(createMoatRippleOverlayTexture(1));
  const rippleMatA = new THREE.MeshBasicMaterial({
    map: rippleTexA,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });
  const waterRipplesA = new THREE.Mesh(new THREE.PlaneGeometry(132, 104), rippleMatA);
  waterRipplesA.rotation.x = -Math.PI / 2;
  waterRipplesA.position.set(0, -0.573, -22);
  scene.add(waterRipplesA);

  const rippleTexB = trackTex(createMoatRippleOverlayTexture(2));
  const rippleMatB = new THREE.MeshBasicMaterial({
    map: rippleTexB,
    transparent: true,
    depthWrite: false,
    opacity: 0.34,
  });
  const waterRipplesB = new THREE.Mesh(new THREE.PlaneGeometry(132, 104), rippleMatB);
  waterRipplesB.rotation.x = -Math.PI / 2;
  waterRipplesB.position.set(0, -0.569, -22);
  scene.add(waterRipplesB);

  const shimmerTex = trackTex(createSunReflectionTexture(false));
  const shimmerMat = new THREE.MeshBasicMaterial({
    map: shimmerTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.44 + initialSunrise.progress * 0.32,
  });
  const sunReflection = new THREE.Mesh(new THREE.PlaneGeometry(15, 58), shimmerMat);
  sunReflection.rotation.x = -Math.PI / 2;
  sunReflection.position.set(0, -0.564, -19);
  scene.add(sunReflection);

  const shimmerCoreTex = trackTex(createSunReflectionTexture(true));
  const shimmerCoreMat = new THREE.MeshBasicMaterial({
    map: shimmerCoreTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.34 + initialSunrise.progress * 0.3,
  });
  const sunReflectionCore = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 54), shimmerCoreMat);
  sunReflectionCore.rotation.x = -Math.PI / 2;
  sunReflectionCore.position.set(0, -0.561, -20);
  scene.add(sunReflectionCore);

  const lotusState = buildInstancedLotusMoat(scene);

  // 3. Shared Pale Weathered Carved Khmer Sandstone & Antique Gold-Stone Materials
  const causewayTex = trackTex(createSandstoneCausewayTexture());
  const sandstoneBlockTex = trackTex(createCarvedSandstoneBlockTexture());

  const primaryColor = new THREE.Color(mergedPalette.primary);

  const causewayMat = new THREE.MeshStandardMaterial({
    color: 0xfbf7ee,
    map: causewayTex,
    roughness: 0.86,
    metalness: 0.0,
  });

  const templeMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    map: sandstoneBlockTex,
    roughness: 0.88,
    metalness: 0.0,
  });

  const goldSandstoneMat = new THREE.MeshStandardMaterial({
    color: primaryColor.clone().lerp(new THREE.Color("#DEC388"), 0.52),
    emissive: primaryColor.clone().multiplyScalar(0.14),
    roughness: 0.48,
    metalness: 0.24,
  });

  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x3b342d,
    roughness: 0.92,
    metalness: 0.0,
  });

  // 4. Carved Sandstone Causeway + Flanking Naga Balustrades (connecting seamlessly to temple terrace)
  const causewayLen = 38.6;
  const causeway = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.76, causewayLen), causewayMat);
  causeway.position.set(0, -0.38, -4.3);
  scene.add(causeway);

  // Stepped sandstone side retaining curbs into the moat
  [-2.82, 2.82].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, causewayLen), templeMat);
    curb.position.set(cx, -0.34, -4.3);
    scene.add(curb);
  });

  // Segmented Curved Naga Balustrade Bodies (Left & Right)
  [-2.62, 2.62].forEach((bx) => {
    const railPts = [];
    for (let z = 13.8; z >= -23.0; z -= 4) {
      railPts.push(new THREE.Vector3(bx, 0.54 + Math.sin(z * 0.28) * 0.025, z));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 38, 0.14, 8, false), templeMat);
    scene.add(rail);
  });

  // Instanced Balustrade Support Posts along both sides of causeway
  const postPairs = 18;
  const postGeo = new THREE.BoxGeometry(0.28, 0.54, 0.3);
  const postsInstanced = new THREE.InstancedMesh(postGeo, templeMat, postPairs * 2);
  const postDummy = new THREE.Object3D();
  let pIdx = 0;
  for (let i = 0; i < postPairs; i++) {
    const pz = 13.0 - i * 2.08;
    [-2.62, 2.62].forEach((px) => {
      postDummy.position.set(px, 0.27, pz);
      postDummy.updateMatrix();
      postsInstanced.setMatrixAt(pIdx++, postDummy.matrix);
    });
  }
  postsInstanced.instanceMatrix.needsUpdate = true;
  scene.add(postsInstanced);

  // Sculpted 7-Headed Naga Finials at Entrance, Mid-Causeway, and Temple Approach
  [
    [-2.62, 10.2, 1],
    [2.62, 10.2, 1],
    [-2.62, -4.0, 1],
    [2.62, -4.0, 1],
    [-2.62, -20.5, 1],
    [2.62, -20.5, 1],
  ].forEach(([nx, nz, dir]) => {
    const naga = buildNagaFinial(templeMat, goldSandstoneMat, dir);
    naga.position.set(nx, 0, nz);
    scene.add(naga);
  });

  // 5. Open-Sky Twin Ceremonial Entrance Gopura Gate Towers at z = +7.2
  const gopura = buildEntranceGopura(templeMat, goldSandstoneMat, darkRecessMat);
  gopura.position.set(0, 0, 7.2);
  scene.add(gopura);

  // 6. Sandstone Temple Island Terrace + CC0 GLB Angkor Wat Temple (with Procedural Fallback)
  const templeTerrace = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.72, 18.2), templeMat);
  templeTerrace.position.set(0, -0.37, TEMPLE_Z);
  scene.add(templeTerrace);

  const terraceTrim = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.14, 18.6), goldSandstoneMat);
  terraceTrim.position.set(0, -0.08, TEMPLE_Z);
  scene.add(terraceTrim);

  // Procedural fallback temple visible while GLB loads (or if GLB fails)
  const proceduralTempleGroup = buildProceduralFallbackTemple(
    templeMat,
    goldSandstoneMat,
    darkRecessMat
  );
  proceduralTempleGroup.position.set(0, 0, TEMPLE_Z);
  scene.add(proceduralTempleGroup);

  // Real CC0 GLB temple anchor resting cleanly at y = 0 on the sandstone terrace
  const glbTempleAnchor = new THREE.Group();
  glbTempleAnchor.position.set(0, 0, TEMPLE_Z);
  scene.add(glbTempleAnchor);

  const glbLoader = customLoader || new GLTFLoader();
  try {
    onLoadProgress?.(0);
    glbLoader.load(
      modelUrl,
      (gltf) => {
        const root = gltf?.scene || gltf?.scenes?.[0];
        if (isDisposed) {
          if (root) disposeObjectTree(root);
          return;
        }
        if (!root) {
          proceduralTempleGroup.visible = true;
          onLoadProgress?.(100);
          onModelReady?.({ source: "procedural" });
          return;
        }
        normalizeAngkorGlbRoot(root);
        glbTempleAnchor.add(root);
        proceduralTempleGroup.visible = false;
        onLoadProgress?.(100);
        onModelReady?.({ source: "glb" });
      },
      (xhr) => {
        if (isDisposed) return;
        let pct = 0;
        if (xhr && xhr.lengthComputable && xhr.total > 0) {
          pct = Math.max(0, Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
        } else if (xhr && xhr.loaded > 0) {
          pct = Math.max(1, Math.min(95, Math.round((xhr.loaded / EXPECTED_GLB_BYTES) * 100)));
        }
        onLoadProgress?.(pct);
      },
      () => {
        if (isDisposed) return;
        proceduralTempleGroup.visible = true;
        onLoadProgress?.(100);
        onModelReady?.({ source: "procedural" });
      }
    );
  } catch {
    proceduralTempleGroup.visible = true;
    onLoadProgress?.(100);
    onModelReady?.({ source: "procedural" });
  }

  // 7. Rebuilt Flanking Cambodian Palms (Curved Segmented Trunks + Layered Arched Pinnate Fronds)
  const palmTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4a3a,
    roughness: 0.92,
    metalness: 0.0,
  });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0x35542d,
    emissive: 0x261d10,
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const palmFrondLowerMat = new THREE.MeshStandardMaterial({
    color: 0x2a4524,
    emissive: 0x22170d,
    emissiveIntensity: 0.14,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const sharedFrondGeo = createArchedPinnateFrondGeometry();
  const palmCrowns = [];

  [
    [-11.8, -33.5, 9.4, 1.12, 1],
    [-16.2, -26.0, 8.3, -0.92, 2],
    [-17.4, -14.5, 8.2, 0.88, 3],
    [-16.8, -2.5, 7.6, -0.78, 4],
    [-13.8, 5.2, 7.4, 0.72, 5],
    [11.8, -33.5, 9.5, -1.08, 6],
    [16.2, -26.0, 8.2, 0.9, 7],
    [17.4, -14.5, 8.4, -0.86, 8],
    [16.8, -2.5, 7.5, 0.76, 9],
    [13.8, 5.2, 7.2, -0.7, 10],
  ].forEach(([px, pz, h, bend, seed]) => {
    const palm = buildPalmTree(
      palmTrunkMat,
      palmFrondMat,
      palmFrondLowerMat,
      sharedFrondGeo,
      h,
      bend,
      seed
    );
    palm.position.set(px, -0.52, pz);
    scene.add(palm);
    if (palm.userData.crown) {
      palmCrowns.push({
        crown: palm.userData.crown,
        baseRotZ: palm.userData.crown.rotation.z,
        baseRotX: palm.userData.crown.rotation.x,
        phase: palm.userData.phase,
      });
    }
  });

  // 8. Four Physical 3D Station Signs (1024x1280 High-Res Live Canvas Textures + Max Anisotropy)
  const maxAnisotropy = Math.min(16, renderer.capabilities?.getMaxAnisotropy?.() || 1);

  const createSignTextureFromCanvas = (canvasEl) => {
    const tex = new THREE.CanvasTexture(canvasEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  };

  const swapMaterialTexture = (material, canvasEl) => {
    if (isDisposed || !material || !canvasEl) return;
    const nextTex = createSignTextureFromCanvas(canvasEl);
    const prevTex = material.map;
    material.map = nextTex;
    material.emissiveMap = nextTex;
    material.needsUpdate = true;
    managedTextures.add(nextTex);
    if (prevTex && prevTex !== nextTex) {
      managedTextures.delete(prevTex);
      prevTex.dispose?.();
    }
  };

  // Balanced self-lit parchment sign materials so sunlit (+X,+Z) & shade-side (-X,+Z) signs match luminance
  const createSignMaterial = (initialCanvas, emissiveIntensity = 0.45) => {
    const tex = trackTex(createSignTextureFromCanvas(initialCanvas));
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xc8c0b4),
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity,
      roughness: 0.46,
      metalness: 0.02,
    });
  };

  // Individual gold frame materials so station-arrival glow pulse affects ONLY the active sign frame
  const signGlowColor = primaryColor.clone().lerp(new THREE.Color("#F5C860"), 0.45);
  const createSignFrameMat = () => {
    const mat = goldSandstoneMat.clone();
    mat.emissive.copy(signGlowColor);
    mat.emissiveIntensity = 0.14;
    return mat;
  };

  // Station 1: Carved Program Sign on Left Causeway Sandstone Alcove
  const programSignMat = createSignMaterial(renderProgramSignCanvas({}, mergedPalette), 0.45);
  const programStand = buildProgramStand(templeMat, goldSandstoneMat, createSignFrameMat(), programSignMat);
  programStand.position.set(...SIGN_PROPS_CONFIG.program.basePos);
  programStand.rotation.y = SIGN_PROPS_CONFIG.program.rotY;
  scene.add(programStand);

  // Station 2: Left Pavilion with Upright Scannable KHQR Sign
  const khqrSignMat = createSignMaterial(renderKhqrSignCanvas({}, null, mergedPalette), 0.45);
  const leftPavilion = buildSidePavilion(templeMat, goldSandstoneMat, createSignFrameMat(), khqrSignMat, "khqr");
  leftPavilion.position.set(...SIGN_PROPS_CONFIG.khqr.basePos);
  leftPavilion.rotation.y = SIGN_PROPS_CONFIG.khqr.rotY;
  scene.add(leftPavilion);

  // Station 3: Carved Gallery Wall (Hero Center 1024x1280 Sign + Symmetrical Flanking Frames)
  const galleryCenterMat = createSignMaterial(
    renderGallerySignCanvas({ slideIndex: 0 }, null, mergedPalette),
    0.62
  );
  const galleryLeftMat = createSignMaterial(
    renderGallerySideCanvas(null, 2, mergedPalette),
    0.58
  );
  const galleryRightMat = createSignMaterial(
    renderGallerySideCanvas(null, 1, mergedPalette),
    0.58
  );
  const galleryWall = buildGalleryCarvedWall(
    templeMat,
    goldSandstoneMat,
    createSignFrameMat(),
    galleryCenterMat,
    galleryLeftMat,
    galleryRightMat
  );
  galleryWall.position.set(...SIGN_PROPS_CONFIG.gallery.basePos);
  galleryWall.rotation.y = SIGN_PROPS_CONFIG.gallery.rotY;
  scene.add(galleryWall);

  // Station 4: Right Pavilion with Upright Wishes Sign
  const wishesSignMat = createSignMaterial(renderWishesSignCanvas({}, mergedPalette), 0.62);
  const rightPavilion = buildSidePavilion(templeMat, goldSandstoneMat, createSignFrameMat(), wishesSignMat, "wishes");
  rightPavilion.position.set(...SIGN_PROPS_CONFIG.wishes.basePos);
  rightPavilion.rotation.y = SIGN_PROPS_CONFIG.wishes.rotY;
  scene.add(rightPavilion);

  const stationSignAnims = [programStand, leftPavilion, galleryWall, rightPavilion].map((prop) => ({
    signGroup: prop.userData.signGroup,
    frameMat: prop.userData.frameMat,
    baseEmissive: prop.userData.frameMat.emissiveIntensity,
    wasArrived: false,
    arrivalElapsed: 0,
  }));

  // Carved sandstone alcove pad (St1) & walkway bridges joining moatside pavilions to the causeway
  [
    [-3.45, 0.2, 2.1, 1.9],
    [-3.45, -6.4, 1.8, 1.8],
    [3.75, -10.8, 2.0, 1.8],
    [4.15, -16.8, 2.6, 1.8],
  ].forEach(([bx, bz, bw, bd]) => {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.72, bd), templeMat);
    bridge.position.set(bx, -0.36, bz);
    scene.add(bridge);
  });

  // Live 3D Sign Texture Updaters with async race guards & clean previous-texture disposal
  let khqrReqId = 0;
  let galleryReqId = 0;
  const loadedImageCache = new Map();

  const loadImageCached = (src, onLoaded, onError) => {
    if (!src || typeof src !== "string" || typeof Image === "undefined") {
      onError?.();
      return;
    }
    const cached = loadedImageCache.get(src);
    if (cached && cached.complete) {
      onLoaded(cached);
      return;
    }
    const img = new Image();
    if (!src.startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      if (isDisposed) return;
      if (!src.startsWith("data:")) {
        loadedImageCache.set(src, img);
      }
      onLoaded(img);
    };
    img.onerror = () => {
      if (isDisposed) return;
      onError?.();
    };
    img.src = src;
  };

  const updateProgramSign = (data = {}) => {
    if (isDisposed) return;
    swapMaterialTexture(programSignMat, renderProgramSignCanvas(data, mergedPalette));
  };

  const updateKhqrSign = (data = {}) => {
    if (isDisposed) return;
    const reqId = ++khqrReqId;
    const qrSrc = data.qrImageUrl || data.qrDataUrl || "";
    if (!data.hasGift || !qrSrc) {
      swapMaterialTexture(khqrSignMat, renderKhqrSignCanvas(data, null, mergedPalette));
      return;
    }
    loadImageCached(
      qrSrc,
      (img) => {
        if (isDisposed || reqId !== khqrReqId) return;
        swapMaterialTexture(khqrSignMat, renderKhqrSignCanvas(data, img, mergedPalette));
      },
      () => {
        if (isDisposed || reqId !== khqrReqId) return;
        swapMaterialTexture(khqrSignMat, renderKhqrSignCanvas(data, null, mergedPalette));
      }
    );
  };

  const updateGallerySign = (data = {}) => {
    if (isDisposed) return;
    const reqId = ++galleryReqId;
    // Draw immediate parchment + dawn artwork + caption so caption updates instantaneously
    swapMaterialTexture(galleryCenterMat, renderGallerySignCanvas(data, null, mergedPalette));

    if (data.url) {
      loadImageCached(
        data.url,
        (img) => {
          if (isDisposed || reqId !== galleryReqId) return;
          swapMaterialTexture(galleryCenterMat, renderGallerySignCanvas(data, img, mergedPalette));
        },
        () => {
          // Keep warm procedural dawn artwork + caption on load error
        }
      );
    }

    if (data.prevUrl) {
      loadImageCached(
        data.prevUrl,
        (img) => {
          if (isDisposed || reqId !== galleryReqId) return;
          swapMaterialTexture(
            galleryLeftMat,
            renderGallerySideCanvas(img, (data.slideIndex || 0) + 2, mergedPalette)
          );
        },
        () => {}
      );
    }

    if (data.nextUrl) {
      loadImageCached(
        data.nextUrl,
        (img) => {
          if (isDisposed || reqId !== galleryReqId) return;
          swapMaterialTexture(
            galleryRightMat,
            renderGallerySideCanvas(img, (data.slideIndex || 0) + 1, mergedPalette)
          );
        },
        () => {}
      );
    }
  };

  const updateWishesSign = (data = {}) => {
    if (isDisposed) return;
    swapMaterialTexture(wishesSignMat, renderWishesSignCanvas(data, mergedPalette));
  };

  // Pre-seed initial gallery images when provided at scene creation
  if (Array.isArray(galleryImageUrls) && galleryImageUrls.length > 0) {
    updateGallerySign({
      url: galleryImageUrls[0] || "",
      prevUrl: galleryImageUrls[galleryImageUrls.length - 1] || "",
      nextUrl: galleryImageUrls[1] || galleryImageUrls[0] || "",
      slideIndex: 0,
    });
  }

  // 9. Soft Radial-Masked Morning Mist Planes drifting above Moat Water (opacity ~0.08-0.18)
  const mistTex = trackTex(createMistTexture());
  const mistGeo = new THREE.PlaneGeometry(1, 1);
  const mistPlanes = [];
  [
    [-8.5, 0.28, -17, 22, 3.8, 0.14, 0.12],
    [8.8, 0.36, -21, 24, 4.2, -0.12, 0.14],
    [0, 0.56, -32, 30, 4.8, 0.09, 0.13],
    [-11.5, 0.24, -6.5, 18, 3.2, 0.16, 0.11],
    [11.5, 0.26, -8.5, 18, 3.3, -0.15, 0.11],
    [-2.0, 0.32, -25, 26, 3.6, 0.11, 0.12],
  ].forEach(([mx, my, mz, w, h, speed, baseOpacity]) => {
    const mat = new THREE.MeshBasicMaterial({
      map: mistTex,
      color: 0xffe8cc,
      transparent: true,
      depthWrite: false,
      fog: true,
      opacity: baseOpacity,
    });
    const mesh = new THREE.Mesh(mistGeo, mat);
    mesh.position.set(mx, my, mz);
    mesh.scale.set(w, h, 1);
    scene.add(mesh);
    mistPlanes.push({ mesh, baseX: mx, speed, baseOpacity });
  });

  // 10. Articulated Two-Wing Dawn Birds (left/right tapered swept wings hinged at body center + arc flight)
  const birdMat = new THREE.MeshBasicMaterial({
    color: 0x33201b,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.02);
  wingShape.lineTo(0.24, 0.14);
  wingShape.lineTo(0.62, 0.02);
  wingShape.lineTo(0.32, -0.02);
  wingShape.lineTo(0, -0.05);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const birdBodyGeo = new THREE.ConeGeometry(0.055, 0.26, 5);
  birdBodyGeo.rotateZ(-Math.PI / 2);

  const birds = [];
  const birdSpan = 42;
  for (let b = 0; b < 8; b++) {
    const bird = new THREE.Group();
    const body = new THREE.Mesh(birdBodyGeo, birdMat);
    bird.add(body);

    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(0, 0, -0.01);
    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    leftWing.scale.x = -1;
    leftWingPivot.add(leftWing);

    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(0, 0, 0.01);
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    rightWingPivot.add(rightWing);

    leftWingPivot.rotation.z = -0.22;
    rightWingPivot.rotation.z = 0.22;
    bird.add(leftWingPivot, rightWingPivot);

    const baseX = -18 + b * 5.1;
    const by = 7.8 + pseudoNoise(b * 9.1) * 4.1;
    const bz = -25 - pseudoNoise(b * 6.3) * 15;
    bird.position.set(baseX, by, bz);
    bird.rotation.x = 0.26;
    bird.rotation.y = -0.24;
    bird.scale.setScalar(0.76 + pseudoNoise(b * 3.7) * 0.36);
    scene.add(bird);
    birds.push({
      group: bird,
      leftWingPivot,
      rightWingPivot,
      baseX,
      baseY: by,
      baseZ: bz,
      arcHeight: 0.9 + pseudoNoise(b * 2.7) * 0.95,
      speed: 1.15 + pseudoNoise(b * 4.1) * 0.65,
      phase: b * 1.15,
    });
  }

  // 11. Twinkling Gold Dawn Dust Particles (STRICTLY capped: 60 desktop / 30 mobile)
  const dustTex = trackTex(createGoldDustTexture());
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBaseX = new Float32Array(dustCount);
  const dustBaseY = new Float32Array(dustCount);
  const dustRiseSpeed = new Float32Array(dustCount);
  const dustSeeds = new Float32Array(dustCount);
  const dustSizes = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const bx = (pseudoNoise(i * 5.1) - 0.5) * 16;
    const by = 0.4 + pseudoNoise(i * 9.7) * 6.8;
    dustBaseX[i] = bx;
    dustBaseY[i] = by;
    dustRiseSpeed[i] = 0.28 + pseudoNoise(i * 7.7) * 0.34;
    dustPositions[i * 3] = bx;
    dustPositions[i * 3 + 1] = by;
    dustPositions[i * 3 + 2] = 9 - pseudoNoise(i * 13.3) * 40;
    dustSeeds[i] = pseudoNoise(i * 17.9);
    dustSizes[i] = 5.5 + pseudoNoise(i * 11.3) * 4.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dustSeeds, 1));
  dustGeo.setAttribute("aSize", new THREE.BufferAttribute(dustSizes, 1));

  const dustMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: dustTex },
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, maxDpr) },
      uGlobalOpacity: { value: reducedMotion ? 0.24 : 0.86 },
      uMotion: { value: reducedMotion ? 0 : 1 },
    },
    vertexShader: `
      attribute float aSeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uGlobalOpacity;
      uniform float uMotion;
      varying float vAlpha;
      void main() {
        float heightNorm = clamp((position.y - 0.4) / 7.0, 0.0, 1.0);
        float edgeFade = smoothstep(0.0, 0.14, heightNorm) * (1.0 - smoothstep(0.84, 1.0, heightNorm));
        float twinkle = uMotion > 0.5
          ? (0.32 + 0.68 * (0.5 + 0.5 * sin(uTime * (1.9 + fract(aSeed * 7.3) * 2.1) + aSeed * 6.283185)))
          : 0.62;
        vAlpha = uGlobalOpacity * edgeFade * twinkle;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z)), 2.5, 24.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float alpha = tex.a * vAlpha;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(tex.rgb, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const goldDust = new THREE.Points(dustGeo, dustMat);
  scene.add(goldDust);

  // Single shared per-frame living dawn update (zero per-frame geometry/canvas/object allocations!)
  const updateAmbient = (elapsedSec, scrollProgress = 0, allowMotion = true, frameOpts = {}) => {
    const isReduced = Boolean(frameOpts.reducedMotion || reducedMotion || !allowMotion);
    const dt = Math.min(0.05, Math.max(0.001, Number(frameOpts.dt) || 0.016));
    const activeStationIndex =
      typeof frameOpts.activeStationIndex === "number" ? frameOpts.activeStationIndex : -1;
    const stationArrived = Boolean(frameOpts.stationArrived);

    // 4. Sunrise progression (0->20s rise/brighten/indigo->coral->gold, then holds cleanly)
    const sunrise = evaluateSunriseState(elapsedSec, Boolean(frameOpts.reducedMotion || reducedMotion));
    sunGroup.position.y = sunrise.sunY + scrollProgress * 0.9;
    sunDiscMat.opacity = sunrise.discOpacity;
    innerHaloMat.opacity = sunrise.innerHaloOpacity;
    outerHaloMat.opacity = sunrise.outerHaloOpacity;
    sunDisc.scale.set(sunrise.discScale, sunrise.discScale, 1);
    innerHalo.scale.set(sunrise.innerHaloScale, sunrise.innerHaloScale, 1);
    outerHalo.scale.set(sunrise.outerHaloScale, sunrise.outerHaloScale * 0.44, 1);
    skyCoralMat.opacity = sunrise.coralOpacity;
    skyGoldMat.opacity = sunrise.goldOpacity;
    hemiLight.intensity = sunrise.hemiIntensity;
    sunKeyLight.intensity = sunrise.sunKeyIntensity;
    rimFillLight.intensity = sunrise.rimIntensity;
    renderer.toneMappingExposure = sunrise.exposure;
    if (scene.fog) {
      scene.fog.color.lerpColors(fogPreDawnColor, fogDawnColor, sunrise.progress);
    }
    waterMat.emissiveIntensity = 0.16 + sunrise.progress * 0.08;

    // 8. Sign arrival (Stations 1..4): 0.96 -> 1.0 scale & one-shot gold frame glow pulse
    for (let i = 0; i < stationSignAnims.length; i++) {
      const anim = stationSignAnims[i];
      const isNowArrived = activeStationIndex === i && stationArrived;
      if (isReduced) {
        anim.wasArrived = isNowArrived;
        anim.arrivalElapsed = 0;
        anim.signGroup.scale.setScalar(1);
        anim.frameMat.emissiveIntensity = anim.baseEmissive;
        continue;
      }
      if (isNowArrived) {
        if (!anim.wasArrived) {
          anim.wasArrived = true;
          anim.arrivalElapsed = 0;
        } else {
          anim.arrivalElapsed += dt;
        }
      } else {
        anim.wasArrived = false;
        anim.arrivalElapsed = 0;
      }
      const arrival = evaluateSignArrivalState(anim.arrivalElapsed, isNowArrived, false);
      anim.signGroup.scale.setScalar(arrival.scale);
      anim.frameMat.emissiveIntensity = anim.baseEmissive + arrival.glowBoost;
    }

    if (isReduced) {
      dustMat.uniforms.uMotion.value = 0;
      dustMat.uniforms.uGlobalOpacity.value = 0.24;
      shimmerMat.opacity = 0.44 + sunrise.progress * 0.3;
      shimmerCoreMat.opacity = 0.34 + sunrise.progress * 0.28;
      return;
    }

    // 1. Water: bump map + dual counter-scrolling ripple UVs + shimmering central sun reflection streak
    if (waterBumpTex) {
      waterBumpTex.offset.y = (elapsedSec * 0.036) % 1;
      waterBumpTex.offset.x = Math.sin(elapsedSec * 0.24) * 0.03;
    }
    if (rippleTexA) {
      rippleTexA.offset.y = (elapsedSec * 0.034) % 1;
      rippleTexA.offset.x = Math.sin(elapsedSec * 0.26) * 0.032 + (elapsedSec * 0.008) % 1;
    }
    if (rippleTexB) {
      rippleTexB.offset.y = -(elapsedSec * 0.024) % 1;
      rippleTexB.offset.x = Math.cos(elapsedSec * 0.3) * 0.026 - (elapsedSec * 0.011) % 1;
    }
    if (shimmerTex) {
      shimmerTex.offset.y = (elapsedSec * 0.075) % 1;
      sunReflection.position.x = Math.sin(elapsedSec * 0.9) * 0.24;
      sunReflection.scale.x = 1 + Math.sin(elapsedSec * 1.65) * 0.08;
      shimmerMat.opacity =
        0.42 + sunrise.progress * 0.32 + Math.sin(elapsedSec * 1.8) * 0.09 + Math.cos(elapsedSec * 2.9) * 0.04;
    }
    if (shimmerCoreTex) {
      shimmerCoreTex.offset.y = -(elapsedSec * 0.058) % 1;
      sunReflectionCore.position.x = Math.cos(elapsedSec * 1.15) * 0.16;
      sunReflectionCore.scale.x = 1 + Math.cos(elapsedSec * 2.1) * 0.1;
      shimmerCoreMat.opacity =
        0.32 + sunrise.progress * 0.28 + Math.sin(elapsedSec * 2.4 + 0.7) * 0.08;
    }

    // 2. Palms: crowns sway gently ±2deg with unique phase while trunks stay completely still
    for (let i = 0; i < palmCrowns.length; i++) {
      const p = palmCrowns[i];
      const sway = evaluatePalmSway(elapsedSec, p.phase, false);
      p.crown.rotation.z = p.baseRotZ + sway.rotZ;
      p.crown.rotation.x = p.baseRotX + sway.rotX;
    }

    // 3. Lotus: per-flower ±0.05 bob + slow Y-axis rotation on water surface (zero allocations!)
    const lDummy = lotusState.dummy;
    for (let i = 0; i < lotusState.padEntries.length; i++) {
      const pe = lotusState.padEntries[i];
      const lm = evaluateLotusMotion(elapsedSec, pe.phase, pe.spinDir, false);
      lDummy.position.set(pe.baseX, pe.baseY + lm.yOffset, pe.baseZ);
      lDummy.rotation.set(0, pe.baseRotY + lm.rotYOffset * 0.45, 0);
      lDummy.scale.set(pe.scale, 1, pe.scale);
      lDummy.updateMatrix();
      lotusState.pads.setMatrixAt(pe.index, lDummy.matrix);
    }
    for (let i = 0; i < lotusState.blossomEntries.length; i++) {
      const be = lotusState.blossomEntries[i];
      const lm = evaluateLotusMotion(elapsedSec, be.phase, be.spinDir, false);
      const y = be.baseY + lm.yOffset;
      lDummy.position.set(be.baseX, y + 0.025, be.baseZ);
      lDummy.rotation.set(0, be.baseRotY + lm.rotYOffset, 0);
      lDummy.scale.setScalar(be.scale);
      lDummy.updateMatrix();
      if (be.isPink) {
        lotusState.pinkLotuses.setMatrixAt(be.meshIdx, lDummy.matrix);
      } else {
        lotusState.whiteLotuses.setMatrixAt(be.meshIdx, lDummy.matrix);
      }
      lDummy.position.set(be.baseX, y + be.coreOffsetY, be.baseZ);
      lDummy.scale.setScalar(be.coreScale);
      lDummy.updateMatrix();
      lotusState.cores.setMatrixAt(be.coreIdx, lDummy.matrix);
    }
    lotusState.pads.instanceMatrix.needsUpdate = true;
    lotusState.pinkLotuses.instanceMatrix.needsUpdate = true;
    lotusState.whiteLotuses.instanceMatrix.needsUpdate = true;
    lotusState.cores.instanceMatrix.needsUpdate = true;

    // Gentle cloud drift
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.mesh.position.x = c.baseX + Math.sin(elapsedSec * 0.08 * c.speed) * 6.5;
    }

    // 7. Mist: soft radial wisps drifting gently over moat at very low opacity (~0.08-0.18)
    for (let i = 0; i < mistPlanes.length; i++) {
      const m = mistPlanes[i];
      m.mesh.position.x = m.baseX + Math.sin(elapsedSec * 0.16 + i * 1.3) * 3.4;
      const op = m.baseOpacity + Math.sin(elapsedSec * 0.42 + i * 1.1) * 0.032;
      m.mesh.material.opacity = Math.max(0.08, Math.min(0.18, op));
    }

    // 5. Birds: articulated symmetric flapping + subtle wing scale + gentle arc flight path
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const x = ((b.baseX + elapsedSec * b.speed + birdSpan * 0.5) % birdSpan) - birdSpan * 0.5;
      const u = x / (birdSpan * 0.5);
      b.group.position.x = x;
      b.group.position.y = b.baseY + (1 - u * u) * b.arcHeight + Math.sin(elapsedSec * 1.5 + b.phase) * 0.2;
      b.group.position.z = b.baseZ + Math.sin(u * Math.PI * 0.5 + b.phase * 0.5) * 2.1;
      b.group.rotation.z = -u * 0.08;
      const flapPhase = elapsedSec * 5.2 + b.phase;
      const flapAngle = 0.2 + Math.sin(flapPhase) * 0.42;
      const wingScaleX = 1 - Math.abs(Math.sin(flapPhase)) * 0.09;
      const wingScaleY = 1 + Math.sin(flapPhase) * 0.1;
      b.leftWingPivot.rotation.z = -flapAngle;
      b.rightWingPivot.rotation.z = flapAngle;
      b.leftWingPivot.scale.set(wingScaleX, wingScaleY, 1);
      b.rightWingPivot.scale.set(wingScaleX, wingScaleY, 1);
    }

    // 6. Gold dust: smooth upward wrap + staggered per-particle shader twinkle
    const posAttr = dustGeo.attributes.position;
    for (let i = 0; i < dustCount; i++) {
      const y = 0.4 + ((dustBaseY[i] - 0.4 + elapsedSec * dustRiseSpeed[i]) % 7.0);
      const x = dustBaseX[i] + Math.sin(elapsedSec * 0.55 + dustSeeds[i] * Math.PI * 2) * 0.5;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
    dustMat.uniforms.uTime.value = elapsedSec;
    dustMat.uniforms.uGlobalOpacity.value = 0.86;
    dustMat.uniforms.uMotion.value = 1;
  };

  const dispose = () => {
    isDisposed = true;
    loadedImageCache.clear();
    disposeObjectTree(scene, managedTextures);
    managedTextures.clear();
    renderer.dispose();
  };

  return {
    scene,
    camera,
    renderer,
    lowEnd,
    lightCount: 3,
    particleCount: dustCount,
    dustCount,
    updateProgramSign,
    updateKhqrSign,
    updateGallerySign,
    updateWishesSign,
    updateAmbient,
    dispose,
  };
}

export function easeInOutCubic(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

/**
 * Evaluates camera position, lookAt target, and active station index strictly from
 * normalized manual scroll progress (0.0 -> 1.0), computing exact straight-on 3D sign
 * framing dynamically for the live viewport aspect ratio (1440x900 desktop & 390x844 mobile).
 */
export function evaluateSunrisePose(progress, options = {}) {
  const p = Math.max(0, Math.min(1, progress));
  const isGate = Boolean(options?.isGate);
  const aspect = typeof options?.aspect === "number" && options.aspect > 0 ? options.aspect : 16 / 9;
  const isPortrait = aspect < 0.72;

  if (isGate && p <= 0.001) {
    const gateSpec = isPortrait ? CLOSED_GATE_MOBILE : CLOSED_GATE_DESKTOP;
    const idleOffset = evaluateGateIdleOffset(
      Number(options?.idleTimeSec) || 0,
      isPortrait,
      Boolean(options?.reducedMotion)
    );
    return {
      phase: "causeway",
      stationIndex: -1,
      stationArrived: false,
      pos: [
        gateSpec.pos[0] + idleOffset.posOffset[0],
        gateSpec.pos[1] + idleOffset.posOffset[1],
        gateSpec.pos[2] + idleOffset.posOffset[2],
      ],
      lookAt: [
        gateSpec.lookAt[0] + idleOffset.lookOffset[0],
        gateSpec.lookAt[1] + idleOffset.lookOffset[1],
        gateSpec.lookAt[2] + idleOffset.lookOffset[2],
      ],
    };
  }

  // Build dynamic waypoints with steady straight-on reading plateaus at each 3D sign
  const waypoints = [
    {
      t: 0.0,
      pos: isPortrait ? SUNRISE_GATE_CAMERA.mobilePos : SUNRISE_GATE_CAMERA.pos,
      lookAt: isPortrait ? SUNRISE_GATE_CAMERA.mobileLookAt : SUNRISE_GATE_CAMERA.lookAt,
    },
  ];

  SUNRISE_STATIONS.forEach((s) => {
    const signSpec = SIGN_PROPS_CONFIG[s.id];
    const pose = signSpec
      ? computeSignCameraPose(signSpec, aspect)
      : {
          pos: isPortrait ? s.mobileCameraPos : s.cameraPos,
          lookAt: isPortrait ? s.mobileLookAt : s.lookAt,
        };
    const hold = s.holdHalfSpan || 0;
    const tIn = Math.max(0.01, s.centerT - hold);
    const tOut = Math.min(1.0, s.centerT + hold);
    waypoints.push({ t: tIn, pos: pose.pos, lookAt: pose.lookAt });
    if (tOut > tIn) {
      waypoints.push({ t: tOut, pos: pose.pos, lookAt: pose.lookAt });
    }
  });

  let segStart = waypoints[0];
  let segEnd = waypoints[waypoints.length - 1];
  for (let i = 0; i < waypoints.length - 1; i++) {
    if (p >= waypoints[i].t && p <= waypoints[i + 1].t) {
      segStart = waypoints[i];
      segEnd = waypoints[i + 1];
      break;
    }
  }
  if (p >= waypoints[waypoints.length - 1].t) {
    segStart = waypoints[waypoints.length - 1];
    segEnd = waypoints[waypoints.length - 1];
  }

  const span = Math.max(0.0001, segEnd.t - segStart.t);
  const localEase = segStart === segEnd ? 1 : easeInOutCubic((p - segStart.t) / span);

  const pos = [
    THREE.MathUtils.lerp(segStart.pos[0], segEnd.pos[0], localEase),
    THREE.MathUtils.lerp(segStart.pos[1], segEnd.pos[1], localEase),
    THREE.MathUtils.lerp(segStart.pos[2], segEnd.pos[2], localEase),
  ];
  const lookAt = [
    THREE.MathUtils.lerp(segStart.lookAt[0], segEnd.lookAt[0], localEase),
    THREE.MathUtils.lerp(segStart.lookAt[1], segEnd.lookAt[1], localEase),
    THREE.MathUtils.lerp(segStart.lookAt[2], segEnd.lookAt[2], localEase),
  ];

  // Determine active station overlay based on scroll progress band
  let stationIndex = -1;
  let stationArrived = false;
  for (let i = 0; i < SUNRISE_STATIONS.length; i++) {
    const st = SUNRISE_STATIONS[i];
    const isLast = i === SUNRISE_STATIONS.length - 1;
    if (p >= st.startT && (p < st.endT || isLast)) {
      stationIndex = i;
      const distFromCenter = Math.abs(p - st.centerT);
      stationArrived = isLast ? p >= st.startT + 0.03 : distFromCenter <= 0.075;
      break;
    }
  }

  return {
    phase: stationIndex >= 0 ? "station" : "causeway",
    stationIndex,
    stationArrived,
    pos,
    lookAt,
  };
}
