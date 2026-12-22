import * as THREE from "three";

/**
 * Pure Three.js Khmer Grand Hall 3D scene builder, in-world canvas signs,
 * and scroll-driven camera choreographer.
 * Built strictly from procedural Three.js geometry and crisp CanvasTextures —
 * zero external 3D model files and max 3 scene lights for mobile performance.
 */

export const HALL_SIGN_COLORS = {
  burgundy: "#7A1E2B",
  burgundyDeep: "#4A101A",
  burgundyDark: "#2D080F",
  gold: "#C89B2B",
  goldBright: "#E7C568",
  ivoryTop: "#FFFDF7",
  ivoryMid: "#FAF2E2",
  ivoryBottom: "#F0E2C6",
  ink: "#261812",
  inkMuted: "#6B5243",
  qrFg: "#120D0B",
  qrBg: "#FFFFFF",
};

const SIGN_FONT_HEADING = '"Moul", "Cinzel", Georgia, serif';
const SIGN_FONT_BODY = '"Kantumruy Pro", system-ui, -apple-system, sans-serif';
const SIGN_FONT_LATIN = '"Cinzel", Georgia, serif';

export const TOUR_STOPS = [
  {
    id: "program",
    key: "schedule",
    startSec: 6.0,
    endSec: 10.0,
    // Straight-on perpendicular view of Station 1 Program Easel ([-4.15, 0, -5.2], rotY=0.68)
    cameraPos: [-2.36, 1.92, -2.99],
    lookAt: [-4.15, 1.88, -5.2],
  },
  {
    id: "khqr",
    key: "gift",
    startSec: 10.0,
    endSec: 14.0,
    // Straight-on perpendicular view of Station 2 KHQR plaque (world center ~[3.88, 1.74, -7.87])
    cameraPos: [2.53, 1.72, -6.2],
    lookAt: [3.88, 1.66, -7.87],
  },
  {
    id: "gallery",
    key: "gallery",
    startSec: 14.0,
    endSec: 18.0,
    // Straight-on perpendicular view of Station 3 Gallery Easel ([-4.35, 0, -11.8], rotY=0.54)
    cameraPos: [-2.88, 1.92, -9.35],
    lookAt: [-4.35, 1.88, -11.8],
  },
  {
    id: "wishes",
    key: "wishes",
    startSec: 18.0,
    endSec: 21.5,
    // Straight-on perpendicular view of Station 4 Wishes Monitor ([4.0, 1.92, -13.6], rotY=-0.64)
    cameraPos: [2.58, 1.92, -11.69],
    lookAt: [4.0, 1.84, -13.6],
  },
  {
    id: "stage",
    key: "stage",
    startSec: 21.5,
    endSec: 24.8,
    // Grand Stage Backdrop ([0, 3.0, -19.4])
    cameraPos: [0, 2.75, -12.4],
    lookAt: [0, 3.0, -19.4],
  },
];

export const TOUR_TOTAL_SECONDS = 25.0;

export const ENTRANCE_CAMERA = {
  pos: [0, 2.35, 7.2],
  lookAt: [0, 2.4, -18.0],
};

export const CARPET_MID_CAMERA = {
  pos: [0, 2.15, 0.2],
  lookAt: [0, 2.35, -18.0],
};

export function getHallCameraFov(aspect = 16 / 9) {
  if (aspect >= 1.2) return 46;
  if (aspect >= 0.8) return 54;
  return 66;
}

export function getStationAspectPullback(stationIndex, aspect = 16 / 9) {
  if (aspect >= 1.0) return { distanceScale: 1.0, lookOffsetY: stationIndex === 4 ? 0 : -0.06 };
  if (aspect >= 0.72) return { distanceScale: 1.15, lookOffsetY: -0.08 };
  // Portrait phones need extra pullback so wide boards (especially 4:3 Wishes monitor) never clip
  if (stationIndex === 3) return { distanceScale: 1.62, lookOffsetY: -0.14 };
  if (stationIndex === 1) return { distanceScale: 1.34, lookOffsetY: -0.12 };
  if (stationIndex === 4) return { distanceScale: 1.28, lookOffsetY: 0 };
  return { distanceScale: 1.32, lookOffsetY: -0.1 };
}

export function detectWebGLSupport() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    // Three.js 0.182+ strictly requires WebGL2 (WebGL1 support was removed in r163).
    const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    if (!gl) return false;
    const ext = gl.getExtension?.("WEBGL_lose_context");
    ext?.loseContext?.();
    return true;
  } catch {
    return false;
  }
}

export function createGrandHallWebGLRenderer(canvas, lowEnd, RendererCtor = THREE.WebGLRenderer) {
  try {
    return new RendererCtor({
      canvas,
      antialias: !lowEnd,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.warn("[KhmerGrandHall3D] Retrying WebGLRenderer with safe attributes:", err);
    return new RendererCtor({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "default",
    });
  }
}

export function isLowEndDevice() {
  if (typeof window === "undefined") return true;
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
  const smallScreen = window.innerWidth < 520;
  const lowDpr = (window.devicePixelRatio || 1) < 1.5;
  return cores <= 4 || smallScreen || lowDpr;
}

export async function ensureKhmerSignFontsLoaded() {
  if (typeof document === "undefined" || !document.fonts?.ready) return;
  try {
    await document.fonts.ready;
    if (typeof document.fonts.load === "function") {
      await Promise.allSettled([
        document.fonts.load('400 44px "Moul"'),
        document.fonts.load('600 32px "Kantumruy Pro"'),
        document.fonts.load('700 32px "Kantumruy Pro"'),
        document.fonts.load('600 32px "Cinzel"'),
      ]);
    }
  } catch {
    // Graceful fallback when document.fonts is unavailable (e.g. jsdom)
  }
}

function splitKhmerClusters(text) {
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    try {
      const seg = new Intl.Segmenter("km", { granularity: "grapheme" });
      return Array.from(seg.segment(text), (s) => s.segment);
    } catch {
      // Fallback below
    }
  }
  return Array.from(text);
}

/**
 * Khmer-safe line wrapper using Intl.Segmenter("km", { granularity: "word" })
 * with grapheme cluster fallback so Khmer subscripts/vowels are never torn apart.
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

  const measure = (s) =>
    ctx && typeof ctx.measureText === "function" ? ctx.measureText(s).width : s.length * 16;
  const lines = [];
  const paragraphs = normalized.split("\n");

  const pushTokens = (tokens) => {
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
    if (current.trim()) lines.push(current.trimEnd());
  };

  for (const para of paragraphs) {
    if (!para.trim()) continue;
    const tokens = segmenter
      ? Array.from(segmenter.segment(para), (seg) => seg.segment)
      : para.split(/(\s+)/);
    pushTokens(tokens);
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

function drawRoundedRect(ctx, x, y, w, h, r) {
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

function drawKbachCorner(ctx, x, y, rotRad, colorHex, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotRad);
  ctx.scale(scale, scale);

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(0, 14);
  ctx.quadraticCurveTo(0, 0, 14, 0);
  ctx.lineTo(68, 0);
  ctx.stroke();

  ctx.lineWidth = 2.2;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(14, 52);
  ctx.lineTo(14, 22);
  ctx.quadraticCurveTo(14, 14, 22, 14);
  ctx.lineTo(52, 14);
  ctx.stroke();

  // Kbach lotus diamond finial
  ctx.fillStyle = colorHex;
  ctx.globalAlpha = 0.94;
  ctx.beginPath();
  ctx.moveTo(22, 22);
  ctx.lineTo(36, 16);
  ctx.lineTo(28, 28);
  ctx.lineTo(16, 36);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawRoyalDivider(ctx, cx, y, halfLen, goldHex, burgundyHex) {
  ctx.save();
  const grad = ctx.createLinearGradient(cx - halfLen, y, cx + halfLen, y);
  grad.addColorStop(0, "rgba(200, 155, 43, 0)");
  grad.addColorStop(0.24, goldHex);
  grad.addColorStop(0.5, burgundyHex);
  grad.addColorStop(0.76, goldHex);
  grad.addColorStop(1, "rgba(200, 155, 43, 0)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfLen, y);
  ctx.lineTo(cx + halfLen, y);
  ctx.stroke();

  ctx.fillStyle = goldHex;
  ctx.beginPath();
  ctx.moveTo(cx, y - 10);
  ctx.lineTo(cx + 10, y);
  ctx.lineTo(cx, y + 10);
  ctx.lineTo(cx - 10, y);
  ctx.closePath();
  ctx.fill();

  [-26, 26].forEach((dx) => {
    ctx.fillStyle = burgundyHex;
    ctx.beginPath();
    ctx.arc(cx + dx, y, 3.8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawRoyalSignFrame(ctx, W, H, palette, options = {}) {
  const burgundy = palette.primary || HALL_SIGN_COLORS.burgundy;
  const gold = palette.secondary || HALL_SIGN_COLORS.gold;
  const { badgeText = "", headingText = "", english = false, compact = false } = options;

  // Luminous ivory silk background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, HALL_SIGN_COLORS.ivoryTop);
  bg.addColorStop(0.55, HALL_SIGN_COLORS.ivoryMid);
  bg.addColorStop(1, HALL_SIGN_COLORS.ivoryBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer burgundy trim band
  ctx.strokeStyle = burgundy;
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  // Inner antique-gold border
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  // Kbach corner flourishes
  drawKbachCorner(ctx, 50, 50, 0, gold, 1.0);
  drawKbachCorner(ctx, W - 50, 50, Math.PI / 2, gold, 1.0);
  drawKbachCorner(ctx, W - 50, H - 50, Math.PI, gold, 1.0);
  drawKbachCorner(ctx, 50, H - 50, -Math.PI / 2, gold, 1.0);

  let cursorY = compact ? 92 : 108;

  if (badgeText) {
    ctx.save();
    ctx.font = `700 ${compact ? 25 : 27}px ${SIGN_FONT_BODY}`;
    const pillW = Math.min(W - 180, ctx.measureText(badgeText).width + 64);
    const pillH = compact ? 48 : 54;
    const px = (W - pillW) / 2;
    drawRoundedRect(ctx, px, cursorY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fillStyle = burgundy;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = HALL_SIGN_COLORS.ivoryTop;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, W / 2, cursorY + 1);
    ctx.restore();
    cursorY += compact ? 64 : 74;
  }

  if (headingText) {
    ctx.save();
    const size = english ? (compact ? 42 : 48) : compact ? 38 : 42;
    ctx.font = english ? `700 ${size}px ${SIGN_FONT_LATIN}` : `400 ${size}px ${SIGN_FONT_HEADING}`;
    ctx.fillStyle = burgundy;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = wrapKhmerText(ctx, headingText, W - 160, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, cursorY + idx * (size * 1.48));
    });
    cursorY += lines.length * (size * 1.38) + 8;
    ctx.restore();
  }

  drawRoyalDivider(ctx, W / 2, cursorY, Math.min(280, W * 0.28), gold, burgundy);
  return cursorY + 34;
}

function createSignCanvasResource(width, height, maxAnisotropy = 4) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy || 4));
  texture.needsUpdate = true;

  return {
    canvas,
    ctx,
    texture,
    width,
    height,
    dispose: () => {
      texture.dispose();
    },
  };
}

function paintProgramSign(res, palette, data = {}) {
  if (!res) return;
  const { ctx, width: W, height: H, texture } = res;
  const burgundy = palette.primary || HALL_SIGN_COLORS.burgundy;
  const gold = palette.secondary || HALL_SIGN_COLORS.gold;
  const {
    english = false,
    badgeText = english ? "Station 1 · Wedding Program" : "ស្ថានីយទី ១ · កម្មវិធីមង្គលការ",
    headingText = english ? "Wedding Program" : "របៀបវារៈពិធី",
    items = [],
    dateText = "",
    timeText = "",
    footerText = "",
  } = data;

  let y = drawRoyalSignFrame(ctx, W, H, palette, { badgeText, headingText, english });

  if (dateText || timeText) {
    ctx.save();
    ctx.font = `600 28px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const meta = [dateText, timeText].filter(Boolean).join(" · ");
    ctx.fillText(meta, W / 2, y + 6);
    ctx.restore();
    y += 56;
  } else {
    y += 16;
  }

  const rows = Array.isArray(items) ? items.slice(0, 6) : [];
  const bottomLimit = H - 122;
  const availableH = Math.max(200, bottomLimit - y);

  if (rows.length === 0) {
    ctx.save();
    ctx.font = `600 34px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      english ? "Full ceremony schedule inside." : "សូមទស្សនារបៀបវារៈពិធីលម្អិតក្នុងធៀប។",
      W / 2,
      (y + bottomLimit) / 2
    );
    ctx.restore();
  } else {
    const rowGap = Math.min(126, Math.floor(availableH / rows.length));
    rows.forEach((row, idx) => {
      const rowTop = y + idx * rowGap;
      const cardH = Math.max(82, rowGap - 18);

      drawRoundedRect(ctx, 84, rowTop, W - 168, cardH, 16);
      ctx.fillStyle = idx % 2 === 0 ? "rgba(255, 255, 255, 0.72)" : "rgba(232, 214, 180, 0.34)";
      ctx.fill();
      ctx.strokeStyle = "rgba(200, 155, 43, 0.38)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Time pill on left
      const timeStr = String(row.time || "").trim();
      const timeBoxW = 186;
      drawRoundedRect(ctx, 102, rowTop + 14, timeBoxW, cardH - 28, 12);
      ctx.fillStyle = burgundy;
      ctx.fill();

      ctx.save();
      ctx.font = `700 28px ${SIGN_FONT_BODY}`;
      ctx.fillStyle = HALL_SIGN_COLORS.ivoryTop;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(timeStr || "—", 102 + timeBoxW / 2, rowTop + cardH / 2 + 1);
      ctx.restore();

      // Title text on right (Khmer-safe wrap up to 2 lines)
      ctx.save();
      ctx.font = `600 30px ${SIGN_FONT_BODY}`;
      ctx.fillStyle = HALL_SIGN_COLORS.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const textX = 314;
      const textMaxW = W - textX - 108;
      const lines = wrapKhmerText(ctx, row.title || "", textMaxW, 2);
      const lineStep = 38;
      const firstY = rowTop + cardH / 2 - ((lines.length - 1) * lineStep) / 2;
      lines.forEach((line, lIdx) => {
        ctx.fillText(line, textX, firstY + lIdx * lineStep);
      });
      ctx.restore();
    });
  }

  // Subtle footer flourish
  drawRoyalDivider(ctx, W / 2, H - 96, 180, gold, burgundy);
  if (footerText) {
    ctx.save();
    ctx.font = `600 24px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(footerText, W / 2, H - 62);
    ctx.restore();
  }

  texture.needsUpdate = true;
}

function paintKhqrBase(res, palette, data = {}, qrImg = null) {
  if (!res) return;
  const { ctx, width: W, height: H, texture } = res;
  const burgundy = palette.primary || HALL_SIGN_COLORS.burgundy;
  const gold = palette.secondary || HALL_SIGN_COLORS.gold;
  const {
    english = false,
    hasGift = false,
    badgeText = english ? "Station 2 · KHQR Gift" : "ស្ថានីយទី ២ · ចំណងដៃ KHQR",
    headingText = english ? "Wedding Gift" : "ចំណងដៃអបអរសាទរ",
    bank = "KHQR",
    currency = "",
    account = "",
    number = "",
    note = "",
    emptyText = english
      ? "Your presence is the greatest gift of all."
      : "វត្តមានរបស់លោកអ្នកគឺជាចំណងដៃដ៏មានតម្លៃបំផុត។",
  } = data;

  let y = drawRoyalSignFrame(ctx, W, H, palette, { badgeText, headingText, english, compact: true });

  if (!hasGift) {
    ctx.save();
    ctx.font = `600 36px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = wrapKhmerText(ctx, emptyText, W - 200, 4);
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, y + 260 + idx * 54);
    });
    ctx.restore();
    texture.needsUpdate = true;
    return;
  }

  // Bank + Currency strip
  const bankLabel = [String(bank || "KHQR").trim(), currency ? String(currency).trim() : ""]
    .filter(Boolean)
    .join(" · ");
  ctx.save();
  ctx.font = `700 34px ${SIGN_FONT_BODY}`;
  ctx.fillStyle = burgundy;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(bankLabel, W / 2, y + 12);
  ctx.restore();

  // Centered white KHQR card with crimson KHQR header & crisp quiet zone
  const cardW = 592;
  const cardH = 656;
  const cardX = (W - cardW) / 2;
  const cardY = y + 48;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = HALL_SIGN_COLORS.qrBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = gold;
  ctx.stroke();

  // Top KHQR crimson ribbon header
  drawRoundedRect(ctx, cardX, cardY, cardW, 74, 28);
  ctx.fillStyle = burgundy;
  ctx.fill();
  ctx.fillRect(cardX, cardY + 38, cardW, 36);

  ctx.font = `700 34px ${SIGN_FONT_LATIN}`;
  ctx.fillStyle = HALL_SIGN_COLORS.qrBg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KHQR", W / 2, cardY + 38);

  // Crisp QR code zone (quiet margin inside white card for reliable phone camera scan)
  const qrSize = 516;
  const qrX = (W - qrSize) / 2;
  const qrY = cardY + 104;
  ctx.fillStyle = HALL_SIGN_COLORS.qrBg;
  ctx.fillRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24);

  if (qrImg) {
    const natW = qrImg.naturalWidth || qrImg.width || qrSize;
    const natH = qrImg.naturalHeight || qrImg.height || qrSize;
    const scale = Math.min(qrSize / natW, qrSize / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrImg, qrX + (qrSize - drawW) / 2, qrY + (qrSize - drawH) / 2, drawW, drawH);
    ctx.imageSmoothingEnabled = true;
  } else {
    ctx.strokeStyle = "rgba(122, 30, 43, 0.2)";
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX, qrY, qrSize, qrSize);
    ctx.font = `600 28px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.inkMuted;
    ctx.fillText("KHQR", W / 2, qrY + qrSize / 2);
  }
  ctx.restore();

  // Account holder & number below card
  let infoY = cardY + cardH + 46;
  if (account) {
    ctx.save();
    ctx.font = `700 34px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const acctLines = wrapKhmerText(ctx, account, W - 160, 1);
    ctx.fillText(acctLines[0] || account, W / 2, infoY);
    ctx.restore();
    infoY += 48;
  }
  if (number) {
    ctx.save();
    ctx.font = `700 36px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = burgundy;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(number, W / 2, infoY);
    ctx.restore();
    infoY += 42;
  }
  if (note) {
    ctx.save();
    ctx.font = `600 24px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const noteLines = wrapKhmerText(ctx, note, W - 180, 1);
    ctx.fillText(noteLines[0] || note, W / 2, infoY);
    ctx.restore();
  }

  texture.needsUpdate = true;
}

function paintGallerySign(res, palette, data = {}, photoImg = null) {
  if (!res) return;
  const { ctx, width: W, height: H, texture } = res;
  const burgundy = palette.primary || HALL_SIGN_COLORS.burgundy;
  const gold = palette.secondary || HALL_SIGN_COLORS.gold;
  const {
    english = false,
    badgeText = english ? "Station 3 · Gallery" : "ស្ថានីយទី ៣ · រូបភាពគូស្នេហ៍",
    caption = "",
    counterText = "",
    coupleText = "",
  } = data;

  // Rich burgundy velvet mat surround (clearly distinguishes Station 3 easel from Station 1 ivory easel)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, HALL_SIGN_COLORS.burgundyDeep);
  bg.addColorStop(0.5, burgundy);
  bg.addColorStop(1, HALL_SIGN_COLORS.burgundyDark);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(46, 46, W - 92, H - 92);

  drawKbachCorner(ctx, 56, 56, 0, HALL_SIGN_COLORS.goldBright, 0.9);
  drawKbachCorner(ctx, W - 56, 56, Math.PI / 2, HALL_SIGN_COLORS.goldBright, 0.9);
  drawKbachCorner(ctx, W - 56, H - 56, Math.PI, HALL_SIGN_COLORS.goldBright, 0.9);
  drawKbachCorner(ctx, 56, H - 56, -Math.PI / 2, HALL_SIGN_COLORS.goldBright, 0.9);

  // Top badge pill
  ctx.save();
  ctx.font = `700 25px ${SIGN_FONT_BODY}`;
  const pillW = Math.min(W - 220, ctx.measureText(badgeText).width + 64);
  drawRoundedRect(ctx, (W - pillW) / 2, 72, pillW, 48, 24);
  ctx.fillStyle = "rgba(255, 248, 236, 0.14)";
  ctx.fill();
  ctx.strokeStyle = HALL_SIGN_COLORS.goldBright;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = HALL_SIGN_COLORS.ivoryTop;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, W / 2, 97);
  ctx.restore();

  // Inner antique-gold matted portrait window
  const matX = 88;
  const matY = 148;
  const matW = W - 176;
  const matH = 930;

  ctx.fillStyle = HALL_SIGN_COLORS.ivoryTop;
  ctx.fillRect(matX - 10, matY - 10, matW + 20, matH + 20);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(matX - 10, matY - 10, matW + 20, matH + 20);

  ctx.save();
  ctx.beginPath();
  ctx.rect(matX, matY, matW, matH);
  ctx.clip();

  if (photoImg && (photoImg.naturalWidth || photoImg.width)) {
    const natW = photoImg.naturalWidth || photoImg.width;
    const natH = photoImg.naturalHeight || photoImg.height;
    // object-cover crop
    const scale = Math.max(matW / natW, matH / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    ctx.drawImage(photoImg, matX + (matW - drawW) / 2, matY + (matH - drawH) / 2, drawW, drawH);
  } else {
    // Graceful royal monogram fallback while loading or if photo fails
    const fbGrad = ctx.createRadialGradient(W / 2, matY + matH / 2, 40, W / 2, matY + matH / 2, 520);
    fbGrad.addColorStop(0, burgundy);
    fbGrad.addColorStop(1, HALL_SIGN_COLORS.burgundyDark);
    ctx.fillStyle = fbGrad;
    ctx.fillRect(matX, matY, matW, matH);

    // Subtle lotus emblem ring
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, matY + matH * 0.46, 150, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = HALL_SIGN_COLORS.goldBright;
    ctx.font = `400 44px ${SIGN_FONT_HEADING}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const monoLines = wrapKhmerText(ctx, coupleText || "♥", matW - 120, 2);
    monoLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, matY + matH * 0.46 + (idx - (monoLines.length - 1) / 2) * 68);
    });
  }
  ctx.restore();

  // Caption & counter strip at bottom
  if (caption) {
    ctx.save();
    ctx.font = `600 29px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.ivoryTop;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = wrapKhmerText(ctx, caption, W - 180, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 1138 + idx * 38);
    });
    ctx.restore();
  }
  if (counterText) {
    ctx.save();
    ctx.font = `700 24px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.goldBright;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(counterText, W / 2, H - 62);
    ctx.restore();
  }

  texture.needsUpdate = true;
}

function paintWishesSign(res, palette, data = {}) {
  if (!res) return;
  const { ctx, width: W, height: H, texture } = res;
  const burgundy = palette.primary || HALL_SIGN_COLORS.burgundy;
  const gold = palette.secondary || HALL_SIGN_COLORS.gold;
  const {
    english = false,
    badgeText = english ? "Station 4 · Guest Wishes" : "ស្ថានីយទី ៤ · ពាក្យជូនពរ",
    headingText = english ? "Warmest Blessings" : "ពាក្យជូនពរពីភ្ញៀវកិត្តិយស",
    message = "",
    author = "",
    counterText = "",
    emptyText = english
      ? "Leave your heartfelt blessing inside the invitation."
      : "សូមផ្ញើពាក្យជូនពរដល់គូស្វាមីភរិយាថ្មីក្នុងទំព័រធៀប។",
  } = data;

  const y = drawRoyalSignFrame(ctx, W, H, palette, {
    badgeText,
    headingText,
    english,
    compact: true,
  });

  // Inner soft quotation panel
  const panelX = 96;
  const panelY = y + 14;
  const panelW = W - 192;
  const panelH = H - panelY - 126;

  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 24);
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(200, 155, 43, 0.48)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Ornate opening & closing quote glyphs
  ctx.save();
  ctx.font = `700 112px Georgia, serif`;
  ctx.fillStyle = "rgba(122, 30, 43, 0.16)";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("“", panelX + 26, panelY + 8);
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText("”", panelX + panelW - 26, panelY + panelH + 10);
  ctx.restore();

  const bodyText = String(message || "").trim() || emptyText;
  ctx.save();
  ctx.font = `600 40px ${SIGN_FONT_BODY}`;
  ctx.fillStyle = message ? HALL_SIGN_COLORS.ink : HALL_SIGN_COLORS.inkMuted;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = wrapKhmerText(ctx, bodyText, panelW - 140, 5);
  const lineH = 62;
  const blockH = lines.length * lineH;
  const startY = panelY + (panelH - (author ? 68 : 0)) / 2 - blockH / 2 + lineH / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, startY + idx * lineH);
  });

  if (author && message) {
    ctx.font = `700 34px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = burgundy;
    ctx.fillText(`— ${author}`, W / 2, panelY + panelH - 54);
  }
  ctx.restore();

  drawRoyalDivider(ctx, W / 2, H - 96, 200, gold, burgundy);
  if (counterText) {
    ctx.save();
    ctx.font = `700 28px ${SIGN_FONT_BODY}`;
    ctx.fillStyle = HALL_SIGN_COLORS.inkMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(counterText, W / 2, H - 62);
    ctx.restore();
  }

  texture.needsUpdate = true;
}

export function createStageTapestryTexture(primaryHex = HALL_SIGN_COLORS.burgundy, goldHex = HALL_SIGN_COLORS.gold) {
  if (typeof document === "undefined") return null;
  const W = 1280;
  const H = 912;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Deep royal burgundy velvet gradient
  const bg = ctx.createRadialGradient(W / 2, H * 0.44, 60, W / 2, H * 0.5, W * 0.62);
  bg.addColorStop(0, primaryHex);
  bg.addColorStop(0.58, HALL_SIGN_COLORS.burgundyDeep);
  bg.addColorStop(1, HALL_SIGN_COLORS.burgundyDark);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical silk drape sheen
  for (let x = 0; x < W; x += 48) {
    const sheen = ctx.createLinearGradient(x, 0, x + 48, 0);
    sheen.addColorStop(0, "rgba(0,0,0,0.08)");
    sheen.addColorStop(0.5, "rgba(255,215,130,0.045)");
    sheen.addColorStop(1, "rgba(0,0,0,0.08)");
    ctx.fillStyle = sheen;
    ctx.fillRect(x, 0, 48, H);
  }

  // Ornate gold outer rectangular borders
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.globalAlpha = 1;

  // Repeating Kbach diamond border trim along top and bottom
  ctx.fillStyle = goldHex;
  for (let x = 90; x <= W - 90; x += 44) {
    [38, H - 38].forEach((yy) => {
      ctx.beginPath();
      ctx.moveTo(x, yy - 6);
      ctx.lineTo(x + 7, yy);
      ctx.lineTo(x, yy + 6);
      ctx.lineTo(x - 7, yy);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Kbach corner ornaments
  drawKbachCorner(ctx, 64, 64, 0, HALL_SIGN_COLORS.goldBright, 1.35);
  drawKbachCorner(ctx, W - 64, 64, Math.PI / 2, HALL_SIGN_COLORS.goldBright, 1.35);
  drawKbachCorner(ctx, W - 64, H - 64, Math.PI, HALL_SIGN_COLORS.goldBright, 1.35);
  drawKbachCorner(ctx, 64, H - 64, -Math.PI / 2, HALL_SIGN_COLORS.goldBright, 1.35);

  // Subtle Khmer lotus / mandala halo centered behind the glowing HTML couple names
  ctx.save();
  ctx.translate(W / 2, H * 0.48);
  const halo = ctx.createRadialGradient(0, 0, 20, 0, 0, 320);
  halo.addColorStop(0, "rgba(231, 197, 104, 0.24)");
  halo.addColorStop(0.55, "rgba(200, 155, 43, 0.09)");
  halo.addColorStop(1, "rgba(200, 155, 43, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 320, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = HALL_SIGN_COLORS.goldBright;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 260, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 224, 0, Math.PI * 2);
  ctx.stroke();

  // 16 lotus petals around the halo ring
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i / 16) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -224);
    ctx.quadraticCurveTo(22, -250, 0, -290);
    ctx.quadraticCurveTo(-22, -250, 0, -224);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Grand Khmer temple-inspired pointed arch outline
  ctx.save();
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.moveTo(150, H - 68);
  ctx.lineTo(150, 340);
  ctx.quadraticCurveTo(150, 124, W / 2, 74);
  ctx.quadraticCurveTo(W - 150, 124, W - 150, 340);
  ctx.lineTo(W - 150, H - 68);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.56;
  ctx.beginPath();
  ctx.moveTo(176, H - 68);
  ctx.lineTo(176, 348);
  ctx.quadraticCurveTo(176, 150, W / 2, 102);
  ctx.quadraticCurveTo(W - 176, 150, W - 176, 348);
  ctx.lineTo(W - 176, H - 68);
  ctx.stroke();
  ctx.restore();

  // Note: zero baked-in couple text — live glowing names render cleanly over this tapestry.
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createMarbleTexture(bgHex = "#FBF6EC", goldHex = "#D4AF37") {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
  grad.addColorStop(0.5, "rgba(232, 222, 206, 0.3)");
  grad.addColorStop(1, "rgba(255, 252, 245, 0.5)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    const startY = (i / 14) * size;
    ctx.moveTo(0, startY);
    for (let x = 0; x <= size; x += 24) {
      const wave =
        Math.sin(x * 0.018 + i * 1.7) * 18 + Math.cos(x * 0.043 - i * 0.9) * 8;
      ctx.lineTo(x, startY + wave);
    }
    ctx.strokeStyle = i % 3 === 0 ? "rgba(212, 175, 55, 0.14)" : "rgba(154, 140, 124, 0.16)";
    ctx.lineWidth = i % 3 === 0 ? 1.4 : 1.0;
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(180, 165, 145, 0.28)";
  ctx.lineWidth = 2;
  const step = size / 4;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.fillStyle = goldHex;
  ctx.globalAlpha = 0.22;
  for (let gx = step; gx < size; gx += step) {
    for (let gy = step; gy < size; gy += step) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 10);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDrapedWallGeometry(
  width,
  height,
  widthSegs = 48,
  heightSegs = 8,
  foldAmp = 0.18,
  foldFreq = 2.6
) {
  const geo = new THREE.PlaneGeometry(width, height, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const drapeDepth =
      Math.sin(x * foldFreq) * foldAmp + Math.sin(x * foldFreq * 2.1 + 0.7) * (foldAmp * 0.32);
    const sag = 1 - Math.abs(y / (height * 0.5)) * 0.25;
    pos.setZ(i, drapeDepth * sag);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildChandelier(goldMat, crystalMat, bulbMat) {
  const group = new THREE.Group();

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8), goldMat);
  rod.position.y = 0.7;
  group.add(rod);

  const tiers = [
    { radius: 1.15, y: 0.0, bulbs: 8 },
    { radius: 0.75, y: -0.36, bulbs: 6 },
    { radius: 0.36, y: -0.66, bulbs: 4 },
  ];

  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const dropGeo = new THREE.OctahedronGeometry(0.075, 0);

  tiers.forEach((tier) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(tier.radius, 0.038, 8, 28), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = tier.y;
    group.add(ring);

    for (let i = 0; i < tier.bulbs; i++) {
      const angle = (i / tier.bulbs) * Math.PI * 2;
      const bx = Math.cos(angle) * tier.radius;
      const bz = Math.sin(angle) * tier.radius;

      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(bx, tier.y + 0.09, bz);
      group.add(bulb);

      const drop = new THREE.Mesh(dropGeo, crystalMat);
      drop.position.set(bx, tier.y - 0.12, bz);
      drop.scale.set(0.7, 1.45, 0.7);
      group.add(drop);
    }
  });

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), crystalMat);
  finial.position.y = -0.92;
  finial.scale.set(0.8, 1.5, 0.8);
  group.add(finial);

  return group;
}

function buildEaselStand(goldMat, darkWoodMat, backBoardMat, signFaceMat) {
  const group = new THREE.Group();
  const legGeo = new THREE.CylinderGeometry(0.034, 0.042, 2.38, 8);

  const legLeft = new THREE.Mesh(legGeo, darkWoodMat);
  legLeft.position.set(-0.58, 1.12, 0.06);
  legLeft.rotation.z = -0.14;
  legLeft.rotation.x = -0.06;
  group.add(legLeft);

  const legRight = new THREE.Mesh(legGeo, darkWoodMat);
  legRight.position.set(0.58, 1.12, 0.06);
  legRight.rotation.z = 0.14;
  legRight.rotation.x = -0.06;
  group.add(legRight);

  const legBack = new THREE.Mesh(legGeo, darkWoodMat);
  legBack.position.set(0, 1.08, -0.5);
  legBack.rotation.x = 0.34;
  group.add(legBack);

  const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.075, 0.16), goldMat);
  ledge.position.set(0, 1.03, 0.14);
  group.add(ledge);

  // Ornate gold outer frame (1.36 x 1.70 inner ratio matches 1024 x 1280 canvas exactly)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.54, 1.88, 0.08), goldMat);
  frame.position.set(0, 1.94, 0.06);
  frame.rotation.x = -0.06;
  group.add(frame);

  // Solid wooden backing behind sign face
  const backing = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.7, 0.06), backBoardMat);
  backing.position.set(0, 1.94, 0.075);
  backing.rotation.x = -0.06;
  group.add(backing);

  // Dedicated front PlaneGeometry for crisp 1:1 UV CanvasTexture (zero maroon bar, zero side wrap)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.7), signFaceMat);
  face.position.set(0, 1.94, 0.107);
  face.rotation.x = -0.06;
  group.add(face);

  return group;
}

function buildDrapedTable(burgundyMat, goldMat, creamMat, faceMat, isMonitor = false) {
  const group = new THREE.Group();

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 1.02, 22), burgundyMat);
  skirt.position.y = 0.51;
  group.add(skirt);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.035, 8, 24), goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.02;
  group.add(trim);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.06, 24), creamMat);
  top.position.y = 1.04;
  group.add(top);

  if (isMonitor) {
    // Wide 4:3 landscape Wishes Monitor (1.72 x 1.29 matches 1280 x 960 canvas exactly)
    // Tucked cleanly behind the tilted bezel so the stand pole never pokes through the frame
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 12), goldMat);
    standPole.position.set(0, 1.18, -0.11);
    group.add(standPole);

    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.06, 16), goldMat);
    standBase.position.set(0, 1.09, -0.08);
    group.add(standBase);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.44, 0.09), goldMat);
    bezel.position.set(0, 1.92, 0);
    bezel.rotation.x = -0.03;
    group.add(bezel);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.29), faceMat);
    screen.position.set(0, 1.92, 0.048);
    screen.rotation.x = -0.03;
    group.add(screen);
  } else {
    // Enlarged KHQR plaque stand (1.00 x 1.25 matches 1024 x 1280 exactly) + tucked gift box
    const plaqueStand = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.24), goldMat);
    plaqueStand.position.set(-0.14, 1.1, 0.0);
    group.add(plaqueStand);

    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.38, 0.065), goldMat);
    plaqueFrame.position.set(-0.14, 1.74, 0.02);
    plaqueFrame.rotation.x = -0.05;
    group.add(plaqueFrame);

    const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), faceMat);
    plaqueFace.position.set(-0.14, 1.74, 0.056);
    plaqueFace.rotation.x = -0.05;
    group.add(plaqueFace);

    // Compact ceremonial gift box tucked safely behind/beside right edge (never blocks plaque)
    const giftBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.3), burgundyMat);
    giftBox.position.set(0.6, 1.22, -0.26);
    giftBox.rotation.y = -0.24;
    group.add(giftBox);

    const ribbonH = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.32), goldMat);
    ribbonH.position.set(0.6, 1.26, -0.26);
    ribbonH.rotation.y = -0.24;
    group.add(ribbonH);

    const ribbonV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.32, 0.32), goldMat);
    ribbonV.position.set(0.6, 1.22, -0.26);
    ribbonV.rotation.y = -0.24;
    group.add(ribbonV);
  }

  return group;
}

function buildOrchidArrangements(scene, creamMat, goldMat) {
  // Positioned cleanly out of EVERY station camera sightline (especially KHQR plaque at [4.0, -7.8]).
  const pedestals = [
    [-2.95, -0.6],
    [2.95, -0.6],
    [-5.1, -8.2],
    [5.1, -4.4],
    [-4.55, -16.6],
    [4.55, -16.6],
  ];

  const pedGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.9, 14);
  const urnGeo = new THREE.CylinderGeometry(0.26, 0.14, 0.3, 14);

  pedestals.forEach(([x, z]) => {
    const ped = new THREE.Mesh(pedGeo, creamMat);
    ped.position.set(x, 0.45, z);
    scene.add(ped);

    const urn = new THREE.Mesh(urnGeo, goldMat);
    urn.position.set(x, 1.04, z);
    scene.add(urn);
  });

  // Refined delicate ivory orchid blossoms (smooth flattened spheres instead of chunky rocks)
  const flowersPerPedestal = 12;
  const totalBlossoms = pedestals.length * flowersPerPedestal;

  const petalGeo = new THREE.SphereGeometry(0.062, 8, 6);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xfff6f0,
    roughness: 0.44,
    metalness: 0.04,
  });
  const petalInstanced = new THREE.InstancedMesh(petalGeo, petalMat, totalBlossoms);

  const coreGeo = new THREE.SphereGeometry(0.025, 6, 6);
  const coreInstanced = new THREE.InstancedMesh(coreGeo, goldMat, totalBlossoms);

  const dummy = new THREE.Object3D();
  let idx = 0;

  pedestals.forEach(([px, pz], pIndex) => {
    for (let f = 0; f < flowersPerPedestal; f++) {
      const angle = (f / flowersPerPedestal) * Math.PI * 2 + pIndex * 0.45;
      const tier = f % 3;
      const radius = 0.07 + tier * 0.075;
      const height = 1.2 + (2 - tier) * 0.1 + Math.sin(f * 2.1) * 0.025;

      const fx = px + Math.cos(angle) * radius;
      const fz = pz + Math.sin(angle) * radius;

      dummy.position.set(fx, height, fz);
      dummy.rotation.set(0.25 * tier, angle, 0.15);
      dummy.scale.set(1.25, 0.56, 1.0);
      dummy.updateMatrix();
      petalInstanced.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(fx, height + 0.02, fz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      coreInstanced.setMatrixAt(idx, dummy.matrix);

      idx++;
    }
  });

  petalInstanced.instanceMatrix.needsUpdate = true;
  coreInstanced.instanceMatrix.needsUpdate = true;

  scene.add(petalInstanced);
  scene.add(coreInstanced);
}

/**
 * Builds the entire Khmer Grand Hall 3D scene with crisp live canvas textures
 * on all 4 station props + ornate Khmer Kbach velvet stage backdrop.
 */
export function createKhmerGrandHallScene(canvas, palette = {}) {
  const primaryHex = palette.primary || HALL_SIGN_COLORS.burgundy;
  const secondaryHex = palette.secondary || HALL_SIGN_COLORS.gold;
  const bgHex = palette.background || "#FBF6EC";
  const signPalette = { primary: primaryHex, secondary: secondaryHex, background: bgHex };

  const lowEnd = isLowEndDevice();
  const isSmallPhone = typeof window !== "undefined" && window.innerWidth <= 480;
  const maxDpr = isSmallPhone ? 1.5 : 2;

  const renderer = createGrandHallWebGLRenderer(canvas, lowEnd);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = false;

  const maxAnisotropy = renderer.capabilities?.getMaxAnisotropy?.() || 4;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(primaryHex).multiplyScalar(0.35);
  scene.fog = new THREE.FogExp2(new THREE.Color(primaryHex).multiplyScalar(0.3), 0.02);

  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 65);
  camera.position.set(...ENTRANCE_CAMERA.pos);
  camera.lookAt(...ENTRANCE_CAMERA.lookAt);

  // Strictly MAX 3 lights total in the entire scene for mobile GPU performance:
  const hemiLight = new THREE.HemisphereLight(0xfff5e4, 0x4a1620, 1.38);
  scene.add(hemiLight);

  const lightFront = new THREE.PointLight(0xffe1a8, 18, 22, 1.45);
  lightFront.position.set(0, 5.4, -3.5);
  scene.add(lightFront);

  const lightStage = new THREE.PointLight(0xffdca0, 22, 24, 1.35);
  lightStage.position.set(0, 5.4, -14.2);
  scene.add(lightStage);

  const burgundyColor = new THREE.Color(primaryHex);
  const goldColor = new THREE.Color(secondaryHex);
  const creamColor = new THREE.Color(bgHex);

  const wallDrapeMat = new THREE.MeshStandardMaterial({
    color: burgundyColor,
    roughness: 0.78,
    metalness: 0.08,
  });

  const deepBurgundyMat = new THREE.MeshStandardMaterial({
    color: burgundyColor.clone().multiplyScalar(0.75),
    roughness: 0.82,
    metalness: 0.06,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: goldColor,
    roughness: 0.3,
    metalness: 0.82,
    emissive: goldColor.clone().multiplyScalar(0.12),
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xfbf7f0,
    roughness: 0.65,
    metalness: 0.04,
  });

  const creamMat = new THREE.MeshStandardMaterial({
    color: creamColor,
    roughness: 0.45,
    metalness: 0.06,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b1f16,
    roughness: 0.62,
    metalness: 0.14,
  });

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffd98a,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.25,
  });

  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff4cf });

  // Create high-resolution in-world CanvasTextures for all 4 stations
  const programRes = createSignCanvasResource(1024, 1280, maxAnisotropy);
  const khqrRes = createSignCanvasResource(1024, 1280, maxAnisotropy);
  const galleryRes = createSignCanvasResource(1024, 1280, maxAnisotropy);
  const wishesRes = createSignCanvasResource(1280, 960, maxAnisotropy);

  if (programRes) paintProgramSign(programRes, signPalette, {});
  if (khqrRes) paintKhqrBase(khqrRes, signPalette, { hasGift: false });
  if (galleryRes) paintGallerySign(galleryRes, signPalette, {});
  if (wishesRes) paintWishesSign(wishesRes, signPalette, {});

  // Un-tonemapped basic materials give 1:1 sRGB legibility for Khmer text & scannable KHQR
  const programFaceMat = new THREE.MeshBasicMaterial({
    map: programRes?.texture || null,
    color: 0xffffff,
    toneMapped: false,
  });
  const khqrFaceMat = new THREE.MeshBasicMaterial({
    map: khqrRes?.texture || null,
    color: 0xffffff,
    toneMapped: false,
  });
  const galleryFaceMat = new THREE.MeshBasicMaterial({
    map: galleryRes?.texture || null,
    color: 0xffffff,
    toneMapped: false,
  });
  const wishesFaceMat = new THREE.MeshBasicMaterial({
    map: wishesRes?.texture || null,
    color: 0xffffff,
    toneMapped: false,
  });

  // Hall dimensions: width 12m (x: -6..6), height 7m (y: 0..7), length 30m (z: 10..-20)
  const hallW = 12;
  const hallH = 7;
  const hallL = 30;
  const hallCenterZ = -5;

  // 1. White marble floor
  const marbleTex = createMarbleTexture(bgHex, secondaryHex);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: marbleTex,
    roughness: 0.28,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallL), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, hallCenterZ);
  scene.add(floor);

  // 2. Red carpet runner with metallic gold border stripes
  const carpetLen = 25;
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.6, carpetLen), wallDrapeMat);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.015, -3.2);
  scene.add(carpet);

  const stripeGeo = new THREE.PlaneGeometry(0.11, carpetLen);
  const stripeLeft = new THREE.Mesh(stripeGeo, goldMat);
  stripeLeft.rotation.x = -Math.PI / 2;
  stripeLeft.position.set(-1.14, 0.02, -3.2);
  scene.add(stripeLeft);

  const stripeRight = new THREE.Mesh(stripeGeo, goldMat);
  stripeRight.rotation.x = -Math.PI / 2;
  stripeRight.position.set(1.14, 0.02, -3.2);
  scene.add(stripeRight);

  // 3. Burgundy draped walls
  const sideWallGeo = createDrapedWallGeometry(hallL, hallH, lowEnd ? 32 : 52, 6, 0.2, 2.4);

  const leftWall = new THREE.Mesh(sideWallGeo, wallDrapeMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-hallW / 2, hallH / 2, hallCenterZ);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, wallDrapeMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(hallW / 2, hallH / 2, hallCenterZ);
  scene.add(rightWall);

  const backWallGeo = createDrapedWallGeometry(hallW, hallH, 28, 6, 0.16, 2.6);
  const backWall = new THREE.Mesh(backWallGeo, deepBurgundyMat);
  backWall.position.set(0, hallH / 2, -20);
  scene.add(backWall);

  // 4. Gold trim strips & pilasters
  const trimYLevels = [0.18, 1.35, 6.62];
  const longTrimGeo = new THREE.BoxGeometry(0.14, 0.14, hallL);
  trimYLevels.forEach((y) => {
    const lTrim = new THREE.Mesh(longTrimGeo, goldMat);
    lTrim.position.set(-hallW / 2 + 0.14, y, hallCenterZ);
    scene.add(lTrim);

    const rTrim = new THREE.Mesh(longTrimGeo, goldMat);
    rTrim.position.set(hallW / 2 - 0.14, y, hallCenterZ);
    scene.add(rTrim);
  });

  const pilasterGeo = new THREE.BoxGeometry(0.24, hallH - 0.2, 0.28);
  for (let z = 6; z >= -18; z -= 6) {
    const lPil = new THREE.Mesh(pilasterGeo, goldMat);
    lPil.position.set(-hallW / 2 + 0.18, hallH / 2, z);
    scene.add(lPil);

    const rPil = new THREE.Mesh(pilasterGeo, goldMat);
    rPil.position.set(hallW / 2 - 0.18, hallH / 2, z);
    scene.add(rPil);
  }

  // 5. White coffered ceiling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallL), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, hallH, hallCenterZ);
  scene.add(ceiling);

  const crossBeamGeo = new THREE.BoxGeometry(hallW, 0.26, 0.36);
  for (let z = 8; z >= -18; z -= 4.2) {
    const beam = new THREE.Mesh(crossBeamGeo, ceilingMat);
    beam.position.set(0, hallH - 0.13, z);
    scene.add(beam);

    const beamGold = new THREE.Mesh(new THREE.BoxGeometry(hallW - 0.4, 0.05, 0.4), goldMat);
    beamGold.position.set(0, hallH - 0.26, z);
    scene.add(beamGold);
  }

  const longBeamGeo = new THREE.BoxGeometry(0.32, 0.26, hallL);
  [-3.2, 3.2].forEach((bx) => {
    const lBeam = new THREE.Mesh(longBeamGeo, ceilingMat);
    lBeam.position.set(bx, hallH - 0.13, hallCenterZ);
    scene.add(lBeam);
  });

  // 6. Chandeliers
  const chandeliers = [];
  [-1.5, -8.5, -15.2].forEach((cz) => {
    const ch = buildChandelier(goldMat, crystalMat, bulbMat);
    ch.position.set(0, hallH - 1.35, cz);
    scene.add(ch);
    chandeliers.push(ch);
  });

  // 7. Raised stage & ornate burgundy velvet + gold Kbach arch tapestry backdrop
  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, 4.6), creamMat);
  stageBase.position.set(0, 0.17, -17.6);
  scene.add(stageBase);

  const stageBaseGold = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.07, 4.7), goldMat);
  stageBaseGold.position.set(0, 0.34, -17.6);
  scene.add(stageBaseGold);

  const stageUpper = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.32, 3.8), wallDrapeMat);
  stageUpper.position.set(0, 0.5, -18.0);
  scene.add(stageUpper);

  const stageUpperGold = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.06, 3.9), goldMat);
  stageUpperGold.position.set(0, 0.66, -18.0);
  scene.add(stageUpperGold);

  const tapestryTex = createStageTapestryTexture(primaryHex, secondaryHex);
  const tapestryMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tapestryTex,
    emissive: 0xffffff,
    emissiveMap: tapestryTex,
    emissiveIntensity: 0.32,
    roughness: 0.72,
    metalness: 0.08,
  });

  const backdropPanel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.7, 0.22), deepBurgundyMat);
  backdropPanel.position.set(0, 3.0, -19.4);
  scene.add(backdropPanel);

  const tapestryPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.7), tapestryMat);
  tapestryPlane.position.set(0, 3.0, -19.28);
  scene.add(tapestryPlane);

  const backdropBorder = new THREE.Mesh(new THREE.BoxGeometry(6.92, 5.0, 0.14), goldMat);
  backdropBorder.position.set(0, 3.0, -19.48);
  scene.add(backdropBorder);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.16), goldMat);
  crest.position.set(0, 5.65, -19.25);
  crest.rotation.z = Math.PI / 4;
  scene.add(crest);

  const crestInner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.2), deepBurgundyMat);
  crestInner.position.set(0, 5.65, -19.22);
  crestInner.rotation.z = Math.PI / 4;
  scene.add(crestInner);

  const colGeo = new THREE.CylinderGeometry(0.22, 0.26, 5.4, 14);
  [-3.85, 3.85].forEach((cx) => {
    const col = new THREE.Mesh(colGeo, creamMat);
    col.position.set(cx, 3.3, -18.9);
    scene.add(col);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.62), goldMat);
    cap.position.set(cx, 6.0, -18.9);
    scene.add(cap);
  });

  // 8. Refined orchid pedestals positioned clear of ALL 4 station sightlines
  buildOrchidArrangements(scene, creamMat, goldMat);

  // 9. Four live-textured interactive tour stations:
  const programEasel = buildEaselStand(goldMat, darkWoodMat, creamMat, programFaceMat);
  programEasel.position.set(-4.15, 0, -5.2);
  programEasel.rotation.y = 0.68;
  scene.add(programEasel);

  const giftTable = buildDrapedTable(wallDrapeMat, goldMat, creamMat, khqrFaceMat, false);
  giftTable.position.set(4.0, 0, -7.8);
  giftTable.rotation.y = -0.68;
  scene.add(giftTable);

  const galleryEasel = buildEaselStand(goldMat, darkWoodMat, deepBurgundyMat, galleryFaceMat);
  galleryEasel.position.set(-4.35, 0, -11.8);
  galleryEasel.rotation.y = 0.54;
  scene.add(galleryEasel);

  const wishesTable = buildDrapedTable(wallDrapeMat, goldMat, creamMat, wishesFaceMat, true);
  wishesTable.position.set(4.0, 0, -13.6);
  wishesTable.rotation.y = -0.64;
  scene.add(wishesTable);

  // Async image load guards prevent stale responses from overwriting newer slides
  let disposed = false;
  let khqrLoadToken = 0;
  let galleryLoadToken = 0;

  const updateProgramSign = (data = {}) => {
    if (disposed || !programRes) return;
    paintProgramSign(programRes, signPalette, data);
  };

  const updateKhqrSign = (data = {}) => {
    if (disposed || !khqrRes) return;
    const token = ++khqrLoadToken;
    const imgSrc = data.qrImageUrl || data.qrDataUrl || "";
    if (!data.hasGift || !imgSrc || typeof Image === "undefined") {
      paintKhqrBase(khqrRes, signPalette, data, null);
      return;
    }
    paintKhqrBase(khqrRes, signPalette, data, null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed || token !== khqrLoadToken) return;
      paintKhqrBase(khqrRes, signPalette, data, img);
    };
    img.onerror = () => {
      if (disposed || token !== khqrLoadToken) return;
      paintKhqrBase(khqrRes, signPalette, data, null);
    };
    img.src = imgSrc;
  };

  const updateGallerySign = (data = {}) => {
    if (disposed || !galleryRes) return;
    const token = ++galleryLoadToken;
    const imgSrc = data.src || "";
    if (!imgSrc || typeof Image === "undefined") {
      paintGallerySign(galleryRes, signPalette, data, null);
      return;
    }
    paintGallerySign(galleryRes, signPalette, data, null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed || token !== galleryLoadToken) return;
      paintGallerySign(galleryRes, signPalette, data, img);
    };
    img.onerror = () => {
      if (disposed || token !== galleryLoadToken) return;
      paintGallerySign(galleryRes, signPalette, data, null);
    };
    img.src = imgSrc;
  };

  const updateWishesSign = (data = {}) => {
    if (disposed || !wishesRes) return;
    paintWishesSign(wishesRes, signPalette, data);
  };

  const dispose = () => {
    disposed = true;
    khqrLoadToken++;
    galleryLoadToken++;
    scene.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          if (m.emissiveMap) m.emissiveMap.dispose();
          m.dispose();
        });
      }
    });
    programRes?.dispose();
    khqrRes?.dispose();
    galleryRes?.dispose();
    wishesRes?.dispose();
    marbleTex?.dispose();
    tapestryTex?.dispose();
    renderer.dispose();
  };

  return {
    scene,
    camera,
    renderer,
    chandeliers,
    lowEnd,
    lightCount: 3,
    updateProgramSign,
    updateKhqrSign,
    updateGallerySign,
    updateWishesSign,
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
 * Computes interpolated camera position, lookAt target, and active station index
 * for a given elapsed tour time in seconds (0..25s).
 */
export function evaluateTourPose(elapsedSec) {
  const t = Math.max(0, Math.min(TOUR_TOTAL_SECONDS, elapsedSec));

  if (t < 1.4) {
    return {
      phase: "curtain",
      stationIndex: -1,
      stationArrived: false,
      pos: [...ENTRANCE_CAMERA.pos],
      lookAt: [...ENTRANCE_CAMERA.lookAt],
    };
  }

  if (t < 6.0) {
    const p = easeInOutCubic((t - 1.4) / (6.0 - 1.4));
    return {
      phase: "glide",
      stationIndex: -1,
      stationArrived: false,
      pos: [
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.pos[0], CARPET_MID_CAMERA.pos[0], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.pos[1], CARPET_MID_CAMERA.pos[1], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.pos[2], CARPET_MID_CAMERA.pos[2], p),
      ],
      lookAt: [
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.lookAt[0], CARPET_MID_CAMERA.lookAt[0], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.lookAt[1], CARPET_MID_CAMERA.lookAt[1], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.lookAt[2], CARPET_MID_CAMERA.lookAt[2], p),
      ],
    };
  }

  for (let i = 0; i < TOUR_STOPS.length; i++) {
    const stop = TOUR_STOPS[i];
    const isLast = i === TOUR_STOPS.length - 1;
    if (t <= stop.endSec || isLast) {
      const prevPos = i === 0 ? CARPET_MID_CAMERA.pos : TOUR_STOPS[i - 1].cameraPos;
      const prevLook = i === 0 ? CARPET_MID_CAMERA.lookAt : TOUR_STOPS[i - 1].lookAt;
      const moveDuration = Math.min(1.35, (stop.endSec - stop.startSec) * 0.42);
      const localElapsed = Math.max(0, t - stop.startSec);
      const moveP = easeInOutCubic(localElapsed / moveDuration);

      const settleBreath =
        localElapsed > moveDuration ? Math.sin((localElapsed - moveDuration) * 1.4) * 0.04 : 0;

      return {
        phase: "tour",
        stationIndex: i,
        stationArrived: moveP >= 0.72,
        pos: [
          THREE.MathUtils.lerp(prevPos[0], stop.cameraPos[0], moveP) + settleBreath,
          THREE.MathUtils.lerp(prevPos[1], stop.cameraPos[1], moveP),
          THREE.MathUtils.lerp(prevPos[2], stop.cameraPos[2], moveP),
        ],
        lookAt: [
          THREE.MathUtils.lerp(prevLook[0], stop.lookAt[0], moveP),
          THREE.MathUtils.lerp(prevLook[1], stop.lookAt[1], moveP),
          THREE.MathUtils.lerp(prevLook[2], stop.lookAt[2], moveP),
        ],
      };
    }
  }

  const last = TOUR_STOPS[TOUR_STOPS.length - 1];
  return {
    phase: "tour",
    stationIndex: TOUR_STOPS.length - 1,
    stationArrived: true,
    pos: [...last.cameraPos],
    lookAt: [...last.lookAt],
  };
}
