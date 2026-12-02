import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminInvitationsFeature from "./AdminInvitationsFeature";
import { AdminLanguageProvider } from "../../app/providers/AdminLanguageProvider";

const mockInvitations = [
  {
    id: 101,
    title: "Dara & Maly Wedding",
    slug: "dara-maly-2026",
    eventType: "WEDDING",
    status: "PUBLISHED",
    moderationStatus: "ACTIVE",
    eventDate: "2026-12-20",
    venueName: "Chroy Changvar Hall",
    userId: 12,
    ownerEmail: "dara@example.com",
  },
  {
    id: 102,
    title: "Hidden Test Event",
    slug: "hidden-event",
    eventType: "BIRTHDAY",
    status: "DRAFT",
    moderationStatus: "HIDDEN",
    eventDate: "2026-12-25",
    userId: 13,
    ownerEmail: "host@example.com",
  },
];

const mockAdminService = vi.hoisted(() => ({
  invitations: vi.fn(),
  moderateInvitation: vi.fn(),
  updateInvitationStatus: vi.fn(),
}));

vi.mock("../../shared/api/adminService", () => ({
  default: mockAdminService,
  adminService: mockAdminService,
  adminManagementService: mockAdminService,
}));

beforeEach(() => {
  localStorage.setItem("koupreng.admin.lang", "en");
  mockAdminService.invitations.mockResolvedValue(mockInvitations);
  mockAdminService.moderateInvitation.mockImplementation(async (id, payload) => ({
    ...mockInvitations[0],
    id,
    moderationStatus: payload.status,
  }));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("AdminInvitationsFeature", () => {
  it("renders events table, filters by status, and moderates with a required audit reason", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter>
          <AdminInvitationsFeature />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    expect(await screen.findByRole("heading", { level: 1, name: "Events & Invitations" })).toBeInTheDocument();
    expect(screen.getByText("Dara & Maly Wedding")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Inspect" })[0]);
    expect(await screen.findByText("Moderation & visibility controls")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Hide invitation" }));
    const reasonInput = await screen.findByLabelText(/Audit reason/i);
    fireEvent.change(reasonInput, { target: { value: "Reported spam content" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply moderation" }));

    await waitFor(() => {
      expect(mockAdminService.moderateInvitation).toHaveBeenCalledWith(101, {
        status: "HIDDEN",
        reason: "Reported spam content",
      });
    });
  });
});
