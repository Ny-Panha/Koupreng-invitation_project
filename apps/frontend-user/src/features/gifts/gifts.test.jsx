import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

function BrowserRouter({ children }) { return <MemoryRouter initialEntries={["/app/events/1"]}><Routes><Route path="/app/events/:eventId" element={children} /></Routes></MemoryRouter>; }
import { afterEach, describe, expect, it, vi } from "vitest";
import GiftsFeature from "./GiftsFeature";
import { planningService } from "@/features/planning/api/planningApi";

afterEach(() => {
  cleanup();
});

vi.mock("@/features/invitations/api/invitationApi", () => ({
  invitationService: {
    listMine: vi.fn().mockResolvedValue([
      { id: 1, title: "Dara & Sophea Wedding", status: "PUBLISHED" },
    ]),
  },
  default: {
    listMine: vi.fn().mockResolvedValue([
      { id: 1, title: "Dara & Sophea Wedding", status: "PUBLISHED" },
    ]),
  },
}));

vi.mock("@/features/planning/api/planningApi", () => ({
  planningService: {
    listGifts: vi.fn().mockResolvedValue([
      { id: 101, name: "Uncle Sok", amount: 100, method: "Bakong QR", date: "2026-03-15", note: "Best wishes" },
      { id: 102, name: "Aunt Chann", amount: 50, method: "ABA", date: "2026-03-16", note: "Happy wedding" },
    ]),
    createGift: vi.fn().mockResolvedValue({ id: 103, name: "Keo Sophea", amount: 70, method: "ABA" }),
    updateGift: vi.fn().mockResolvedValue({ id: 101, name: "Uncle Sok", amount: 150 }),
    removeGift: vi.fn().mockResolvedValue({}),
  },
  default: {
    listGifts: vi.fn().mockResolvedValue([
      { id: 101, name: "Uncle Sok", amount: 100, method: "Bakong QR", date: "2026-03-15", note: "Best wishes" },
      { id: 102, name: "Aunt Chann", amount: 50, method: "ABA", date: "2026-03-16", note: "Happy wedding" },
    ]),
    createGift: vi.fn().mockResolvedValue({ id: 103, name: "Keo Sophea", amount: 70, method: "ABA" }),
    updateGift: vi.fn().mockResolvedValue({ id: 101, name: "Uncle Sok", amount: 150 }),
    removeGift: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock("@/features/guests/api/guestApi", () => ({
  guestService: {
    listByInvitation: vi.fn().mockResolvedValue([
      { id: 201, guestName: "Uncle Sok" },
      { id: 202, guestName: "Aunt Chann" },
    ]),
  },
  default: {
    listByInvitation: vi.fn().mockResolvedValue([
      { id: 201, guestName: "Uncle Sok" },
      { id: 202, guestName: "Aunt Chann" },
    ]),
  },
}));

describe("GiftsFeature Module", () => {
  it("renders wedding gifts header, summary totals, and gift records", async () => {
    render(
      <BrowserRouter>
        <GiftsFeature />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(planningService.listGifts).toHaveBeenCalledWith(1);
      expect(screen.getByText("Uncle Sok")).toBeInTheDocument();
      expect(screen.getByText("Aunt Chann")).toBeInTheDocument();
      expect(screen.getByText("150", { selector: '.gift-currency-total strong' }).parentElement).toHaveTextContent('USD');
      expect(screen.getByText("Bakong QR", { selector: ".wg-method-badge" })).toBeInTheDocument();
    });
  });

  it("opens gift entry separately from the records table", async () => {
    const { container } = render(
      <BrowserRouter>
        <GiftsFeature />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Uncle Sok")).toBeInTheDocument();
    });

    fireEvent.click(container.querySelector('.gift-entry-disclosure > summary'));
    expect(screen.getByRole('form', { name: /Record a gift|កត់ត្រាចំណងដៃ/ })).toBeInTheDocument();
    expect(container.querySelector(".dash-page-header button")).not.toBeInTheDocument();
    expect(container.querySelector(".gift-record-form button[type='submit']")).toBeInTheDocument();
    expect(container.querySelector('.wg-table form')).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
