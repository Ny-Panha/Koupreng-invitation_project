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

export const SUNRISE_STATIONS = [
  {
    id: "program",
    key: "schedule",
    startT: 0.08,
    centerT: 0.16,
    endT: 0.25,
    cameraPos: [0.55, 2.35, 6.8],
    lookAt: [-0.6, 1.25, TEMPLE_Z],
    mobileCameraPos: [0.55, 2.7, 13.4],
    mobileLookAt: [-0.42, -2.3, TEMPLE_Z],
  },
  {
    id: "khqr",
    key: "gift",
    startT: 0.25,
    centerT: 0.36,
    endT: 0.46,
    cameraPos: [1.05, 2.45, 4.4],
    lookAt: [-1.7, 1.1, TEMPLE_Z - 0.2],
    mobileCameraPos: [1.05, 2.8, 11.0],
    mobileLookAt: [-1.25, -2.4, TEMPLE_Z - 0.2],
  },
  {
    id: "gallery",
    key: "gallery",
    startT: 0.46,
    centerT: 0.56,
    endT: 0.66,
    cameraPos: [-1.1, 2.45, 0.8],
    lookAt: [1.8, 1.2, TEMPLE_Z - 0.2],
    mobileCameraPos: [-1.1, 2.8, 7.6],
    mobileLookAt: [1.35, -2.35, TEMPLE_Z - 0.2],
  },
  {
    id: "wishes",
    key: "wishes",
    startT: 0.66,
    centerT: 0.76,
    endT: 0.85,
    cameraPos: [-0.95, 2.55, -7.8],
    lookAt: [2.2, 1.45, TEMPLE_Z - 0.5],
    mobileCameraPos: [-0.95, 2.9, -2.2],
    mobileLookAt: [1.5, -2.1, TEMPLE_Z - 0.5],
  },
  {
    id: "towers",
    key: "towers",
    startT: 0.85,
    centerT: 0.96,
    endT: 1.0,
    cameraPos: [0, 4.5, -12.6],
    lookAt: [0, 2.05, TEMPLE_Z - 0.85],
    mobileCameraPos: [0, 4.85, -3.6],
    mobileLookAt: [0, -1.65, TEMPLE_Z - 0.85],
  },
];

export const GOLD_DUST_CAP = 56;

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

export function getSunriseCameraFov(aspect = 16 / 9) {
  return aspect < 0.72 ? 58 : 44;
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
 * Smooth Dawn Sky Dome texture: deep indigo zenith -> mauve/rose -> peach/coral -> warm gold horizon.
 */
function createDawnSkyTexture(accentHex = "#E8875A") {
  const { canvas, ctx } = makeCanvas(1024, 512);
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#141838");
  grad.addColorStop(0.16, "#27224A");
  grad.addColorStop(0.28, "#56335A");
  grad.addColorStop(0.38, "#994D62");
  grad.addColorStop(0.455, accentHex);
  grad.addColorStop(0.505, "#F5B87B");
  grad.addColorStop(0.545, "#FDE3A7");
  grad.addColorStop(0.61, "#DF9E72");
  grad.addColorStop(0.76, "#694646");
  grad.addColorStop(1.0, "#231B26");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft wispy dawn cirrus ribbons across upper-mid sky
  for (let i = 0; i < 16; i++) {
    const cx = pseudoNoise(i * 3.1) * 1024;
    const cy = 148 + pseudoNoise(i * 7.7) * 102;
    const rx = 74 + pseudoNoise(i * 11.3) * 124;
    const ry = 7 + pseudoNoise(i * 5.9) * 14;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, i % 2 === 0 ? "rgba(255, 224, 178, 0.26)" : "rgba(242, 166, 138, 0.22)");
    cg.addColorStop(0.55, "rgba(232, 135, 90, 0.1)");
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

  // Soft warm gold horizon band
  const horizonBand = ctx.createLinearGradient(0, 246, 0, 302);
  horizonBand.addColorStop(0, "rgba(255, 232, 180, 0)");
  horizonBand.addColorStop(0.5, "rgba(255, 238, 194, 0.28)");
  horizonBand.addColorStop(1, "rgba(232, 165, 110, 0)");
  ctx.fillStyle = horizonBand;
  ctx.fillRect(0, 246, 1024, 56);

  // Subtle fading dawn stars near zenith
  ctx.fillStyle = "#FFF7E4";
  for (let s = 0; s < 32; s++) {
    const sx = pseudoNoise(s * 17.3 + 2) * 1024;
    const sy = pseudoNoise(s * 9.1 + 5) * 118;
    const sr = 0.65 + pseudoNoise(s * 23.7) * 0.95;
    ctx.globalAlpha = 0.22 + pseudoNoise(s * 4.3) * 0.4;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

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

function createMistTexture() {
  const { canvas, ctx } = makeCanvas(512, 128);
  if (!ctx) return null;

  for (let i = 0; i < 6; i++) {
    const cx = 70 + i * 74;
    const cy = 66 + Math.sin(i * 1.4) * 10;
    const r = 74 + (i % 2) * 20;
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
    g.addColorStop(0, "rgba(255, 238, 212, 0.36)");
    g.addColorStop(0.55, "rgba(244, 202, 168, 0.15)");
    g.addColorStop(1, "rgba(244, 202, 168, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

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
 * Smooth Angkor Moat Dawn Reflection Texture:
 * indigo outer edges -> twilight mauve -> rose/coral -> warm golden central sun reflection streak.
 */
function createMoatReflectionTexture() {
  const { canvas, ctx } = makeCanvas(1024, 512);
  if (!ctx) return null;

  // Horizontal symmetric dawn sky reflection gradient across moat width
  const horiz = ctx.createLinearGradient(0, 0, 1024, 0);
  horiz.addColorStop(0.0, "#1C2444");
  horiz.addColorStop(0.16, "#362D50");
  horiz.addColorStop(0.3, "#7E4B5D");
  horiz.addColorStop(0.4, "#C77565");
  horiz.addColorStop(0.46, "#EDA672");
  horiz.addColorStop(0.5, "#FCE19E");
  horiz.addColorStop(0.54, "#EDA672");
  horiz.addColorStop(0.6, "#C77565");
  horiz.addColorStop(0.7, "#7E4B5D");
  horiz.addColorStop(0.84, "#362D50");
  horiz.addColorStop(1.0, "#1C2444");
  ctx.fillStyle = horiz;
  ctx.fillRect(0, 0, 1024, 512);

  // Depth tint from temple horizon (top) to deeper foreground moat (bottom)
  const depth = ctx.createLinearGradient(0, 0, 0, 512);
  depth.addColorStop(0.0, "rgba(255, 224, 162, 0.24)");
  depth.addColorStop(0.42, "rgba(196, 118, 102, 0.08)");
  depth.addColorStop(0.78, "rgba(32, 34, 64, 0.26)");
  depth.addColorStop(1.0, "rgba(22, 26, 52, 0.48)");
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, 1024, 512);

  // Silky horizontal dawn reflection wave lines baked smoothly into water
  for (let i = 0; i < 210; i++) {
    const y = (i / 210) * 512;
    const distFromCenter = (pseudoNoise(i * 4.7) - 0.5) * 900;
    const xCenter = 512 + distFromCenter;
    const nearSun = Math.abs(distFromCenter) < 150;
    const len = 34 + pseudoNoise(i * 9.3) * 110;
    ctx.strokeStyle = nearSun
      ? `rgba(255, 236, 182, ${0.18 + pseudoNoise(i * 2.3) * 0.24})`
      : `rgba(232, 168, 150, ${0.07 + pseudoNoise(i * 6.1) * 0.11})`;
    ctx.lineWidth = nearSun ? 1.8 : 1.1;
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
 * Seamless animated ripple overlay texture drifting gently over the dawn reflection water.
 */
function createMoatRippleOverlayTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);

  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    const xStart = pseudoNoise(i * 5.3) * 400;
    const len = 36 + pseudoNoise(i * 11.7) * 118;
    const isHighlight = i % 2 === 0;
    ctx.strokeStyle = isHighlight
      ? `rgba(255, 232, 184, ${0.14 + pseudoNoise(i * 3.1) * 0.18})`
      : `rgba(24, 28, 52, ${0.14 + pseudoNoise(i * 7.3) * 0.14})`;
    ctx.lineWidth = isHighlight ? 1.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(xStart, y);
    ctx.quadraticCurveTo(xStart + len * 0.5, y + Math.sin(i * 1.3) * 2.6, xStart + len, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunReflectionTexture() {
  const { canvas, ctx } = makeCanvas(256, 512);
  if (!ctx) return null;

  for (let i = 0; i < 88; i++) {
    const t = i / 88;
    const y = t * 512;
    const spread = 16 + t * 66;
    const x = 128 + (pseudoNoise(i * 5.7) - 0.5) * spread * 0.65;
    const w = 14 + (1 - t * 0.35) * 46 * (0.42 + pseudoNoise(i * 11.1) * 0.72);
    const alpha = (0.14 + pseudoNoise(i * 7.3) * 0.28) * (1 - Math.abs(t - 0.48) * 1.15);
    const grad = ctx.createLinearGradient(x - w, y, x + w, y);
    grad.addColorStop(0, "rgba(255, 214, 142, 0)");
    grad.addColorStop(0.5, `rgba(255, 240, 190, ${Math.max(0, alpha)})`);
    grad.addColorStop(1, "rgba(255, 214, 142, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - w, y, w * 2, 2.8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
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
 * Rich procedural carved-gold / Angkor motif textures for physical 3D station props.
 * ZERO blank white surfaces and ZERO baked Khmer text!
 */
function createStationMotifTexture(kind, variant = 0, palette = SUNRISE_DEFAULT_PALETTE) {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  const gold = palette.primary || SUNRISE_DEFAULT_PALETTE.primary;
  const sandstone = palette.secondary || SUNRISE_DEFAULT_PALETTE.secondary;
  const coral = palette.accent || SUNRISE_DEFAULT_PALETTE.accent;

  if (kind === "gallery") {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    if (variant === 0) {
      sky.addColorStop(0, "#2A244A");
      sky.addColorStop(0.45, coral);
      sky.addColorStop(0.7, "#F7CD80");
      sky.addColorStop(1, "#5C392A");
    } else if (variant === 1) {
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
    ctx.fillRect(0, 0, 512, 512);

    const sunY = variant === 1 ? 255 : 230;
    const sg = ctx.createRadialGradient(256, sunY, 8, 256, sunY, 96);
    sg.addColorStop(0, "rgba(255, 250, 224, 0.95)");
    sg.addColorStop(0.4, "rgba(255, 206, 128, 0.45)");
    sg.addColorStop(1, "rgba(255, 206, 128, 0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = "#3E2C24";
    const towers = [
      [148, 325, 28, 72],
      [198, 325, 34, 105],
      [256, 325, 44, 145],
      [314, 325, 34, 105],
      [364, 325, 28, 72],
    ];
    towers.forEach(([tx, baseY, w, h]) => {
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.55, baseY);
      ctx.quadraticCurveTo(tx - w * 0.32, baseY - h * 0.65, tx, baseY - h);
      ctx.quadraticCurveTo(tx + w * 0.32, baseY - h * 0.65, tx + w * 0.55, baseY);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillRect(105, 315, 302, 26);

    ctx.fillStyle = "rgba(255, 222, 160, 0.34)";
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(190 + (i % 4) * 14, 358 + i * 7, 92 - (i % 3) * 18, 2.5);
    }
    ctx.fillStyle = "#F5A8B8";
    [
      [118, 405],
      [165, 428],
      [352, 412],
      [396, 434],
    ].forEach(([lx, ly]) => {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, "#4B3325");
    bg.addColorStop(0.5, "#674734");
    bg.addColorStop(1, "#3A261C");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    const centerGlow = ctx.createRadialGradient(256, 236, 18, 256, 236, 220);
    centerGlow.addColorStop(0, "rgba(244, 198, 108, 0.3)");
    centerGlow.addColorStop(0.6, "rgba(184, 134, 11, 0.1)");
    centerGlow.addColorStop(1, "rgba(58, 35, 23, 0)");
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, 512, 512);

    if (kind === "program") {
      ctx.strokeStyle = "#E8C36E";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(116, 420);
      ctx.lineTo(116, 215);
      ctx.quadraticCurveTo(116, 118, 256, 84);
      ctx.quadraticCurveTo(396, 118, 396, 215);
      ctx.lineTo(396, 420);
      ctx.stroke();

      ctx.fillStyle = "#F5D07B";
      ctx.beginPath();
      ctx.arc(256, 178, 26, 0, Math.PI * 2);
      ctx.fill();
      for (let r = 0; r < 12; r++) {
        const a = (r / 12) * Math.PI * 2;
        ctx.strokeStyle = "rgba(245, 208, 123, 0.65)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 34, 178 + Math.sin(a) * 34);
        ctx.lineTo(256 + Math.cos(a) * 52, 178 + Math.sin(a) * 52);
        ctx.stroke();
      }
      [266, 306, 346, 386].forEach((ly, i) => {
        const half = 104 - i * 8;
        ctx.fillStyle = i % 2 === 0 ? "#E6BD64" : coral;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(256 - half, ly, half * 2, 8);
      });
      ctx.globalAlpha = 1;
    } else if (kind === "khqr") {
      ctx.strokeStyle = "#F1CB75";
      ctx.lineWidth = 4;
      ctx.strokeRect(114, 114, 284, 284);
      ctx.strokeStyle = "rgba(241, 203, 117, 0.55)";
      ctx.lineWidth = 2;
      ctx.strokeRect(132, 132, 248, 248);

      ctx.save();
      ctx.translate(256, 256);
      for (let p = 0; p < 12; p++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = p % 2 === 0 ? "#E6BC62" : coral;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.quadraticCurveTo(18, -56, 0, -96);
        ctx.quadraticCurveTo(-18, -56, 0, -18);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#FFF1C8";
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = "rgba(255, 243, 214, 0.16)";
      ctx.fillRect(88, 108, 336, 296);
      ctx.strokeStyle = "#EBC46D";
      ctx.lineWidth = 3.5;
      ctx.strokeRect(88, 108, 336, 296);

      ctx.save();
      ctx.translate(256, 232);
      for (let p = -3; p <= 3; p++) {
        ctx.save();
        ctx.rotate(p * 0.28);
        ctx.fillStyle = p === 0 ? "#F7D482" : coral;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.quadraticCurveTo(22, -26, 0, -78);
        ctx.quadraticCurveTo(-22, -26, 0, 22);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      [304, 334, 364].forEach((wy) => {
        ctx.strokeStyle = "rgba(245, 210, 130, 0.72)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(136, wy);
        ctx.quadraticCurveTo(196, wy - 8, 256, wy);
        ctx.quadraticCurveTo(316, wy + 8, 376, wy);
        ctx.stroke();
      });
    }
  }

  ctx.strokeStyle = gold;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 488, 488);
  ctx.strokeStyle = "#F5D78E";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 456, 456);
  ctx.strokeStyle = sandstone;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 440, 440);

  [
    [36, 36],
    [476, 36],
    [36, 476],
    [476, 476],
  ].forEach(([cx, cy]) => {
    ctx.fillStyle = "#F5D78E";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx, cy + 12);
    ctx.lineTo(cx - 12, cy);
    ctx.closePath();
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  return group;
}

/**
 * Builds Station 1: Carved Pale-Sandstone Program Stand on the left causeway edge.
 */
function buildProgramStand(templeMat, goldTrimMat, motifMat) {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.66), templeMat);
  plinth.position.y = 0.19;
  group.add(plinth);

  [-0.52, 0.52].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 1.42, 8), templeMat);
    post.position.set(x, 1.08, 0);
    group.add(post);
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.56, 0.14), goldTrimMat);
  frame.position.set(0, 1.82, 0);
  group.add(frame);

  const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.42, 0.16), motifMat);
  tablet.position.set(0, 1.82, 0.01);
  group.add(tablet);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.52, 4), templeMat);
  roof.position.set(0, 2.86, 0);
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldTrimMat);
  spire.position.set(0, 3.22, 0);
  group.add(spire);

  return group;
}

/**
 * Builds Station 2 & 4: Carved Pale-Sandstone Khmer Lotus Pavilion overlooking the moat.
 */
function buildSidePavilion(templeMat, goldTrimMat, motifMat, mode = "khqr") {
  const group = new THREE.Group();

  const pier = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.78, 3.1), templeMat);
  pier.position.y = -0.35;
  group.add(pier);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.1, 3.22), goldTrimMat);
  trim.position.y = 0.04;
  group.add(trim);

  const colPositions = [
    [-1.2, -1.2],
    [1.2, -1.2],
    [-1.2, 1.2],
    [1.2, 1.2],
  ];
  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.55, 8), templeMat);
    col.position.set(cx, 1.32, cz);
    group.add(col);
  });

  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.84, 4), templeMat);
  roofLower.position.y = 2.98;
  roofLower.rotation.y = Math.PI / 4;
  group.add(roofLower);

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.78, 4), goldTrimMat);
  roofUpper.position.y = 3.56;
  roofUpper.rotation.y = Math.PI / 4;
  group.add(roofUpper);

  if (mode === "khqr") {
    const altar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.9, 0.86), templeMat);
    altar.position.set(0, 0.48, 0);
    group.add(altar);

    const altarCloth = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 0.92), goldTrimMat);
    altarCloth.position.set(0, 0.96, 0);
    group.add(altarCloth);

    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.98, 0.08), goldTrimMat);
    plaqueFrame.position.set(-0.2, 1.5, 0);
    plaqueFrame.rotation.x = -0.14;
    group.add(plaqueFrame);

    const plaqueArt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.86, 0.1), motifMat);
    plaqueArt.position.set(-0.2, 1.5, 0.01);
    plaqueArt.rotation.x = -0.14;
    group.add(plaqueArt);

    const phanStem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.18, 0.26, 10), goldTrimMat);
    phanStem.position.set(0.42, 1.12, 0.1);
    group.add(phanStem);

    const phanBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.11, 0.2, 12), goldTrimMat);
    phanBowl.position.set(0.42, 1.32, 0.1);
    group.add(phanBowl);
  } else {
    const lecternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.1, 8), templeMat);
    lecternBase.position.set(0, 0.58, 0);
    group.add(lecternBase);

    const lecternTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.1), goldTrimMat);
    lecternTop.position.set(0, 1.48, 0);
    lecternTop.rotation.x = -0.32;
    group.add(lecternTop);

    const bookArt = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.76, 0.12), motifMat);
    bookArt.position.set(0, 1.49, 0.01);
    bookArt.rotation.x = -0.32;
    group.add(bookArt);

    const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.24, 8), goldTrimMat);
    lanternPost.position.set(-0.78, 0.68, 0.58);
    group.add(lanternPost);

    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const lanternCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternGlowMat);
    lanternCore.position.set(-0.78, 1.42, 0.58);
    group.add(lanternCore);
  }

  return group;
}

/**
 * Builds Station 3: Compact Carved Sandstone Gallery Wall angled beside the causeway
 * so its 3 gilded artwork frames shine cleanly without ever blocking Angkor Wat.
 */
function buildGalleryCarvedWall(templeMat, goldTrimMat, frameMaterials) {
  const group = new THREE.Group();

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.78, 1.9), templeMat);
  terrace.position.set(0, -0.35, 0);
  group.add(terrace);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.9, 0.38), templeMat);
  wall.position.set(0, 1.48, -0.3);
  group.add(wall);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.32, 0.96), templeMat);
  cornice.position.set(0, 3.06, -0.18);
  group.add(cornice);

  const corniceGold = new THREE.Mesh(new THREE.BoxGeometry(4.74, 0.09, 1.04), goldTrimMat);
  corniceGold.position.set(0, 2.9, -0.18);
  group.add(corniceGold);

  [-1.3, 0, 1.3].forEach((fx, idx) => {
    const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.38, 0.1), goldTrimMat);
    outerFrame.position.set(fx, 1.68, -0.08);
    group.add(outerFrame);

    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 1.24),
      frameMaterials[idx % frameMaterials.length]
    );
    artPlane.position.set(fx, 1.68, -0.02);
    group.add(artPlane);
  });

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
    const baseY = -0.545;

    dummy.position.set(x, baseY, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(scale, 1, scale);
    dummy.updateMatrix();
    pads.setMatrixAt(i, dummy.matrix);

    if (coreIdx < blossomTotal) {
      const isPink = pinkIdx < pinkCount && (i % 5 !== 0 || whiteIdx >= whiteCount);
      dummy.position.set(x, baseY + 0.025, z);
      dummy.rotation.set(0, rotY + 0.4, 0);
      dummy.scale.setScalar(scale * 0.96);
      dummy.updateMatrix();

      if (isPink) {
        pinkLotuses.setMatrixAt(pinkIdx++, dummy.matrix);
      } else if (whiteIdx < whiteCount) {
        whiteLotuses.setMatrixAt(whiteIdx++, dummy.matrix);
      }

      dummy.position.set(x, baseY + 0.14 * scale, z);
      dummy.scale.setScalar(scale * 0.95);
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
  return lotusGroup;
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
  } = options || {};

  const lowEnd = isLowEndDevice();
  const isSmallPhone = typeof window !== "undefined" && window.innerWidth <= 480;
  const maxDpr = isSmallPhone ? 1.5 : 2;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowEnd,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2D213A");
  // Warm misty dawn atmospheric fog for graceful foreground-to-temple depth separation
  scene.fog = new THREE.FogExp2("#C88E72", 0.0092);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.15, 190);
  camera.position.set(...SUNRISE_GATE_CAMERA.pos);
  camera.lookAt(...SUNRISE_GATE_CAMERA.lookAt);

  // STRICT MAX 3 LIGHTS TOTAL:
  // 1) Warm dawn HemisphereLight (sky apricot-gold above, soft stone-earth bounce below)
  const hemiLight = new THREE.HemisphereLight(0xffe7c8, 0x5c473e, 1.38);
  scene.add(hemiLight);

  // 2) Warm low-angle DirectionalLight raking obliquely across GLB temple relief & sandstone causeway
  const sunKeyLight = new THREE.DirectionalLight(0xffc07d, 2.15);
  sunKeyLight.position.set(16, 13, 18);
  scene.add(sunKeyLight);

  // 3) Subtle warm sunrise rim fill light from behind the temple silhouette
  const rimFillLight = new THREE.DirectionalLight(0xff9b6a, 0.92);
  rimFillLight.position.set(-8, 8, -42);
  scene.add(rimFillLight);

  // Track procedural textures & unmount state for clean async cleanup
  let isDisposed = false;
  const managedTextures = new Set();
  const trackTex = (tex) => {
    if (tex) managedTextures.add(tex);
    return tex;
  };

  // 1. Smooth Dawn Sky Dome + SMALL Refined Sun Disc + Subtle Warm Glow Halo
  const skyTex = trackTex(createDawnSkyTexture(mergedPalette.accent));
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(138, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  const sunGroup = new THREE.Group();
  sunGroup.position.set(0, 7.2, -72);

  const sunHaloTex = trackTex(createSunHaloTexture());
  const outerHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunHaloTex,
      color: new THREE.Color(mergedPalette.accent),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      fog: false,
      opacity: 0.24,
    })
  );
  outerHalo.position.z = -1.2;
  outerHalo.scale.set(30, 13, 1);
  outerHalo.renderOrder = 1;
  sunGroup.add(outerHalo);

  const innerHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunHaloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      fog: false,
      opacity: 0.48,
    })
  );
  innerHalo.position.z = -0.6;
  innerHalo.scale.set(14.0, 14.0, 1);
  innerHalo.renderOrder = 2;
  sunGroup.add(innerHalo);

  const sunCoreTex = trackTex(createSunCoreTexture());
  const sunDisc = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunCoreTex,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      opacity: 0.98,
    })
  );
  sunDisc.position.z = 0;
  // Refined small rising sun tucked naturally behind the central GLB Angkor spire
  sunDisc.scale.set(5.0, 5.0, 1);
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
      opacity: 0.64,
    });
    const mesh = new THREE.Mesh(cloudGeo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(w, h, 1);
    scene.add(mesh);
    clouds.push({ mesh, baseX: cx, speed });
  });

  // 2. Smooth Dawn Reflection Moat Water + Animated Ripple Overlay + Sun Reflection + Notched Lotus
  const waterReflectTex = trackTex(createMoatReflectionTexture());
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterReflectTex,
    roughness: 0.24,
    metalness: 0.22,
    emissive: new THREE.Color("#52343A"),
    emissiveIntensity: 0.28,
  });
  const moatWater = new THREE.Mesh(new THREE.PlaneGeometry(136, 106), waterMat);
  moatWater.rotation.x = -Math.PI / 2;
  moatWater.position.set(0, -0.58, -22);
  scene.add(moatWater);

  const rippleTex = trackTex(createMoatRippleOverlayTexture());
  const rippleMat = new THREE.MeshBasicMaterial({
    map: rippleTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.42,
  });
  const waterRipples = new THREE.Mesh(new THREE.PlaneGeometry(130, 102), rippleMat);
  waterRipples.rotation.x = -Math.PI / 2;
  waterRipples.position.set(0, -0.565, -22);
  scene.add(waterRipples);

  const shimmerTex = trackTex(createSunReflectionTexture());
  const shimmerMat = new THREE.MeshBasicMaterial({
    map: shimmerTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.56,
  });
  const sunReflection = new THREE.Mesh(new THREE.PlaneGeometry(16, 56), shimmerMat);
  sunReflection.rotation.x = -Math.PI / 2;
  sunReflection.position.set(0, -0.552, -19);
  scene.add(sunReflection);

  const lotusGroup = buildInstancedLotusMoat(scene);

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
  });

  // 8. Four Physical Station Props (Spaced Chronologically Along Causeway — Zero Photobombing!)
  // Station 1: Program Stand on Left Causeway Edge
  const programMotifTex = trackTex(createStationMotifTexture("program", 0, mergedPalette));
  const programMotifMat = new THREE.MeshStandardMaterial({
    map: programMotifTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: programMotifTex,
    emissiveIntensity: 0.34,
    roughness: 0.44,
    metalness: 0.06,
  });
  const programStand = buildProgramStand(templeMat, goldSandstoneMat, programMotifMat);
  programStand.position.set(-2.5, 0, 0.2);
  programStand.rotation.y = 0.42;
  scene.add(programStand);

  // Station 2: Left Pavilion with KHQR Offering Shrine (connected to causeway by stone walkway)
  const khqrMotifTex = trackTex(createStationMotifTexture("khqr", 0, mergedPalette));
  const khqrMotifMat = new THREE.MeshStandardMaterial({
    map: khqrMotifTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: khqrMotifTex,
    emissiveIntensity: 0.38,
    roughness: 0.42,
    metalness: 0.08,
  });
  const leftPavilion = buildSidePavilion(templeMat, goldSandstoneMat, khqrMotifMat, "khqr");
  leftPavilion.position.set(-4.6, 0, -5.6);
  leftPavilion.rotation.y = 0.44;
  scene.add(leftPavilion);

  // Station 3: Carved Gallery Wall (pulled earlier at z = -9.8 so St4 & St5 Finale stay 100% clear!)
  const galleryFrameMats = [0, 1, 2].map((variant) => {
    const tex = trackTex(createStationMotifTexture("gallery", variant, mergedPalette));
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.45,
      roughness: 0.38,
      metalness: 0.04,
    });
  });
  const galleryWall = buildGalleryCarvedWall(templeMat, goldSandstoneMat, galleryFrameMats);
  galleryWall.position.set(4.9, 0, -9.8);
  galleryWall.rotation.y = -0.82;
  scene.add(galleryWall);

  // Rasterize couple/gallery images through offscreen 512x512 Canvas2D -> CanvasTexture
  if (
    Array.isArray(galleryImageUrls) &&
    galleryImageUrls.length > 0 &&
    typeof Image !== "undefined"
  ) {
    galleryImageUrls.slice(0, 3).forEach((url, idx) => {
      if (!url || typeof url !== "string") return;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (isDisposed) return;
        const nw = img.naturalWidth || img.width;
        const nh = img.naturalHeight || img.height;
        if (!nw || !nh) return;
        const { canvas: off, ctx: octx } = makeCanvas(512, 512);
        if (!octx) return;
        const scale = Math.max(512 / nw, 512 / nh);
        const dw = nw * scale;
        const dh = nh * scale;
        const dx = (512 - dw) * 0.5;
        const dy = (512 - dh) * 0.5;
        octx.fillStyle = "#5C4434";
        octx.fillRect(0, 0, 512, 512);
        octx.drawImage(img, dx, dy, dw, dh);
        const rasterTex = new THREE.CanvasTexture(off);
        rasterTex.colorSpace = THREE.SRGBColorSpace;
        rasterTex.needsUpdate = true;
        trackTex(rasterTex);
        const mat = galleryFrameMats[idx];
        if (mat) {
          mat.map = rasterTex;
          mat.emissiveMap = rasterTex;
          mat.needsUpdate = true;
        }
      };
      img.onerror = () => {
        // Keep rich procedural dawn painting on error
      };
      img.src = url;
    });
  }

  // Station 4: Right Pavilion with Wishes Lectern
  const wishesMotifTex = trackTex(createStationMotifTexture("wishes", 0, mergedPalette));
  const wishesMotifMat = new THREE.MeshStandardMaterial({
    map: wishesMotifTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: wishesMotifTex,
    emissiveIntensity: 0.36,
    roughness: 0.44,
    metalness: 0.08,
  });
  const rightPavilion = buildSidePavilion(templeMat, goldSandstoneMat, wishesMotifMat, "wishes");
  rightPavilion.position.set(5.8, 0, -17.2);
  rightPavilion.rotation.y = -0.48;
  scene.add(rightPavilion);

  // Carved sandstone walkway bridges joining moatside pavilions to the causeway
  [
    [-3.45, -5.6, 1.5, 1.8],
    [3.55, -9.8, 1.6, 1.8],
    [3.95, -17.2, 2.3, 1.8],
  ].forEach(([bx, bz, bw, bd]) => {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.72, bd), templeMat);
    bridge.position.set(bx, -0.36, bz);
    scene.add(bridge);
  });

  // 9. Slowly Drifting Morning Mist Planes above Moat & Temple Base
  const mistTex = trackTex(createMistTexture());
  const mistGeo = new THREE.PlaneGeometry(1, 1);
  const mistPlanes = [];
  [
    [-8, 0.45, -18, 20, 3.4, 0.3],
    [8.5, 0.58, -22, 22, 3.8, -0.26],
    [0, 0.82, -33, 28, 4.2, 0.2],
    [-11, 0.38, -7, 16, 2.8, 0.34],
    [11, 0.42, -9, 16, 3.0, -0.3],
  ].forEach(([mx, my, mz, w, h, speed]) => {
    const mat = new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.3,
    });
    const mesh = new THREE.Mesh(mistGeo, mat);
    mesh.position.set(mx, my, mz);
    mesh.scale.set(w, h, 1);
    scene.add(mesh);
    mistPlanes.push({ mesh, baseX: mx, speed });
  });

  // 10. Crossing Dawn Bird Silhouettes (sleek swept V-wing gull silhouettes)
  const birdMat = new THREE.MeshBasicMaterial({
    color: 0x38241e,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.02);
  wingShape.quadraticCurveTo(0.18, 0.14, 0.36, 0.11);
  wingShape.quadraticCurveTo(0.48, 0.07, 0.56, -0.04);
  wingShape.quadraticCurveTo(0.36, 0.03, 0.18, 0.02);
  wingShape.quadraticCurveTo(0.08, -0.02, 0, -0.04);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const birds = [];
  for (let b = 0; b < 7; b++) {
    const bird = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    rightWing.scale.x = -1;
    leftWing.rotation.z = 0.24;
    rightWing.rotation.z = -0.24;
    bird.add(leftWing, rightWing);
    const startX = -16 + b * 4.8;
    const by = 9.4 + pseudoNoise(b * 9.1) * 3.6;
    const bz = -24 - pseudoNoise(b * 6.3) * 14;
    bird.position.set(startX, by, bz);
    bird.rotation.x = 0.22;
    bird.scale.setScalar(0.75 + pseudoNoise(b * 3.7) * 0.35);
    scene.add(bird);
    birds.push({
      group: bird,
      leftWing,
      rightWing,
      baseY: by,
      speed: 1.0 + pseudoNoise(b * 4.1) * 0.5,
      phase: b * 1.15,
    });
  }

  // 11. Gold Dawn Dust Particles (STRICTLY CAPPED <= 60: 56 motes)
  const dustTex = trackTex(createGoldDustTexture());
  const dustPositions = new Float32Array(GOLD_DUST_CAP * 3);
  const dustSeeds = new Float32Array(GOLD_DUST_CAP);
  for (let i = 0; i < GOLD_DUST_CAP; i++) {
    dustPositions[i * 3] = (pseudoNoise(i * 5.1) - 0.5) * 16;
    dustPositions[i * 3 + 1] = 0.6 + pseudoNoise(i * 9.7) * 6.4;
    dustPositions[i * 3 + 2] = 9 - pseudoNoise(i * 13.3) * 40;
    dustSeeds[i] = pseudoNoise(i * 17.9) * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: dustTex,
    size: 0.3,
    transparent: true,
    opacity: 0.66,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const goldDust = new THREE.Points(dustGeo, dustMat);
  scene.add(goldDust);

  // Per-frame subtle living dawn animation
  const updateAmbient = (elapsedSec, scrollProgress = 0, allowMotion = true) => {
    // Gently lift small sun behind the central Angkor tower as guest progresses to the finale
    sunGroup.position.y = 7.2 + scrollProgress * 1.65;

    if (!allowMotion) return;

    // Animated moat ripples & shimmering central sun reflection streak
    if (rippleTex) {
      rippleTex.offset.y = (elapsedSec * 0.028) % 1;
      rippleTex.offset.x = Math.sin(elapsedSec * 0.22) * 0.018;
    }
    if (shimmerTex) {
      shimmerTex.offset.y = (elapsedSec * 0.05) % 1;
      shimmerMat.opacity = 0.48 + Math.sin(elapsedSec * 1.35) * 0.08;
    }

    // Subtle lotus bobbing
    lotusGroup.position.y = Math.sin(elapsedSec * 1.1) * 0.018;

    // Gentle cloud drift
    clouds.forEach((c) => {
      c.mesh.position.x = c.baseX + Math.sin(elapsedSec * 0.06 * c.speed) * 6.0;
    });

    // Slowly drifting morning mist planes
    mistPlanes.forEach((m, idx) => {
      m.mesh.position.x = m.baseX + Math.sin(elapsedSec * 0.14 + idx * 1.3) * 3.0;
      m.mesh.material.opacity = 0.24 + Math.sin(elapsedSec * 0.45 + idx) * 0.06;
    });

    // Crossing dawn birds with graceful swept V-wing beat
    birds.forEach((b) => {
      const span = 42;
      const x = ((b.group.position.x + b.speed * 0.016 + span / 2) % span) - span / 2;
      b.group.position.x = x;
      b.group.position.y = b.baseY + Math.sin(elapsedSec * 1.6 + b.phase) * 0.22;
      const flap = 0.22 + Math.sin(elapsedSec * 4.8 + b.phase) * 0.34;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    });

    // Floating gold dust motes
    const posAttr = dustGeo.attributes.position;
    for (let i = 0; i < GOLD_DUST_CAP; i++) {
      let y = posAttr.getY(i) + 0.0042;
      if (y > 7.2) y = 0.5;
      posAttr.setY(i, y);
      posAttr.setX(i, posAttr.getX(i) + Math.sin(elapsedSec * 0.7 + dustSeeds[i]) * 0.002);
    }
    posAttr.needsUpdate = true;
  };

  const dispose = () => {
    isDisposed = true;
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
    particleCount: GOLD_DUST_CAP,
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
 * Evaluates camera position, lookAt target, and active station index
 * strictly from normalized manual scroll progress (0.0 -> 1.0), with aspect-ratio
 * aware framing so the GLB Angkor Wat temple stays cleanly framed on BOTH
 * 1440x900 desktop and 390x844 mobile across all 7 views. Zero auto-play!
 */
export function evaluateSunrisePose(progress, options = {}) {
  const p = Math.max(0, Math.min(1, progress));
  const isGate = Boolean(options?.isGate);
  const aspect = typeof options?.aspect === "number" && options.aspect > 0 ? options.aspect : 16 / 9;
  const isPortrait = aspect < 0.72;

  if (isGate && p <= 0.001) {
    const gateSpec = isPortrait ? CLOSED_GATE_MOBILE : CLOSED_GATE_DESKTOP;
    return {
      phase: "causeway",
      stationIndex: -1,
      stationArrived: false,
      pos: [...gateSpec.pos],
      lookAt: [...gateSpec.lookAt],
    };
  }

  // Ordered waypoints: Entrance -> Station 0..4 (portrait mobile uses calibrated unobstructed mobile waypoints)
  const waypoints = [
    {
      t: 0.0,
      pos: isPortrait ? SUNRISE_GATE_CAMERA.mobilePos : SUNRISE_GATE_CAMERA.pos,
      lookAt: isPortrait ? SUNRISE_GATE_CAMERA.mobileLookAt : SUNRISE_GATE_CAMERA.lookAt,
    },
    ...SUNRISE_STATIONS.map((s) => ({
      t: s.centerT,
      pos: isPortrait ? s.mobileCameraPos : s.cameraPos,
      lookAt: isPortrait ? s.mobileLookAt : s.lookAt,
    })),
  ];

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
