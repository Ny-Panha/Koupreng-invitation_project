import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminTemplatesPage from "./AdminTemplatesFeature";
import { AdminLanguageProvider } from "../../app/providers/AdminLanguageProvider";

const { mockAdminService } = vi.hoisted(() => ({
  mockAdminService: {
    templates: vi.fn(),
    updateTemplatePremium: vi.fn(),
    activateTemplate: vi.fn(),
    deactivateTemplate: vi.fn(),
    deleteTemplate: vi.fn(),
  },
}));

vi.mock("../../shared/api/adminService", () => ({
  default: mockAdminService,
  adminManagementService: mockAdminService,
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
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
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
});
