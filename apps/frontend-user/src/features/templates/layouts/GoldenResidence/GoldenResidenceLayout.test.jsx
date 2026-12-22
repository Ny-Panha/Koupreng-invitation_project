import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GoldenResidenceLayout from "./GoldenResidenceLayout";
import { validateGoldenResidenceManifest } from "./assetManifest";
import { GOLDEN_RESIDENCE_TEMPLATE } from "./goldenResidenceData";
import { getDedicatedTemplateComponent } from "../../registry/templateRegistry";

describe("GoldenResidence Housewarming Template", () => {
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
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });

  it("registers housewarming-golden-residence in templateRegistry and validates asset manifest", () => {
    expect(getDedicatedTemplateComponent({ code: "housewarming-golden-residence" })).toBeTruthy();
    expect(getDedicatedTemplateComponent({ presetId: "GOLDEN_RESIDENCE" })).toBeTruthy();

    const manifestReport = validateGoldenResidenceManifest();
    expect(manifestReport.valid).toBe(true);
    expect(manifestReport.layers).toHaveLength(12);
    expect(manifestReport.assetCount).toBeGreaterThanOrEqual(16);
  });

  it("executes realistic 0-6.2s 3D unlock timeline, keeps doors shut until unlock completes, and supports Replay", () => {
    render(
      <MemoryRouter>
        <GoldenResidenceLayout
          tpl={GOLDEN_RESIDENCE_TEMPLATE}
          content={{ ...GOLDEN_RESIDENCE_TEMPLATE, guestName: "លោក សុវណ្ណ និងគ្រួសារ" }}
          useTemplateLink="/app/events/new?template=housewarming-golden-residence"
        />
      </MemoryRouter>
    );

    const opening = screen.getByTestId("golden-residence-opening");
    expect(opening.getAttribute("data-opening-stage")).toBe("idle");
    expect(opening.getAttribute("data-doors-open")).toBe("false");
    expect(screen.getByTestId("golden-residence-guest-name")).toHaveTextContent("លោក សុវណ្ណ និងគ្រួសារ");
    expect(screen.getByTestId("gr-3d-canvas-fallback")).toBeInTheDocument();

    const openBtn = screen.getByTestId("golden-residence-open-btn");
    fireEvent.click(openBtn);
    expect(openBtn).toBeDisabled();
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("settle");

    // 6200ms timeline: align@372, insert@1302, turn@1984, click@2728, withdraw@3100, doors@3720, push@4960, reveal@5890
    act(() => { vi.advanceTimersByTime(450); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("align");
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-doors-open")).toBe("false");

    act(() => { vi.advanceTimersByTime(950); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("insert");
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-doors-open")).toBe("false");

    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("turn");
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-doors-open")).toBe("false");

    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("click");
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-doors-open")).toBe("false");

    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("withdraw");
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-doors-open")).toBe("false");

    act(() => { vi.advanceTimersByTime(650); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("doors");
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-doors-open")).toBe("true");

    act(() => { vi.advanceTimersByTime(1250); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("push");

    act(() => { vi.advanceTimersByTime(900); });
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("reveal");

    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.queryByTestId("golden-residence-opening")).toBeNull();

    // Verify all 11 sections are rendered
    const sectionKeys = ["hero", "invitation", "hosts", "countdown", "schedule", "gallery", "map", "rsvp", "wishes", "gift", "closing"];
    for (const key of sectionKeys) {
      expect(document.querySelector(`[data-section-key="${key}"]`)).not.toBeNull();
    }

    // Replay returns to closed cover
    fireEvent.click(screen.getByTestId("golden-residence-replay-btn"));
    expect(screen.getByTestId("golden-residence-opening")).toBeInTheDocument();
    expect(screen.getByTestId("golden-residence-opening").getAttribute("data-opening-stage")).toBe("idle");
  });

  it("hides Gift QR when disabled and renders hosted RSVP children", () => {
    render(
      <MemoryRouter>
        <GoldenResidenceLayout
          tpl={GOLDEN_RESIDENCE_TEMPLATE}
          content={{
            ...GOLDEN_RESIDENCE_TEMPLATE,
            hasHostContent: true,
            enabledSections: { ...GOLDEN_RESIDENCE_TEMPLATE.enabledSections, gift: false },
          }}
          isHostedInvitation={true}
          preview={true}
          previewStartClosed={false}
        >
          <div data-testid="hosted-rsvp-slot">Live Hosted RSVP Form</div>
        </GoldenResidenceLayout>
      </MemoryRouter>
    );

    expect(document.querySelector('[data-section-key="gift"]')).toBeNull();
    expect(screen.getByTestId("hosted-rsvp-slot")).toBeInTheDocument();
  });

  it("completes opening immediately when prefers-reduced-motion is enabled", () => {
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
        <GoldenResidenceLayout tpl={GOLDEN_RESIDENCE_TEMPLATE} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId("golden-residence-open-btn"));
    expect(screen.queryByTestId("golden-residence-opening")).toBeNull();
    expect(screen.getByTestId("gr-golden-clock")).toBeInTheDocument();
    expect(screen.getByTestId("gr-virtual-house-tour")).toBeInTheDocument();
    expect(screen.getByTestId("gr-dining-place-card")).toBeInTheDocument();
  });

  it("does not invent a physical table/seat label when guest has no assigned table", () => {
    render(
      <MemoryRouter>
        <GoldenResidenceLayout
          tpl={GOLDEN_RESIDENCE_TEMPLATE}
          content={{
            ...GOLDEN_RESIDENCE_TEMPLATE,
            hasHostContent: true,
            guest: { guestName: "សុខ សុផល", seatCount: 2 },
          }}
          isHostedInvitation={true}
          preview={true}
          previewStartClosed={false}
        />
      </MemoryRouter>
    );

    const card = screen.getByTestId("gr-dining-place-card");
    expect(card).toHaveTextContent("សុខ សុផល");
    expect(card).not.toHaveTextContent(/Table|តុ/);
  });

  it.each([
    {
      advertisedLocale: "Khmer",
      requestedLocale: "en",
      expectedLocale: "km",
      content: {
        languageMode: "KH",
        localizedContentV1: {
          version: 1,
          enabledLocales: ["km"],
          defaultLocale: "km",
          km: { title: "ពិធីឡើងគេហដ្ឋានថ្មី" },
        },
      },
      unavailableSwitch: "Switch to English",
    },
    {
      advertisedLocale: "English",
      requestedLocale: "km",
      expectedLocale: "en",
      content: { languageMode: "EN", title: "Our housewarming" },
      unavailableSwitch: "ប្តូរជាភាសាខ្មែរ",
    },
  ])("keeps a published $advertisedLocale-only invitation in its selected language", ({
    requestedLocale,
    expectedLocale,
    content,
    unavailableSwitch,
  }) => {
    const { container } = render(
      <MemoryRouter initialEntries={[`/i/housewarming?lang=${requestedLocale}`]}>
        <GoldenResidenceLayout isHostedInvitation content={content} />
      </MemoryRouter>
    );

    expect(container.querySelector(".gr-root")).toHaveAttribute("lang", expectedLocale);
    fireEvent.click(screen.getByTestId("golden-residence-open-btn"));
    act(() => { vi.advanceTimersByTime(6400); });
    expect(screen.queryByTestId("golden-residence-opening")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: unavailableSwitch })).not.toBeInTheDocument();
  });
});
