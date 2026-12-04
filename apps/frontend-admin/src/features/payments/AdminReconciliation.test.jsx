import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminPaymentsPage from "./AdminPaymentsFeature";
import AdminPackagesPage from "../packages/AdminPackagesFeature";
import { AdminLanguageProvider } from "../../app/providers/AdminLanguageProvider";

const { mockAdminService } = vi.hoisted(() => ({
  mockAdminService: {
    payments: vi.fn(),
    paymentEvidence: vi.fn(),
    confirmPayment: vi.fn(),
    packages: vi.fn(),
    subscriptions: vi.fn(),
  },
}));

vi.mock("../../shared/api/adminService", () => ({
  default: mockAdminService,
  adminManagementService: mockAdminService,
}));

describe("Phase 4 Reconciliation & Customer Subscriptions", () => {
  beforeEach(() => {
    localStorage.setItem("koupreng.admin.lang", "en");
    mockAdminService.payments.mockResolvedValue([
      {
        orderCode: "KPR-REC-1",
        templateName: "Angkor Classic",
        itemType: "TEMPLATE",
        amount: 280000,
        currency: "KHR",
        status: "PAID_PENDING_REVIEW",
        provider: "ABA_PAYWAY_STATIC_TELEGRAM",
        createdAt: "2026-11-10T09:00:00Z",
      },
    ]);
    mockAdminService.paymentEvidence.mockResolvedValue({
      orderCode: "KPR-REC-1",
      itemType: "TEMPLATE",
      status: "PAID_PENDING_REVIEW",
      amount: 280000,
      currency: "KHR",
      provider: "ABA_PAYWAY_STATIC_TELEGRAM",
      itemName: "Angkor Classic",
      customerId: 42,
      customerName: "Sokha Chan",
      customerEmail: "sokha@example.com",
      claimantPayerName: "Sokha Chan",
      claimantLast3: "512",
      paymentNote: "KPR-REC-1",
      rawTelegramMessage: "PayWay: Received KHR 280,000 from SOKHA CHAN (*512)",
      competingPendingCount: 2,
      candidateSignals: [
        {
          transactionId: "ABA-CANDIDATE-777",
          payerName: "SOKHA CHAN",
          payerLast3: "512",
          outcome: "RECEIVED",
          trusted: true,
          linkedOrderCode: null,
        },
      ],
    });
    mockAdminService.packages.mockResolvedValue([
      {
        id: 1,
        code: "PRO",
        packageName: "Pro Atelier",
        price: 169,
        currency: "USD",
        billingInterval: "YEARLY",
        active: true,
        publicVisible: true,
      },
    ]);
    mockAdminService.subscriptions.mockResolvedValue([
      {
        id: 12,
        userId: 42,
        userName: "Sokha Chan",
        userEmail: "sokha@example.com",
        packageCode: "PRO",
        packageName: "Pro Atelier",
        orderCode: "SUB-PRO-12",
        amount: 169,
        currency: "USD",
        status: "ACTIVE",
        paymentStatus: "PAID",
        source: "SUBSCRIPTION_ORDER",
        active: true,
        startDate: "2026-11-01T00:00:00Z",
        endDate: "2027-11-01T00:00:00Z",
      },
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    localStorage.removeItem("koupreng.admin.lang");
  });

  it("formats KHR without decimals and opens reconciliation drawer with ABA signals", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminPaymentsPage />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("KHR 280,000")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Inspect/i }));

    await waitFor(() => {
      expect(screen.getByText(/2 competing pending order\(s\) at this exact amount/i)).toBeInTheDocument();
      expect(screen.getByText("ABA-CANDIDATE-777")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Use Tx ID/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Official ABA transaction ID/i)).toHaveValue("ABA-CANDIDATE-777");
    });
  });

  it("switches to Customer Subscriptions tab and renders frozen snapshot entitlements", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminPackagesPage />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Pro Atelier")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("tab", { name: /Customer Subscriptions/i }));

    await waitFor(() => {
      expect(screen.getByText("Sokha Chan")).toBeInTheDocument();
      expect(screen.getByText("SUB-PRO-12")).toBeInTheDocument();
      expect(screen.getByRole("group", { name: "Subscription source" })).toBeInTheDocument();
    });
  });
});
