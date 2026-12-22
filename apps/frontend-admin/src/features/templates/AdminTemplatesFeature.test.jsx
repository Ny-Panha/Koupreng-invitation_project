import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminTemplatesPage from "./AdminTemplatesFeature";
import { AdminLanguageProvider } from "../../app/providers/AdminLanguageProvider";
import { userTemplateUrl } from "../../shared/config/runtime";
import { resetPreviewManifestCache } from "./templateThumbnailUtils";

const { mockAdminService, mockStudioApi } = vi.hoisted(() => ({
  mockAdminService: {
    templates: vi.fn(),
    updateTemplatePremium: vi.fn(),
    activateTemplate: vi.fn(),
    deactivateTemplate: vi.fn(),
    deleteTemplate: vi.fn(),
  },
  mockStudioApi: {
    duplicate: vi.fn(),
    updateMetadata: vi.fn(),
  },
}));

vi.mock("../../shared/api/adminService", () => ({
  default: mockAdminService,
  adminManagementService: mockAdminService,
}));

vi.mock("./creative/creativeApi", () => ({
  studioApi: mockStudioApi,
}));

describe("AdminTemplatesFeature Silk & Ink Catalog", () => {
  beforeEach(() => {
    localStorage.setItem("koupreng.admin.lang", "en");
    mockAdminService.templates.mockResolvedValue([
      {
        id: 1,
        name: "Khmer Golden Royal",
        code: "khmer-golden-royal",
        category: "LUXURY",
        premium: true,
        status: "ACTIVE",
        creative: true,
        createdAt: "2026-10-12T08:00:00Z",
      },
      {
        id: 2,
        name: "Pure Ivory Minimal",
        code: "pure-ivory",
        category: "MINIMALIST",
        premium: false,
        status: "ACTIVE",
        creative: false,
        createdAt: "2026-10-15T08:00:00Z",
      },
    ]);
    mockAdminService.deleteTemplate.mockResolvedValue({});
    mockStudioApi.updateMetadata.mockResolvedValue({});
    resetPreviewManifestCache();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    resetPreviewManifestCache();
    localStorage.removeItem("koupreng.admin.lang");
  });

  it("renders English catalog without mixed Khmer strings or duplicate + icons", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminTemplatesPage />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Khmer Golden Royal")).toBeInTheDocument();
      expect(screen.getByText("Pure Ivory Minimal")).toBeInTheDocument();
    });

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New Template" })).not.toBeInTheDocument();
    expect(screen.queryByText(/\+\s*\+/)).not.toBeInTheDocument();
    expect(screen.queryByText(/បង្កើត៖/)).not.toBeInTheDocument();
  });

  it("filters templates cleanly and confirms deletion with ConfirmDialog", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminTemplatesPage />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Khmer Golden Royal")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/Search by name, category, ID/i), {
      target: { value: "Ivory" },
    });

    expect(screen.queryByText("Khmer Golden Royal")).not.toBeInTheDocument();
    expect(screen.getByText("Pure Ivory Minimal")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Delete Pure Ivory Minimal/i }));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText(/Remove "Pure Ivory Minimal" \(#2\)/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Delete Template/i }));

    await waitFor(() => {
      expect(mockAdminService.deleteTemplate).toHaveBeenCalledWith(2);
    });
  });

  it("preserves JSON description config in Metadata modal and shows live thumbnailUrl preview", async () => {
    const rawJsonConfig = JSON.stringify({
      presetId: "angkor-sunrise-3d",
      primaryColor: "#d4af37",
      coverImage: "/templates/angkor-sunrise-3d/cover.webp",
      enabledSections: ["hero", "countdown", "rsvp"],
    });
    mockAdminService.templates.mockResolvedValue([
      {
        id: 16,
        name: "Angkor Sunrise 3D",
        code: "angkor-sunrise-3d",
        category: "LUXURY",
        description: rawJsonConfig,
        thumbnailUrl: "/templates/angkor-sunrise-3d/cover-preview.svg",
        premium: true,
        price: 15,
        currency: "USD",
        status: "ACTIVE",
        createdAt: "2026-11-10T08:00:00Z",
      },
      {
        id: 17,
        name: "Draft Only Card",
        code: "draft-only-card",
        category: "MODERN",
        description: "Plain summary",
        premium: false,
        status: "DRAFT",
        createdAt: "2026-11-11T08:00:00Z",
      },
    ]);
    mockStudioApi.updateMetadata.mockImplementation(async (id, payload) => ({
      template: { id, ...payload },
    }));

    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminTemplatesPage />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Angkor Sunrise 3D")).toBeInTheDocument();
    });

    // Grid preview link uses userTemplateUrl and hides drafts
    const gridPreview = screen.getByRole("link", { name: "Preview" });
    expect(gridPreview).toHaveAttribute("href", userTemplateUrl("angkor-sunrise-3d"));

    // Table view also includes preview link only for active templates
    fireEvent.click(screen.getByTitle("Table View"));
    expect(screen.getByRole("link", { name: "Preview Angkor Sunrise 3D" })).toHaveAttribute(
      "href",
      userTemplateUrl("angkor-sunrise-3d")
    );
    expect(screen.queryByRole("link", { name: /Preview Draft Only Card/i })).not.toBeInTheDocument();

    // Open Metadata modal on JSON-backed template
    fireEvent.click(screen.getByTitle("Grid View"));
    fireEvent.click(screen.getByRole("button", { name: "Metadata Angkor Sunrise 3D" }));

    expect(await screen.findByText(/stores structured JSON config in description/i)).toBeInTheDocument();
    const thumbInput = screen.getByLabelText("Thumbnail URL");
    expect(thumbInput).toHaveValue("/templates/angkor-sunrise-3d/cover-preview.svg");

    fireEvent.change(thumbInput, {
      target: { value: "/images/marketing/previews/angkor-sunrise-3d-km-390.webp" },
    });
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("/images/marketing/previews/angkor-sunrise-3d-km-390.webp")
    );

    // Save without editing summary: preserves exact raw JSON string
    expect(screen.getByRole("button", { name: "Save Changes" })).toHaveAttribute("form", "template-metadata-form");
    fireEvent.submit(dialog.querySelector("#template-metadata-form"));

    await waitFor(() => {
      expect(mockStudioApi.updateMetadata).toHaveBeenCalledWith(
        16,
        expect.objectContaining({
          description: rawJsonConfig,
          thumbnailUrl: "/images/marketing/previews/angkor-sunrise-3d-km-390.webp",
        })
      );
    });
  });

  it("merges an explicit summary into JSON description config without dropping keys", async () => {
    const rawJsonConfig = JSON.stringify({
      presetId: "khmer-grand-hall-3d",
      primaryColor: "#8b6914",
      enabledSections: ["hero", "schedule"],
    });
    mockAdminService.templates.mockResolvedValue([
      {
        id: 13,
        name: "Khmer Grand Hall 3D",
        code: "khmer-grand-hall-3d",
        category: "LUXURY",
        description: rawJsonConfig,
        premium: true,
        price: 15,
        currency: "USD",
        status: "ACTIVE",
        createdAt: "2026-11-10T08:00:00Z",
      },
    ]);

    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminTemplatesPage />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Khmer Grand Hall 3D")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Metadata Khmer Grand Hall 3D" }));
    fireEvent.change(screen.getByPlaceholderText(/Optional summary stored under description key/i), {
      target: { value: "Grand hall wedding experience" },
    });
    expect(screen.getByRole("button", { name: "Save Changes" })).toHaveAttribute("form", "template-metadata-form");
    fireEvent.submit(screen.getByRole("dialog").querySelector("#template-metadata-form"));

    await waitFor(() => {
      expect(mockStudioApi.updateMetadata).toHaveBeenCalledTimes(1);
    });
    const sent = mockStudioApi.updateMetadata.mock.calls[0][1];
    expect(JSON.parse(sent.description)).toEqual({
      presetId: "khmer-grand-hall-3d",
      primaryColor: "#8b6914",
      enabledSections: ["hero", "schedule"],
      description: "Grand hall wedding experience",
    });
  });
});
