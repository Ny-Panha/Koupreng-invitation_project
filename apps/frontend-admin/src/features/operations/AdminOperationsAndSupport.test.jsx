import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminOperationsFeature from "./AdminOperationsFeature";
import AdminSupportFeature from "../support/AdminSupportFeature";
import { AdminLanguageProvider } from "../../app/providers/AdminLanguageProvider";

const { mockAdminService } = vi.hoisted(() => ({
  mockAdminService: {
    systemHealth: vi.fn(),
    alerts: vi.fn(),
    systemReport: vi.fn(),
    telegramAdminConfig: vi.fn(),
    payments: vi.fn(),
    invitations: vi.fn(),
    notifications: vi.fn(),
  },
}));

vi.mock("../../shared/api/adminService", () => ({
  default: mockAdminService,
  adminManagementService: mockAdminService,
}));

describe("Operations & Support Console Modules", () => {
  beforeEach(() => {
    localStorage.setItem("koupreng.admin.lang", "en");
    mockAdminService.systemHealth.mockResolvedValue({
      summary: { status: "OK", pendingPayments: 1, rejectedPayments: 0, failedNotifications: 0, auditLogEvents: 42 },
    });
    mockAdminService.alerts.mockResolvedValue({
      rows: [{ severity: "INFO", title: "Payments waiting for review", count: 1, description: "1 pending review" }],
    });
    mockAdminService.systemReport.mockResolvedValue({
      summary: { totalUsers: 12, totalNotifications: 8, failedNotifications: 0 },
    });
    mockAdminService.telegramAdminConfig.mockResolvedValue({ botUsername: "KouprengAdminBot" });

    mockAdminService.payments.mockResolvedValue([
      { orderCode: "KPR-SUP-1", templateName: "Royal Gold", payerName: "Vanna", status: "PAID_PENDING_REVIEW" },
    ]);
    mockAdminService.invitations.mockResolvedValue([
      { id: 9, title: "Hidden Draft Event", moderationStatus: "HIDDEN", ownerName: "Dara" },
    ]);
    mockAdminService.notifications.mockResolvedValue([
      { id: 5, title: "Email Bounced", channel: "EMAIL", status: "FAILED", errorMessage: "SMTP 550", createdAt: "2026-11-10T08:00:00Z" },
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    localStorage.removeItem("koupreng.admin.lang");
  });

  it("renders system health, alerts, and Telegram runtime posture on /operations", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminOperationsFeature />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /Platform Operations & Health/i })).toBeInTheDocument();
      expect(screen.getByText("KouprengAdminBot")).toBeInTheDocument();
      expect(screen.getByText("Payments waiting for review")).toBeInTheDocument();
      expect(screen.getByText("42")).toBeInTheDocument();
    });
  });

  it("aggregates pending reviews, moderated invitations, and failed deliveries on /support", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminSupportFeature />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /Support & Intervention Queue/i })).toBeInTheDocument();
      expect(screen.getByText("KPR-SUP-1")).toBeInTheDocument();
      expect(screen.getByText("Hidden Draft Event")).toBeInTheDocument();
      expect(screen.getByText(/SMTP 550/)).toBeInTheDocument();
    });
  });
});
