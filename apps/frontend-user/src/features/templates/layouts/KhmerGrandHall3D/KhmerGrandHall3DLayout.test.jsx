import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import KhmerGrandHall3DLayout from "./KhmerGrandHall3DLayout";
import GrandHall3DStage from "./GrandHall3DStage";
import { KHMER_GRAND_HALL_3D_TEMPLATE } from "./khmerGrandHall3dData";
import {
  TOUR_STOPS,
  TOUR_TOTAL_SECONDS,
  createGrandHallWebGLRenderer,
  createKhmerGrandHallScene,
  detectWebGLSupport,
  evaluateTourPose,
  getHallCameraFov,
} from "./hallGeometry";
import { getDedicatedTemplateComponent } from "../../registry/templateRegistry";
import { templateCapabilities } from "../../registry/templateCapabilities";

vi.mock("./hallGeometry", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    createKhmerGrandHallScene: vi.fn((...args) => actual.createKhmerGrandHallScene(...args)),
  };
});

function createMockHallCtx() {
  return {
    scene: {},
    camera: {
      aspect: 16 / 9,
      fov: 46,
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
    chandeliers: [],
    lowEnd: false,
    lightCount: 3,
    updateProgramSign: vi.fn(),
    updateKhqrSign: vi.fn(),
    updateGallerySign: vi.fn(),
    updateWishesSign: vi.fn(),
    dispose: vi.fn(),
  };
}

describe("KhmerGrandHall3D Wedding Template", () => {
  beforeEach(() => {
    vi.useFakeTimers();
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
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    createKhmerGrandHallScene.mockReset();
    vi.useRealTimers();
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });

  it("registers khmer-grand-hall-3d and KHMER_GRAND_HALL_3D in templateRegistry without numeric collision", () => {
    expect(getDedicatedTemplateComponent({ slug: "khmer-grand-hall-3d" })).toBeTruthy();
    expect(getDedicatedTemplateComponent({ code: "KHMER_GRAND_HALL_3D" })).toBeTruthy();
    expect(getDedicatedTemplateComponent({ slug: "khmer-grand-hall-3d", id: 1 })).toBe(
      getDedicatedTemplateComponent({ code: "KHMER_GRAND_HALL_3D" })
    );

    const caps = templateCapabilities({ code: "khmer-grand-hall-3d" });
    expect(caps).toMatchObject({
      familyLayout: true,
      khqr: true,
      story: true,
      schedule: true,
      countdown: true,
      appearance: true,
    });
  });

  it("renders readable couple names & date on the cover gate first frame and Skip jumps straight to flat pages", () => {
    render(
      <MemoryRouter>
        <KhmerGrandHall3DLayout
          tpl={KHMER_GRAND_HALL_3D_TEMPLATE}
          content={KHMER_GRAND_HALL_3D_TEMPLATE}
          forceWebGLFallback={true}
        />
      </MemoryRouter>
    );

    expect(screen.getByTestId("khmer-grand-hall-track")).toHaveAttribute("data-autoplay", "false");
    expect(screen.getByTestId("khmer-grand-hall-gate")).toBeInTheDocument();
    expect(screen.getByTestId("khmer-grand-hall-cover-names")).toHaveTextContent("សុខ ដារ៉ា");
    expect(screen.getByTestId("khmer-grand-hall-cover-names")).toHaveTextContent("ចាន់ ស្រីមុំ");
    expect(screen.getByTestId("khmer-grand-hall-cover-date")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    // Clicking Skip immediately unlocks scroll and mounts all flat pages
    fireEvent.click(screen.getByTestId("khmer-grand-hall-skip-btn"));
    expect(screen.queryByTestId("khmer-grand-hall-gate")).toBeNull();
    expect(screen.getByTestId("khmer-grand-hall-flat-pages")).toBeInTheDocument();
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
  });

  it("falls back cleanly when WebGL is unavailable and transitions from curtain to flat hero", () => {
    render(
      <MemoryRouter>
        <KhmerGrandHall3DLayout
          tpl={KHMER_GRAND_HALL_3D_TEMPLATE}
          content={KHMER_GRAND_HALL_3D_TEMPLATE}
          forceWebGLFallback={true}
        />
      </MemoryRouter>
    );

    const stage = screen.getByTestId("khmer-grand-hall-stage");
    expect(stage.getAttribute("data-webgl-fallback")).toBe("true");
    expect(stage.getAttribute("data-fallback-reason")).toBe("forced");
    expect(screen.queryByTestId("khmer-grand-hall-canvas")).toBeNull();
    expect(screen.getByTestId("khmer-grand-hall-fallback")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("khmer-grand-hall-open-btn"));
    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.getByTestId("khmer-grand-hall-flat-pages")).toBeInTheDocument();
    expect(screen.getByTestId("kgh-hero-names")).toHaveTextContent("សុខ ដារ៉ា");
    expect(screen.getByTestId("kgh-parents-section")).toBeInTheDocument();
    expect(screen.getByTestId("kgh-map-link")).toHaveAttribute("href", expect.stringContaining("Battambang"));
  });

  it("keeps calm static 3D under prefers-reduced-motion when WebGL2 is available, and skips straight to flat pages when WebGL2 is unavailable", () => {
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

    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation((type) =>
        type === "webgl2" ? { getExtension: () => ({ loseContext: vi.fn() }) } : null
      );
    createKhmerGrandHallScene.mockImplementation(() => createMockHallCtx());

    const { unmount } = render(
      <MemoryRouter>
        <KhmerGrandHall3DLayout tpl={KHMER_GRAND_HALL_3D_TEMPLATE} />
      </MemoryRouter>
    );

    const staticStage = screen.getByTestId("khmer-grand-hall-stage");
    expect(staticStage).toHaveAttribute("data-webgl-fallback", "false");
    expect(staticStage).toHaveAttribute("data-fallback-reason", "none");
    expect(staticStage).toHaveAttribute("data-ambient-motion", "reduced");
    expect(staticStage.className).toContain("is-reduced-motion");
    expect(document.querySelector("canvas")).not.toBeNull();
    unmount();

    getContextSpy.mockReturnValue(null);
    render(
      <MemoryRouter>
        <KhmerGrandHall3DLayout tpl={KHMER_GRAND_HALL_3D_TEMPLATE} />
      </MemoryRouter>
    );

    expect(screen.getByTestId("khmer-grand-hall-stage")).toHaveAttribute(
      "data-webgl-fallback",
      "true"
    );
    expect(screen.getByTestId("khmer-grand-hall-stage")).toHaveAttribute(
      "data-fallback-reason",
      "no-webgl2"
    );
    fireEvent.click(screen.getByTestId("khmer-grand-hall-open-btn"));
    expect(screen.getByTestId("khmer-grand-hall-flat-pages")).toBeInTheDocument();
  });

  it("hides empty gallery, wishes, schedule, story, and gift cleanly in hosted mode and renders hosted RSVP slot", () => {
    render(
      <MemoryRouter>
        <KhmerGrandHall3DLayout
          tpl={KHMER_GRAND_HALL_3D_TEMPLATE}
          content={{
            groomName: "ហេង វិសាល",
            brideName: "សុវណ្ណ លីដា",
            venueName: "សាលពិធីបាត់ដំបង",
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
        </KhmerGrandHall3DLayout>
      </MemoryRouter>
    );

    expect(screen.getByTestId("kgh-hero-names")).toHaveTextContent("ហេង វិសាល");
    expect(screen.getByTestId("kgh-hero-names")).toHaveTextContent("សុវណ្ណ លីដា");
    expect(document.querySelector('[data-section-key="gallery"]')).toBeNull();
    expect(document.querySelector('[data-section-key="schedule"]')).toBeNull();
    expect(document.querySelector('[data-section-key="story"]')).toBeNull();
    expect(document.querySelector('[data-section-key="gift"]')).toBeNull();
    expect(document.querySelector('[data-section-key="wishes"]')).toBeNull();
    expect(screen.getByTestId("hosted-rsvp-slot")).toBeInTheDocument();
  });

  it("supports Demo RSVP with Attending / Not Sure / Cannot Attend and appends wish to guestbook", () => {
    render(
      <MemoryRouter>
        <KhmerGrandHall3DLayout
          tpl={KHMER_GRAND_HALL_3D_TEMPLATE}
          preview={true}
          previewStartClosed={false}
          forceWebGLFallback={true}
        />
      </MemoryRouter>
    );

    const form = screen.getByTestId("kgh-demo-rsvp-form");
    const nameInput = form.querySelector('input[type="text"]');
    const wishTextarea = form.querySelector("textarea");
    const maybeRadio = form.querySelector('input[value="MAYBE"]');

    fireEvent.change(nameInput, { target: { value: "លោក ម៉េង ហួត" } });
    fireEvent.click(maybeRadio);
    fireEvent.change(wishTextarea, { target: { value: "ជូនពរគូស្វាមីភរិយាមានសុភមង្គល!" } });
    fireEvent.submit(form);

    expect(screen.getByTestId("kgh-rsvp-success")).toBeInTheDocument();
    expect(document.querySelector('[data-section-key="wishes"]')).toHaveTextContent("ជូនពរគូស្វាមីភរិយាមានសុភមង្គល!");
  });

  it("choreographs 4 stations + stage push-in within 25s max tour duration", () => {
    expect(TOUR_STOPS).toHaveLength(5);
    expect(TOUR_TOTAL_SECONDS).toBeLessThanOrEqual(25);

    const curtain = evaluateTourPose(0.8);
    expect(curtain.phase).toBe("curtain");

    const glide = evaluateTourPose(3.2);
    expect(glide.phase).toBe("glide");

    const program = evaluateTourPose(8.2);
    expect(program.stationIndex).toBe(0);
    expect(program.stationArrived).toBe(true);

    const khqr = evaluateTourPose(12.2);
    expect(khqr.stationIndex).toBe(1);
    expect(khqr.stationArrived).toBe(true);

    const gallery = evaluateTourPose(16.2);
    expect(gallery.stationIndex).toBe(2);
    expect(gallery.stationArrived).toBe(true);

    const wishes = evaluateTourPose(20.0);
    expect(wishes.stationIndex).toBe(3);
    expect(wishes.stationArrived).toBe(true);

    const stage = evaluateTourPose(24.0);
    expect(stage.stationIndex).toBe(4);
    expect(stage.stationArrived).toBe(true);
    expect(getHallCameraFov(16 / 9)).toBe(46);
    expect(getHallCameraFov(390 / 844)).toBe(66);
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
        <KhmerGrandHall3DLayout tpl={KHMER_GRAND_HALL_3D_TEMPLATE} />
      </MemoryRouter>
    );

    const stage = screen.getByTestId("khmer-grand-hall-stage");
    expect(stage).toHaveAttribute("data-webgl-fallback", "true");
    expect(stage).toHaveAttribute("data-fallback-reason", "no-webgl2");
    expect(document.querySelector("canvas")).toBeNull();
  });

  it("createGrandHallWebGLRenderer retries with safe default attributes when high-performance throws", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const strictError = new Error("high-performance rejected");
    const safeInstance = { kind: "safe-hall-renderer" };
    const calls = [];
    const MockRenderer = vi.fn(function (opts) {
      calls.push(opts);
      if (calls.length === 1) throw strictError;
      return safeInstance;
    });
    const fakeCanvas = document.createElement("canvas");

    const result = createGrandHallWebGLRenderer(fakeCanvas, false, MockRenderer);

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
      "[KhmerGrandHall3D] Retrying WebGLRenderer with safe attributes:",
      strictError
    );
  });

  it("logs console.warn, reports init-error, and avoids double detectWebGLSupport when scene init throws", () => {
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation(() => ({
        getExtension: () => ({ loseContext: vi.fn() }),
      }));
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const initError = new Error("Simulated hall WebGL failure");
    createKhmerGrandHallScene.mockImplementation(() => {
      throw initError;
    });

    render(
      <MemoryRouter>
        <KhmerGrandHall3DLayout tpl={KHMER_GRAND_HALL_3D_TEMPLATE} />
      </MemoryRouter>
    );

    expect(getContextSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith("[KhmerGrandHall3D] WebGL scene init failed:", initError);
    expect(screen.getByTestId("khmer-grand-hall-stage")).toHaveAttribute(
      "data-fallback-reason",
      "init-error"
    );
  });

  it("renders zero .kgh-station-card overlays, updates all 4 in-world canvas signs, and guards double-tap open", () => {
    const mockCtx = createMockHallCtx();
    createKhmerGrandHallScene.mockImplementation(() => mockCtx);
    const onGateOpened = vi.fn();
    const onSelectGalleryImage = vi.fn();
    const onSaveQr = vi.fn();

    render(
      <GrandHall3DStage
        model={{
          ...KHMER_GRAND_HALL_3D_TEMPLATE,
          flatScheduleItems: KHMER_GRAND_HALL_3D_TEMPLATE.schedule || [],
          giftAccounts: KHMER_GRAND_HALL_3D_TEMPLATE.gift || [],
          gallery: KHMER_GRAND_HALL_3D_TEMPLATE.gallery || [],
          tokens: { primary: "", secondary: "", background: "" },
        }}
        displayedWishes={KHMER_GRAND_HALL_3D_TEMPLATE.wishes || []}
        webglSupported={true}
        onGateOpened={onGateOpened}
        onSelectGalleryImage={onSelectGalleryImage}
        onSaveQr={onSaveQr}
      />
    );

    expect(screen.getByTestId("khmer-grand-hall-stage")).toHaveAttribute(
      "data-fallback-reason",
      "none"
    );
    expect(mockCtx.updateProgramSign).toHaveBeenCalled();
    expect(mockCtx.updateKhqrSign).toHaveBeenCalled();
    expect(mockCtx.updateGallerySign).toHaveBeenCalled();
    expect(mockCtx.updateWishesSign).toHaveBeenCalled();

    // Rapid double-click calls onGateOpened only once
    const openBtn = screen.getByTestId("khmer-grand-hall-open-btn");
    fireEvent.click(openBtn);
    fireEvent.click(openBtn);
    expect(onGateOpened).toHaveBeenCalledTimes(1);

    // Cycle through all 5 station dots: zero .kgh-station-card anywhere
    for (const id of ["program", "khqr", "gallery", "wishes", "stage"]) {
      fireEvent.click(screen.getByTestId(`khmer-grand-hall-dot-${id}`));
      expect(screen.getByTestId(`khmer-grand-hall-station-${id}`)).toBeInTheDocument();
      expect(document.querySelector(".kgh-station-card")).toBeNull();
    }
    expect(screen.getByTestId("khmer-grand-hall-finale-banner")).toBeInTheDocument();

    // Trigger KHQR Save QR & Gallery Zoom
    fireEvent.click(screen.getByTestId("khmer-grand-hall-dot-khqr"));
    const saveQrBtn = screen.queryByTestId("khmer-grand-hall-station-save-qr");
    if (saveQrBtn) {
      fireEvent.click(saveQrBtn);
      expect(onSaveQr).toHaveBeenCalledTimes(1);
    }

    fireEvent.click(screen.getByTestId("khmer-grand-hall-dot-gallery"));
    const zoomBtn = screen.queryByTestId("khmer-grand-hall-gallery-zoom");
    if (zoomBtn) {
      fireEvent.click(zoomBtn);
      expect(onSelectGalleryImage).toHaveBeenCalledWith(0);
    }
  });
});
