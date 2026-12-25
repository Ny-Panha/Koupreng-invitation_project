import { describe, expect, it } from "vitest";
import { compatibleCreativeOverrides, readCreativeDocument } from "./creativeDocument";
import { resolveTemplateRenderer } from "../registry/templateRegistry";

const document = { schemaVersion: 1, rendererMode: "creative", theme: { color: "#123456" }, host: { accent: true, visibility: true },
  components: [{ id: "guest-heading", type: "HEADING", props: { binding: "guest.name" }, hostCanHide: true },
    { id: "venue", type: "MAP", props: {} }] };

describe("Creative Studio runtime contract", () => {
  it("keeps curated border overrides scoped to premium Matcha invitations", () => {
    const matcha = { ...document, opening: { style: "matcha-silk" } };
    expect(compatibleCreativeOverrides(matcha, { border: "floral" }, true)).toEqual({ border: "floral" });
    expect(compatibleCreativeOverrides(matcha, { border: "floral" }, false)).toEqual({});
    expect(compatibleCreativeOverrides(document, { border: "floral" }, true)).toEqual({});
    expect(compatibleCreativeOverrides(matcha, { border: "arbitrary" }, true)).toEqual({});
  });
  it("resolves only a supported published document for a previously unknown code", () => {
    const template = { code: "creative-new-test", creativeVersionId: 12, creativeDocument: JSON.stringify(document) };
    expect(resolveTemplateRenderer(template)).toMatchObject({ available: true, creative: document, component: null });
    expect(resolveTemplateRenderer({ code: template.code }).available).toBe(false);
    expect(resolveTemplateRenderer({ ...template, creativeDocument: { ...document, schemaVersion: 2 } }).available).toBe(false);
  });

  it("keeps a versioned native template and its duplicate on the original renderer", () => {
    const native = { ...document, components: [], nativeRenderer: "khmer-celestial", nativeVisibility: { schedule: false } };
    const source = resolveTemplateRenderer({ code: "khmer-celestial" });
    const published = resolveTemplateRenderer({ code: "creative-celestial-copy", creativeVersionId: 21, creativeDocument: native });
    expect(published).toMatchObject({ available: true, component: source.component, native });
    expect(readCreativeDocument({ ...native, nativeRenderer: "unregistered-renderer" })).toBeNull();
    expect(readCreativeDocument({ ...native, nativeVisibility: { guest: false } })).toBeNull();
  });

  it("registers both native 3D templates with strict section visibility keys", () => {
    const keys = ["countdown", "schedule", "map", "gallery", "gift", "story", "wishes"];
    for (const code of ["angkor-sunrise-3d", "khmer-grand-hall-3d"]) {
      const visibility = Object.fromEntries(keys.map(key => [key, key !== "story"]));
      const native = { ...document, components: [], nativeRenderer: code, nativeVisibility: visibility };
      expect(readCreativeDocument(native, { draft: true })).toMatchObject({ nativeRenderer: code, nativeVisibility: visibility });
      expect(readCreativeDocument({ ...native, nativeVisibility: { closing: false } })).toBeNull();
      const source = resolveTemplateRenderer({ code });
      const published = resolveTemplateRenderer({ code, creativeVersionId: 30, creativeDocument: native });
      expect(published).toMatchObject({ available: true, component: source.component, native });
    }
  });

  it("rejects unknown bindings, unknown properties, repeated IDs and unapproved image sources", () => {
    for (const components of [
      [{ ...document.components[0], props: { binding: "guest.email" } }],
      [{ ...document.components[0], props: { html: "plain editor value" } }],
      [document.components[0], document.components[0]],
      [{ id: "image", type: "CUSTOM_IMAGE", props: { asset: "file:///local", alt: "Unsafe local path" } }],
    ]) expect(readCreativeDocument({ ...document, components })).toBeNull();
  });

  it("projects only the host overrides permitted by the published document and product tier", () => {
    const overrides = { accent: "#005500", hidden: ["venue", "guest-heading"], font: "sans", motion: false };
    expect(compatibleCreativeOverrides(document, overrides, true)).toEqual({ accent: "#005500", hidden: ["guest-heading"] });
    expect(compatibleCreativeOverrides(document, overrides, false)).toEqual({});
  });

  it("accepts a demo photo in a gallery and keeps it out of cover artwork", () => {
    const asset = "/templates/royal-garden/v4/pich-pisey/photo-08-1280.webp";
    expect(readCreativeDocument({ ...document, components: [{ id: "gallery", type: "GALLERY", props: { asset } }] })).toBeTruthy();
    expect(readCreativeDocument({ ...document, components: [{ id: "cover", type: "ORNATE_COVER", props: { asset } }] })).toBeNull();
  });

  it("round trips independent envelope and gate artwork with the ceremony style", () => {
    const opening = { enabled: true, artwork: "/creative-assets/garden-envelope.webp" };
    expect(readCreativeDocument({ ...document, opening })).toMatchObject({ opening });
    const gate = { ...opening, style: "ceremonial-gate", gateArtwork: "/creative-assets/ceremonial-gate.webp", titleKm: "សិរីសួរស្តី" };
    expect(readCreativeDocument(JSON.stringify({ ...document, opening: gate }))).toMatchObject({ opening: gate });
    expect(readCreativeDocument({ ...document, opening: { ...gate, style: "other" } })).toBeNull();
    expect(readCreativeDocument({ ...document, opening: { ...gate, gateArtwork: "/creative-assets/missing.webp" } })).toBeNull();
  });

  it("validates multi-stage experience flow, stage tags, and extended opening controls", () => {
    const multiStage = {
      ...document,
      experience: {
        activeStage: "opening",
        flow: [
          { id: "cover", type: "COVER", order: 0 },
          { id: "opening", type: "OPENING_TRANSITION", order: 1 },
          { id: "content", type: "INVITATION_CONTENT", order: 2 },
        ],
      },
      opening: {
        enabled: true,
        style: "envelope",
        duration: 1200,
        delay: 100,
        stagger: 50,
        easing: "ease-out",
        coverExit: "zoom",
        contentEntrance: "rise",
        particleEffect: "gold-dust",
        reducedMotionFallback: "instant",
        audioOnOpen: true,
        audioUrl: "/uploads/theme.mp3",
      },
      components: [
        { id: "cover1", type: "HERO_COVER", stage: "cover", props: {} },
        { id: "venue", type: "MAP", stage: "content", props: {} },
      ],
    };

    expect(readCreativeDocument(multiStage)).toMatchObject({
      experience: multiStage.experience,
      opening: multiStage.opening,
    });
    expect(readCreativeDocument({ ...multiStage, experience: { activeStage: "unknown" } })).toBeNull();
    expect(readCreativeDocument({ ...multiStage, opening: { ...multiStage.opening, coverExit: "invalid" } })).toBeNull();
    expect(readCreativeDocument({ ...multiStage, components: [{ id: "bad", type: "MAP", stage: "opening", props: {} }] })).toBeNull();
  });

  it("accepts built-in music assets in audio fields and rejects cross-kind usage", () => {
    const audioDoc = {
      ...document,
      opening: { enabled: true, style: "envelope", audioUrl: "/music/soriya-all3rgy-jenna-norodom.mp3", audioOnOpen: true },
      components: [
        ...document.components,
        { id: "song1", type: "AUDIO", props: { asset: "/music/apsara-ler-dei-thol-sophiti.mp3", alt: "Apsara Ler Dei" } },
      ],
    };
    expect(readCreativeDocument(audioDoc)).toMatchObject({ opening: audioDoc.opening });
    expect(readCreativeDocument({
      ...document,
      components: [{ id: "badImg", type: "CUSTOM_IMAGE", props: { asset: "/music/kou-krong-chen.mp3", alt: "Audio as image" } }],
    })).toBeNull();
    expect(readCreativeDocument({
      ...document,
      components: [{ id: "badAudio", type: "AUDIO", props: { asset: "/creative-assets/essential-cover.webp" } }],
    })).toBeNull();
  });
});
