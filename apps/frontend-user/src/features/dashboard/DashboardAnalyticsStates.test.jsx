import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AttendanceTrendCard } from "./DashboardAnalytics";
import { api } from "@/shared/api/httpClient";
import { loadAttendanceAnalytics } from "./dashboardData";

vi.mock("@/shared/api/httpClient", () => ({
  api: {
    get: vi.fn(),
  },
}));

vi.mock("echarts/core", () => ({
  use: vi.fn(),
  init: vi.fn(() => ({
    setOption: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  })),
  graphic: {
    LinearGradient: class MockLinearGradient {},
  },
}));

function buildDays(from, to, populator = () => ({})) {
  const dayMs = 86_400_000;
  const start = Date.parse(from);
  const end = Date.parse(to);
  const span = Math.floor((end - start) / dayMs) + 1;
  return Array.from({ length: span }, (_, index) => ({
    date: new Date(start + index * dayMs).toISOString().slice(0, 10),
    guestRecordsCreated: 0,
    latestRsvpRecords: 0,
    attendingRecords: 0,
    declinedRecords: 0,
    maybeRecords: 0,
    activeCheckInRecords: 0,
    ...populator(index, span),
  }));
}

describe("DashboardAnalytics state matrix", () => {
  const fullAccess = { owner: true, ownerFeatures: ["ADVANCED_ANALYTICS"], permissions: [] };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders valid populated analytics when the server returns a complete day series", async () => {
    api.get.mockImplementation(async (_url, { params }) => ({
      from: params.from,
      to: params.to,
      timezone: "Asia/Phnom_Penh",
      current: { guestRecords: 12, reservedSeats: 24, respondedRecords: 8, confirmedAttendees: 14, checkedInRecords: 5 },
      days: buildDays(params.from, params.to, (idx, span) => (
        idx === span - 1
          ? { guestRecordsCreated: 12, latestRsvpRecords: 8, attendingRecords: 6, declinedRecords: 1, maybeRecords: 1, activeCheckInRecords: 5 }
          : {}
      )),
    }));

    render(
      <MemoryRouter>
        <AttendanceTrendCard en eventId="101" access={fullAccess} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Attendance & RSVP timeline/i)).toBeInTheDocument();
      expect(screen.queryByText(/Invalid analytics response/i)).not.toBeInTheDocument();
    });
  });

  it("renders the honest empty state when all days in the requested window have zero activity", async () => {
    api.get.mockImplementation(async (_url, { params }) => ({
      from: params.from,
      to: params.to,
      timezone: "Asia/Phnom_Penh",
      current: { guestRecords: 0, reservedSeats: 0, respondedRecords: 0, confirmedAttendees: 0, checkedInRecords: 0 },
      days: buildDays(params.from, params.to),
    }));

    render(
      <MemoryRouter>
        <AttendanceTrendCard en eventId="101" access={fullAccess} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/No dated guest, RSVP, or check-in activity in the last 30 days\./i)).toBeInTheDocument();
      expect(screen.queryByText(/Invalid analytics response/i)).not.toBeInTheDocument();
    });
  });

  it("renders unavailable error state cleanly when the analytics endpoint fails", async () => {
    api.get.mockRejectedValue(Object.assign(new Error("Service unavailable"), { status: 503 }));

    render(
      <MemoryRouter>
        <AttendanceTrendCard en eventId="101" access={fullAccess} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Service unavailable|unavailable/i)).toBeInTheDocument();
      expect(screen.queryByText(/Invalid analytics response/i)).not.toBeInTheDocument();
    });
  });

  it("rejects sparse or mismatched day arrays with Invalid analytics response and surfaces the error state", async () => {
    await expect(
      loadAttendanceAnalytics(101, { from: "2026-11-01", to: "2026-11-05" }),
    ).rejects.toThrow();

    api.get.mockImplementation(async (_url, { params }) => ({
      from: params.from,
      to: params.to,
      timezone: "Asia/Phnom_Penh",
      current: { guestRecords: 2, reservedSeats: 2, respondedRecords: 1, confirmedAttendees: 1, checkedInRecords: 0 },
      days: [{ date: params.from, guestRecordsCreated: 2, latestRsvpRecords: 1, attendingRecords: 1, declinedRecords: 0, maybeRecords: 0, activeCheckInRecords: 0 }],
    }));

    render(
      <MemoryRouter>
        <AttendanceTrendCard en eventId="101" access={fullAccess} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Invalid analytics response/i)).toBeInTheDocument();
    });
  });
});
