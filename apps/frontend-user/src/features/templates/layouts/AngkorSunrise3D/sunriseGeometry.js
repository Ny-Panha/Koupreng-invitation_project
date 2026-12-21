import * as THREE from "three";

/**
 * Pure Three.js Angkor Sunrise 3D scene engine & scroll-driven camera path.
 * 100% procedural geometry and Canvas2D textures — zero external 3D models,
 * max 3 scene lights, instanced lotus/columns/posts, capped 56 gold dust motes,
 * and zero shadow maps for crisp mobile performance.
 */

export const SUNRISE_DEFAULT_PALETTE = {
  primary: "#B8860B",
  secondary: "#8A5A2B",
  background: "#FFF8EC",
  accent: "#E8875A",
  text: "#33241A",
};

export const SUNRISE_GATE_CAMERA = {
  pos: [0, 2.55, 14.2],
  lookAt: [0, 3.8, -50.0],
};

export const SUNRISE_STATIONS = [
  {
    id: "program",
    key: "schedule",
    startT: 0.08,
    centerT: 0.16,
    endT: 0.25,
    cameraPos: [0.45, 2.15, 9.4],
    lookAt: [-1.45, 1.15, 4.4],
  },
  {
    id: "khqr",
    key: "gift",
    startT: 0.25,
    centerT: 0.36,
    endT: 0.46,
    cameraPos: [-1.15, 2.05, 1.65],
    lookAt: [-4.6, 0.58, -3.8],
  },
  {
    id: "gallery",
    key: "gallery",
    startT: 0.46,
    centerT: 0.56,
    endT: 0.66,
    cameraPos: [0.2, 2.1, -6.0],
    lookAt: [4.4, 1.15, -11.2],
  },
  {
    id: "wishes",
    key: "wishes",
    startT: 0.66,
    centerT: 0.76,
    endT: 0.85,
    cameraPos: [0.35, 2.15, -13.2],
    lookAt: [4.25, 1.35, -18.2],
  },
  {
    id: "towers",
    key: "towers",
    startT: 0.85,
    centerT: 0.96,
    endT: 1.0,
    cameraPos: [0, 4.85, -17.5],
    lookAt: [0, 3.3, -50.5],
  },
];

export const GOLD_DUST_CAP = 56;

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

/**
 * Dawn Sky Dome texture: deep dawn indigo -> twilight plum -> rose -> coral -> golden horizon.
 */
function createDawnSkyTexture(accentHex = "#E8875A", primaryHex = "#B8860B") {
  const { canvas, ctx } = makeCanvas(1024, 512);
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#151736");
  grad.addColorStop(0.18, "#29224A");
  grad.addColorStop(0.32, "#5E3258");
  grad.addColorStop(0.42, "#B4565B");
  grad.addColorStop(0.485, accentHex);
  grad.addColorStop(0.525, "#F9C97B");
  grad.addColorStop(0.565, "#FFF0C6");
  grad.addColorStop(0.64, "#D79263");
  grad.addColorStop(0.78, "#5A3832");
  grad.addColorStop(1.0, "#241918");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft dawn cloud ribbons painted across upper-mid sky
  for (let i = 0; i < 18; i++) {
    const cx = pseudoNoise(i * 3.1) * 1024;
    const cy = 140 + pseudoNoise(i * 7.7) * 118;
    const rx = 68 + pseudoNoise(i * 11.3) * 130;
    const ry = 8 + pseudoNoise(i * 5.9) * 16;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, i % 2 === 0 ? "rgba(255, 224, 174, 0.34)" : "rgba(242, 165, 134, 0.28)");
    cg.addColorStop(0.55, "rgba(232, 135, 90, 0.14)");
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

  // Subtle horizon golden haze band
  const horizonBand = ctx.createLinearGradient(0, 240, 0, 296);
  horizonBand.addColorStop(0, "rgba(255, 232, 175, 0)");
  horizonBand.addColorStop(0.5, "rgba(255, 239, 198, 0.36)");
  horizonBand.addColorStop(1, "rgba(184, 134, 11, 0)");
  ctx.fillStyle = horizonBand;
  ctx.fillRect(0, 240, 1024, 56);

  // Tiny faint dawn stars near zenith
  ctx.fillStyle = "#FFF7E2";
  for (let s = 0; s < 36; s++) {
    const sx = pseudoNoise(s * 17.3 + 2) * 1024;
    const sy = pseudoNoise(s * 9.1 + 5) * 130;
    const sr = 0.7 + pseudoNoise(s * 23.7) * 1.1;
    ctx.globalAlpha = 0.25 + pseudoNoise(s * 4.3) * 0.45;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  void primaryHex;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunCoreTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  if (!ctx) return null;
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
  g.addColorStop(0.0, "rgba(255, 253, 238, 1)");
  g.addColorStop(0.42, "rgba(255, 248, 214, 0.98)");
  g.addColorStop(0.54, "rgba(255, 224, 152, 0.65)");
  g.addColorStop(0.74, "rgba(248, 184, 112, 0.18)");
  g.addColorStop(1.0, "rgba(248, 184, 112, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunHaloTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  if (!ctx) return null;
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  g.addColorStop(0.0, "rgba(255, 252, 234, 0.96)");
  g.addColorStop(0.18, "rgba(255, 224, 150, 0.75)");
  g.addColorStop(0.45, "rgba(244, 158, 102, 0.34)");
  g.addColorStop(0.75, "rgba(232, 135, 90, 0.1)");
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
    g.addColorStop(0, "rgba(255, 222, 182, 0.65)");
    g.addColorStop(0.48, "rgba(240, 154, 122, 0.36)");
    g.addColorStop(0.8, "rgba(130, 82, 118, 0.12)");
    g.addColorStop(1, "rgba(130, 82, 118, 0)");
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
    g.addColorStop(0, "rgba(255, 241, 214, 0.42)");
    g.addColorStop(0.55, "rgba(249, 212, 174, 0.18)");
    g.addColorStop(1, "rgba(249, 212, 174, 0)");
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
 * Procedural Angkor Moat Water Texture + animated shimmer streak.
 */
function createMoatWaterTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  const base = ctx.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, "#2A3248");
  base.addColorStop(0.35, "#4E3D4F");
  base.addColorStop(0.68, "#8A5652");
  base.addColorStop(1, "#33384C");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal dawn water ripples
  for (let i = 0; i < 140; i++) {
    const y = (i / 140) * 512;
    const xStart = pseudoNoise(i * 4.3) * 420;
    const len = 36 + pseudoNoise(i * 9.7) * 140;
    const warm = i % 3 === 0;
    ctx.strokeStyle = warm
      ? `rgba(255, 208, 138, ${0.14 + pseudoNoise(i * 2.1) * 0.22})`
      : `rgba(226, 152, 128, ${0.09 + pseudoNoise(i * 6.5) * 0.14})`;
    ctx.lineWidth = warm ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.moveTo(xStart, y);
    ctx.quadraticCurveTo(xStart + len * 0.5, y + Math.sin(i) * 3.5, xStart + len, y);
    ctx.stroke();
  }

  // Darker ripple troughs for depth
  for (let j = 0; j < 70; j++) {
    const y = pseudoNoise(j * 13.7 + 1) * 512;
    const x = pseudoNoise(j * 8.3 + 2) * 380;
    const w = 50 + pseudoNoise(j * 3.9) * 120;
    ctx.strokeStyle = "rgba(18, 22, 38, 0.22)";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunReflectionTexture() {
  const { canvas, ctx } = makeCanvas(256, 512);
  if (!ctx) return null;

  for (let i = 0; i < 95; i++) {
    const t = i / 95;
    const y = t * 512;
    const spread = 24 + t * 88;
    const x = 128 + (pseudoNoise(i * 5.7) - 0.5) * spread * 0.7;
    const w = 18 + (1 - t * 0.35) * 54 * (0.4 + pseudoNoise(i * 11.1) * 0.8);
    const alpha = (0.14 + pseudoNoise(i * 7.3) * 0.32) * (1 - Math.abs(t - 0.48) * 1.15);
    const grad = ctx.createLinearGradient(x - w, y, x + w, y);
    grad.addColorStop(0, "rgba(255, 206, 130, 0)");
    grad.addColorStop(0.5, `rgba(255, 232, 168, ${Math.max(0, alpha)})`);
    grad.addColorStop(1, "rgba(255, 206, 130, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - w, y, w * 2, 3.2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Carved Angkor Sandstone Causeway Texture: ashlar stone blocks, mortar joints, grain, moss, gold edge wear.
 */
function createSandstoneCausewayTexture(secondaryHex = "#8A5A2B", primaryHex = "#B8860B") {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  ctx.fillStyle = "#9C7552";
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  // Individual weathered sandstone ashlar paving blocks
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const shade = pseudoNoise(r * 19.3 + c * 7.1);
      const red = Math.round(146 + shade * 38);
      const grn = Math.round(112 + shade * 32);
      const blu = Math.round(78 + shade * 24);
      ctx.fillStyle = `rgb(${red}, ${grn}, ${blu})`;
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);

      // Warm sunlit bevel highlight on top/left of each stone slab
      ctx.fillStyle = "rgba(255, 232, 186, 0.14)";
      ctx.fillRect(bx + 2, by + 2, colW - 4, 4);

      // Subtle moss / lichen tint near mortar joints on select slabs
      if (shade > 0.72) {
        ctx.fillStyle = "rgba(88, 102, 62, 0.18)";
        ctx.fillRect(bx + 3, by + rowH - 11, colW * 0.45, 7);
      }

      // Recessed dark sandstone mortar groove
      ctx.strokeStyle = "rgba(52, 34, 22, 0.55)";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);
    }
  }

  // Fine mineral sandstone speckles
  for (let i = 0; i < 650; i++) {
    const sx = pseudoNoise(i * 13.1) * 512;
    const sy = pseudoNoise(i * 29.7) * 512;
    const sr = 0.8 + pseudoNoise(i * 5.3) * 1.9;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255, 228, 180, 0.16)" : "rgba(48, 30, 18, 0.16)";
    ctx.fillRect(sx, sy, sr, sr);
  }

  // Carved golden-sandstone Khmer runner borders near causeway edges
  ctx.fillStyle = secondaryHex;
  ctx.globalAlpha = 0.34;
  ctx.fillRect(10, 0, 26, 512);
  ctx.fillRect(476, 0, 26, 512);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = primaryHex;
  ctx.globalAlpha = 0.46;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(23, 0);
  ctx.lineTo(23, 512);
  ctx.moveTo(489, 0);
  ctx.lineTo(489, 512);
  ctx.stroke();

  // Lotus diamond inlays along runner edges
  ctx.fillStyle = primaryHex;
  ctx.globalAlpha = 0.38;
  for (let y = 16; y < 512; y += 32) {
    [23, 489].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Carved Angkor Temple Sandstone Relief Texture for towers, Gopura gate, and gallery walls.
 */
function createCarvedTempleTexture(primaryHex = "#B8860B") {
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;

  ctx.fillStyle = "#8C6848";
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal sandstone masonry bands + carved lotus relief courses
  const bands = 12;
  const bh = 512 / bands;
  for (let b = 0; b < bands; b++) {
    const y = b * bh;
    const tone = 112 + pseudoNoise(b * 9.3) * 34;
    ctx.fillStyle = `rgb(${Math.round(tone + 26)}, ${Math.round(tone)}, ${Math.round(tone - 26)})`;
    ctx.fillRect(0, y, 512, bh);

    // Deep horizontal shadow carving line
    ctx.fillStyle = "rgba(38, 24, 15, 0.55)";
    ctx.fillRect(0, y + bh - 4, 512, 4);

    // Warm dawn rim highlight
    ctx.fillStyle = "rgba(255, 224, 170, 0.18)";
    ctx.fillRect(0, y + 1, 512, 3);

    // Repeating carved lotus petals on alternating friezes
    if (b % 3 === 1) {
      const petals = 16;
      const pw = 512 / petals;
      for (let p = 0; p < petals; p++) {
        const px = p * pw + pw * 0.5;
        ctx.strokeStyle = "rgba(52, 32, 18, 0.58)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.36, y + bh - 5);
        ctx.quadraticCurveTo(px, y + 6, px + pw * 0.36, y + bh - 5);
        ctx.stroke();

        ctx.strokeStyle = primaryHex;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.22, y + bh - 6);
        ctx.quadraticCurveTo(px, y + 12, px + pw * 0.22, y + bh - 6);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else {
      // Vertical ashlar stone joints
      const blocks = 8;
      const bw = 512 / blocks;
      const shift = (b % 2) * (bw * 0.5);
      ctx.strokeStyle = "rgba(44, 28, 18, 0.42)";
      ctx.lineWidth = 2;
      for (let k = 0; k <= blocks; k++) {
        const vx = (k * bw + shift) % 512;
        ctx.beginPath();
        ctx.moveTo(vx, y);
        ctx.lineTo(vx, y + bh);
        ctx.stroke();
      }
    }
  }

  // Stone grain speckles
  for (let i = 0; i < 420; i++) {
    const x = pseudoNoise(i * 19.7) * 512;
    const y = pseudoNoise(i * 31.3) * 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 224, 174, 0.14)" : "rgba(38, 22, 14, 0.18)";
    ctx.fillRect(x, y, 2, 2);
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
    // Rich painted dawn Angkor vignettes (safe non-blank artwork on gallery frames)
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

    // Rising sun disc & reflection
    const sunY = variant === 1 ? 255 : 230;
    const sg = ctx.createRadialGradient(256, sunY, 10, 256, sunY, 130);
    sg.addColorStop(0, "rgba(255, 250, 224, 0.95)");
    sg.addColorStop(0.4, "rgba(255, 206, 128, 0.48)");
    sg.addColorStop(1, "rgba(255, 206, 128, 0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);

    // Temple 5-tower silhouette in the dawn painting
    ctx.fillStyle = "#3E261B";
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

    // Moat water shimmer & pink lotus dots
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
    // Rich lacquered sandstone & antique-gold carved ceremonial panel
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, "#4B2E1E");
    bg.addColorStop(0.5, "#684128");
    bg.addColorStop(1, "#3A2317");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Radial warm gold glow center
    const centerGlow = ctx.createRadialGradient(256, 236, 18, 256, 236, 220);
    centerGlow.addColorStop(0, "rgba(244, 198, 108, 0.32)");
    centerGlow.addColorStop(0.6, "rgba(184, 134, 11, 0.1)");
    centerGlow.addColorStop(1, "rgba(58, 35, 23, 0)");
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, 512, 512);

    if (kind === "program") {
      // Sacred Angkor arch + gilded lotus emblem + carved schedule motif bars (zero text!)
      ctx.strokeStyle = "#E8C36E";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(116, 420);
      ctx.lineTo(116, 215);
      ctx.quadraticCurveTo(116, 118, 256, 84);
      ctx.quadraticCurveTo(396, 118, 396, 215);
      ctx.lineTo(396, 420);
      ctx.stroke();

      // Golden dawn sun & lotus rays
      ctx.fillStyle = "#F5D07B";
      ctx.beginPath();
      ctx.arc(256, 178, 30, 0, Math.PI * 2);
      ctx.fill();
      for (let r = 0; r < 12; r++) {
        const a = (r / 12) * Math.PI * 2;
        ctx.strokeStyle = "rgba(245, 208, 123, 0.65)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 38, 178 + Math.sin(a) * 38);
        ctx.lineTo(256 + Math.cos(a) * 56, 178 + Math.sin(a) * 56);
        ctx.stroke();
      }
      // Carved golden ornamental divider lines
      [266, 306, 346, 386].forEach((ly, i) => {
        const half = 104 - i * 8;
        ctx.fillStyle = i % 2 === 0 ? "#E6BD64" : coral;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(256 - half, ly, half * 2, 8);
      });
      ctx.globalAlpha = 1;
    } else if (kind === "khqr") {
      // Ornate Khmer rosette mandala & gilded diamond lattice medallion
      ctx.strokeStyle = "#F1CB75";
      ctx.lineWidth = 4;
      ctx.strokeRect(114, 114, 284, 284);
      ctx.strokeStyle = "rgba(241, 203, 117, 0.55)";
      ctx.lineWidth = 2;
      ctx.strokeRect(132, 132, 248, 248);

      // Symmetrical 12-petal Khmer lotus rosette in center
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
      // Wishes lectern: illuminated lotus scroll emblem & golden crest
      ctx.fillStyle = "rgba(255, 243, 214, 0.16)";
      ctx.fillRect(88, 108, 336, 296);
      ctx.strokeStyle = "#EBC46D";
      ctx.lineWidth = 3.5;
      ctx.strokeRect(88, 108, 336, 296);

      // Central lotus blossom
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

      // Decorative scroll waves below lotus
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

  // Ornate gilded double border & corner lotus diamonds on EVERY station artwork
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
 * Builds one iconic Angkor Wat tiered lotus-bud tower (Prasat).
 */
function buildAngkorTower(scale, templeMat, goldSandstoneMat, rimGlowMat) {
  const group = new THREE.Group();

  // Stepped square plinth
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 3.2), templeMat);
  base1.position.y = 0.5;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.85, 2.75), templeMat);
  base2.position.y = 1.42;
  group.add(base2);

  // Sculpted lotus-bud corbelled tiers (7 stacked tapering octagonal drums + cornice collars)
  const tiers = [
    { rBot: 1.42, rTop: 1.24, h: 1.35, y: 2.52 },
    { rBot: 1.26, rTop: 1.08, h: 1.22, y: 3.76 },
    { rBot: 1.08, rTop: 0.9, h: 1.12, y: 4.88 },
    { rBot: 0.9, rTop: 0.72, h: 1.0, y: 5.9 },
    { rBot: 0.72, rTop: 0.54, h: 0.88, y: 6.8 },
    { rBot: 0.54, rTop: 0.36, h: 0.78, y: 7.58 },
    { rBot: 0.36, rTop: 0.16, h: 0.72, y: 8.28 },
  ];

  tiers.forEach((tier, idx) => {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.rTop, tier.rBot, tier.h, 8),
      idx >= 4 ? rimGlowMat : templeMat
    );
    body.position.y = tier.y;
    body.rotation.y = Math.PI / 8;
    group.add(body);

    // Flared lotus petal collar catching dawn sunlight
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.rBot * 1.07, tier.rBot * 1.02, 0.18, 8),
      goldSandstoneMat
    );
    collar.position.y = tier.y - tier.h * 0.44;
    collar.rotation.y = Math.PI / 8;
    group.add(collar);
  });

  // Tapered golden lotus-bud spire finial
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 8), goldSandstoneMat);
  spire.position.y = 9.25;
  group.add(spire);

  const budTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldSandstoneMat);
  budTip.position.y = 10.0;
  budTip.scale.set(0.75, 1.6, 0.75);
  group.add(budTip);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds a sculpted Khmer 7-headed Naga balustrade finial (sandstone + carved gold neck trim).
 */
function buildNagaFinial(sandstoneMat, goldTrimMat, facingSign = 1) {
  const group = new THREE.Group();

  // Stepped carved stone pedestal
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.96), sandstoneMat);
  plinth.position.y = 0.24;
  group.add(plinth);

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.84), goldTrimMat);
  plinthCap.position.y = 0.54;
  group.add(plinthCap);

  // Curved upright Naga neck
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.55, -0.25 * facingSign),
    new THREE.Vector3(0, 0.92, 0.05 * facingSign),
    new THREE.Vector3(0, 1.48, 0.12 * facingSign),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.17, 8, false), sandstoneMat);
  group.add(neck);

  // Sculpted 7-head radial Naga hood fan
  const fanGroup = new THREE.Group();
  fanGroup.position.set(0, 1.62, 0.12 * facingSign);

  // Back halo fan shield
  const fanShield = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.26, 0.14, 9), sandstoneMat);
  fanShield.rotation.x = Math.PI / 2;
  fanShield.scale.set(1.05, 1, 1.18);
  fanGroup.add(fanShield);

  // Carved golden halo crest trim
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 6, 16, Math.PI * 1.25), goldTrimMat);
  haloRing.rotation.z = -Math.PI * 0.125;
  haloRing.position.z = 0.04 * facingSign;
  fanGroup.add(haloRing);

  // 7 distinct sculpted cobra head cones fanned symmetrically
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.34;
    const isCenter = i === 0;
    const r = isCenter ? 0.16 : 0.11;
    const h = isCenter ? 0.58 : 0.46 - Math.abs(i) * 0.04;
    const head = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), sandstoneMat);
    head.position.set(Math.sin(angle) * 0.34, Math.cos(angle) * 0.28 - 0.06, 0.11 * facingSign);
    head.rotation.z = -angle;
    head.scale.set(1, 1, 0.65);
    fanGroup.add(head);

    // Subtle gilded crown crest on each Naga head
    const crown = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.36, 5), goldTrimMat);
    crown.position.set(
      Math.sin(angle) * 0.44,
      Math.cos(angle) * 0.44 + 0.05,
      0.11 * facingSign
    );
    crown.rotation.z = -angle;
    fanGroup.add(crown);
  }

  group.add(fanGroup);
  return group;
}

/**
 * Builds the Entrance Gopura Stone Gateway spanning the causeway.
 */
function buildEntranceGopura(templeMat, goldSandstoneMat, darkRecessMat) {
  const group = new THREE.Group();

  // Twin massive carved flanking piers (wide clear doorway x: -2.65..+2.65, height 4.1m)
  [-3.35, 3.35].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 2.2), templeMat);
    base.position.set(px, 0.32, 0);
    group.add(base);

    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.65, 1.85), templeMat);
    pier.position.set(px, 2.45, 0);
    group.add(pier);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.28, 2.1), goldSandstoneMat);
    cap.position.set(px, 4.35, 0);
    group.add(cap);
  });

  // Side colonnade wing pavilions flanking the Gopura
  [-5.7, 5.7].forEach((wx) => {
    const wingBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.9), templeMat);
    wingBase.position.set(wx, 0.28, 0);
    group.add(wingBase);

    const wingBack = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.8, 0.45), darkRecessMat);
    wingBack.position.set(wx, 1.9, -0.55);
    group.add(wingBack);

    [-1.1, 0, 1.1].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 2.8, 8), templeMat);
      col.position.set(wx + cx, 1.9, 0.55);
      group.add(col);
    });

    const wingRoof1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.48, 2.2), templeMat);
    wingRoof1.position.set(wx, 3.55, 0);
    group.add(wingRoof1);

    const wingRoof2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 1.5), goldSandstoneMat);
    wingRoof2.position.set(wx, 4.02, 0);
    group.add(wingRoof2);
  });

  // Carved horizontal lintel beam & pediment tiers over central gateway
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.62, 2.1), templeMat);
  lintel.position.set(0, 4.78, 0);
  group.add(lintel);

  const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.14, 2.2), goldSandstoneMat);
  lintelTrim.position.set(0, 4.46, 0);
  group.add(lintelTrim);

  // Corbelled 3-tier sandstone pediment crown + central spire
  [
    { w: 6.6, h: 0.72, d: 1.85, y: 5.45 },
    { w: 4.5, h: 0.72, d: 1.5, y: 6.15 },
    { w: 2.5, h: 0.68, d: 1.15, y: 6.84 },
  ].forEach((tier) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.d), templeMat);
    slab.position.set(0, tier.y, 0);
    group.add(slab);

    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(tier.w + 0.2, 0.12, tier.d + 0.16),
      goldSandstoneMat
    );
    ridge.position.set(0, tier.y + tier.h * 0.48, 0);
    group.add(ridge);
  });

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 8), goldSandstoneMat);
  finial.position.set(0, 7.82, 0);
  group.add(finial);

  return group;
}

/**
 * Builds a graceful Cambodian sugar palm silhouette.
 */
function buildPalmTree(trunkMat, frondMat, height = 7.2, bend = 0.65) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bend * 0.35, height * 0.45, 0.12),
    new THREE.Vector3(bend, height, -0.1),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.17, 7, false), trunkMat);
  group.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(bend, height, -0.1);

  const frondGeo = new THREE.ConeGeometry(0.42, 2.3, 4);
  frondGeo.rotateX(Math.PI / 2);
  frondGeo.translate(0, 0, 1.15);

  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.rotation.y = angle;
    frond.rotation.x = 0.25 + (i % 3) * 0.18;
    frond.scale.set(1, 0.22, 1);
    crown.add(frond);
  }
  group.add(crown);
  return group;
}

/**
 * Builds Station 1: Carved Sandstone Program Stand near the Entrance Gopura Gate.
 */
function buildProgramStand(templeMat, goldTrimMat, motifMat) {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 0.72), templeMat);
  plinth.position.y = 0.21;
  group.add(plinth);

  [-0.58, 0.58].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.55, 8), templeMat);
    post.position.set(x, 1.18, 0);
    group.add(post);
  });

  // Ornate carved sandstone frame & illuminated relief artwork (never blank white!)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.72, 0.14), goldTrimMat);
  frame.position.set(0, 1.98, 0);
  group.add(frame);

  const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.56, 0.17), motifMat);
  tablet.position.set(0, 1.98, 0.01);
  group.add(tablet);

  // Pediment crown over program stand
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.58, 4), templeMat);
  roof.position.set(0, 3.12, 0);
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldTrimMat);
  spire.position.set(0, 3.52, 0);
  group.add(spire);

  return group;
}

/**
 * Builds Station 2 & 4: Carved Khmer Lotus Pavilion overlooking the moat.
 */
function buildSidePavilion(templeMat, goldTrimMat, motifMat, mode = "khqr") {
  const group = new THREE.Group();

  // Sandstone pier deck extending over the lotus moat
  const pier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.78, 3.4), templeMat);
  pier.position.y = -0.35;
  group.add(pier);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.1, 3.52), goldTrimMat);
  trim.position.y = 0.04;
  group.add(trim);

  // Four carved corner pavilion columns
  const colPositions = [
    [-1.32, -1.32],
    [1.32, -1.32],
    [-1.32, 1.32],
    [1.32, 1.32],
  ];
  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), templeMat);
    col.position.set(cx, 1.42, cz);
    group.add(col);
  });

  // Tiered Khmer pavilion rooflet
  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(2.45, 0.92, 4), templeMat);
  roofLower.position.y = 3.22;
  roofLower.rotation.y = Math.PI / 4;
  group.add(roofLower);

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.85, 4), goldTrimMat);
  roofUpper.position.y = 3.85;
  roofUpper.rotation.y = Math.PI / 4;
  group.add(roofUpper);

  if (mode === "khqr") {
    // KHQR Ceremonial Offering Shrine + Golden Lotus Phan Bowl
    const altar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.96, 0.92), templeMat);
    altar.position.set(0, 0.52, 0);
    group.add(altar);

    const altarCloth = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.98), goldTrimMat);
    altarCloth.position.set(0, 1.02, 0);
    group.add(altarCloth);

    // Ornate carved KHQR rosette medallion plaque
    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.04, 0.08), goldTrimMat);
    plaqueFrame.position.set(-0.22, 1.6, 0);
    plaqueFrame.rotation.x = -0.14;
    group.add(plaqueFrame);

    const plaqueArt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.1), motifMat);
    plaqueArt.position.set(-0.22, 1.6, 0.01);
    plaqueArt.rotation.x = -0.14;
    group.add(plaqueArt);

    // Ceremonial gold offering bowl (Phan) beside shrine plaque
    const phanStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.28, 10), goldTrimMat);
    phanStem.position.set(0.45, 1.2, 0.12);
    group.add(phanStem);

    const phanBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.12, 0.22, 12), goldTrimMat);
    phanBowl.position.set(0.45, 1.42, 0.12);
    group.add(phanBowl);
  } else {
    // Station 4: Guest Wishes Carved Lectern + Warm Dawn Lantern
    const lecternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.15, 8), templeMat);
    lecternBase.position.set(0, 0.62, 0);
    group.add(lecternBase);

    const lecternTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.94, 0.1), goldTrimMat);
    lecternTop.position.set(0, 1.56, 0);
    lecternTop.rotation.x = -0.32;
    group.add(lecternTop);

    const bookArt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.82, 0.12), motifMat);
    bookArt.position.set(0, 1.57, 0.01);
    bookArt.rotation.x = -0.32;
    group.add(bookArt);

    // Warm glowing brass dawn lantern on right corner of pavilion
    const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.32, 8), goldTrimMat);
    lanternPost.position.set(-0.85, 0.72, 0.65);
    group.add(lanternPost);

    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const lanternCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternGlowMat);
    lanternCore.position.set(-0.85, 1.52, 0.65);
    group.add(lanternCore);
  }

  return group;
}

/**
 * Builds Station 3: Carved Sandstone Gallery Wall with 3 ornate gilded artwork frames.
 */
function buildGalleryCarvedWall(templeMat, goldTrimMat, frameMaterials) {
  const group = new THREE.Group();

  // Sandstone terrace platform
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.78, 2.2), templeMat);
  terrace.position.set(0, -0.35, 0);
  group.add(terrace);

  // Carved sandstone gallery backdrop wall
  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.25, 0.42), templeMat);
  wall.position.set(0, 1.66, -0.35);
  group.add(wall);

  // Corbelled sandstone roof cornice above wall
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 1.15), templeMat);
  cornice.position.set(0, 3.42, -0.2);
  group.add(cornice);

  const corniceGold = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.1, 1.24), goldTrimMat);
  corniceGold.position.set(0, 3.24, -0.2);
  group.add(corniceGold);

  // 3 ornate carved gold frames displaying rich dawn artwork (or real gallery photos)
  [-1.55, 0, 1.55].forEach((fx, idx) => {
    const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.58, 0.1), goldTrimMat);
    outerFrame.position.set(fx, 1.88, -0.09);
    group.add(outerFrame);

    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.42),
      frameMaterials[idx % frameMaterials.length]
    );
    artPlane.position.set(fx, 1.88, -0.024);
    group.add(artPlane);
  });

  return group;
}

/**
 * Instanced Lotus Flowers floating across left & right moat waters.
 */
function buildInstancedLotusMoat(scene) {
  const lotusGroup = new THREE.Group();
  const count = 44;

  const padGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.03, 12);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x3b6243,
    roughness: 0.72,
    metalness: 0.04,
  });

  const outerPetalGeo = new THREE.ConeGeometry(0.28, 0.24, 7, 1, true);
  outerPetalGeo.rotateX(Math.PI);
  const outerPetalMat = new THREE.MeshStandardMaterial({
    color: 0xf4a6b5,
    emissive: 0x5c2230,
    emissiveIntensity: 0.2,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });

  const innerPetalGeo = new THREE.ConeGeometry(0.16, 0.24, 6);
  const innerPetalMat = new THREE.MeshStandardMaterial({
    color: 0xfff0ec,
    emissive: 0x6b3a2e,
    emissiveIntensity: 0.16,
    roughness: 0.38,
  });

  const coreGeo = new THREE.SphereGeometry(0.065, 6, 6);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf2c249,
    emissive: 0xb8860b,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const pads = new THREE.InstancedMesh(padGeo, padMat, count);
  const outerPetals = new THREE.InstancedMesh(outerPetalGeo, outerPetalMat, count);
  const innerPetals = new THREE.InstancedMesh(innerPetalGeo, innerPetalMat, count);
  const cores = new THREE.InstancedMesh(coreGeo, coreMat, count);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.4 + pseudoNoise(i * 7.1 + 1) * 10.8);
    const z = 11.5 - (i / count) * 35.5 + (pseudoNoise(i * 11.3) - 0.5) * 2.4;
    const scale = 0.78 + pseudoNoise(i * 13.7) * 0.52;
    const rotY = pseudoNoise(i * 5.9) * Math.PI * 2;
    const baseY = -0.53;

    dummy.position.set(x, baseY, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(scale, 1, scale);
    dummy.updateMatrix();
    pads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, baseY + 0.12 * scale, z);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    outerPetals.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, baseY + 0.16 * scale, z);
    dummy.scale.setScalar(scale * 0.92);
    dummy.updateMatrix();
    innerPetals.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, baseY + 0.22 * scale, z);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    cores.setMatrixAt(i, dummy.matrix);
  }

  pads.instanceMatrix.needsUpdate = true;
  outerPetals.instanceMatrix.needsUpdate = true;
  innerPetals.instanceMatrix.needsUpdate = true;
  cores.instanceMatrix.needsUpdate = true;

  lotusGroup.add(pads, outerPetals, innerPetals, cores);
  scene.add(lotusGroup);
  return lotusGroup;
}

/**
 * Builds the entire Angkor Sunrise 3D world and returns scene, camera, renderer,
 * animation handles, and complete dispose().
 */
export function createAngkorSunriseScene(canvas, palette = {}, galleryImageUrls = []) {
  const mergedPalette = {
    primary: palette.primary || SUNRISE_DEFAULT_PALETTE.primary,
    secondary: palette.secondary || SUNRISE_DEFAULT_PALETTE.secondary,
    background: palette.background || SUNRISE_DEFAULT_PALETTE.background,
    accent: palette.accent || SUNRISE_DEFAULT_PALETTE.accent,
  };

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
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2D213A");
  scene.fog = new THREE.FogExp2("#7E4D3E", 0.0052);

  const camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.15, 190);
  camera.position.set(...SUNRISE_GATE_CAMERA.pos);
  camera.lookAt(...SUNRISE_GATE_CAMERA.lookAt);

  // STRICT MAX 3 LIGHTS TOTAL:
  // 1) Warm sunrise HemisphereLight fill
  const hemiLight = new THREE.HemisphereLight(0xffdfb5, 0x3f2618, 1.45);
  scene.add(hemiLight);

  // 2) Low golden sunrise DirectionalLight raking across temple & causeway
  const sunKeyLight = new THREE.DirectionalLight(0xffb56b, 2.3);
  sunKeyLight.position.set(8, 12, -46);
  scene.add(sunKeyLight);

  // 3) Warm causeway ambient fill PointLight so foreground stations & Naga heads shine warmly
  const causewayFillLight = new THREE.PointLight(0xffe0a3, 16, 36, 1.3);
  causewayFillLight.position.set(0, 4.8, -5.0);
  scene.add(causewayFillLight);

  // Track procedural textures & unmount state for clean async cleanup
  let isDisposed = false;
  const managedTextures = [];
  const trackTex = (tex) => {
    if (tex) managedTextures.push(tex);
    return tex;
  };

  // 1. Dawn Sky Dome + Glowing Sun Orb + Radial Halos (clean Sprite depth separation, zero z-fighting)
  const skyTex = trackTex(createDawnSkyTexture(mergedPalette.accent, mergedPalette.primary));
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(138, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  const sunGroup = new THREE.Group();
  sunGroup.position.set(0, 9.6, -86);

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
      opacity: 0.56,
    })
  );
  outerHalo.position.z = -1.2;
  outerHalo.scale.set(68, 42, 1);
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
      opacity: 0.88,
    })
  );
  innerHalo.position.z = -0.6;
  innerHalo.scale.set(34, 34, 1);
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
      opacity: 1,
    })
  );
  sunDisc.position.z = 0;
  sunDisc.scale.set(19, 19, 1);
  sunDisc.renderOrder = 3;
  sunGroup.add(sunDisc);
  scene.add(sunGroup);

  // Soft drifting dawn clouds
  const cloudTex = trackTex(createCloudTexture());
  const clouds = [];
  const cloudSpecs = [
    [-32, 18, -68, 22, 9, 0.34],
    [-12, 22, -74, 28, 10, 0.28],
    [16, 19, -70, 24, 9, 0.32],
    [34, 16, -64, 20, 8, 0.38],
    [-22, 14, -58, 18, 7, 0.25],
    [24, 15, -56, 20, 7.5, 0.26],
    [0, 25, -78, 32, 10, 0.22],
  ];
  const cloudGeo = new THREE.PlaneGeometry(1, 1);
  cloudSpecs.forEach(([cx, cy, cz, w, h, speed]) => {
    const mat = new THREE.MeshBasicMaterial({
      map: cloudTex,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 0.72,
    });
    const mesh = new THREE.Mesh(cloudGeo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(w, h, 1);
    scene.add(mesh);
    clouds.push({ mesh, baseX: cx, speed });
  });

  // 2. Moat Water Plane + Animated Ripples + Shimmering Sun Reflection + Instanced Lotus
  const waterTex = trackTex(createMoatWaterTexture());
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    roughness: 0.2,
    metalness: 0.58,
    emissive: new THREE.Color("#4D2B24"),
    emissiveIntensity: 0.26,
  });
  const moatWater = new THREE.Mesh(new THREE.PlaneGeometry(130, 108), waterMat);
  moatWater.rotation.x = -Math.PI / 2;
  moatWater.position.set(0, -0.58, -24);
  scene.add(moatWater);

  const shimmerTex = trackTex(createSunReflectionTexture());
  const shimmerMat = new THREE.MeshBasicMaterial({
    map: shimmerTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.62,
  });
  const sunReflection = new THREE.Mesh(new THREE.PlaneGeometry(24, 66), shimmerMat);
  sunReflection.rotation.x = -Math.PI / 2;
  sunReflection.position.set(0, -0.54, -22);
  scene.add(sunReflection);

  const lotusGroup = buildInstancedLotusMoat(scene);

  // 3. Shared Carved Sandstone & Antique-Gold Materials
  const causewayTex = trackTex(
    createSandstoneCausewayTexture(mergedPalette.secondary, mergedPalette.primary)
  );
  const templeTex = trackTex(createCarvedTempleTexture(mergedPalette.primary));

  const primaryColor = new THREE.Color(mergedPalette.primary);
  const secondaryColor = new THREE.Color(mergedPalette.secondary);

  const causewayMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: causewayTex,
    roughness: 0.84,
    metalness: 0.06,
  });

  const templeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xfff1dc).lerp(secondaryColor, 0.16),
    map: templeTex,
    roughness: 0.82,
    metalness: 0.08,
  });

  const towerRimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xffe8c6).lerp(secondaryColor, 0.18),
    map: templeTex,
    emissive: new THREE.Color("#8B4C1F"),
    emissiveIntensity: 0.34,
    roughness: 0.72,
    metalness: 0.12,
  });

  const goldSandstoneMat = new THREE.MeshStandardMaterial({
    color: primaryColor.clone().lerp(new THREE.Color("#E8C472"), 0.42),
    emissive: primaryColor.clone().multiplyScalar(0.18),
    roughness: 0.36,
    metalness: 0.62,
  });

  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x261812,
    roughness: 0.92,
    metalness: 0.04,
  });

  // 4. Carved Sandstone Causeway + Flanking Naga Balustrades
  const causewayLen = 58;
  const causeway = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.76, causewayLen), causewayMat);
  causeway.position.set(0, -0.38, -11);
  scene.add(causeway);

  // Stepped stone side retaining curbs into the moat
  [-3.32, 3.32].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.92, causewayLen), templeMat);
    curb.position.set(cx, -0.34, -11);
    scene.add(curb);
  });

  // Segmented Curved Naga Balustrade Bodies (Left & Right)
  [-3.04, 3.04].forEach((bx) => {
    const railPts = [];
    for (let z = 12; z >= -36; z -= 4) {
      railPts.push(new THREE.Vector3(bx, 0.56 + Math.sin(z * 0.25) * 0.03, z));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 38, 0.16, 8, false), templeMat);
    scene.add(rail);
  });

  // Instanced Balustrade Support Posts along both sides of causeway
  const postPairs = 22;
  const postGeo = new THREE.BoxGeometry(0.32, 0.56, 0.34);
  const postsInstanced = new THREE.InstancedMesh(postGeo, templeMat, postPairs * 2);
  const postDummy = new THREE.Object3D();
  let pIdx = 0;
  for (let i = 0; i < postPairs; i++) {
    const pz = 11.2 - i * 2.18;
    [-3.04, 3.04].forEach((px) => {
      postDummy.position.set(px, 0.28, pz);
      postDummy.updateMatrix();
      postsInstanced.setMatrixAt(pIdx++, postDummy.matrix);
    });
  }
  postsInstanced.instanceMatrix.needsUpdate = true;
  scene.add(postsInstanced);

  // Sculpted 7-Headed Naga Finials at Entrance, Mid-Causeway, and Temple Approach
  [
    [-3.04, 11.4, 1],
    [3.04, 11.4, 1],
    [-3.04, -0.4, 1],
    [3.04, -0.4, 1],
    [-3.04, -22.5, 1],
    [3.04, -22.5, 1],
  ].forEach(([nx, nz, dir]) => {
    const naga = buildNagaFinial(templeMat, goldSandstoneMat, dir);
    naga.position.set(nx, 0, nz);
    scene.add(naga);
  });

  // 5. Entrance Gopura Gate at z = +3.6
  const gopura = buildEntranceGopura(templeMat, goldSandstoneMat, darkRecessMat);
  gopura.position.set(0, 0, 3.6);
  scene.add(gopura);

  // 6. Angkor Wat 5-Tower Temple Complex (Centered at z = -49.5 so ALL 5 towers frame cleanly on 390px!)
  const templeGroup = new THREE.Group();
  templeGroup.position.set(0, 0, -49.5);

  // Stepped 3-tier sandstone base platform
  const plat1 = new THREE.Mesh(new THREE.BoxGeometry(28, 0.9, 14), templeMat);
  plat1.position.set(0, 0.05, 1.5);
  templeGroup.add(plat1);

  const plat2 = new THREE.Mesh(new THREE.BoxGeometry(23.5, 0.9, 10.5), templeMat);
  plat2.position.set(0, 0.95, 0.8);
  templeGroup.add(plat2);

  const plat3 = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.9, 7.6), templeMat);
  plat3.position.set(0, 1.85, 0);
  templeGroup.add(plat3);

  // Outer Gallery Walls with dark colonnade recesses + Instanced Window Columns
  const galleryBack = new THREE.Mesh(new THREE.BoxGeometry(25.8, 3.4, 1.1), darkRecessMat);
  galleryBack.position.set(0, 2.2, 6.2);
  templeGroup.add(galleryBack);

  const galleryRoof1 = new THREE.Mesh(new THREE.BoxGeometry(26.6, 0.56, 2.5), templeMat);
  galleryRoof1.position.set(0, 4.1, 6.5);
  templeGroup.add(galleryRoof1);

  const galleryRoof2 = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.42, 1.5), goldSandstoneMat);
  galleryRoof2.position.set(0, 4.55, 6.5);
  templeGroup.add(galleryRoof2);

  // Central entrance sanctuary porch projecting from gallery
  const porchBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.6, 3.4), templeMat);
  porchBase.position.set(0, 2.5, 7.2);
  templeGroup.add(porchBase);

  const porchCrown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.1, 4), goldSandstoneMat);
  porchCrown.position.set(0, 5.8, 7.2);
  porchCrown.rotation.y = Math.PI / 4;
  templeGroup.add(porchCrown);

  // Instanced Window Baluster Columns along outer gallery facade
  const colCount = 24;
  const galleryColGeo = new THREE.CylinderGeometry(0.14, 0.16, 3.3, 8);
  const galleryCols = new THREE.InstancedMesh(galleryColGeo, templeMat, colCount);
  const colDummy = new THREE.Object3D();
  for (let i = 0; i < colCount; i++) {
    const side = i < colCount / 2 ? -1 : 1;
    const localIdx = i % (colCount / 2);
    const x = side * (3.2 + localIdx * 0.84);
    colDummy.position.set(x, 2.25, 7.25);
    colDummy.updateMatrix();
    galleryCols.setMatrixAt(i, colDummy.matrix);
  }
  galleryCols.instanceMatrix.needsUpdate = true;
  templeGroup.add(galleryCols);

  // 5 Iconic Tiered Lotus-Bud Towers (All 5 visibly framed on both 390px mobile & desktop!)
  const towerSpecs = [
    { x: 0, y: 2.3, z: -1.2, scale: 1.44 }, // Central tall Mount Meru spire
    { x: -4.05, y: 1.85, z: 0.3, scale: 1.04 }, // Inner Left
    { x: 4.05, y: 1.85, z: 0.3, scale: 1.04 }, // Inner Right
    { x: -7.45, y: 1.35, z: 1.6, scale: 0.84 }, // Outer Left
    { x: 7.45, y: 1.35, z: 1.6, scale: 0.84 }, // Outer Right
  ];
  towerSpecs.forEach((spec) => {
    const tower = buildAngkorTower(spec.scale, templeMat, goldSandstoneMat, towerRimMat);
    tower.position.set(spec.x, spec.y, spec.z);
    templeGroup.add(tower);
  });
  scene.add(templeGroup);

  // 7. Flanking Cambodian Sugar Palm Tree Silhouettes
  const palmTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.9,
  });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0x2d3a24,
    emissive: 0x3a2414,
    emissiveIntensity: 0.16,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  [
    [-12.8, -42, 9.2, 0.85],
    [-16.2, -38, 7.8, -0.65],
    [-15.4, -22, 8.2, 0.6],
    [-17.0, -8, 7.4, -0.55],
    [12.8, -42, 9.5, -0.8],
    [16.4, -37, 8.0, 0.7],
    [15.2, -23, 8.4, -0.6],
    [17.2, -9, 7.2, 0.55],
  ].forEach(([px, pz, h, bend]) => {
    const palm = buildPalmTree(palmTrunkMat, palmFrondMat, h, bend);
    palm.position.set(px, -0.5, pz);
    scene.add(palm);
  });

  // 8. Four Physical Station Props (Rich Carved-Gold & Dawn Artwork Textures — Zero Blank White!)
  // Station 1: Program Stand at Entrance Gopura Gate
  const programMotifTex = trackTex(createStationMotifTexture("program", 0, mergedPalette));
  const programMotifMat = new THREE.MeshStandardMaterial({
    map: programMotifTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: programMotifTex,
    emissiveIntensity: 0.34,
    roughness: 0.42,
    metalness: 0.14,
  });
  const programStand = buildProgramStand(templeMat, goldSandstoneMat, programMotifMat);
  programStand.position.set(-2.05, 0, 5.1);
  programStand.rotation.y = 0.48;
  scene.add(programStand);

  // Station 2: Left Pavilion with KHQR Offering Shrine
  const khqrMotifTex = trackTex(createStationMotifTexture("khqr", 0, mergedPalette));
  const khqrMotifMat = new THREE.MeshStandardMaterial({
    map: khqrMotifTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: khqrMotifTex,
    emissiveIntensity: 0.38,
    roughness: 0.4,
    metalness: 0.18,
  });
  const leftPavilion = buildSidePavilion(templeMat, goldSandstoneMat, khqrMotifMat, "khqr");
  leftPavilion.position.set(-4.65, 0, -3.8);
  leftPavilion.rotation.y = 0.46;
  scene.add(leftPavilion);

  // Station 3: Carved Gallery Wall Frames (Rich dawn paintings + safe Canvas2D rasterized photo upgrade)
  const galleryFrameMats = [0, 1, 2].map((variant) => {
    const tex = trackTex(createStationMotifTexture("gallery", variant, mergedPalette));
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.45,
      roughness: 0.36,
      metalness: 0.08,
    });
  });
  const galleryWall = buildGalleryCarvedWall(templeMat, goldSandstoneMat, galleryFrameMats);
  galleryWall.position.set(4.5, 0, -11.2);
  galleryWall.rotation.y = -0.68;
  scene.add(galleryWall);

  // Rasterize couple/gallery images through offscreen 512x512 Canvas2D -> CanvasTexture (safe for SVG & photos in WebGL)
  if (Array.isArray(galleryImageUrls) && galleryImageUrls.length > 0 && typeof Image !== "undefined") {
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
        octx.fillStyle = "#5C3A24";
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
    roughness: 0.42,
    metalness: 0.14,
  });
  const rightPavilion = buildSidePavilion(templeMat, goldSandstoneMat, wishesMotifMat, "wishes");
  rightPavilion.position.set(4.65, 0, -18.2);
  rightPavilion.rotation.y = -0.52;
  scene.add(rightPavilion);

  // 9. Slowly Drifting Morning Mist Planes above Moat & Temple Base
  const mistTex = trackTex(createMistTexture());
  const mistGeo = new THREE.PlaneGeometry(1, 1);
  const mistPlanes = [];
  [
    [-8, 0.55, -28, 22, 4.2, 0.32],
    [9, 0.72, -32, 24, 4.6, -0.28],
    [0, 1.15, -39, 30, 5.2, 0.22],
    [-11, 0.42, -10, 18, 3.4, 0.36],
    [11, 0.48, -14, 18, 3.6, -0.31],
  ].forEach(([mx, my, mz, w, h, speed]) => {
    const mat = new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    });
    const mesh = new THREE.Mesh(mistGeo, mat);
    mesh.position.set(mx, my, mz);
    mesh.scale.set(w, h, 1);
    scene.add(mesh);
    mistPlanes.push({ mesh, baseX: mx, speed });
  });

  // 10. Crossing Dawn Bird Silhouettes (sleek swept V-wing gull silhouettes)
  const birdMat = new THREE.MeshBasicMaterial({
    color: 0x38221b,
    transparent: true,
    opacity: 0.85,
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
    const startX = -18 + b * 5.2;
    const by = 11.4 + pseudoNoise(b * 9.1) * 4.2;
    const bz = -34 - pseudoNoise(b * 6.3) * 16;
    bird.position.set(startX, by, bz);
    bird.rotation.x = 0.24;
    bird.scale.setScalar(0.85 + pseudoNoise(b * 3.7) * 0.42);
    scene.add(bird);
    birds.push({
      group: bird,
      leftWing,
      rightWing,
      baseY: by,
      speed: 1.05 + pseudoNoise(b * 4.1) * 0.55,
      phase: b * 1.15,
    });
  }

  // 11. Gold Dawn Dust Particles (STRICTLY CAPPED <= 60: 56 motes)
  const dustTex = trackTex(createGoldDustTexture());
  const dustPositions = new Float32Array(GOLD_DUST_CAP * 3);
  const dustSeeds = new Float32Array(GOLD_DUST_CAP);
  for (let i = 0; i < GOLD_DUST_CAP; i++) {
    dustPositions[i * 3] = (pseudoNoise(i * 5.1) - 0.5) * 16;
    dustPositions[i * 3 + 1] = 0.6 + pseudoNoise(i * 9.7) * 6.8;
    dustPositions[i * 3 + 2] = 10 - pseudoNoise(i * 13.3) * 48;
    dustSeeds[i] = pseudoNoise(i * 17.9) * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: dustTex,
    size: 0.34,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const goldDust = new THREE.Points(dustGeo, dustMat);
  scene.add(goldDust);

  // Per-frame subtle living dawn animation
  const updateAmbient = (elapsedSec, scrollProgress = 0, allowMotion = true) => {
    // Gently lift sun & warm horizon halo as guest progresses toward the 5 towers
    sunGroup.position.y = 9.2 + scrollProgress * 2.4;

    if (!allowMotion) return;

    // Animated moat ripples & shimmering sun reflection
    if (waterTex) {
      waterTex.offset.y = (elapsedSec * 0.032) % 1;
      waterTex.offset.x = Math.sin(elapsedSec * 0.18) * 0.015;
    }
    if (shimmerTex) {
      shimmerTex.offset.y = (elapsedSec * 0.055) % 1;
      shimmerMat.opacity = 0.54 + Math.sin(elapsedSec * 1.4) * 0.08;
    }

    // Subtle lotus bobbing
    lotusGroup.position.y = Math.sin(elapsedSec * 1.1) * 0.02;

    // Gentle cloud drift
    clouds.forEach((c) => {
      c.mesh.position.x = c.baseX + Math.sin(elapsedSec * 0.06 * c.speed) * 6.5;
    });

    // Slowly drifting morning mist planes
    mistPlanes.forEach((m, idx) => {
      m.mesh.position.x = m.baseX + Math.sin(elapsedSec * 0.14 + idx * 1.3) * 3.4;
      m.mesh.material.opacity = 0.34 + Math.sin(elapsedSec * 0.45 + idx) * 0.08;
    });

    // Crossing dawn birds with graceful swept V-wing beat
    birds.forEach((b) => {
      const span = 44;
      const x = ((b.group.position.x + b.speed * 0.016 + span / 2) % span) - span / 2;
      b.group.position.x = x;
      b.group.position.y = b.baseY + Math.sin(elapsedSec * 1.6 + b.phase) * 0.25;
      const flap = 0.22 + Math.sin(elapsedSec * 4.8 + b.phase) * 0.36;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    });

    // Floating gold dust motes
    const posAttr = dustGeo.attributes.position;
    for (let i = 0; i < GOLD_DUST_CAP; i++) {
      let y = posAttr.getY(i) + 0.0045;
      if (y > 7.6) y = 0.5;
      posAttr.setY(i, y);
      posAttr.setX(i, posAttr.getX(i) + Math.sin(elapsedSec * 0.7 + dustSeeds[i]) * 0.0022);
    }
    posAttr.needsUpdate = true;
  };

  const dispose = () => {
    isDisposed = true;
    scene.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          if (m.alphaMap) m.alphaMap.dispose();
          if (m.emissiveMap) m.emissiveMap.dispose();
          if (m.normalMap) m.normalMap.dispose();
          m.dispose();
        });
      }
    });
    managedTextures.forEach((t) => t.dispose());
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
 * strictly from normalized manual scroll progress (0.0 -> 1.0). Zero auto-play!
 */
export function evaluateSunrisePose(progress) {
  const p = Math.max(0, Math.min(1, progress));

  // Build ordered waypoints: Gate start -> Station 0..4
  const waypoints = [
    { t: 0.0, pos: SUNRISE_GATE_CAMERA.pos, lookAt: SUNRISE_GATE_CAMERA.lookAt },
    ...SUNRISE_STATIONS.map((s) => ({ t: s.centerT, pos: s.cameraPos, lookAt: s.lookAt })),
  ];

  // Interpolate smoothly between adjacent waypoints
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
