import { createElement, lazy } from "react";
import { readCreativeDocument } from "../creative/creativeDocument";

const LazyDefaultTemplateLayout = lazy(() => import("../layouts/DefaultTemplate/DefaultTemplateLayout"));
// Keep the registry's callable fallback contract while deferring its optional sections.
function DefaultTemplateLayout(props) {
  return createElement(LazyDefaultTemplateLayout, props);
}

const DigitalYesLayout = lazy(() => import("../layouts/DigitalYes/DigitalYesLayout"));
const EmeraldLuxeLayout = lazy(() => import("../layouts/EmeraldLuxe/EmeraldLuxeLayout"));
const WithJoyPortalLayout = lazy(() => import("../layouts/WithJoyPortalLayout"));
const BlissEditorialLayout = lazy(() => import("../layouts/BlissEditorialLayout"));
const CanvaKhmerWeddingTemplate = lazy(() => import("../experience/components/canva-khmer/CanvaKhmerWeddingTemplate"));
const KhmerCelestialLayout = lazy(() => import("../layouts/KhmerCelestial/KhmerCelestialLayout"));
const TemplateBoilerplateLayout = lazy(() => import("../layouts/TemplateBoilerplate/TemplateBoilerplateLayout"));
const SilkHeritageLayout = lazy(() => import("../layouts/SilkHeritage/SilkHeritageLayout"));
const RoyalGardenCinematicLayout = lazy(() => import("../layouts/RoyalGardenCinematic/RoyalGardenCinematicLayout"));
const KhmerFloralGoldLayout = lazy(() => import('../layouts/KhmerFloralGold/KhmerFloralGoldLayout'));
const GoldenResidenceLayout = lazy(() => import("../layouts/GoldenResidence/GoldenResidenceLayout"));
const EngagementEleganceLayout = lazy(() => import('../layouts/EngagementElegance/EngagementEleganceLayout'));
const KhmerGrandHall3DLayout = lazy(() => import("../layouts/KhmerGrandHall3D/KhmerGrandHall3DLayout"));
const AngkorSunrise3DLayout = lazy(() => import("../layouts/AngkorSunrise3D/AngkorSunrise3DLayout"));

/**
 * 1 Template = 1 Dedicated UI Component Registry
 * Maps template slugs, IDs, and codes to their bespoke UI layout components.
 */
export const templateRegistry = {
  "angkor-sunrise-3d": AngkorSunrise3DLayout,
  "ANGKOR_SUNRISE_3D": AngkorSunrise3DLayout,
  "khmer-grand-hall-3d": KhmerGrandHall3DLayout,
  "KHMER_GRAND_HALL_3D": KhmerGrandHall3DLayout,
  'engagement-elegance': EngagementEleganceLayout,
  ENGAGEMENT_ELEGANCE: EngagementEleganceLayout,
  'khmer-floral-gold': KhmerFloralGoldLayout,
  KHMER_FLORAL_GOLD: KhmerFloralGoldLayout,
  "housewarming-golden-residence": GoldenResidenceLayout,
  "HOUSEWARMING_GOLDEN_RESIDENCE": GoldenResidenceLayout,
  "GOLDEN_RESIDENCE": GoldenResidenceLayout,
  "golden-residence": GoldenResidenceLayout,
  'royal-garden-cinematic': RoyalGardenCinematicLayout,
  'ROYAL_GARDEN_CINEMATIC': RoyalGardenCinematicLayout,
  "silk-heritage": SilkHeritageLayout,
  "SILK_HERITAGE": SilkHeritageLayout,
  // Developer Starter Boilerplate
  "template-boilerplate": TemplateBoilerplateLayout,
  "custom-starter": TemplateBoilerplateLayout,

  // Flagship Khmer Celestial (cinematic Cambodian editorial invitation)
  "khmer-celestial": KhmerCelestialLayout,
  "KHMER_CELESTIAL": KhmerCelestialLayout,
  "10": KhmerCelestialLayout,

  // 1. The Digital Yes (Luxury Cinematic Digital Invitation - 3D Wax Seal Envelope + Falling Petals)
  "the-digital-yes-wedding": DigitalYesLayout,
  "7": DigitalYesLayout,
  "digital-yes": DigitalYesLayout,

  // 2. Royal Khmer & Ruby Red (Migrated to flagship Khmer Celestial layout)
  "royal-khmer-wedding": KhmerCelestialLayout,
  "1": KhmerCelestialLayout,
  "royal-khmer": KhmerCelestialLayout,

  // 3. Emerald Luxe (Luxury Modern Evening Wedding - Velvet Curtain + 3D Card Flip)
  "emerald-canva-luxe-wedding": EmeraldLuxeLayout,
  "emerald_royal_luxe": EmeraldLuxeLayout,
  "emerald-royal-luxe": EmeraldLuxeLayout,
  "emerald royal luxe": EmeraldLuxeLayout,
  "emerald-luxe-wedding": EmeraldLuxeLayout,
  "9": EmeraldLuxeLayout,
  "2": EmeraldLuxeLayout,
  "emerald-luxe": EmeraldLuxeLayout,

  // 4. WithJoy Modern App Portal (Sticky Glassmorphism Nav + Love Story Timeline + Lightbox Gallery)
  "withjoy-modern-portal": WithJoyPortalLayout,
  "3": WithJoyPortalLayout,

  // 5. Bliss & Bone High-Fashion Editorial (Vogue Magazine Spread + Asymmetrical Gallery + Slide-out RSVP Drawer)
  "bliss-editorial-wedding": BlissEditorialLayout,
  "4": BlissEditorialLayout,

  // 6. Canva Golden Khmer Luxury (Traditional Kbach Frames + Golden Card)
  "khmer-golden-canva-inspired-wedding": CanvaKhmerWeddingTemplate,
  "cover-khmer-golden-wedding": CanvaKhmerWeddingTemplate,
  "5": CanvaKhmerWeddingTemplate,

  // ── Admin Studio presetId-based mappings ──
  // These match the THEME_PRESETS.id values used in AdminTemplateEditPage.jsx
  "EMERALD_GREEN": EmeraldLuxeLayout,
  "RUBY_RED": KhmerCelestialLayout,
  "ROYAL_KHMER": KhmerCelestialLayout,
  "GOLD_LUXURY": DigitalYesLayout,
  "CHAMPAGNE": CanvaKhmerWeddingTemplate,
  "KHMER_GOLDEN": CanvaKhmerWeddingTemplate,
};

// Alias for backward compatibility
export const TEMPLATE_UI_REGISTRY = templateRegistry;

// Export safe fallback layout
export { DefaultTemplateLayout };

/**
 * Resolves the dedicated UI component for a given template.
 * Checks slug, code, templateCode, templateId, id, and variant.
 * Returns null if no custom layout is mapped, allowing fallback to default layout engine.
 */
export function getDedicatedTemplateComponent(tpl, variant, useFallback = false) {
  if (tpl?.creativeVersionId != null || tpl?.creativeDocument != null) return null;
  const stableKeys = [tpl?.code, tpl?.slug, tpl?.templateCode].filter(Boolean);
  // Ordered most-specific first. Exact slug/code and the Admin presetId win over
  // `variant` and the raw numeric DB id, because dynamic templates reuse the
  // backend's auto-increment id — which collides with the static "1"–"7" keys.
  const keysToCheck = [
    tpl?.slug,
    tpl?.code,
    tpl?.templateCode,
    // Admin-created templates carry a presetId (e.g. EMERALD_GREEN, RUBY_RED)
    tpl?.presetId,
    tpl?.design?.presetId,
    tpl?.design?.theme,
    tpl?.variant,
    ...(stableKeys.length ? [] : [tpl?.templateId, tpl?.id ? String(tpl.id) : null]),
    // A theme's default variant is not evidence for an unknown stable code.
    // Explicit Admin preset/variant metadata above remains supported.
    ...(stableKeys.length ? [] : [variant]),
  ].filter(Boolean);

  for (const key of keysToCheck) {
    if (Object.hasOwn(templateRegistry, key)) {
      return templateRegistry[key];
    }
  }

  return useFallback ? DefaultTemplateLayout : null;
}

export function resolveTemplateRenderer(tpl, variant) {
  const id = tpl?.code || tpl?.slug || tpl?.templateCode || tpl?.variant || tpl?.id || variant;
  if (tpl?.creativeVersionId != null || tpl?.creativeDocument != null) {
    const creative = Number.isSafeInteger(tpl.creativeVersionId) && tpl.creativeVersionId > 0
      ? readCreativeDocument(tpl.creativeDocument) : null;
    if (creative?.nativeRenderer) {
      return { id, component: templateRegistry[creative.nativeRenderer], native: creative, available: true };
    }
    return { id, component: null, creative, available: Boolean(creative) };
  }
  const component = getDedicatedTemplateComponent(tpl, variant);
  const shared = ["koupreng-demo-wedding", "event-essential"].includes(id);
  return { id, component, available: Boolean(component || shared) };
}

export default templateRegistry;
