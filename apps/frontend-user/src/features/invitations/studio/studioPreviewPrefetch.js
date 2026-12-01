const PREFETCHERS = {
  "khmer-floral-gold": () => import("@/features/templates/layouts/KhmerFloralGold/KhmerFloralGoldLayout"),
  "royal-garden-cinematic": () => import("@/features/templates/layouts/RoyalGardenCinematic/RoyalGardenCinematicLayout"),
  "silk-heritage": () => import("@/features/templates/layouts/SilkHeritage/SilkHeritageLayout"),
  "khmer-celestial": () => import("@/features/templates/layouts/KhmerCelestial/KhmerCelestialLayout"),
  "royal-khmer-wedding": () => import("@/features/templates/layouts/KhmerCelestial/KhmerCelestialLayout"),
  "royal-khmer": () => import("@/features/templates/layouts/KhmerCelestial/KhmerCelestialLayout"),
  "emerald-canva-luxe-wedding": () => import("@/features/templates/layouts/EmeraldLuxe/EmeraldLuxeLayout"),
  "emerald-royal-luxe": () => import("@/features/templates/layouts/EmeraldLuxe/EmeraldLuxeLayout"),
  "emerald-luxe-wedding": () => import("@/features/templates/layouts/EmeraldLuxe/EmeraldLuxeLayout"),
  "emerald-luxe": () => import("@/features/templates/layouts/EmeraldLuxe/EmeraldLuxeLayout"),
  "the-digital-yes-wedding": () => import("@/features/templates/layouts/DigitalYes/DigitalYesLayout"),
  "digital-yes": () => import("@/features/templates/layouts/DigitalYes/DigitalYesLayout"),
  "withjoy-modern-portal": () => import("@/features/templates/layouts/WithJoyPortalLayout"),
  "bliss-editorial-wedding": () => import("@/features/templates/layouts/BlissEditorialLayout"),
  "khmer-golden-canva-inspired-wedding": () => import("@/features/templates/experience/components/canva-khmer/CanvaKhmerWeddingTemplate"),
  "template-boilerplate": () => import("@/features/templates/layouts/TemplateBoilerplate/TemplateBoilerplateLayout"),
};

/**
 * Pre-warms the WeddingSite shell and active template layout bundle into browser
 * HTTP cache so the isolated preview iframe mounts with minimal network waterfall.
 */
export function prefetchStudioPreviewChunks(templateSlug) {
  if (typeof window === "undefined") return;
  if (import.meta.env.MODE === "test" || globalThis.__vitest_worker__) return;
  const normalized = String(templateSlug || "").trim().toLowerCase();
  // Speculative requests can be cancelled during navigation. The preview
  // loads its own assets and reports its own errors when the user opens it.
  void Promise.allSettled([
    import("@/features/wedding-site/WeddingSite"),
    import("@/features/templates/experience/TemplateExperience"),
    PREFETCHERS[normalized]?.(),
  ]);
}
