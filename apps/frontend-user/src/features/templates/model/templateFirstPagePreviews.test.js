import { describe, expect, it } from "vitest";
import { CANONICAL_TEMPLATE_PREVIEWS, resolveCanonicalPreviewKey, resolveFirstPagePreview } from "./templateFirstPagePreviews";

describe("templateFirstPagePreviews", () => {
  it("resolves all canonical templates and legacy aliases to real renderer-backed posters", () => {
    const cases = [
      ["khmer-floral-gold", "khmer-floral-gold"],
      ["KHMER_FLORAL_GOLD", "khmer-floral-gold"],
      ["royal-garden-cinematic", "royal-garden-cinematic"],
      ["silk-heritage", "silk-heritage"],
      ["classic", "silk-heritage"],
      ["khmer-celestial", "khmer-celestial"],
      ["10", "khmer-celestial"],
      ["emerald-canva-luxe-wedding", "emerald-canva-luxe-wedding"],
      ["emerald-luxe", "emerald-canva-luxe-wedding"],
      ["the-digital-yes-wedding", "the-digital-yes-wedding"],
      ["digital-yes", "the-digital-yes-wedding"],
      ["withjoy-modern-portal", "withjoy-modern-portal"],
      ["bliss-editorial-wedding", "bliss-editorial-wedding"],
      ["royal-khmer-wedding", "royal-khmer-wedding"],
      ["cover-khmer-golden-wedding", "cover-khmer-golden-wedding"],
      ["event-essential", "event-essential"],
      ["koupreng-demo-wedding", "event-essential"],
      ["angkor-sunrise-3d", "angkor-sunrise-3d"],
      ["ANGKOR_SUNRISE_3D", "angkor-sunrise-3d"],
      ["khmer-grand-hall-3d", "khmer-grand-hall-3d"],
      ["KHMER_GRAND_HALL_3D", "khmer-grand-hall-3d"],
    ];

    for (const [alias, expected] of cases) {
      expect(resolveCanonicalPreviewKey(alias)).toBe(expected);
      expect(CANONICAL_TEMPLATE_PREVIEWS[expected]).toBeTruthy();
    }
  });

  it("builds bilingual real first-page WebP srcSets and embed demo URLs", () => {
    const kmPreview = resolveFirstPagePreview({ code: "khmer-celestial", image: "/facebook/all/06-card/cover-card.jpg" }, "km");
    expect(kmPreview.isRealRendererPreview).toBe(true);
    expect(kmPreview.poster.src).toBe("/images/marketing/previews/khmer-celestial-km-390.webp");
    expect(kmPreview.poster.srcSet).toContain("khmer-celestial-km-780.webp 780w");
    expect(kmPreview.embedUrl).toBe("/templates/khmer-celestial?embed=demo&lang=km");

    const enPreview = resolveFirstPagePreview({ code: "khmer-celestial" }, "en");
    expect(enPreview.poster.src).toBe("/images/marketing/previews/khmer-celestial-en-390.webp");
    expect(enPreview.embedUrl).toBe("/templates/khmer-celestial?embed=demo&lang=en");
  });

  it("keeps stable identities ahead of thumbnails and legacy IDs", () => {
    const known = resolveFirstPagePreview({ code: "khmer-celestial", thumbnailUrl: "/uploads/custom.webp", id: 3 }, "en");
    expect(known.poster.src).toBe("/images/marketing/previews/khmer-celestial-en-390.webp");
    const uploaded = resolveFirstPagePreview({ code: "custom-admin-1", thumbnailUrl: "/uploads/custom.webp", id: 4 }, "en");
    expect(uploaded.isRealRendererPreview).toBe(false);
    expect(uploaded.poster).toBeNull();
    expect(uploaded.embedUrl).toBe("/templates/custom-admin-1?embed=demo&lang=en");
    expect(resolveCanonicalPreviewKey("__proto__")).toBeNull();
    expect(resolveFirstPagePreview("4").embedUrl).toBe("/templates/bliss-editorial-wedding?embed=demo&lang=km");
    expect(resolveCanonicalPreviewKey("RUBY_RED")).toBe("royal-khmer-wedding");

    const unknown = resolveFirstPagePreview({ code: "unknown-future-tpl" }, "en");
    expect(unknown.isRealRendererPreview).toBe(false);
    expect(unknown.poster).toBeNull();
  });
});
