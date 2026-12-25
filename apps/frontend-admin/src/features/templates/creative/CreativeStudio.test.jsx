import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminTemplateEditPage from "../../../pages/templates/AdminTemplateEditPage";
import { AdminLanguageProvider } from "../../../app/providers/AdminLanguageProvider";

const { mockStudioApi } = vi.hoisted(() => ({
  mockStudioApi: {
    contract: vi.fn(),
    draft: vi.fn(),
    assets: vi.fn(),
    presets: vi.fn(),
    versions: vi.fn(),
    save: vi.fn(),
    validate: vi.fn(),
    publish: vi.fn(),
    duplicate: vi.fn(),
  },
}));

vi.mock("./creativeApi", () => ({
  studioApi: mockStudioApi,
}));

const SAMPLE_CONTRACT = {
  schemaVersion: 1,
  rendererMode: "creative",
  limits: { components: 80, depth: 4, bytes: 49152 },
  openingStyles: ["envelope", "ceremonial-gate", "botanical-cinematic"],
  motions: ["fade", "rise", "slide", "scale", "reveal", "sway"],
  fonts: ["serif", "sans", "cormorant-garamond", "moul"],
  hostPermissions: ["accent", "font", "motion", "visibility"],
  responsive: ["mobile", "tablet", "desktop"],
  assets: [{ name: "Cover", nameKm: "គម្រប", category: "cover", url: "/creative-assets/essential-cover.webp" }],
  types: [
    { id: "HERO_COVER", category: "Invitation", label: { en: "Cover", km: "គម្រប" }, fields: { text: "text", textKm: "text" } },
    { id: "HEADING", category: "Text", label: { en: "Heading", km: "ចំណងជើង" }, fields: { text: "text", textKm: "text", binding: "binding" } },
    { id: "GROUP", category: "Layout", label: { en: "Section", km: "ផ្នែក" }, children: true, fields: { text: "text", textKm: "text" } },
    { id: "CLOSING", category: "Invitation", label: { en: "Closing", km: "សេចក្ដីបញ្ចប់" }, fields: { text: "longText", textKm: "longText" } },
  ],
  stages: ["cover", "opening", "content"],
  openingCoverExits: ["fade", "zoom", "slide-up"],
  openingContentEntrances: ["fade", "rise", "reveal"],
  openingParticles: ["none", "gold-dust"],
  openingEasings: ["ease-out", "ease-in-out", "linear"],
  styles: { color: "color", background: "color" },
  fontCatalog: [{ id: "serif", label: "Classic Serif", group: "default", family: "Georgia, serif" }],
};

describe("Creative Studio Single Authoritative Routing & Workbench", () => {
  beforeEach(() => {
    localStorage.setItem("koupreng.admin.lang", "en");
    mockStudioApi.contract.mockResolvedValue(SAMPLE_CONTRACT);
    mockStudioApi.assets.mockResolvedValue([]);
    mockStudioApi.presets.mockResolvedValue([]);
    mockStudioApi.versions.mockResolvedValue([
      { id: 10, number: 1, name: "Khmer Celestial v1", publishedAt: "2026-11-01T00:00:00Z" },
    ]);
    mockStudioApi.draft.mockResolvedValue({
      template: { id: 4, code: "khmer-celestial", name: "Khmer Celestial", status: "ACTIVE", premium: false, price: 0, currency: "USD" },
      revision: 1,
      draftName: "Khmer Celestial",
      activeVersionId: null,
      document: {
        schemaVersion: 1,
        rendererMode: "creative",
        theme: { background: "#f7f3e9", color: "#242720", accent: "#826338", font: "serif" },
        components: [{ id: "cmp_1", type: "HERO_COVER", props: { text: "Celestial", textKm: "សួស្តី" } }],
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("routes legacy template URLs directly to Creative Studio even with ?editor=legacy", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter initialEntries={["/templates/4?editor=legacy"]}>
          <Routes>
            <Route path="/templates/:templateId" element={<AdminTemplateEditPage />} />
          </Routes>
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(
      () => {
        expect(mockStudioApi.draft).toHaveBeenCalledWith("4");
        expect(screen.getByDisplayValue("Khmer Celestial")).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // Opens centered Version History modal and Publish ConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: "Version history" }));
    expect(await screen.findByRole("dialog", { name: "Version history" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByRole("dialog", { name: "Publish this template?" })).toBeInTheDocument();
  }, 15000);

  it("supports the Multi-Stage Invitation Composer flow, overview triptych, and section insertion", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter initialEntries={["/templates/4"]}>
          <Routes>
            <Route path="/templates/:templateId" element={<AdminTemplateEditPage />} />
          </Routes>
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    expect(await screen.findByDisplayValue("Khmer Celestial")).toBeInTheDocument();

    // Multi-stage navigator renders 01 Cover, 02 Opening Animation, and 03 Invitation Content
    expect(screen.getByRole("button", { name: /01\s*Cover/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /02\s*Opening Animation/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /03\s*Invitation Content/i })).toBeInTheDocument();

    // Selecting 02 Opening Animation switches left panel to Motion and opens Motion timeline
    fireEvent.click(screen.getByRole("button", { name: /02\s*Opening Animation/i }));
    expect(screen.getByLabelText("Opening sequence")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Motion timeline" })).toBeInTheDocument();

    // Switching to Overview mode renders all three unified stage cards on one template identity
    fireEvent.click(screen.getByRole("button", { name: "Overview" }));
    expect(screen.getByRole("region", { name: "Invitation stages overview" })).toBeInTheDocument();
    expect(screen.getByText(/Single template record/i)).toBeInTheDocument();

    // Adding a section focuses 03 Invitation Content and appends to the single template document
    fireEvent.click(screen.getByRole("button", { name: /Add section/i }));
    expect(screen.getByRole("button", { name: /03\s*Invitation Content/i })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("3 / 80")).toBeInTheDocument();
  }, 15000);

  it("opens the centered keyboard shortcuts modal, floating selection toolbar, and Stage 02 motion presets", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter initialEntries={["/templates/4"]}>
          <Routes>
            <Route path="/templates/:templateId" element={<AdminTemplateEditPage />} />
          </Routes>
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    expect(await screen.findByDisplayValue("Khmer Celestial")).toBeInTheDocument();

    // Keyboard shortcuts centered dialog
    fireEvent.click(screen.getByRole("button", { name: "Keyboard shortcuts" }));
    expect(await screen.findByRole("dialog", { name: "Keyboard shortcuts" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    // Stage 02 Opening motion preset activation
    fireEvent.click(screen.getByRole("button", { name: /02\s*Opening Animation/i }));
    const ceremonialBtn = screen.getByRole("button", { name: "Ceremonial Gate" });
    fireEvent.click(ceremonialBtn);
    expect(ceremonialBtn).toHaveAttribute("aria-pressed", "true");

    // Selecting a layer activates the floating quick-action toolbar
    fireEvent.click(screen.getByRole("button", { name: "Layers" }));
    fireEvent.click(screen.getByRole("button", { name: /Celestial/i }));
    expect(screen.getByRole("toolbar", { name: "Selection quick actions" })).toBeInTheDocument();
  }, 15000);

  it("locks the CLOSING section against deletion or hiding in Creative Studio", async () => {
    mockStudioApi.draft.mockResolvedValue({
      template: { id: 4, code: "khmer-celestial", name: "Khmer Celestial", status: "ACTIVE", premium: true, price: 15, currency: "USD" },
      revision: 1,
      draftName: "Khmer Celestial",
      activeVersionId: null,
      document: {
        schemaVersion: 1,
        rendererMode: "creative",
        theme: { background: "#f7f3e9", color: "#242720", accent: "#826338", font: "serif" },
        components: [
          { id: "cmp_1", type: "HERO_COVER", props: { text: "Celestial", textKm: "សួស្តី" } },
          { id: "cmp_closing", type: "CLOSING", props: { text: "Thank you for sharing this day", textKm: "សូមអរគុណ" } },
        ],
      },
    });

    render(
      <AdminLanguageProvider>
        <MemoryRouter initialEntries={["/templates/4"]}>
          <Routes>
            <Route path="/templates/:templateId" element={<AdminTemplateEditPage />} />
          </Routes>
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    expect(await screen.findByDisplayValue("Khmer Celestial")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Layers" }));
    expect(screen.getByRole("button", { name: "Required closing section locked" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Thank you for sharing this day/i }));
    const deleteBtns = screen.getAllByRole("button", { name: "Delete" });
    expect(deleteBtns.length).toBeGreaterThanOrEqual(1);
    deleteBtns.forEach((btn) => expect(btn).toBeDisabled());
    fireEvent.click(screen.getByRole("button", { name: "Host" }));
    expect(screen.getByText(/Final Closing Section — Required/i)).toBeInTheDocument();
  }, 15000);

  it("shows simplified layers/settings pane, defaults preview locale to KH, and handles unknown native section keys safely", async () => {
    mockStudioApi.contract.mockResolvedValue({
      ...SAMPLE_CONTRACT,
      nativeRenderers: {
        "angkor-sunrise-3d": ["hero", "countdown", "rsvp", "custom-future-section"],
      },
    });
    mockStudioApi.draft.mockResolvedValue({
      template: { id: 16, code: "angkor-sunrise-3d", name: "Angkor Sunrise 3D", status: "ACTIVE", premium: true, price: 15, currency: "USD" },
      revision: 1,
      draftName: "Angkor Sunrise 3D",
      activeVersionId: null,
      document: {
        schemaVersion: 1,
        rendererMode: "creative",
        nativeRenderer: "angkor-sunrise-3d",
        theme: { background: "#fff8ec", color: "#242720", accent: "#826338", font: "serif" },
        components: [],
      },
    });

    render(
      <AdminLanguageProvider>
        <MemoryRouter initialEntries={["/templates/16"]}>
          <Routes>
            <Route path="/templates/:templateId" element={<AdminTemplateEditPage />} />
          </Routes>
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    expect(await screen.findByDisplayValue("Angkor Sunrise 3D")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Layers" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Components" })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Preview language/i)).toHaveValue("KH");
    expect(screen.getByRole("button", { name: "custom-future-section" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "custom-future-section" }));
    expect(screen.getByRole("heading", { level: 3, name: "custom-future-section" })).toBeInTheDocument();
  }, 15000);

  it("exposes built-in contract audio tracks in Admin Assets, Opening Soundtrack, and Native Settings", async () => {
    mockStudioApi.contract.mockResolvedValue({
      ...SAMPLE_CONTRACT,
      assets: [
        ...SAMPLE_CONTRACT.assets,
        {
          name: "Soriya (Eta Civil) — All3rgy & Jenna Norodom",
          nameKm: "សូរិយា (អេតាស៊ីវិល) — All3rgy & Jenna Norodom",
          kind: "audio",
          category: "music",
          collection: "Khmer Wedding Songs",
          collectionKm: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
          url: "/music/soriya-all3rgy-jenna-norodom.mp3",
          author: "All3rgy & Jenna Norodom",
          duration: "6:41",
          bytes: 6515972,
        },
      ],
    });

    render(
      <AdminLanguageProvider>
        <MemoryRouter initialEntries={["/templates/4"]}>
          <Routes>
            <Route path="/templates/:templateId" element={<AdminTemplateEditPage />} />
          </Routes>
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    expect(await screen.findByDisplayValue("Khmer Celestial")).toBeInTheDocument();

    // Assets panel lists built-in audio track with duration and Audio filter
    fireEvent.click(screen.getByRole("button", { name: "Assets" }));
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "audio" } });
    expect(screen.getByText("Soriya (Eta Civil) — All3rgy & Jenna Norodom")).toBeInTheDocument();
    expect(screen.getByText(/6:41/)).toBeInTheDocument();

    // Motion panel lists built-in audio track in Opening soundtrack select and shows audio preview on select
    fireEvent.click(screen.getByRole("button", { name: /02\s*Opening Animation/i }));
    fireEvent.click(screen.getByLabelText("Opening sequence"));
    const soundtrackSelect = screen.getByLabelText("Opening soundtrack");
    fireEvent.change(soundtrackSelect, { target: { value: "/music/soriya-all3rgy-jenna-norodom.mp3" } });
    expect(soundtrackSelect).toHaveValue("/music/soriya-all3rgy-jenna-norodom.mp3");
    const audioEl = document.querySelector("audio");
    expect(audioEl).not.toBeNull();
    expect(audioEl.getAttribute("src")).toContain("/music/soriya-all3rgy-jenna-norodom.mp3");
  }, 15000);
});
