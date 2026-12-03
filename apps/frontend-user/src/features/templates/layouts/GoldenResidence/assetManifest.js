import { safeImageUrl } from "../../shared/invitationFeatures";
import { safeIntroMedia } from "../../shared/cinematicIntro";

const BASE = "/templates/golden-residence";

export const GOLDEN_RESIDENCE_LAYER_ORDER = [
  "environment-background",
  "house-image",
  "interior-lighting",
  "door-frame",
  "door-left",
  "door-right",
  "flowers-leaves",
  "lanterns",
  "golden-key",
  "light-particles",
  "dynamic-typography",
  "opening-action",
];

export const GOLDEN_RESIDENCE_ASSET_MANIFEST = {
  background: {
    key: "background",
    src: `${BASE}/background.webp`,
    width: 810,
    height: 1440,
    alpha: false,
    layer: 1,
    role: "Opening environment backdrop",
  },
  house: {
    key: "house",
    src: `${BASE}/house.png`,
    width: 1400,
    height: 961,
    alpha: true,
    layer: 2,
    role: "Opening portal & Hero residence visual",
  },
  doorFrame: {
    key: "doorFrame",
    src: `${BASE}/door-frame.png`,
    width: 899,
    height: 1011,
    alpha: true,
    layer: 4,
    role: "Khmer marble door archway",
  },
  doorLeft: {
    key: "doorLeft",
    src: `${BASE}/door-left.png`,
    width: 552,
    height: 1100,
    alpha: true,
    layer: 5,
    role: "Left 3D swinging mahogany door leaf",
  },
  doorRight: {
    key: "doorRight",
    src: `${BASE}/door-right.png`,
    width: 565,
    height: 1100,
    alpha: true,
    layer: 6,
    role: "Right 3D swinging mahogany door leaf",
  },
  flowers: {
    key: "flowers",
    src: `${BASE}/flowers.png`,
    width: 1000,
    height: 652,
    alpha: true,
    layer: 7,
    role: "Champa frangipani & foliage botanical layer",
  },
  lantern: {
    key: "lantern",
    src: `${BASE}/lantern.png`,
    width: 285,
    height: 900,
    alpha: true,
    layer: 8,
    role: "Golden architectural lantern",
  },
  goldenKey: {
    key: "goldenKey",
    src: `${BASE}/golden-key.png`,
    width: 639,
    height: 700,
    alpha: true,
    layer: 9,
    role: "Golden key with ivory silk ribbon",
  },
  goldenEffects: {
    key: "goldenEffects",
    src: `${BASE}/golden-effects.webp`,
    width: 800,
    height: 1200,
    alpha: false,
    layer: 10,
    role: "Golden light trail & particle overlay",
  },
  invitationFrame: {
    key: "invitationFrame",
    src: `${BASE}/invitation-frame.png`,
    width: 605,
    height: 1100,
    alpha: true,
    role: "Ornate emerald & gold invitation crest frame",
  },
  khmerOrnament: {
    key: "khmerOrnament",
    src: `${BASE}/khmer-ornament.svg`,
    width: 640,
    height: 72,
    alpha: true,
    role: "Section divider ornament",
  },
  paperTexture: {
    key: "paperTexture",
    src: `${BASE}/paper-texture.webp`,
    width: 1024,
    height: 1024,
    alpha: false,
    role: "Ivory handmade paper surface texture",
  },
  houseNight: {
    key: "houseNight",
    src: `${BASE}/house-night.webp`,
    width: 1376,
    height: 768,
    alpha: false,
    role: "Closing twilight illuminated residence",
  },
  coverPreview: {
    key: "coverPreview",
    src: `${BASE}/cover-preview.webp`,
    width: 640,
    height: 800,
    alpha: false,
    role: "Template catalog preview thumbnail",
  },
  hostFamily: {
    key: "hostFamily",
    src: `${BASE}/host-family.webp`,
    width: 1200,
    height: 896,
    alpha: false,
    role: "Demo Meet the Hosts portrait",
  },
  galleryFacade: {
    key: "galleryFacade",
    src: `${BASE}/gallery-facade.webp`,
    width: 1200,
    height: 800,
    alpha: false,
    role: "Demo gallery residence facade",
  },
  galleryLiving: {
    key: "galleryLiving",
    src: `${BASE}/gallery-living.webp`,
    width: 900,
    height: 928,
    alpha: false,
    role: "Demo gallery living salon",
  },
  galleryDining: {
    key: "galleryDining",
    src: `${BASE}/gallery-dining.webp`,
    width: 900,
    height: 938,
    alpha: false,
    role: "Demo gallery dining hall",
  },
  galleryGarden: {
    key: "galleryGarden",
    src: `${BASE}/gallery-garden.webp`,
    width: 960,
    height: 1024,
    alpha: false,
    role: "Demo gallery courtyard terrace",
  },
  unlockSound: {
    key: "unlockSound",
    src: `${BASE}/unlock.mp3`,
    type: "audio",
    durationMs: 850,
    role: "Golden key unlock sound effect",
  },
  doorOpenSound: {
    key: "doorOpenSound",
    src: `${BASE}/door-open.mp3`,
    type: "audio",
    durationMs: 1750,
    role: "Double door opening sound effect",
  },
  backgroundMusic: {
    key: "backgroundMusic",
    src: `${BASE}/background-music.mp3`,
    type: "audio",
    durationMs: 24000,
    role: "Ambient Cambodian housewarming music loop",
  },
};

export function resolveGoldenAsset(key, override) {
  const entry = GOLDEN_RESIDENCE_ASSET_MANIFEST[key];
  const fallback = entry?.src || "";
  if (!override) return fallback;
  const candidate = typeof override === "string" ? override : override?.url || override?.src || "";
  if (!candidate) return fallback;
  const safe = entry?.type === "audio" ? safeIntroMedia(candidate) : safeImageUrl(candidate);
  return safe || fallback;
}

export function validateGoldenResidenceManifest() {
  const entries = Object.values(GOLDEN_RESIDENCE_ASSET_MANIFEST);
  const issues = [];
  for (const asset of entries) {
    if (!asset.src || !asset.src.startsWith("/")) {
      issues.push(`Invalid asset path for ${asset.key}`);
    }
    if (asset.type !== "audio" && (!asset.width || !asset.height)) {
      issues.push(`Missing dimensions for ${asset.key}`);
    }
  }
  return {
    valid: issues.length === 0,
    issues,
    layers: GOLDEN_RESIDENCE_LAYER_ORDER,
    assetCount: entries.length,
  };
}
