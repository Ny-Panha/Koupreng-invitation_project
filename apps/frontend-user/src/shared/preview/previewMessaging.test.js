import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPreviewUrl, createPreviewSession, iframePreviewChannel, isPreviewMessage, isTrustedPreviewMessage, postPreviewMessage, readEmbeddedPreviewChannel } from "./previewMessaging";

const sessionId = "test-preview-session-1234567890123456";
const message = { type: "LIVE_PREVIEW_SYNC", sessionId, data: { groom: "Edited host", photos: [{ url: "/photo.jpg" }] } };

describe("FE-010 editor protocol", () => {
  it('allows only fixed click-to-edit sections on an authenticated channel', () => {
    expect(isPreviewMessage({ type: 'EDIT_STUDIO_SECTION', sectionKey: 'family', sessionId })).toBe(true);
    for (const sectionKey of ['body', 'script', '#event-title', 'https://example.test', '__proto__']) expect(isPreviewMessage({ type: 'EDIT_STUDIO_SECTION', sectionKey, sessionId })).toBe(false);
    expect(isPreviewMessage({ type: 'PREVIEW_EDIT_MODE', open: true, sessionId })).toBe(true);
    expect(isPreviewMessage({ type: 'PREVIEW_EDIT_MODE', open: 'yes', sessionId })).toBe(false);
  });
  afterEach(() => { vi.restoreAllMocks(); window.history.replaceState(null, "", "/"); });

  it("creates unguessable sessions and carries the exact parent origin into the preview URL", () => {
    expect(createPreviewSession()).toMatch(/^[a-f0-9]{32}$/);
    expect(createPreviewSession()).not.toEqual(createPreviewSession());
    const url = new URL(buildPreviewUrl("/templates/emerald/preview?embed=true", sessionId, "https://admin.example"));
    expect(url.searchParams.get("previewOrigin")).toBe("https://admin.example");
    expect(url.searchParams.get("previewSession")).toBe(sessionId);
    expect(url.searchParams.get("embed")).toBe("true");
  });

  it.each(["*", "https://admin.example/path", "null", "javascript:alert(1)"])("rejects invalid parent origins %s", (origin) => {
    expect(() => buildPreviewUrl("/templates/default/preview", sessionId, origin)).toThrow();
  });

  it("sends only to the expected iframe origin, never a wildcard", () => {
    const source = { postMessage: vi.fn() };
    const frame = { contentWindow: source, src: "https://user.example/templates/default/preview" };
    expect(postPreviewMessage({ type: "TOGGLE_GATE", open: true }, iframePreviewChannel(frame, sessionId))).toBe(true);
    expect(source.postMessage).toHaveBeenCalledWith({ type: "TOGGLE_GATE", open: true, sessionId }, "https://user.example");
  });

  it.each([
    { ...message, type: "UNKNOWN" },
    { ...message, data: { groom: [] } },
    { ...message, data: { photos: "wrong type" } },
    { ...message, data: JSON.parse('{"__proto__":{"polluted":true}}') },
    { type: "TOGGLE_GATE", sessionId, open: "true" },
    { type: "SELECT_TARGET_ELEMENT", sessionId, elementId: "<script>" },
    { type: "PREVIEW_READY", sessionId, data: {} },
    { type: "SCROLL_TO_SECTION", sessionId },
  ])("rejects malformed or unexpected messages (%j)", (payload) => expect(isPreviewMessage(payload)).toBe(false));

  it("accepts valid SCROLL_TO_SECTION payload", () => {
    expect(isPreviewMessage({ type: "SCROLL_TO_SECTION", sessionId, sectionKey: "family" })).toBe(true);
    expect(isPreviewMessage({ type: "SCROLL_TO_SECTION", sessionId, blockId: "block-1" })).toBe(true);
  });

  it("accepts bounded editor field identifiers only for focus instructions", () => {
    const focus = { type: "PREVIEW_FOCUS_SECTION", sessionId, sectionKey: "family", fieldKey: "groomName" };
    expect(isPreviewMessage(focus)).toBe(true);
    expect(isPreviewMessage({ ...focus, fieldKey: "a".repeat(121) })).toBe(false);
    expect(isPreviewMessage({ ...focus, type: "SCROLL_TO_SECTION" })).toBe(false);
  });

  it("limits Creative Studio selection measurements to a block ID and bounded geometry", () => {
    const measure = { type: "MEASURE_CREATIVE_SELECTION", sessionId, elementId: "heading-1" };
    expect(isPreviewMessage(measure)).toBe(true);
    expect(isPreviewMessage({ ...measure, elementId: "h1, h2" })).toBe(false);
    expect(isPreviewMessage({ ...measure, data: {} })).toBe(false);
    const size = { ...measure, type: "CREATIVE_SELECTION_SIZE", width: 390, height: 42 };
    expect(isPreviewMessage(size)).toBe(true);
    expect(isPreviewMessage({ ...size, height: 0 })).toBe(false);
    expect(isPreviewMessage({ ...size, width: Number.NaN })).toBe(false);
  });

  it("accepts a valid editor payload only from the expected window and session", () => {
    const source = {};
    const channel = { source, origin: "https://admin.example", sessionId };
    const event = { source, origin: channel.origin, data: message };
    expect(isTrustedPreviewMessage(event, channel)).toBe(true);
    expect(isTrustedPreviewMessage({ ...event, source: {} }, channel)).toBe(false);
    expect(isTrustedPreviewMessage({ ...event, origin: "https://attacker.example" }, channel)).toBe(false);
    expect(isTrustedPreviewMessage({ ...event, data: { ...message, sessionId: "other-preview-session-1234567890" } }, channel)).toBe(false);
  });

  it("does not activate a session for a top-level or published invitation", () => {
    window.history.replaceState(null, "", "/w/published?previewSession=" + sessionId + "&previewOrigin=https://admin.example");
    expect(readEmbeddedPreviewChannel()).toBe(null);
    expect(postPreviewMessage({ type: "PREVIEW_READY" })).toBe(false);
  });
});
