export const CANONICAL_TEMPLATE_PREVIEWS = {
  "khmer-floral-gold": {
    canonicalSlug: "khmer-floral-gold",
    renderer: "KhmerFloralGoldLayout",
    readySelector: '.kfg-invitation[data-template-renderer="khmer-floral-gold"]',
  },
  "royal-garden-cinematic": {
    canonicalSlug: "royal-garden-cinematic",
    renderer: "RoyalGardenCinematicLayout",
    readySelector: ".rgc-invitation, [data-template-renderer='royal-garden-cinematic']",
  },
  "silk-heritage": {
    canonicalSlug: "silk-heritage",
    renderer: "SilkHeritageLayout",
    readySelector: ".sh-invitation, [data-template-renderer='silk-heritage']",
  },
  "khmer-celestial": {
    canonicalSlug: "khmer-celestial",
    renderer: "KhmerCelestialLayout",
    readySelector: ".kc-invitation, [data-template-renderer='khmer-celestial']",
  },
  "emerald-canva-luxe-wedding": {
    canonicalSlug: "emerald-canva-luxe-wedding",
    renderer: "EmeraldLuxeLayout",
    readySelector: "[data-template-renderer='emerald-canva-luxe-wedding']",
  },
  "the-digital-yes-wedding": {
    canonicalSlug: "the-digital-yes-wedding",
    renderer: "DigitalYesLayout",
    readySelector: ".dy-invitation, .digital-yes-wrapper, [data-template-renderer='the-digital-yes-wedding']",
  },
  "withjoy-modern-portal": {
    canonicalSlug: "withjoy-modern-portal",
    renderer: "WithJoyPortalLayout",
    readySelector: ".wj-invitation, .withjoy-portal, [data-template-renderer='withjoy-modern-portal']",
  },
  "bliss-editorial-wedding": {
    canonicalSlug: "bliss-editorial-wedding",
    renderer: "BlissEditorialLayout",
    readySelector: ".bliss-editorial, .bliss-invitation, [data-template-renderer='bliss-editorial-wedding']",
  },
  "royal-khmer-wedding": {
    canonicalSlug: "royal-khmer-wedding",
    renderer: "KhmerCelestialLayout",
    readySelector: ".kc-invitation, [data-template-renderer='royal-khmer-wedding']",
  },
  "cover-khmer-golden-wedding": {
    canonicalSlug: "cover-khmer-golden-wedding",
    renderer: "CanvaKhmerWeddingTemplate",
    readySelector: "[data-template-renderer='cover-khmer-golden-wedding']",
  },
  "khmer-golden-canva-inspired-wedding": {
    canonicalSlug: "khmer-golden-canva-inspired-wedding",
    renderer: "CanvaKhmerWeddingTemplate",
    readySelector: "[data-template-renderer='khmer-golden-canva-inspired-wedding']",
  },
  "event-essential": {
    canonicalSlug: "event-essential",
    renderer: "TemplateExperience",
    readySelector: "[data-template-renderer='event-essential']",
  },
  "angkor-sunrise-3d": {
    canonicalSlug: "angkor-sunrise-3d",
    renderer: "AngkorSunrise3DLayout",
    readySelector: "[data-template-renderer='angkor-sunrise-3d']",
  },
  "khmer-grand-hall-3d": {
    canonicalSlug: "khmer-grand-hall-3d",
    renderer: "KhmerGrandHall3DLayout",
    readySelector: "[data-template-renderer='khmer-grand-hall-3d']",
  },
};

const ALIAS_TO_CANONICAL = {
  // Silk Heritage
  "silk-heritage": "silk-heritage",
  SILK_HERITAGE: "silk-heritage",
  classic: "silk-heritage",
  luxury: "silk-heritage",
  "modern-khmer": "silk-heritage",
  "vintage-gold": "silk-heritage",
  // Khmer Floral Gold
  "khmer-floral-gold": "khmer-floral-gold",
  KHMER_FLORAL_GOLD: "khmer-floral-gold",
  // Royal Garden Cinematic
  "royal-garden-cinematic": "royal-garden-cinematic",
  ROYAL_GARDEN_CINEMATIC: "royal-garden-cinematic",
  // Khmer Celestial
  "khmer-celestial": "khmer-celestial",
  KHMER_CELESTIAL: "khmer-celestial",
  "10": "khmer-celestial",
  RUBY_RED: "royal-khmer-wedding",
  ROYAL_KHMER: "royal-khmer-wedding",
  // Royal Khmer
  "royal-khmer-wedding": "royal-khmer-wedding",
  "royal-khmer": "royal-khmer-wedding",
  royal: "royal-khmer-wedding",
  "1": "royal-khmer-wedding",
  // Emerald Luxe
  "emerald-canva-luxe-wedding": "emerald-canva-luxe-wedding",
  "emerald-luxe": "emerald-canva-luxe-wedding",
  "emerald-royal-luxe": "emerald-canva-luxe-wedding",
  emerald_royal_luxe: "emerald-canva-luxe-wedding",
  "emerald royal luxe": "emerald-canva-luxe-wedding",
  "emerald-luxe-wedding": "emerald-canva-luxe-wedding",
  EMERALD_GREEN: "emerald-canva-luxe-wedding",
  "2": "emerald-canva-luxe-wedding",
  "9": "emerald-canva-luxe-wedding",
  // The Digital Yes
  "the-digital-yes-wedding": "the-digital-yes-wedding",
  "the-digital-yes": "the-digital-yes-wedding",
  "digital-yes": "the-digital-yes-wedding",
  GOLD_LUXURY: "the-digital-yes-wedding",
  "7": "the-digital-yes-wedding",
  // WithJoy
  "withjoy-modern-portal": "withjoy-modern-portal",
  "3": "withjoy-modern-portal",
  // Bliss Editorial
  "bliss-editorial-wedding": "bliss-editorial-wedding",
  "4": "bliss-editorial-wedding",
  // Cover Khmer Golden
  "cover-khmer-golden-wedding": "cover-khmer-golden-wedding",
  CHAMPAGNE: "cover-khmer-golden-wedding",
  "khmer-golden-canva-inspired-wedding": "khmer-golden-canva-inspired-wedding",
  KHMER_GOLDEN: "khmer-golden-canva-inspired-wedding",
  "5": "khmer-golden-canva-inspired-wedding",
  // Event Essential
  "event-essential": "event-essential",
  "koupreng-demo-wedding": "event-essential",
  "8": "event-essential",
  // Angkor Sunrise 3D
  "angkor-sunrise-3d": "angkor-sunrise-3d",
  ANGKOR_SUNRISE_3D: "angkor-sunrise-3d",
  // Khmer Grand Hall 3D
  "khmer-grand-hall-3d": "khmer-grand-hall-3d",
  KHMER_GRAND_HALL_3D: "khmer-grand-hall-3d",
};

export function resolveCanonicalPreviewKey(templateOrKey) {
  const key = typeof templateOrKey === "object"
    ? templateOrKey?.code || templateOrKey?.slug || templateOrKey?.identity
      || templateOrKey?.templateCode || templateOrKey?.id
    : templateOrKey;
  const trimmed = String(key ?? "").trim();
  if (Object.hasOwn(ALIAS_TO_CANONICAL, trimmed)) return ALIAS_TO_CANONICAL[trimmed];
  const lower = trimmed.toLowerCase();
  return Object.hasOwn(ALIAS_TO_CANONICAL, lower) ? ALIAS_TO_CANONICAL[lower] : null;
}

export function resolveFirstPagePreview(template, lang = "km", compact = false) {
  const locale = lang === "en" ? "en" : "km";
  const canonical = resolveCanonicalPreviewKey(template);
  const routeIdentity = typeof template !== "object"
    ? template
    : (template?.code || template?.slug || template?.identity || template?.templateCode || template?.id);
  // Legacy numeric IDs can be reallocated. A known showcase alias opens its
  // stable public demo, which also supplies the fallback poster.
  const demoId = canonical || routeIdentity;
  const embedUrl = demoId
    ? `/templates/${encodeURIComponent(demoId)}?embed=demo&lang=${locale}`
    : null;
  const demoUrl = demoId ? `/templates/${encodeURIComponent(demoId)}` : "/templates";

  if (canonical) {
    const meta = CANONICAL_TEMPLATE_PREVIEWS[canonical];
    const src390 = `/images/marketing/previews/${canonical}-${locale}-390.webp`;
    const src780 = `/images/marketing/previews/${canonical}-${locale}-780.webp`;
    return {
      canonical,
      renderer: meta.renderer,
      readySelector: meta.readySelector,
      isRealRendererPreview: true,
      embedUrl,
      demoUrl,
      poster: {
        src: src390,
        srcSet: `${src390} 390w, ${src780} 780w`,
        sizes: compact ? "(max-width: 600px) 78vw, 280px" : "(max-width: 600px) 88vw, 340px",
      },
    };
  }

  return {
    canonical: null,
    renderer: null,
    readySelector: "[data-template-renderer]",
    isRealRendererPreview: false,
    embedUrl,
    demoUrl,
    poster: null,
  };
}
