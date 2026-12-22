import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AngkorSunrise3DLayout from "./AngkorSunrise3DLayout";
import AngkorSunrise3DStage from "./AngkorSunrise3DStage";
import { ANGKOR_SUNRISE_3D_TEMPLATE } from "./angkorSunrise3dData";
import {
  GOLD_DUST_CAP_DESKTOP,
  GOLD_DUST_CAP_MOBILE,
  LOTUS_BOB_AMPLITUDE,
  PALM_SWAY_MAX_RAD,
  SIGN_ARRIVAL_DURATION_SEC,
  SIGN_ARRIVAL_SCALE_START,
  SIGN_CANVAS_HEIGHT,
  SIGN_CANVAS_WIDTH,
  SIGN_GLOW_DURATION_SEC,
  SUNRISE_DURATION_SEC,
  SUNRISE_STATIONS,
  createAngkorSunriseScene,
  createSunriseWebGLRenderer,
  detectWebGLSupport,
  evaluateGateIdleOffset,
  evaluateLotusMotion,
  evaluatePalmSway,
  evaluateSignArrivalState,
  evaluateSunrisePose,
  evaluateSunriseState,
  getGoldDustCap,
  getSignWorldPose,
  getSunriseCameraFov,
  wrapKhmerText,
} from "./sunriseGeometry";
import { getDedicatedTemplateComponent } from "../../registry/templateRegistry";
import { templateCapabilities } from "../../registry/templateCapabilities";

vi.mock("./sunriseGeometry", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    createAngkorSunriseScene: vi.fn((...args) => actual.createAngkorSunriseScene(...args)),
  };
});

function createMockSceneCtx() {
  return {
    scene: {},
    camera: {
      aspect: 16 / 9,
      fov: 44,
      position: { copy: vi.fn() },
      lookAt: vi.fn(),
      updateProjectionMatrix: vi.fn(),
    },
    renderer: {
      setPixelRatio: vi.fn(),
      setSize: vi.fn(),
      render: vi.fn(),
      dispose: vi.fn(),
    },
    lowEnd: false,
    lightCount: 3,
    particleCount: 56,
    updateProgramSign: vi.fn(),
    updateKhqrSign: vi.fn(),
    updateGallerySign: vi.fn(),
    updateWishesSign: vi.fn(),
    updateAmbient: vi.fn(),
    dispose: vi.fn(),
  };
}

describe("AngkorSunrise3D Wedding Template", () => {
  beforeEach(() => {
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
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    createAngkorSunriseScene.mockReset();
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });

  it("registers angkor-sunrise-3d and ANGKOR_SUNRISE_3D in templateRegistry without numeric collision", () => {
    expect(getDedicatedTemplateComponent({ slug: "angkor-sunrise-3d" })).toBeTruthy();
    expect(getDedicatedTemplateComponent({ code: "ANGKOR_SUNRISE_3D" })).toBeTruthy();
    expect(getDedicatedTemplateComponent({ slug: "angkor-sunrise-3d", id: 1 })).toBe(
      getDedicatedTemplateComponent({ code: "ANGKOR_SUNRISE_3D" })
    );

    const caps = templateCapabilities({ code: "angkor-sunrise-3d" });
    expect(caps).toMatchObject({
      familyLayout: true,
      khqr: true,
      story: true,
      schedule: true,
      countdown: true,
      appearance: true,
    });
  });

  it("renders readable couple names, date, and shared CoverBackground on cover gate first frame with no autoplay, and Skip jumps cleanly to flat pages", () => {
    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout
          tpl={ANGKOR_SUNRISE_3D_TEMPLATE}
          content={ANGKOR_SUNRISE_3D_TEMPLATE}
          forceWebGLFallback={true}
        />
      </MemoryRouter>
    );

    const track = screen.getByTestId("angkor-sunrise-track");
    expect(track).toHaveAttribute("data-autoplay", "false");

    const gate = screen.getByTestId("angkor-sunrise-gate");
    expect(gate).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-cover-names")).toHaveTextContent("សុខ ដារ៉ា");
    expect(screen.getByTestId("angkor-sunrise-cover-names")).toHaveTextContent("ចាន់ ស្រីមុំ");
    expect(screen.getByTestId("angkor-sunrise-cover-date")).toBeInTheDocument();

    // Shared <CoverBackground> renders inside framed gate media slot
    const coverMedia = gate.querySelector(".asr-cover-bg");
    expect(coverMedia).not.toBeNull();
    expect(document.body.style.overflow).toBe("hidden");

    // Clicking Skip unlocks scroll immediately and jumps straight to all flat pages
    fireEvent.click(screen.getByTestId("angkor-sunrise-skip-btn"));
    expect(screen.queryByTestId("angkor-sunrise-gate")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-flat-pages")).toBeInTheDocument();
    expect(document.body.style.overflow).not.toBe("hidden");

    const expectedSections = [
      "hero",
      "invitation",
      "countdown",
      "schedule",
      "story",
      "gallery",
      "map",
      "rsvp",
      "gift",
      "wishes",
      "closing",
    ];
    for (const key of expectedSections) {
      expect(document.querySelector(`[data-section-key="${key}"]`)).not.toBeNull();
    }
    expect(document.querySelectorAll(".asr-divider-ornament").length).toBeGreaterThanOrEqual(6);
    expect(screen.getByTestId("asr-closing-silhouette")).toHaveAttribute(
      "src",
      "/templates/angkor-sunrise-3d/temple-silhouette.svg"
    );

    // Bright ivory hero with shared <CoverBackground>, countdown chips inside hero,
    // highlighted couple names in invitation text, dress code chip, and wish quote ornaments
    const heroSection = document.querySelector('[data-section-key="hero"]');
    expect(heroSection.querySelector(".asr-hero-cover-bg")).not.toBeNull();
    expect(screen.getByTestId("asr-hero-countdown")).toBeInTheDocument();
    expect(
      document.querySelectorAll('[data-section-key="invitation"] .asr-couple-highlight').length
    ).toBeGreaterThanOrEqual(2);
    expect(document.querySelectorAll(".kp-program .kp-timeline-time").length).toBeGreaterThan(0);
    expect(screen.getByTestId("asr-dress-code")).toHaveTextContent("សម្លៀកបំពាក់");
    expect(document.querySelectorAll(".asr-wish-quote-mark").length).toBeGreaterThanOrEqual(1);
    expect(document.querySelector('[data-section-key="closing"]')).toHaveTextContent(
      "សូមអភ័យទោស"
    );

    // Toggle to English switches dress code and apology copy cleanly
    fireEvent.click(screen.getByTestId("asr-lang-toggle"));
    expect(screen.getByTestId("asr-dress-code")).toHaveTextContent("Dress Code");
    expect(document.querySelector('[data-section-key="closing"]')).toHaveTextContent(
      "unintentional oversight"
    );
  });

  it("falls back cleanly when WebGL is unavailable with zero canvas, temple silhouette, and reachable content", () => {
    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout
          tpl={ANGKOR_SUNRISE_3D_TEMPLATE}
          content={ANGKOR_SUNRISE_3D_TEMPLATE}
          forceWebGLFallback={true}
        />
      </MemoryRouter>
    );

    const stage = screen.getByTestId("angkor-sunrise-stage");
    expect(stage).toHaveAttribute("data-webgl-fallback", "true");
    expect(stage).toHaveAttribute("data-fallback-reason", "forced");
    expect(screen.queryByTestId("angkor-sunrise-canvas")).toBeNull();
    expect(document.querySelector("canvas")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-fallback")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-fallback-silhouette")).toHaveAttribute(
      "src",
      "/templates/angkor-sunrise-3d/temple-silhouette.svg"
    );

    fireEvent.click(screen.getByTestId("angkor-sunrise-open-btn"));

    expect(document.body.style.overflow).not.toBe("hidden");
    expect(screen.queryByTestId("angkor-sunrise-fallback-hero")).toBeNull();
    expect(screen.queryByTestId("angkor-sunrise-stage")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-flat-pages")).toBeInTheDocument();
    expect(screen.getAllByTestId("asr-hero-names")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId("asr-hero-names")).toHaveTextContent("សុខ ដារ៉ា");
    expect(screen.getByTestId("asr-parents-section")).toBeInTheDocument();
    expect(screen.getByTestId("asr-map-link")).toHaveAttribute(
      "href",
      expect.stringContaining("Siem")
    );
  });

  it("renders static 3D scene (never skips to flat pages) with single hero and no ambient loop when prefers-reduced-motion is enabled and WebGL2 is available", () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((type) =>
      type === "webgl2" ? { getExtension: () => ({ loseContext: vi.fn() }) } : null
    );
    const mockCtx = createMockSceneCtx();
    createAngkorSunriseScene.mockImplementation((_canvas, _palette, _urls, options) => {
      options?.onModelReady?.({ source: "glb" });
      return mockCtx;
    });
    const rafQueue = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });

    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout tpl={ANGKOR_SUNRISE_3D_TEMPLATE} />
      </MemoryRouter>
    );

    const stage = screen.getByTestId("angkor-sunrise-stage");
    expect(stage).toHaveAttribute("data-webgl-fallback", "false");
    expect(stage).toHaveAttribute("data-fallback-reason", "none");
    expect(stage).toHaveAttribute("data-ambient-motion", "reduced");
    expect(stage).toHaveAttribute("data-dust-count", "0");
    expect(stage).toHaveClass("is-reduced-motion");
    expect(screen.getByTestId("angkor-sunrise-canvas")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(mockCtx.updateAmbient).toHaveBeenLastCalledWith(
      0,
      0,
      false,
      expect.objectContaining({ reducedMotion: true, dt: 0 })
    );
    expect(mockCtx.renderer.render).toHaveBeenCalledTimes(1);

    // Open gate: stays in static 3D stage (does NOT skip to flat pages), hero renders once
    fireEvent.click(screen.getByTestId("angkor-sunrise-open-btn"));
    expect(screen.getByTestId("angkor-sunrise-stage")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-canvas")).toBeInTheDocument();
    expect(screen.queryByTestId("angkor-sunrise-gate")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-flat-pages")).toBeInTheDocument();
    expect(screen.getAllByTestId("asr-hero-names")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    // Flush any queued frame from opening the gate so we verify dot jump triggers a single static frame
    act(() => {
      while (rafQueue.length > 0) {
        const cb = rafQueue.shift();
        cb?.(performance.now() + 16);
      }
    });
    const rendersBeforeJump = mockCtx.renderer.render.mock.calls.length;

    // Station jump schedules a single on-demand static frame, NOT a recursive RAF loop
    fireEvent.click(screen.getByTestId("angkor-sunrise-dot-khqr"));
    expect(screen.getByTestId("angkor-sunrise-station-khqr")).toBeInTheDocument();
    expect(rafQueue.length).toBeGreaterThanOrEqual(1);
    act(() => {
      const cb = rafQueue.shift();
      cb?.(performance.now() + 32);
    });
    expect(mockCtx.renderer.render.mock.calls.length).toBeGreaterThan(rendersBeforeJump);
    expect(rafQueue.length).toBe(0);
    expect(mockCtx.updateAmbient).toHaveBeenLastCalledWith(
      0,
      SUNRISE_STATIONS[1].centerT,
      false,
      expect.objectContaining({ reducedMotion: true, dt: 0, activeStationIndex: 1 })
    );
  });

  it("still falls back to flat pages with no-webgl2 reason when prefers-reduced-motion is enabled and WebGL2 is unavailable", () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);

    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout tpl={ANGKOR_SUNRISE_3D_TEMPLATE} />
      </MemoryRouter>
    );

    const stage = screen.getByTestId("angkor-sunrise-stage");
    expect(stage).toHaveAttribute("data-webgl-fallback", "true");
    expect(stage).toHaveAttribute("data-fallback-reason", "no-webgl2");
    expect(document.querySelector("canvas")).toBeNull();

    fireEvent.click(screen.getByTestId("angkor-sunrise-open-btn"));
    expect(screen.queryByTestId("angkor-sunrise-stage")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-flat-pages")).toBeInTheDocument();
    expect(screen.getAllByTestId("asr-hero-names")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("logs a warning and falls back to flat pages with a single hero when createAngkorSunriseScene throws", () => {
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation(() => ({
        getExtension: () => ({ loseContext: vi.fn() }),
      }));
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const initError = new Error("Simulated WebGL scene init failure");
    createAngkorSunriseScene.mockImplementation(() => {
      throw initError;
    });

    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout
          tpl={ANGKOR_SUNRISE_3D_TEMPLATE}
          content={ANGKOR_SUNRISE_3D_TEMPLATE}
        />
      </MemoryRouter>
    );

    expect(getContextSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith("[AngkorSunrise3D] WebGL scene init failed:", initError);
    expect(screen.getByTestId("angkor-sunrise-stage")).toHaveAttribute(
      "data-webgl-fallback",
      "true"
    );
    expect(screen.getByTestId("angkor-sunrise-stage")).toHaveAttribute(
      "data-fallback-reason",
      "init-error"
    );

    fireEvent.click(screen.getByTestId("angkor-sunrise-open-btn"));

    expect(document.body.style.overflow).not.toBe("hidden");
    expect(screen.queryByTestId("angkor-sunrise-fallback-hero")).toBeNull();
    expect(screen.queryByTestId("angkor-sunrise-stage")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-flat-pages")).toBeInTheDocument();
    expect(screen.getAllByTestId("asr-hero-names")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("detectWebGLSupport returns false for WebGL1-only contexts and layout reports no-webgl2", () => {
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation((type) =>
        type === "webgl" || type === "experimental-webgl"
          ? { getExtension: () => ({ loseContext: vi.fn() }) }
          : null
      );

    expect(detectWebGLSupport()).toBe(false);
    expect(getContextSpy).toHaveBeenCalledWith("webgl2", { failIfMajorPerformanceCaveat: false });
    expect(getContextSpy).not.toHaveBeenCalledWith("webgl", expect.anything());
    expect(getContextSpy).not.toHaveBeenCalledWith("experimental-webgl");

    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout
          tpl={ANGKOR_SUNRISE_3D_TEMPLATE}
          content={ANGKOR_SUNRISE_3D_TEMPLATE}
        />
      </MemoryRouter>
    );

    const stage = screen.getByTestId("angkor-sunrise-stage");
    expect(stage).toHaveAttribute("data-webgl-fallback", "true");
    expect(stage).toHaveAttribute("data-fallback-reason", "no-webgl2");
    expect(document.querySelector("canvas")).toBeNull();
  });

  it("createSunriseWebGLRenderer retries with safe default attributes when high-performance throws", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const strictError = new Error("high-performance rejected");
    const safeInstance = { kind: "safe-renderer" };
    const calls = [];
    const MockRenderer = vi.fn(function (opts) {
      calls.push(opts);
      if (calls.length === 1) throw strictError;
      return safeInstance;
    });
    const fakeCanvas = document.createElement("canvas");

    const result = createSunriseWebGLRenderer(fakeCanvas, false, MockRenderer);

    expect(result).toBe(safeInstance);
    expect(calls).toEqual([
      {
        canvas: fakeCanvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      },
      {
        canvas: fakeCanvas,
        antialias: false,
        alpha: false,
        powerPreference: "default",
      },
    ]);
    expect(warnSpy).toHaveBeenCalledWith(
      "[AngkorSunrise3D] Retrying WebGLRenderer with safe attributes:",
      strictError
    );
  });

  it("guards handleOpenGate synchronously so rapid double-clicks invoke onOpen only once without skipping", () => {
    createAngkorSunriseScene.mockImplementation(() => createMockSceneCtx());
    const onOpen = vi.fn();
    const onSkip = vi.fn();

    render(
      <AngkorSunrise3DStage
        model={ANGKOR_SUNRISE_3D_TEMPLATE}
        isOpen={false}
        onOpen={onOpen}
        onSkip={onSkip}
        webglSupported={true}
      />
    );

    expect(screen.getByTestId("angkor-sunrise-stage")).toHaveAttribute(
      "data-fallback-reason",
      "none"
    );

    const openBtn = screen.getByTestId("angkor-sunrise-open-btn");
    fireEvent.click(openBtn);
    fireEvent.click(openBtn);

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("renders real hosted data, hides empty sections cleanly, and mounts hosted RSVP slot", () => {
    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout
          tpl={ANGKOR_SUNRISE_3D_TEMPLATE}
          content={{
            groomName: "ហេង វិសាល",
            brideName: "សុវណ្ណ លីដា",
            venueName: "សាលពិធីសៀមរាប",
            hasHostContent: true,
            gallery: [],
            schedule: [],
            storyChapters: [],
            gift: [],
            wishes: [],
          }}
          isHostedInvitation={true}
          preview={true}
          previewStartClosed={false}
          forceWebGLFallback={true}
        >
          <div data-testid="hosted-rsvp-slot">Live Hosted RSVP Form</div>
        </AngkorSunrise3DLayout>
      </MemoryRouter>
    );

    expect(screen.getByTestId("asr-hero-names")).toHaveTextContent("ហេង វិសាល");
    expect(screen.getByTestId("asr-hero-names")).toHaveTextContent("សុវណ្ណ លីដា");
    expect(document.querySelector('[data-section-key="gallery"]')).toBeNull();
    expect(document.querySelector('[data-section-key="schedule"]')).toBeNull();
    expect(document.querySelector('[data-section-key="story"]')).toBeNull();
    expect(document.querySelector('[data-section-key="gift"]')).toBeNull();
    expect(document.querySelector('[data-section-key="wishes"]')).toBeNull();
    expect(screen.queryByTestId("asr-dress-code")).toBeNull();
    expect(document.querySelector(".asr-apology-copy")).toBeNull();
    expect(screen.getByTestId("hosted-rsvp-slot")).toBeInTheDocument();
  });

  it("supports Demo RSVP (Attending / Not Sure / Cannot Attend), appends wish, opens gallery Lightbox with keyboard navigation, and applies editable palette token CSS vars", () => {
    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout
          tpl={ANGKOR_SUNRISE_3D_TEMPLATE}
          content={{
            design: {
              primaryColor: "#C28B12",
              secondaryColor: "#754922",
              backgroundColor: "#FFF5E4",
            },
          }}
          preview={true}
          previewStartClosed={false}
          forceWebGLFallback={true}
        />
      </MemoryRouter>
    );

    // Editable palette token overrides applied as CSS custom properties on root element
    const root = screen.getByTestId("angkor-sunrise-root");
    expect(root.style.getPropertyValue("--tpl-primary")).toBe("#C28B12");
    expect(root.style.getPropertyValue("--tpl-secondary")).toBe("#754922");
    expect(root.style.getPropertyValue("--tpl-bg")).toBe("#FFF5E4");

    // Gallery Lightbox keyboard navigation (ArrowRight + Escape)
    fireEvent.click(screen.getByTestId("asr-gallery-item-0"));
    const lightbox = screen.getByTestId("asr-lightbox");
    expect(lightbox).toBeInTheDocument();
    expect(lightbox).toHaveTextContent("1 / 6");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByTestId("asr-lightbox")).toHaveTextContent("2 / 6");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("asr-lightbox")).toBeNull();

    // Demo RSVP form + wish submission
    const form = screen.getByTestId("asr-demo-rsvp-form");
    const nameInput = form.querySelector('input[type="text"]');
    const wishTextarea = form.querySelector("textarea");
    const maybeRadio = form.querySelector('input[value="MAYBE"]');
    const cannotRadio = form.querySelector('input[value="NOT_ATTENDING"]');

    fireEvent.click(cannotRadio);
    expect(form.querySelector('input[type="number"]')).toBeNull();

    fireEvent.click(maybeRadio);
    expect(form.querySelector('input[type="number"]')).not.toBeNull();

    fireEvent.change(nameInput, { target: { value: "លោក ម៉េង ហួត" } });
    fireEvent.change(wishTextarea, { target: { value: "ជូនពរគូស្វាមីភរិយាមានសុភមង្គល!" } });
    fireEvent.submit(form);

    expect(screen.getByTestId("asr-rsvp-success")).toBeInTheDocument();
    expect(document.querySelector('[data-section-key="wishes"]')).toHaveTextContent(
      "ជូនពរគូស្វាមីភរិយាមានសុភមង្គល!"
    );
  });

  it("evaluates all 5 Angkor Sunrise scroll stations deterministically from manual progress", () => {
    expect(SUNRISE_STATIONS).toHaveLength(5);

    const startPose = evaluateSunrisePose(0);
    expect(startPose.stationIndex).toBe(-1);

    SUNRISE_STATIONS.forEach((station, idx) => {
      const pose = evaluateSunrisePose(station.centerT);
      expect(pose.stationIndex).toBe(idx);
      expect(pose.stationArrived).toBe(true);
    });

    // Aspect-aware FOV and portrait pullback for mobile vs desktop
    expect(getSunriseCameraFov(390 / 844)).toBeGreaterThan(getSunriseCameraFov(1440 / 900));
    const desktopGate = evaluateSunrisePose(0, { isGate: true, aspect: 1440 / 900 });
    const mobileGate = evaluateSunrisePose(0, { isGate: true, aspect: 390 / 844 });
    expect(mobileGate.pos[2]).toBeGreaterThan(desktopGate.pos[2]);
    const desktopFinale = evaluateSunrisePose(0.96, { aspect: 1440 / 900 });
    const mobileFinale = evaluateSunrisePose(0.96, { aspect: 390 / 844 });
    expect(mobileFinale.pos[2]).toBeGreaterThan(desktopFinale.pos[2]);
  });

  it("shows cover-gate GLB loading progress without blocking Open/Skip and updates data-temple-source to glb on load", () => {
    let capturedCallbacks = null;
    const mockCtx = createMockSceneCtx();
    createAngkorSunriseScene.mockImplementation((_canvas, _palette, _urls, options) => {
      capturedCallbacks = options;
      options?.onLoadProgress?.(0);
      return mockCtx;
    });

    const onOpen = vi.fn();
    const onSkip = vi.fn();
    const { unmount } = render(
      <AngkorSunrise3DStage
        model={{
          title: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
          subtitle: "Angkor Sunrise 3D",
          groomName: "សុខ ដារ៉ា",
          brideName: "ចាន់ ស្រីមុំ",
          flatScheduleItems: [],
          giftAccounts: [],
          gallery: [],
          wishes: [],
        }}
        english={true}
        isOpen={false}
        onOpen={onOpen}
        onSkip={onSkip}
        webglSupported={true}
        reducedMotion={false}
      />
    );

    const stage = screen.getByTestId("angkor-sunrise-stage");
    expect(stage).toHaveAttribute("data-temple-source", "loading");

    const progressEl = screen.getByTestId("angkor-sunrise-model-progress");
    expect(progressEl).toHaveAttribute("role", "progressbar");
    expect(progressEl).toHaveAttribute("aria-valuenow", "0");

    // Open and Skip controls stay immediately clickable while GLB is downloading
    expect(screen.getByTestId("angkor-sunrise-open-btn")).not.toBeDisabled();
    expect(screen.getByTestId("angkor-sunrise-skip-btn")).not.toBeDisabled();

    act(() => {
      capturedCallbacks?.onLoadProgress?.(54);
    });
    expect(screen.getByTestId("angkor-sunrise-model-progress")).toHaveAttribute(
      "aria-valuenow",
      "54"
    );
    expect(screen.getByTestId("angkor-sunrise-model-progress")).toHaveTextContent("54%");

    act(() => {
      capturedCallbacks?.onModelReady?.({ source: "glb" });
    });
    expect(stage).toHaveAttribute("data-temple-source", "glb");
    expect(screen.queryByTestId("angkor-sunrise-model-progress")).toBeNull();

    fireEvent.click(screen.getByTestId("angkor-sunrise-open-btn"));
    expect(onOpen).toHaveBeenCalledTimes(1);

    unmount();
    expect(mockCtx.dispose).toHaveBeenCalledTimes(1);
  });

  it("falls back gracefully to procedural Angkor temple with zero errors if GLB fails to load", () => {
    let capturedCallbacks = null;
    const mockCtx = createMockSceneCtx();
    createAngkorSunriseScene.mockImplementation((_canvas, _palette, _urls, options) => {
      capturedCallbacks = options;
      options?.onLoadProgress?.(12);
      return mockCtx;
    });

    const { unmount } = render(
      <AngkorSunrise3DStage
        model={{
          title: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
          subtitle: "Angkor Sunrise 3D",
          groomName: "សុខ ដារ៉ា",
          brideName: "ចាន់ ស្រីមុំ",
          flatScheduleItems: [],
          giftAccounts: [],
          gallery: [],
          wishes: [],
        }}
        isOpen={false}
        webglSupported={true}
        reducedMotion={false}
      />
    );

    const stage = screen.getByTestId("angkor-sunrise-stage");
    expect(stage).toHaveAttribute("data-temple-source", "loading");
    expect(screen.getByTestId("angkor-sunrise-model-progress")).toBeInTheDocument();

    act(() => {
      capturedCallbacks?.onModelReady?.({ source: "procedural" });
    });
    expect(stage).toHaveAttribute("data-temple-source", "procedural");
    expect(screen.queryByTestId("angkor-sunrise-model-progress")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-canvas")).toBeInTheDocument();

    // Late callback after unmount must not throw
    unmount();
    expect(() => {
      capturedCallbacks?.onLoadProgress?.(90);
      capturedCallbacks?.onModelReady?.({ source: "glb" });
    }).not.toThrow();
  });

  it("frames the 3 remaining 3D station signs straight-on with zero pitch skew, leaves Station 3 open over the temple, and uses >=1024px sign canvases", () => {
    expect(SIGN_CANVAS_WIDTH).toBeGreaterThanOrEqual(1024);
    expect(SIGN_CANVAS_HEIGHT).toBeGreaterThanOrEqual(1024);

    const aspects = [1440 / 900, 390 / 844];
    expect(getSignWorldPose("gallery", aspects[0])).toBeNull();

    [
      ["program", 0],
      ["khqr", 1],
      ["wishes", 3],
    ].forEach(([stationId, idx]) => {
      const station = SUNRISE_STATIONS[idx];
      aspects.forEach((aspect) => {
        const expected = getSignWorldPose(stationId, aspect);
        const pose = evaluateSunrisePose(station.centerT, { aspect });
        expect(pose.stationIndex).toBe(idx);
        expect(pose.stationArrived).toBe(true);
        // Zero pitch skew: camera.y === lookAt.y identically
        expect(pose.pos[1]).toBeCloseTo(pose.lookAt[1], 5);
        // Camera positioned directly along outward sign normal
        const dx = pose.pos[0] - pose.lookAt[0];
        const dz = pose.pos[2] - pose.lookAt[2];
        const dist = Math.hypot(dx, dz);
        expect(dist).toBeGreaterThan(2.5);
        expect(dx / dist).toBeCloseTo(expected.normal[0], 5);
        expect(dz / dist).toBeCloseTo(expected.normal[2], 5);
      });
    });

    // Station 3 (Gallery carousel) frames the open centered causeway facing Angkor Wat
    aspects.forEach((aspect) => {
      const pose = evaluateSunrisePose(SUNRISE_STATIONS[2].centerT, { aspect });
      expect(pose.stationIndex).toBe(2);
      expect(pose.stationArrived).toBe(true);
      expect(pose.pos[0]).toBeCloseTo(0, 5);
      expect(pose.lookAt[0]).toBeCloseTo(0, 5);
    });

    // Khmer-safe word wrap preserves clusters and stays within maxLines
    const mockCtx = { measureText: (s) => ({ width: s.length * 18 }) };
    const wrapped = wrapKhmerText(
      mockCtx,
      "សូមជូនពរដល់គូស្វាមីភរិយាថ្មី សុខ ដារ៉ា និង ចាន់ ស្រីមុំ ស្រឡាញ់គ្នាជារៀងរហូត",
      240,
      3
    );
    expect(wrapped.length).toBeGreaterThan(1);
    expect(wrapped.length).toBeLessThanOrEqual(3);
  });

  it("renders zero HTML .asr-station-card overlays at Stations 1-5 and updates 3D sign textures dynamically on prev/next, bank switch, and Save QR", () => {
    const mockCtx = createMockSceneCtx();
    createAngkorSunriseScene.mockImplementation((_canvas, _palette, _urls, options) => {
      options?.onModelReady?.({ source: "glb" });
      return mockCtx;
    });

    const onSaveQr = vi.fn();
    const onSelectGalleryImage = vi.fn();
    const onJumpToFlat = vi.fn();

    render(
      <AngkorSunrise3DStage
        model={{
          title: ANGKOR_SUNRISE_3D_TEMPLATE.title,
          subtitle: ANGKOR_SUNRISE_3D_TEMPLATE.subtitle,
          groomName: ANGKOR_SUNRISE_3D_TEMPLATE.groomName,
          brideName: ANGKOR_SUNRISE_3D_TEMPLATE.brideName,
          dateText: ANGKOR_SUNRISE_3D_TEMPLATE.dateText,
          venueName: ANGKOR_SUNRISE_3D_TEMPLATE.venueName,
          flatScheduleItems: ANGKOR_SUNRISE_3D_TEMPLATE.schedule,
          giftAccounts: ANGKOR_SUNRISE_3D_TEMPLATE.gift,
          gallery: ANGKOR_SUNRISE_3D_TEMPLATE.gallery,
          wishes: ANGKOR_SUNRISE_3D_TEMPLATE.wishes,
        }}
        isOpen={true}
        webglSupported={true}
        reducedMotion={false}
        onSaveQr={onSaveQr}
        onSelectGalleryImage={onSelectGalleryImage}
        onJumpToFlat={onJumpToFlat}
      />
    );

    // Initial 3D sign texture updates fired for the 3 sign stations (program, khqr, wishes)
    expect(mockCtx.updateProgramSign).toHaveBeenCalledWith(
      expect.objectContaining({
        items: expect.arrayContaining([expect.objectContaining({ title: expect.any(String) })]),
      })
    );
    expect(mockCtx.updateProgramSign.mock.calls.at(-1)[0].items).toHaveLength(5);
    expect(mockCtx.updateKhqrSign).toHaveBeenCalledWith(
      expect.objectContaining({
        hasGift: true,
        bank: "ABA Bank · KHQR",
        qrDataUrl: expect.stringContaining("data:image/svg+xml"),
      })
    );
    expect(mockCtx.updateGallerySign).not.toHaveBeenCalled();
    expect(mockCtx.updateWishesSign).toHaveBeenCalledWith(
      expect.objectContaining({
        message: ANGKOR_SUNRISE_3D_TEMPLATE.wishes[0].message,
        author: ANGKOR_SUNRISE_3D_TEMPLATE.wishes[0].guestName,
      })
    );

    // Station 1 (Program): zero floating .asr-station-card
    fireEvent.click(screen.getByTestId("angkor-sunrise-dot-program"));
    expect(screen.getByTestId("angkor-sunrise-station-program")).toBeInTheDocument();
    expect(document.querySelectorAll(".asr-station-card")).toHaveLength(0);

    // Station 2 (KHQR): zero floating card, bank switch updates 3D sign, Save QR calls onSaveQr
    fireEvent.click(screen.getByTestId("angkor-sunrise-dot-khqr"));
    expect(screen.getByTestId("angkor-sunrise-station-khqr")).toBeInTheDocument();
    expect(document.querySelectorAll(".asr-station-card")).toHaveLength(0);

    fireEvent.click(screen.getByTestId("angkor-sunrise-khqr-bank-1"));
    expect(mockCtx.updateKhqrSign.mock.calls.at(-1)[0]).toMatchObject({
      hasGift: true,
      bank: "Bakong · KHQR",
    });

    fireEvent.click(screen.getByTestId("angkor-sunrise-station-save-qr"));
    expect(onSaveQr).toHaveBeenCalledWith(
      expect.objectContaining({ id: "asr-khqr-khr", bank: "Bakong · KHQR" })
    );

    // Station 3 (Gallery carousel): zero floating .asr-station-card, carousel renders 3 peeks, Next cycles 1/6 -> 2/6, Zoom opens lightbox
    fireEvent.click(screen.getByTestId("angkor-sunrise-dot-gallery"));
    expect(screen.getByTestId("angkor-sunrise-station-gallery")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-gallery-carousel")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-prev")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-center")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-next")).toBeInTheDocument();
    expect(document.querySelectorAll(".asr-station-card")).toHaveLength(0);
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-next"));
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("2 / 6");
    expect(mockCtx.updateGallerySign).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("angkor-sunrise-station-photo-btn"));
    expect(onSelectGalleryImage).toHaveBeenCalledWith(1);

    // Station 4 (Wishes): zero floating card, Next cycles 1/3 -> 2/3 & updates 3D sign
    fireEvent.click(screen.getByTestId("angkor-sunrise-dot-wishes"));
    expect(screen.getByTestId("angkor-sunrise-station-wishes")).toBeInTheDocument();
    expect(document.querySelectorAll(".asr-station-card")).toHaveLength(0);
    expect(screen.getByTestId("angkor-sunrise-wish-counter")).toHaveTextContent("1 / 3");

    fireEvent.click(screen.getByTestId("angkor-sunrise-wish-next"));
    expect(screen.getByTestId("angkor-sunrise-wish-counter")).toHaveTextContent("2 / 3");
    expect(mockCtx.updateWishesSign.mock.calls.at(-1)[0]).toMatchObject({
      message: ANGKOR_SUNRISE_3D_TEMPLATE.wishes[1].message,
      author: ANGKOR_SUNRISE_3D_TEMPLATE.wishes[1].guestName,
    });

    // Station 5 (Finale): zero floating card, large centered golden finale banner + Enter button works
    fireEvent.click(screen.getByTestId("angkor-sunrise-dot-towers"));
    const finaleBanner = screen.getByTestId("angkor-sunrise-finale-banner");
    expect(finaleBanner).toBeInTheDocument();
    expect(finaleBanner.querySelector(".asr-finale-center .asr-finale-names")).not.toBeNull();
    expect(document.querySelectorAll(".asr-station-card")).toHaveLength(0);
    fireEvent.click(screen.getByTestId("angkor-sunrise-enter-btn"));
    expect(onJumpToFlat).toHaveBeenCalledTimes(1);
  });

  it("caps gold dust particles at 30 on mobile (<=480px) and 60 on desktop and exposes DOM motion attributes", () => {
    expect(getGoldDustCap(390)).toBe(GOLD_DUST_CAP_MOBILE);
    expect(getGoldDustCap(480)).toBe(30);
    expect(getGoldDustCap(481)).toBe(GOLD_DUST_CAP_DESKTOP);
    expect(getGoldDustCap(1440)).toBe(60);

    const origWidth = window.innerWidth;
    try {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
      createAngkorSunriseScene.mockImplementation((_canvas, _palette, _urls, options) => ({
        ...createMockSceneCtx(),
        particleCount: getGoldDustCap(options?.viewportWidth),
      }));

      const { unmount: unmountMobile } = render(
        <AngkorSunrise3DStage
          model={{
            title: "សិរីមង្គល",
            groomName: "សុខ ដារ៉ា",
            brideName: "ចាន់ ស្រីមុំ",
          }}
          isOpen={false}
          webglSupported={true}
          reducedMotion={false}
        />
      );
      const mobileStage = screen.getByTestId("angkor-sunrise-stage");
      expect(mobileStage).toHaveAttribute("data-ambient-motion", "active");
      expect(mobileStage).toHaveAttribute("data-dust-count", "30");
      unmountMobile();

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
      render(
        <AngkorSunrise3DStage
          model={{
            title: "សិរីមង្គល",
            groomName: "សុខ ដារ៉ា",
            brideName: "ចាន់ ស្រីមុំ",
          }}
          isOpen={false}
          webglSupported={true}
          reducedMotion={false}
        />
      );
      const desktopStage = screen.getByTestId("angkor-sunrise-stage");
      expect(desktopStage).toHaveAttribute("data-ambient-motion", "active");
      expect(desktopStage).toHaveAttribute("data-dust-count", "60");
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: origWidth });
    }
  });

  it("disables all ambient animations under prefers-reduced-motion and holds sunrise at settled bright dawn", () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((type) =>
      type === "webgl2" ? { getExtension: () => ({ loseContext: vi.fn() }) } : null
    );
    createAngkorSunriseScene.mockImplementation(() => createMockSceneCtx());

    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout tpl={ANGKOR_SUNRISE_3D_TEMPLATE} />
      </MemoryRouter>
    );

    const stage = screen.getByTestId("angkor-sunrise-stage");
    expect(stage).toHaveAttribute("data-ambient-motion", "reduced");
    expect(stage).toHaveAttribute("data-dust-count", "0");
    expect(stage).toHaveAttribute("data-webgl-fallback", "false");
    expect(stage).toHaveAttribute("data-fallback-reason", "none");
    expect(stage).toHaveClass("is-reduced-motion");

    const settled = evaluateSunriseState(SUNRISE_DURATION_SEC, false);
    expect(evaluateSunriseState(0, true)).toEqual(settled);
    expect(evaluatePalmSway(5, 1.2, true)).toEqual({ rotZ: 0, rotX: 0 });
    expect(evaluateLotusMotion(5, 1.2, 1, true)).toEqual({ yOffset: 0, rotYOffset: 0 });
    expect(evaluateSignArrivalState(0.2, false, true)).toEqual({ scale: 1, glowBoost: 0 });
    expect(evaluateGateIdleOffset(6, false, true)).toEqual({
      posOffset: [0, 0, 0],
      lookOffset: [0, 0, 0],
    });
  });

  it("progresses sunrise cleanly over 0->20s and holds afterward", () => {
    const t0 = evaluateSunriseState(0, false);
    const t4 = evaluateSunriseState(4, false);
    const t20 = evaluateSunriseState(20, false);
    const t45 = evaluateSunriseState(45, false);

    expect(t0.progress).toBe(0);
    expect(t4.progress).toBeGreaterThan(t0.progress);
    expect(t4.progress).toBeLessThan(1);
    expect(t4.sunY).toBeGreaterThan(t0.sunY);
    expect(t20.sunY).toBeGreaterThan(t4.sunY);
    expect(t20.goldOpacity).toBeGreaterThan(t4.goldOpacity);
    expect(t20.hemiIntensity).toBeGreaterThan(t0.hemiIntensity);
    expect(t20.sunKeyIntensity).toBeGreaterThan(t0.sunKeyIntensity);
    expect(t20.isSettled).toBe(true);
    expect(t45).toEqual(t20);
  });

  it("bounds palm sway (±2deg), lotus bob (±0.05), sign arrival (0.96->1 + one-shot glow), and gate idle push-in", () => {
    for (let s = 0; s <= 40; s++) {
      const sway = evaluatePalmSway(s * 0.45, 0.7, false);
      expect(Math.abs(sway.rotZ)).toBeLessThanOrEqual(PALM_SWAY_MAX_RAD + 1e-6);
      expect(Math.abs(sway.rotX)).toBeLessThanOrEqual(PALM_SWAY_MAX_RAD + 1e-6);

      const lotusA = evaluateLotusMotion(s * 0.35, 0.4, 1, false);
      const lotusB = evaluateLotusMotion(s * 0.35, 2.2, -1, false);
      expect(Math.abs(lotusA.yOffset)).toBeLessThanOrEqual(LOTUS_BOB_AMPLITUDE + 1e-6);
      expect(Math.abs(lotusB.yOffset)).toBeLessThanOrEqual(LOTUS_BOB_AMPLITUDE + 1e-6);
    }
    expect(evaluateLotusMotion(3, 0.2, 1, false).rotYOffset).not.toBeCloseTo(
      evaluateLotusMotion(0, 0.2, 1, false).rotYOffset,
      3
    );

    expect(evaluateSignArrivalState(0, false, false)).toEqual({
      scale: SIGN_ARRIVAL_SCALE_START,
      glowBoost: 0,
    });
    const arrivedStart = evaluateSignArrivalState(0, true, false);
    const arrivedMid = evaluateSignArrivalState(SIGN_GLOW_DURATION_SEC * 0.5, true, false);
    const arrivedDone = evaluateSignArrivalState(
      Math.max(SIGN_ARRIVAL_DURATION_SEC, SIGN_GLOW_DURATION_SEC) + 0.1,
      true,
      false
    );
    expect(arrivedStart.scale).toBeCloseTo(SIGN_ARRIVAL_SCALE_START, 5);
    expect(arrivedMid.glowBoost).toBeGreaterThan(0.5);
    expect(arrivedDone.scale).toBeCloseTo(1, 5);
    expect(arrivedDone.glowBoost).toBe(0);

    const idle0 = evaluateSunrisePose(0, { isGate: true, aspect: 1440 / 900, idleTimeSec: 0 });
    const idleMid = evaluateSunrisePose(0, { isGate: true, aspect: 1440 / 900, idleTimeSec: 8 });
    expect(idleMid.pos[2]).toBeLessThan(idle0.pos[2]);
  });
});
