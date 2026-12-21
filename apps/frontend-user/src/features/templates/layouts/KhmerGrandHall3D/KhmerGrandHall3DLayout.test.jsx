import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import KhmerGrandHall3DLayout from "./KhmerGrandHall3DLayout";
import { KHMER_GRAND_HALL_3D_TEMPLATE } from "./khmerGrandHall3dData";
import { TOUR_STOPS, TOUR_TOTAL_SECONDS, evaluateTourPose } from "./hallGeometry";
import { getDedicatedTemplateComponent } from "../../registry/templateRegistry";
import { templateCapabilities } from "../../registry/templateCapabilities";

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

  it("skips 3D immediately when prefers-reduced-motion is enabled", () => {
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
        <KhmerGrandHall3DLayout tpl={KHMER_GRAND_HALL_3D_TEMPLATE} />
      </MemoryRouter>
    );

    expect(screen.getByTestId("khmer-grand-hall-stage").getAttribute("data-webgl-fallback")).toBe("true");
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
  });
});
