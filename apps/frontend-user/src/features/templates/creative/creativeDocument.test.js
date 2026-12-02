import { describe, expect, it } from "vitest";
import { compatibleCreativeOverrides, readCreativeDocument } from "./creativeDocument";
import { resolveTemplateRenderer } from "../registry/templateRegistry";

const document = { schemaVersion: 1, rendererMode: "creative", theme: { color: "#123456" }, host: { accent: true, visibility: true },
  components: [{ id: "guest-heading", type: "HEADING", props: { binding: "guest.name" }, hostCanHide: true },
    { id: "venue", type: "MAP", props: {} }] };

describe("Creative Studio runtime contract", () => {
  it("resolves only a supported published document for a previously unknown code", () => {
    const template = { code: "creative-new-test", creativeVersionId: 12, creativeDocument: JSON.stringify(document) };
    expect(resolveTemplateRenderer(template)).toMatchObject({ available: true, creative: document, component: null });
    expect(resolveTemplateRenderer({ code: template.code }).available).toBe(false);
    expect(resolveTemplateRenderer({ ...template, creativeDocument: { ...document, schemaVersion: 2 } }).available).toBe(false);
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

  it("round trips independent envelope and gate artwork with the ceremony style", () => {
    const opening = { enabled: true, artwork: "/creative-assets/garden-envelope.webp" };
    expect(readCreativeDocument({ ...document, opening })).toMatchObject({ opening });
    const gate = { ...opening, style: "ceremonial-gate", gateArtwork: "/creative-assets/ceremonial-gate.webp", titleKm: "សិរីសួរស្តី" };
    expect(readCreativeDocument(JSON.stringify({ ...document, opening: gate }))).toMatchObject({ opening: gate });
    expect(readCreativeDocument({ ...document, opening: { ...gate, style: "other" } })).toBeNull();
    expect(readCreativeDocument({ ...document, opening: { ...gate, gateArtwork: "/creative-assets/missing.webp" } })).toBeNull();
  });
});
