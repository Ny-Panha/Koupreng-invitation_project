import { describe, expect, it, vi } from "vitest";
import { buildPreviewUrl, createPreviewSession, isTrustedPreviewReply, postIframePreview } from "./previewMessaging";

const sessionId = "test-preview-session-1234567890123456";

describe("FE-010 admin preview boundary", () => {
  it("carries session and exact admin origin into cross-origin user previews", () => {
    expect(createPreviewSession()).toMatch(/^[a-f0-9]{32}$/);
    const url = new URL(buildPreviewUrl("https://user.example/templates/default/preview?embed=true", sessionId, "https://admin.example"));
    expect(url.origin).toBe("https://user.example");
    expect(url.searchParams.get("previewOrigin")).toBe("https://admin.example");
    expect(url.searchParams.get("previewSession")).toBe(sessionId);
  });

  it("sends updates to the exact user origin", () => {
    const source = { postMessage: vi.fn() };
    const iframe = { src: "https://user.example/templates/default/preview", contentWindow: source };
    postIframePreview(iframe, sessionId, { type: "LIVE_PREVIEW_SYNC", data: { groom: "Edited host" } });
    expect(source.postMessage).toHaveBeenCalledWith({ type: "LIVE_PREVIEW_SYNC", data: { groom: "Edited host" }, sessionId }, "https://user.example");
  });

  it("sends SCROLL_TO_SECTION to the exact user origin", () => {
    const source = { postMessage: vi.fn() };
    const iframe = { src: "https://user.example/templates/default/preview", contentWindow: source };
    postIframePreview(iframe, sessionId, { type: "SCROLL_TO_SECTION", sectionKey: "family" });
    expect(source.postMessage).toHaveBeenCalledWith({ type: "SCROLL_TO_SECTION", sectionKey: "family", sessionId }, "https://user.example");
  });

  it("preserves trusted ready and typography selection replies", () => {
    const source = {};
    const iframe = { src: "https://user.example/templates/default/preview", contentWindow: source };
    const event = { source, origin: "https://user.example", data: { type: "PREVIEW_READY", sessionId } };
    expect(isTrustedPreviewReply(event, iframe, sessionId)).toBe(true);
    expect(isTrustedPreviewReply({ ...event, data: { type: "SELECT_TARGET_ELEMENT", elementId: "couple", sessionId } }, iframe, sessionId)).toBe(true);
    expect(isTrustedPreviewReply({ ...event, origin: "https://attacker.example" }, iframe, sessionId)).toBe(false);
    expect(isTrustedPreviewReply({ ...event, source: {} }, iframe, sessionId)).toBe(false);
    expect(isTrustedPreviewReply({ ...event, data: { ...event.data, sessionId: "other-preview-session-1234567890" } }, iframe, sessionId)).toBe(false);
    expect(isTrustedPreviewReply({ ...event, data: { type: "SELECT_TARGET_ELEMENT", elementId: {}, sessionId } }, iframe, sessionId)).toBe(false);
  });

  it("measures only a valid selection and accepts bounded dimensions from the same preview", () => {
    const source = { postMessage: vi.fn() };
    const iframe = { src: "https://user.example/templates/creative-canvas/preview", contentWindow: source };
    const message = { type: "MEASURE_CREATIVE_SELECTION", elementId: "heading-1" };
    expect(postIframePreview(iframe, sessionId, message)).toBe(true);
    expect(source.postMessage).toHaveBeenCalledWith({ ...message, sessionId }, "https://user.example");
    expect(postIframePreview(iframe, sessionId, { ...message, elementId: "article div" })).toBe(false);
    expect(postIframePreview({ ...iframe, src: "https://user.example/templates/default/preview" }, sessionId, message)).toBe(false);
    const event = { source, origin: "https://user.example", data: {
      type: "CREATIVE_SELECTION_SIZE", elementId: "heading-1", width: 390, height: 50, sessionId,
    } };
    expect(isTrustedPreviewReply(event, iframe, sessionId)).toBe(true);
    expect(isTrustedPreviewReply({ ...event, source: {} }, iframe, sessionId)).toBe(false);
    expect(isTrustedPreviewReply({ ...event, data: { ...event.data, width: Infinity } }, iframe, sessionId)).toBe(false);
    expect(isTrustedPreviewReply({ ...event, data: { ...event.data, extra: true } }, iframe, sessionId)).toBe(false);
  });
});
