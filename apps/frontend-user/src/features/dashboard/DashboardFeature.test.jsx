import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DashboardFeature from "./DashboardFeature";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { reportsApi } from "@/features/reports/api/reportsApi";
import { budgetService } from "@/features/budget/api/budgetApi";
import { planningService } from "@/features/planning/api/planningApi";
import { guestService } from "@/features/guests/api/guestApi";
import notificationService from "@/features/notifications/notificationService";
import { useLanguageStore } from "@/stores/useLanguageStore";

vi.mock("@/features/invitations/api/invitationApi", () => ({
  invitationService: {
    listMine: vi.fn(),
    get: vi.fn(),
    unpublish: vi.fn(),
    publish: vi.fn(),
    updateVisibility: vi.fn(),
    access: vi.fn(),
  },
}));

vi.mock("@/features/reports/api/reportsApi", () => ({
  reportsApi: {
    invitationDashboard: vi.fn(),
  },
}));

vi.mock("@/features/budget/api/budgetApi", () => ({
  budgetService: {
    listItems: vi.fn(),
  },
}));

vi.mock("@/features/planning/api/planningApi", () => ({
  planningService: {
    listGifts: vi.fn(),
  },
}));

vi.mock("@/features/guests/api/guestApi", () => ({
  guestService: {
    checkInSummary: vi.fn(),
  },
}));

vi.mock("@/features/notifications/notificationService", () => ({
  default: {
    listByInvitation: vi.fn(),
  },
}));

vi.mock("@/features/events/workspace/EventContext", () => ({
  useEventWorkspace: () => null,
}));

function renderDashboard(path = "/app/events/42") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/events/:eventId" element={<DashboardFeature />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("DashboardFeature Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useLanguageStore.setState({ lang: "en" });

    invitationService.listMine.mockResolvedValue([
      {
        id: 42,
        title: "Koupreng Grand Wedding",
        groomName: "Dara",
        brideName: "Sophea",
        eventType: "WEDDING",
        eventDate: "2026-11-28",
        eventTime: "17:00",
        venueName: "Nagaworld Ballroom",
        status: "PUBLISHED",
        slug: "dara-sophea-2026",
      },
    ]);

    reportsApi.invitationDashboard.mockResolvedValue({
      totalGuests: 250,
      totalInvited: 250,
      attending: 180,
      declined: 20,
      pending: 50,
    });

    budgetService.listItems.mockResolvedValue([
      { id: 1, category: "Venue", actualCost: 3500, currency: "USD" },
    ]);

    planningService.listGifts.mockResolvedValue([
      { id: 1, guestName: "Sok", amount: 100, currency: "USD" },
    ]);

    guestService.checkInSummary.mockResolvedValue({
      totalCheckedIn: 90,
      checkedIn: 90,
    });

    notificationService.listByInvitation.mockResolvedValue([
      { id: 1, title: "RSVP Accepted", message: "Visal confirmed attendance." },
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useLanguageStore.setState({ lang: "en" });
  });

  it("renders event overview with title, venue, couple names, and date", async () => {
    renderDashboard();

    expect(await screen.findByRole("heading", { name: "Koupreng Grand Wedding" })).toBeInTheDocument();
    expect(screen.getByText("Dara & Sophea")).toBeInTheDocument();
    expect(screen.getByText("Nagaworld Ballroom")).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
  });

  it("displays 4 authoritative metric cards with calculated statistics and subtitles", async () => {
    const { container } = renderDashboard();

    await screen.findByRole("heading", { name: "Koupreng Grand Wedding" });
    const metrics = within(container.querySelector(".overview-metrics"));

    // Total guests: 250
    expect(metrics.getByText("250")).toBeInTheDocument();
    expect(metrics.getByText("250 total invited")).toBeInTheDocument();

    // The report counts RSVP rows and does not establish a guest conversion rate.
    expect(metrics.getByText("Attending RSVPs").closest("a")).toHaveTextContent("180");
    expect(metrics.queryByText(/72% attending/)).not.toBeInTheDocument();

    // Pending: 50
    expect(metrics.getByText("Pending responses").closest("a")).toHaveTextContent("50");

    // Checked in: 90
    expect(metrics.getByText("90")).toBeInTheDocument();
    expect(screen.getByText("Check-in progress is unavailable.")).toBeInTheDocument();

    // Phase G: Dashboard analytics charts render real guest funnel and currency-separated USD comparison
    expect(screen.getByRole("heading", { name: "Invitation reach & attendance" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Financial comparison (USD)" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Financial comparison (KHR)" })).not.toBeInTheDocument();
  });

  it("renders preparation checklist with completion progress", async () => {
    renderDashboard();

    await screen.findByRole("heading", { name: "Koupreng Grand Wedding" });

    expect(screen.getByText("Next steps")).toBeInTheDocument();
    expect(screen.getByText("Complete event details")).toBeInTheDocument();
  });

  it("renders quick action tools grid including Delivery, Digital Tickets, Check-in, Seating, Budget, QR, and Wishes", async () => {
    renderDashboard();

    await screen.findByRole("heading", { name: "Koupreng Grand Wedding" });

    expect(screen.getByText("Plan the event day")).toBeInTheDocument();
    expect(screen.getByText("Delivery")).toBeInTheDocument();
    expect(screen.getByText("Digital tickets")).toBeInTheDocument();
    expect(screen.getByText("Check-in")).toBeInTheDocument();
    expect(screen.getByText("Seating")).toBeInTheDocument();
    expect(screen.getByText("Budget")).toBeInTheDocument();
    expect(screen.getByText("QR Check-in")).toBeInTheDocument();
    expect(screen.getByText("Wishes")).toBeInTheDocument();
  });

  it("copies invitation link to clipboard when clicking Copy Link in publication settings", async () => {
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextSpy },
      configurable: true,
    });

    renderDashboard();

    await screen.findByRole("heading", { name: "Koupreng Grand Wedding" });

    const details = screen.getByText("Publication settings");
    fireEvent.click(details);

    const copyBtn = await screen.findByRole("button", { name: /Copy Link|ចម្លងតំណ/i });
    fireEvent.click(copyBtn);

    expect(writeTextSpy).toHaveBeenCalledWith(
      expect.stringContaining("/w/dara-sophea-2026")
    );
  });

  it("distinguishes owner-recorded gifts from ABA PayWay and supports Khmer localization", async () => {
    useLanguageStore.setState({ lang: "km" });
    renderDashboard();

    expect(await screen.findByRole("heading", { name: "Koupreng Grand Wedding" })).toBeInTheDocument();
    expect(screen.getAllByText(/ចំណងដៃកត់ត្រា/).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "ការឆ្លើយតបរបស់ភ្ញៀវ" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "វឌ្ឍនភាពភ្ញៀវ និងការចូលរួម" })).toBeInTheDocument();
  });

  it("renders prioritized Command Center action items from real delivery and RSVP counts", async () => {
    reportsApi.invitationDashboard.mockResolvedValue({
      totalGuests: 100,
      totalInvited: 100,
      attending: 60,
      declined: 5,
      pending: 35,
      deliverySent: 90,
      deliveryFailed: 4,
      openedCount: 72,
    });
    renderDashboard();

    await screen.findByRole("heading", { name: "Koupreng Grand Wedding" });
    expect(screen.getByRole("heading", { name: "Action center" })).toBeInTheDocument();
    expect(screen.getByText("4 invitation deliveries failed")).toBeInTheDocument();
    expect(screen.getByText("35 guests awaiting RSVP reply")).toBeInTheDocument();
    expect(screen.getByText("90 sent")).toBeInTheDocument();
    expect(screen.getByText("72 opened")).toBeInTheDocument();
  });

  it("toggles Public and Private visibility directly from the event dashboard", async () => {
    invitationService.updateVisibility.mockResolvedValue({
      id: 42,
      status: "PUBLISHED",
      visibility: "PUBLIC",
    });

    renderDashboard();
    await screen.findByRole("heading", { name: "Koupreng Grand Wedding" });

    const publicBtn = screen.getByRole("button", { name: "Public" });
    fireEvent.click(publicBtn);

    await waitFor(() => {
      expect(invitationService.updateVisibility).toHaveBeenCalledWith(42, "PUBLIC");
    });
  });

  it("updates visibility to Public on incomplete draft without firing publish 400", async () => {
    invitationService.listMine.mockResolvedValue([
      {
        id: 42,
        title: "Koupreng Grand Wedding",
        groomName: "Dara",
        brideName: "Sophea",
        eventType: "WEDDING",
        eventDate: "2026-11-28",
        eventTime: "17:00",
        venueName: "Nagaworld Ballroom",
        status: "DRAFT",
        visibility: "PRIVATE",
        slug: "dara-sophea-2026",
      },
    ]);
    invitationService.updateVisibility.mockResolvedValue({
      id: 42,
      status: "DRAFT",
      visibility: "PUBLIC",
    });

    renderDashboard();
    await screen.findByRole("heading", { name: "Koupreng Grand Wedding" });

    fireEvent.click(screen.getByRole("button", { name: "Public" }));

    await waitFor(() => {
      expect(invitationService.updateVisibility).toHaveBeenCalledWith(42, "PUBLIC");
    });
    expect(invitationService.publish).not.toHaveBeenCalled();
    expect(await screen.findByText(/Visibility set to Public\. Add venue address in Studio before publishing\./i)).toBeInTheDocument();
  });
});
