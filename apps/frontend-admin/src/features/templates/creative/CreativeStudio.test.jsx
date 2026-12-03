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
    { id: "CLOSING", category: "Invitation", label: { en: "Closing", km: "សេចក្ដីបញ្ចប់" }, fields: { text: "longText", textKm: "longText" } },
  ],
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
  });
});
