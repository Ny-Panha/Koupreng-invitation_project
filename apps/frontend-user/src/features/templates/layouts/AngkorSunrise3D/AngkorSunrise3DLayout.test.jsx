import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AngkorSunrise3DLayout from "./AngkorSunrise3DLayout";
import { ANGKOR_SUNRISE_3D_TEMPLATE } from "./angkorSunrise3dData";
import { SUNRISE_STATIONS, evaluateSunrisePose } from "./sunriseGeometry";
import { getDedicatedTemplateComponent } from "../../registry/templateRegistry";
import { templateCapabilities } from "../../registry/templateCapabilities";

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
    expect(screen.queryByTestId("angkor-sunrise-canvas")).toBeNull();
    expect(document.querySelector("canvas")).toBeNull();
    expect(screen.getByTestId("angkor-sunrise-fallback")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-fallback-silhouette")).toHaveAttribute(
      "src",
      "/templates/angkor-sunrise-3d/temple-silhouette.svg"
    );

    fireEvent.click(screen.getByTestId("angkor-sunrise-open-btn"));

    expect(document.body.style.overflow).not.toBe("hidden");
    expect(screen.getByTestId("angkor-sunrise-fallback-hero")).toBeInTheDocument();
    expect(screen.getByTestId("angkor-sunrise-flat-pages")).toBeInTheDocument();
    expect(screen.getByTestId("asr-hero-names")).toHaveTextContent("សុខ ដារ៉ា");
    expect(screen.getByTestId("asr-parents-section")).toBeInTheDocument();
    expect(screen.getByTestId("asr-map-link")).toHaveAttribute(
      "href",
      expect.stringContaining("Siem")
    );
  });

  it("falls back cleanly when prefers-reduced-motion is enabled", () => {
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

    render(
      <MemoryRouter>
        <AngkorSunrise3DLayout tpl={ANGKOR_SUNRISE_3D_TEMPLATE} />
      </MemoryRouter>
    );

    expect(screen.getByTestId("angkor-sunrise-stage")).toHaveAttribute(
      "data-webgl-fallback",
      "true"
    );
    expect(document.querySelector("canvas")).toBeNull();

    fireEvent.click(screen.getByTestId("angkor-sunrise-open-btn"));
    expect(screen.getByTestId("angkor-sunrise-flat-pages")).toBeInTheDocument();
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
  });
});
