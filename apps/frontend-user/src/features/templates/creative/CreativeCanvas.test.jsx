import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CreativeCanvas from "./CreativeCanvas";

const SESSION_ID = "a1b2c3d4e5f60718293a4b5c6d7e8f90";
const PARENT_ORIGIN = "http://localhost:5174";

function dispatchFromParent(payload) {
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: PARENT_ORIGIN,
        source: window.parent,
        data: { ...payload, sessionId: SESSION_ID },
      })
    );
  });
}

describe("CreativeCanvas native 3D preview bridge", () => {
  const originalParent = window.parent;
  const originalHref = window.location.href;
  let postMessage;

  beforeEach(() => {
    postMessage = vi.fn();
    Object.defineProperty(window, "parent", {
      configurable: true,
      value: { postMessage },
    });
    window.history.replaceState(
      {},
      "",
      `/templates/creative-canvas/preview?embed=true&previewSession=${SESSION_ID}&previewOrigin=${encodeURIComponent(PARENT_ORIGIN)}`
    );
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    Object.defineProperty(window, "parent", { configurable: true, value: originalParent });
    window.history.replaceState({}, "", originalHref);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });

  it.each([
    {
      code: "angkor-sunrise-3d",
      rootSelector: '[data-template-renderer="angkor-sunrise-3d"]',
      gateTestId: "angkor-sunrise-gate",
      flatTestId: "angkor-sunrise-flat-pages",
    },
    {
      code: "khmer-grand-hall-3d",
      rootSelector: '[data-template-renderer="khmer-grand-hall-3d"]',
      gateTestId: "khmer-grand-hall-gate",
      flatTestId: "khmer-grand-hall-flat-pages",
    },
  ])(
    "renders real $code template (not generic envelope), honors nativeVisibility, TOGGLE_GATE, and SCROLL_TO_SECTION without duplicate PREVIEW_READY",
    async ({ code, rootSelector, gateTestId, flatTestId }) => {
      render(
        <MemoryRouter>
          <CreativeCanvas />
        </MemoryRouter>
      );

      expect(postMessage).toHaveBeenCalledTimes(1);
      expect(postMessage).toHaveBeenCalledWith(
        { type: "PREVIEW_READY", sessionId: SESSION_ID },
        PARENT_ORIGIN
      );

      const draft = {
        schemaVersion: 1,
        rendererMode: "creative",
        theme: { background: "#fff8ec", color: "#8a5a2b", accent: "#b8860b", font: "khmer" },
        components: [],
        nativeRenderer: code,
        nativeVisibility: { story: false, gift: false },
      };

      dispatchFromParent({
        type: "LIVE_PREVIEW_SYNC",
        data: {
          languageMode: "KH",
          creativeEdit: true,
          creativeSelected: "schedule",
          creativePreviewKey: `studio-${code}`,
          creativeReplay: 0,
          creativeForceOpen: false,
          creativeDocument: draft,
        },
      });

      await waitFor(() => {
        expect(document.querySelector(rootSelector)).toBeInTheDocument();
        expect(screen.getByTestId(gateTestId)).toBeInTheDocument();
      });
      expect(document.querySelector(".ci-opening")).toBeNull();

      // SCROLL_TO_SECTION opens gate when target section is not yet mounted
      dispatchFromParent({ type: "SCROLL_TO_SECTION", blockId: "schedule" });
      await waitFor(() => {
        expect(screen.getByTestId(flatTestId)).toBeInTheDocument();
        expect(document.querySelector('[data-section-key="schedule"]')).toBeInTheDocument();
      });

      // nativeVisibility hides story & gift, and keeps gallery visible (no demoVariant override)
      expect(document.querySelector('[data-section-key="story"]')).toBeNull();
      expect(document.querySelector('[data-section-key="gift"]')).toBeNull();
      expect(document.querySelector('[data-section-key="gallery"]')).toBeInTheDocument();
      expect(document.querySelector('[data-section-key="closing"]')).toBeInTheDocument();

      // TOGGLE_GATE closes back to the 3D cover stage without emitting duplicate PREVIEW_READY
      dispatchFromParent({ type: "TOGGLE_GATE", open: false });
      await waitFor(() => {
        expect(screen.getByTestId(gateTestId)).toBeInTheDocument();
      });

      expect(
        postMessage.mock.calls.filter(([msg]) => msg?.type === "PREVIEW_READY")
      ).toHaveLength(1);
    }
  );
});
