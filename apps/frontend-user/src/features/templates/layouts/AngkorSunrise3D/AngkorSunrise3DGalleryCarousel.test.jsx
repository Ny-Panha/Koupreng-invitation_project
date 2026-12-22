import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AngkorSunrise3DStage from "./AngkorSunrise3DStage";
import { ANGKOR_SUNRISE_3D_TEMPLATE } from "./angkorSunrise3dData";
import {
  SIGN_PROPS_CONFIG,
  SUNRISE_STATIONS,
  createAngkorSunriseScene,
  evaluateSunrisePose,
  getSignWorldPose,
} from "./sunriseGeometry";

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
    particleCount: 60,
    updateProgramSign: vi.fn(),
    updateKhqrSign: vi.fn(),
    updateGallerySign: vi.fn(() => null),
    updateWishesSign: vi.fn(),
    updateAmbient: vi.fn(),
    dispose: vi.fn(),
  };
}

function buildModel(gallery = ANGKOR_SUNRISE_3D_TEMPLATE.gallery) {
  return {
    title: ANGKOR_SUNRISE_3D_TEMPLATE.title,
    subtitle: ANGKOR_SUNRISE_3D_TEMPLATE.subtitle,
    groomName: ANGKOR_SUNRISE_3D_TEMPLATE.groomName,
    brideName: ANGKOR_SUNRISE_3D_TEMPLATE.brideName,
    dateText: ANGKOR_SUNRISE_3D_TEMPLATE.dateText,
    venueName: ANGKOR_SUNRISE_3D_TEMPLATE.venueName,
    flatScheduleItems: ANGKOR_SUNRISE_3D_TEMPLATE.schedule,
    giftAccounts: ANGKOR_SUNRISE_3D_TEMPLATE.gift,
    gallery,
    wishes: ANGKOR_SUNRISE_3D_TEMPLATE.wishes,
  };
}

describe("AngkorSunrise3D Station 3 Floating Gallery Carousel", () => {
  let mockCtx;

  beforeEach(() => {
    mockCtx = createMockSceneCtx();
    createAngkorSunriseScene.mockImplementation((_canvas, _palette, _urls, options) => {
      options?.onModelReady?.({ source: "glb" });
      return mockCtx;
    });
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
    createAngkorSunriseScene.mockReset();
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });

  function openToGalleryStation(gallery, extraProps = {}) {
    const utils = render(
      <AngkorSunrise3DStage
        model={buildModel(gallery)}
        isOpen={true}
        webglSupported={true}
        reducedMotion={false}
        {...extraProps}
      />
    );
    fireEvent.click(screen.getByTestId("angkor-sunrise-dot-gallery"));
    return utils;
  }

  it("frames Station 3 openly down the centered causeway toward Angkor Wat without a 3D gallery sign", () => {
    expect(SIGN_PROPS_CONFIG.gallery).toBeUndefined();
    expect(SIGN_PROPS_CONFIG.program).toBeDefined();
    expect(SIGN_PROPS_CONFIG.khqr).toBeDefined();
    expect(SIGN_PROPS_CONFIG.wishes).toBeDefined();
    expect(getSignWorldPose("gallery", 1440 / 900)).toBeNull();

    const galleryStation = SUNRISE_STATIONS[2];
    expect(galleryStation.id).toBe("gallery");

    const desktopPose = evaluateSunrisePose(galleryStation.centerT, { aspect: 1440 / 900 });
    expect(desktopPose.stationIndex).toBe(2);
    expect(desktopPose.stationArrived).toBe(true);
    expect(desktopPose.pos[0]).toBeCloseTo(0, 5);
    expect(desktopPose.lookAt[0]).toBeCloseTo(0, 5);
    expect(desktopPose.lookAt[2]).toBeLessThan(desktopPose.pos[2]);
    expect(desktopPose.pos[1]).toBeGreaterThan(desktopPose.lookAt[1]);

    const mobilePose = evaluateSunrisePose(galleryStation.centerT, { aspect: 390 / 844 });
    expect(mobilePose.stationIndex).toBe(2);
    expect(mobilePose.pos[0]).toBeCloseTo(0, 5);
    expect(mobilePose.lookAt[0]).toBeCloseTo(0, 5);
    expect(mobilePose.pos[2]).toBeGreaterThan(desktopPose.pos[2]);
  });

  it("renders 3 photos at once with wrap-around indexing (6 | 1 | 2) and never calls updateGallerySign", () => {
    openToGalleryStation(ANGKOR_SUNRISE_3D_TEMPLATE.gallery);

    expect(screen.getByTestId("angkor-sunrise-station-gallery")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-gallery-carousel")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");
    expect(mockCtx.updateGallerySign).not.toHaveBeenCalled();

    const prevSlide = screen.getByTestId("angkor-sunrise-gallery-slide-prev");
    const centerSlide = screen.getByTestId("angkor-sunrise-gallery-slide-center");
    const nextSlide = screen.getByTestId("angkor-sunrise-gallery-slide-next");

    expect(prevSlide).toHaveAttribute("data-slide-index", "5");
    expect(centerSlide).toHaveAttribute("data-slide-index", "0");
    expect(nextSlide).toHaveAttribute("data-slide-index", "1");

    expect(prevSlide.querySelector("img")).toHaveAttribute(
      "src",
      ANGKOR_SUNRISE_3D_TEMPLATE.gallery[5].src
    );
    expect(centerSlide.querySelector("img")).toHaveAttribute(
      "src",
      ANGKOR_SUNRISE_3D_TEMPLATE.gallery[0].src
    );
    expect(nextSlide.querySelector("img")).toHaveAttribute(
      "src",
      ANGKOR_SUNRISE_3D_TEMPLATE.gallery[1].src
    );
  });

  it("handles Prev/Next buttons with circular wrap-around and updates counter", () => {
    openToGalleryStation(ANGKOR_SUNRISE_3D_TEMPLATE.gallery);

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-prev"));
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("6 / 6");
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-prev")).toHaveAttribute(
      "data-slide-index",
      "4"
    );
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-center")).toHaveAttribute(
      "data-slide-index",
      "5"
    );
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-next")).toHaveAttribute(
      "data-slide-index",
      "0"
    );

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-next"));
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");
  });

  it("slides left/right side photos into center on tap/click and supports keyboard arrows", () => {
    openToGalleryStation(ANGKOR_SUNRISE_3D_TEMPLATE.gallery);

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-slide-next"));
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("2 / 6");
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-center")).toHaveAttribute(
      "data-slide-index",
      "1"
    );

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-slide-prev"));
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");

    const carousel = screen.getByTestId("angkor-sunrise-gallery-carousel");
    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("2 / 6");
    fireEvent.keyDown(carousel, { key: "ArrowLeft" });
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");
  });

  it("supports horizontal pointer swipe left/right while ignoring vertical-dominant drags and tiny jitters", () => {
    const onSelectGalleryImage = vi.fn();
    openToGalleryStation(ANGKOR_SUNRISE_3D_TEMPLATE.gallery, { onSelectGalleryImage });

    const carousel = screen.getByTestId("angkor-sunrise-gallery-carousel");

    // Vertical-dominant scroll gesture must NOT change slide
    fireEvent.pointerDown(carousel, { pointerId: 1, pointerType: "touch", clientX: 200, clientY: 400 });
    fireEvent.pointerMove(carousel, { pointerId: 1, pointerType: "touch", clientX: 184, clientY: 310 });
    fireEvent.pointerUp(carousel, { pointerId: 1, pointerType: "touch", clientX: 184, clientY: 310 });
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");

    // Small horizontal jitter (< threshold) must NOT change slide
    fireEvent.pointerDown(carousel, { pointerId: 2, pointerType: "touch", clientX: 200, clientY: 400 });
    fireEvent.pointerMove(carousel, { pointerId: 2, pointerType: "touch", clientX: 182, clientY: 402 });
    fireEvent.pointerUp(carousel, { pointerId: 2, pointerType: "touch", clientX: 182, clientY: 402 });
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");

    // Horizontal swipe LEFT advances 1 / 6 -> 2 / 6
    fireEvent.pointerDown(carousel, { pointerId: 3, pointerType: "touch", clientX: 280, clientY: 400 });
    fireEvent.pointerMove(carousel, { pointerId: 3, pointerType: "touch", clientX: 190, clientY: 406 });
    fireEvent.pointerUp(carousel, { pointerId: 3, pointerType: "touch", clientX: 190, clientY: 406 });
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("2 / 6");

    // Click immediately suppressed after horizontal drag so lightbox doesn't pop open accidentally
    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-slide-center"));
    expect(onSelectGalleryImage).not.toHaveBeenCalled();

    // Pointer cancel aborts drag cleanly with no slide change
    fireEvent.pointerDown(carousel, { pointerId: 4, pointerType: "touch", clientX: 200, clientY: 400 });
    fireEvent.pointerMove(carousel, { pointerId: 4, pointerType: "touch", clientX: 100, clientY: 402 });
    fireEvent.pointerCancel(carousel, { pointerId: 4, pointerType: "touch", clientX: 100, clientY: 402 });
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("2 / 6");

    // Horizontal swipe RIGHT goes back 2 / 6 -> 1 / 6
    fireEvent.pointerDown(carousel, { pointerId: 5, pointerType: "mouse", button: 0, clientX: 160, clientY: 400 });
    fireEvent.pointerMove(carousel, { pointerId: 5, pointerType: "mouse", button: 0, clientX: 260, clientY: 404 });
    fireEvent.pointerUp(carousel, { pointerId: 5, pointerType: "mouse", button: 0, clientX: 260, clientY: 404 });
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("1 / 6");
  });

  it("opens lightbox callback with active index from Zoom button and center photo click", () => {
    const onSelectGalleryImage = vi.fn();
    openToGalleryStation(ANGKOR_SUNRISE_3D_TEMPLATE.gallery, { onSelectGalleryImage });

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-next"));
    fireEvent.click(screen.getByTestId("angkor-sunrise-station-photo-btn"));
    expect(onSelectGalleryImage).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-slide-center"));
    expect(onSelectGalleryImage).toHaveBeenCalledTimes(2);
    expect(onSelectGalleryImage).toHaveBeenLastCalledWith(1);
  });

  it("handles empty (0), single (1), and two-photo (2) galleries cleanly", () => {
    const { unmount: unmountEmpty } = openToGalleryStation([]);
    expect(screen.getByTestId("angkor-sunrise-station-gallery")).toBeInTheDocument();
    expect(screen.queryByTestId("angkor-sunrise-gallery-carousel")).toBeNull();
    expect(screen.queryByTestId("angkor-sunrise-gallery-controls")).toBeNull();
    unmountEmpty();

    const { unmount: unmountSingle } = openToGalleryStation(
      ANGKOR_SUNRISE_3D_TEMPLATE.gallery.slice(0, 1)
    );
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-center")).toHaveAttribute(
      "data-slide-index",
      "0"
    );
    expect(screen.queryByTestId("angkor-sunrise-gallery-slide-prev")).toBeNull();
    expect(screen.queryByTestId("angkor-sunrise-gallery-slide-next")).toBeNull();
    expect(screen.queryByTestId("angkor-sunrise-gallery-prev")).toBeNull();
    expect(screen.queryByTestId("angkor-sunrise-gallery-next")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-station-photo-btn")).toBeInTheDocument();
    unmountSingle();

    openToGalleryStation(ANGKOR_SUNRISE_3D_TEMPLATE.gallery.slice(0, 2));
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-center")).toHaveAttribute(
      "data-slide-index",
      "0"
    );
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-next")).toHaveAttribute(
      "data-slide-index",
      "1"
    );
    expect(screen.queryByTestId("angkor-sunrise-gallery-slide-prev")).toBeNull();

    fireEvent.click(screen.getByTestId("angkor-sunrise-gallery-slide-next"));
    expect(screen.getByTestId("angkor-sunrise-gallery-counter")).toHaveTextContent("2 / 2");
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-prev")).toHaveAttribute(
      "data-slide-index",
      "0"
    );
    expect(screen.getByTestId("angkor-sunrise-gallery-slide-center")).toHaveAttribute(
      "data-slide-index",
      "1"
    );
    expect(screen.queryByTestId("angkor-sunrise-gallery-slide-next")).toBeNull();
  });
});
