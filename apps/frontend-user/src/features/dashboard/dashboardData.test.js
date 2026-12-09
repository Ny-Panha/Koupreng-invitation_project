import { beforeEach, describe, expect, it, vi } from "vitest";
import { reportsApi } from "../reports/api/reportsApi";
import { budgetService } from "../budget/api/budgetApi";
import { api } from "@/shared/api/httpClient";
import {
  loadServerDashboard,
  loadAttendanceAnalytics,
  groupAmounts,
  recordedRsvpStatuses,
  summarizeBudgetByCurrency,
  summarizeGiftsByCurrency,
} from "./dashboardData";

vi.mock("../reports/api/reportsApi", () => ({ reportsApi: { invitationDashboard: vi.fn() } }));
vi.mock("../budget/api/budgetApi", () => ({ budgetService: { listItems: vi.fn() } }));
vi.mock("../planning/api/planningApi", () => ({ planningService: { listGifts: vi.fn().mockResolvedValue([]) } }));
vi.mock("../guests/api/guestApi", () => ({ guestService: { checkInSummary: vi.fn().mockResolvedValue({ totalCheckedIn: 120 }) } }));
vi.mock("../notifications/notificationService", () => ({ default: { listByInvitation: vi.fn().mockResolvedValue([]) } }));
vi.mock("@/shared/api/httpClient", () => ({ api: { get: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  reportsApi.invitationDashboard.mockResolvedValue({ totalGuests: 200, totalInvited: 220, attending: 150 });
  budgetService.listItems.mockResolvedValue([]);
});

describe("BG-03 dashboard aggregate integration", () => {
  it("keeps authoritative aggregates for a 200-guest event without refetching raw attendance lists", async () => {
    const result = await loadServerDashboard(42);
    expect(result.dashboard.totalGuests).toBe(200);
    expect(result.dashboard.totalInvited).toBe(220);
    expect(result.checkInSummary.totalCheckedIn).toBe(120);
  });

  it("rejects a failed ledger load instead of treating it as a zero balance", async () => {
    budgetService.listItems.mockRejectedValue(new Error("Ledger unavailable"));
    await expect(loadServerDashboard(42)).rejects.toThrow("Ledger unavailable");
  });

  it("groups display amounts without mixing USD and KHR", () => {
    expect(groupAmounts([{ currency: "USD", amount: 10 }, { currency: "KHR", amount: 40000 }], "amount")).toEqual({
      USD: 10,
      KHR: 40000,
    });
  });

  it("sums financial minor units exactly and preserves unavailable values", () => {
    expect(groupAmounts([{ currency: "USD", amount: 0.1 }, { currency: "USD", amount: 0.2 }, { currency: "KHR", amount: 100.25 }], "amount")).toEqual({
      USD: 0.3,
      KHR: 100.25,
    });
    expect(groupAmounts([{ currency: "USD", amount: null }, { currency: "USD", amount: 20 }], "amount")).toEqual({
      USD: null,
    });
  });
});

describe("V5.1G partition validation, dated analytics, and USD/KHR isolation", () => {
  it("counts RSVP response rows independently of the guest roster and pending count", () => {
    const exact = recordedRsvpStatuses({ totalGuests: 100, attending: 60, declined: 10, maybe: 10, pending: 20 }, true);
    expect(exact.total).toBe(80);
    expect(exact.rows.map((row) => row.key)).toEqual(["attending", "declined", "maybe"]);
    expect(recordedRsvpStatuses({ totalGuests: 10, attending: 60, declined: 10, maybe: 10 }, true).total).toBe(80);
    expect(recordedRsvpStatuses({ attending: 60, declined: 10, pending: 30 }, true).total).toBeNull();
  });

  it("summarizes budget categories and owner-recorded gifts separately by currency", () => {
    const budget = summarizeBudgetByCurrency([
      { category: "Venue", estimatedCost: 2000, actualCost: 2250, currency: "USD" },
      { category: "Decor", estimatedCost: 1000, actualCost: 400, currency: "USD" },
      { category: "Music", estimatedCost: 400000, actualCost: 200000, currency: "KHR" },
    ], "USD", true);

    expect(budget.hasItems).toBe(true);
    expect(budget.categories).toHaveLength(2);
    expect(budget.categories[0]).toMatchObject({ category: "Venue", withinBudget: 2000, remaining: 0, overrun: 250 });
    expect(budget.categories[1]).toMatchObject({ category: "Decor", withinBudget: 400, remaining: 600, overrun: 0 });

    const gifts = summarizeGiftsByCurrency([
      { amount: 100, currency: "USD", method: "ABA QR", date: "2026-11-28" },
      { amount: 50, currency: "USD", method: "Cash", date: null },
      { amount: "bad", currency: "USD", method: "Cash", date: "2026-11-29" },
      { amount: 80000, currency: "KHR", method: "Cash", date: "2026-11-28" },
    ], "USD");

    expect(gifts.timelineRows).toEqual([{ key: "2026-11-28", date: "2026-11-28", label: "2026-11-28", value: 100, tone: "success" }]);
    expect(gifts.undatedCount).toBe(1);
    expect(gifts.invalidCount).toBe(1);
  });

  it("loads and validates dated attendance analytics contract", async () => {
    api.get.mockResolvedValue({
      data: {
        from: "2026-11-30",
        to: "2026-11-30",
        timezone: "Asia/Phnom_Penh",
        current: { guestRecords: 10 },
        days: [{ date: "2026-11-30", guestRecordsCreated: 2, latestRsvpRecords: 1, attendingRecords: 1, declinedRecords: 0, maybeRecords: 0, activeCheckInRecords: 1 }],
      },
    });
    const range = { from: "2026-11-30", to: "2026-11-30" };
    const res = await loadAttendanceAnalytics(42, range);
    expect(api.get).toHaveBeenCalledWith("/v1/invitations/42/analytics", { params: range, signal: undefined });
    expect(res.days).toHaveLength(1);
    await expect(loadAttendanceAnalytics(42, { ...range, from: "2026-11-29" })).rejects.toThrow("Invalid analytics response");
    res.days[0].activeCheckInRecords = null;
    await expect(loadAttendanceAnalytics(42, range)).rejects.toThrow("Invalid analytics response");
  });
});
