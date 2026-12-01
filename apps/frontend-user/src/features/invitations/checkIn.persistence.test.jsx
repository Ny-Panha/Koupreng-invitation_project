vi.mock("@/shared/feedback/feedback", () => ({ feedback: { confirm: vi.fn().mockResolvedValue(true) } }));
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guestService } from "@/features/guests/api/guestApi";
import { invitationService } from "./api/invitationApi";
import { planningService } from "@/features/planning/api/planningApi";
import * as storage from "@/shared/storage";
import InvitationCheckInPage from "./InvitationCheckInPage";
import { useLanguageStore } from '@/stores/useLanguageStore';
import { EventContext } from '../events/workspace/EventContext';

vi.mock("@/features/guests/api/guestApi", () => ({ guestService: {
  listByInvitation: vi.fn(), checkInRoster: vi.fn(), checkInSummary: vi.fn(), checkInList: vi.fn(), scanCheckIn: vi.fn(), manualCheckIn: vi.fn(), createForInvitation: vi.fn(), undoCheckIn: vi.fn(),
} }));
vi.mock("./api/invitationApi", () => ({ invitationService: { get: vi.fn(), listMine: vi.fn() } }));
vi.mock("@/features/planning/api/planningApi", () => ({ planningService: { createGift: vi.fn() } }));
vi.mock("@/shared/storage", () => ({
  getActiveEventId: () => "foreign-draft", getDraft: vi.fn(), createHostRecordId: vi.fn((prefix) => prefix + "-local-1"),
  listManualGuests: vi.fn(), saveManualGuests: vi.fn(), listManualCheckIns: vi.fn(), saveManualCheckIns: vi.fn(), listWeddingGifts: vi.fn(), saveWeddingGifts: vi.fn(),
}));
vi.mock("../../shared/ui/toast", () => ({ toast: vi.fn() }));
vi.mock("./components/QrCameraScanner", () => ({ default: ({ onScan, disabled }) => <button disabled={disabled} onClick={() => onScan("known-token")}>Camera test scan</button> }));
const guest = { id: 2, guestName: "Known guest", token: "known-token" };
const result = { id: 101, guestId: 2, guestName: "Known guest", alreadyCheckedIn: false };
const originalConfirm = window.confirm;
function show(id = "10", workspace = null) {
  return render(<EventContext.Provider value={workspace}><MemoryRouter initialEntries={[`/dashboard/invitations/${id}/check-in`]}><Routes><Route path="/dashboard/invitations/:invitationId/check-in" element={<InvitationCheckInPage />} /></Routes></MemoryRouter></EventContext.Provider>);
}
async function ready() { await screen.findByRole("heading", { name: "Owned wedding" }); }
async function scanToken(container) {
  fireEvent.change(screen.getByPlaceholderText("Paste /i/slug?token=... or token"), { target: { value: "known-token" } });
  fireEvent.submit(container.querySelector("form.guest-form"));
}
async function walkIn() {
  fireEvent.click(screen.getByRole("button", { name: 'Add walk-in guest' }));
  const form = screen.getByRole('dialog', {name:'Walk-in guest'}).querySelector('form');
  fireEvent.change(form.querySelector("input"), { target: { value: "Walk guest" } });
  fireEvent.submit(form);
  return form;
}

describe("FE-004/005/006/007 durable check-in desk", () => {
  it('uses a limited roster for check-in staff and keeps gifts and guest creation restricted', async () => {
    guestService.checkInRoster.mockResolvedValue({ items: [{ id: 2, guestName: 'Known guest' }], totalElements: 1, totalPages: 1 });
    show('10', { isOwner: false, can: permission => permission === 'MANAGE_CHECKIN' });
    await ready();
    expect(guestService.listByInvitation).not.toHaveBeenCalled();
    expect(guestService.checkInRoster).toHaveBeenCalledWith('10', { page: 0, size: 50, search: '', status: 'ALL' });
    expect(screen.queryByRole('button', { name: 'Add walk-in guest' })).not.toBeInTheDocument();
    expect(screen.queryByRole('spinbutton', { name: 'Gift amount (optional)' })).not.toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('row', { name: /Known guest/ })).getByRole('button', { name: 'Check in', exact: true }));
    await waitFor(() => expect(guestService.manualCheckIn).toHaveBeenCalledWith('10', 2, ''));
    expect(planningService.createGift).not.toHaveBeenCalled();
  });
  beforeEach(() => {
    useLanguageStore.setState({lang:'en'});
    window.confirm = vi.fn(() => true);
    vi.clearAllMocks();
    invitationService.get.mockResolvedValue({ id: 10, title: "Owned wedding" });
    guestService.listByInvitation.mockResolvedValue([guest]);
    guestService.checkInSummary.mockResolvedValue({ totalGuests: 1, checkedIn: 0, remaining: 1 });
    guestService.checkInList.mockResolvedValue([]);
    guestService.scanCheckIn.mockResolvedValue(result);
    guestService.manualCheckIn.mockResolvedValue(result);
    guestService.createForInvitation.mockResolvedValue({ id: 9, guestName: "Walk guest" });
    guestService.undoCheckIn.mockResolvedValue({ message: "Attendance removed" });
    planningService.createGift.mockResolvedValue({ id: 45 });
    storage.getDraft.mockImplementation((id) => id === "wed-local" ? { id, title: "Owned wedding" } : null);
    storage.listManualGuests.mockReturnValue([guest]); storage.listManualCheckIns.mockReturnValue([]); storage.listWeddingGifts.mockReturnValue([]);
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); window.confirm = originalConfirm; });

  it.each(["token", "camera", "manual"])("keeps a rejected server %s check-in rejected, even if local data matches", async (method) => {
    guestService.scanCheckIn.mockRejectedValue(new Error("Attendance was not saved"));
    guestService.manualCheckIn.mockRejectedValue(new Error("Attendance was not saved"));
    const { container } = show(); await ready();
    if (method === "token") await scanToken(container);
    else if (method === "camera") fireEvent.click(screen.getByRole("button", { name: "Camera test scan" }));
    else fireEvent.click(container.querySelector(".checkin-guest-list button") || screen.getAllByRole("button", { name: /^Check in$/ })[1]);
    expect(await screen.findByText("Attendance was not saved")).toBeInTheDocument();
    expect(storage.saveManualCheckIns).not.toHaveBeenCalled();
    expect(container.querySelector(".checkin-celebration-modal")).not.toBeInTheDocument();
  });

  it("does not replace failed server loading with another event's guests", async () => {
    invitationService.get.mockRejectedValue(new Error("Invitation denied"));
    const { container } = show();
    expect(await screen.findByText("Invitation denied")).toBeInTheDocument();
    expect(storage.listManualGuests).not.toHaveBeenCalled();
    expect(container.querySelector(".checkin-kpi-value")).toBeNull();
  });

  it("does not turn an empty scan acknowledgment into locally invented attendance", async () => {
    guestService.scanCheckIn.mockResolvedValue(null);
    const { container } = show(); await ready(); await scanToken(container);
    expect(await screen.findByText("Check-in was not confirmed.")).toBeInTheDocument();
    expect(screen.queryByText(/Verified & checked in/)).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Check-in details" })).not.toBeInTheDocument();
    expect(storage.saveManualCheckIns).not.toHaveBeenCalled();
  });

  it.each([
    ["CHECKIN_INVALID_TOKEN", 404, "QR ticket not recognized."],
    ["CHECKIN_WRONG_INVITATION", 409, "This QR ticket belongs to a different event."],
  ])("renders the server's %s outcome with a corrective action", async (code, status, title) => {
    guestService.scanCheckIn.mockRejectedValue(Object.assign(new Error("Scan rejected"), { code, status }));
    const { container } = show(); await ready(); await scanToken(container);
    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry", exact: true })).not.toBeInTheDocument();
  });

  it("creates a server walk-in before recording attendance with the returned guest ID", async () => {
    const { container } = show(); await ready(); await walkIn(container);
    await waitFor(() => expect(guestService.createForInvitation).toHaveBeenCalledWith("10", expect.objectContaining({ guestName: "Walk guest" })));
    expect(guestService.manualCheckIn).toHaveBeenCalledWith("10", 9, expect.any(String));
    expect(storage.saveManualGuests).not.toHaveBeenCalled();
    expect(storage.saveManualCheckIns).not.toHaveBeenCalled();
  });

  it("retries attendance after partial walk-in failure without creating a duplicate guest", async () => {
    guestService.manualCheckIn.mockRejectedValueOnce(new Error("Guest saved; attendance failed"));
    const { container } = show(); await ready(); const form = await walkIn(container);
    expect(await screen.findByText(/Guest saved; attendance failed/)).toBeInTheDocument();
    fireEvent.submit(form);
    await waitFor(() => expect(guestService.manualCheckIn).toHaveBeenCalledTimes(2));
    expect(guestService.createForInvitation).toHaveBeenCalledOnce();
  });

  it("writes a desk gift to the server ledger in the shared schema and requested currency", async () => {
    const { container } = show(); await ready();
    fireEvent.change(container.querySelector("form.guest-form input[type=number]"), { target: { value: "5000" } });
    fireEvent.click(container.querySelectorAll("form.guest-form .checkin-currency-btn")[1]);
    await scanToken(container);
    await waitFor(() => expect(planningService.createGift).toHaveBeenCalledWith("10", expect.objectContaining({ name: "Known guest", amount: 5000, currency: "KHR", method: "Cash", date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) })));
    expect(storage.saveWeddingGifts).not.toHaveBeenCalled();
  });

  it("keeps failed gift capture available for retry and does not write a local substitute", async () => {
    planningService.createGift.mockRejectedValue(new Error("Gift was not saved"));
    const { container } = show(); await ready();
    fireEvent.change(container.querySelector("form.guest-form input[type=number]"), { target: { value: "20" } });
    await scanToken(container);
    const dialog = await screen.findByRole("dialog", { name: "Check-in details" });
    expect(await within(dialog).findByText(/Gift was not saved/)).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: "Checked in" })).toBeVisible();
    expect(within(dialog).getByText("No table assigned")).toBeVisible();
    expect(storage.saveWeddingGifts).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("spinbutton", { name: "Gift amount" })).toHaveValue(20);
    planningService.createGift.mockResolvedValueOnce({ id: 45 });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save gift & finish" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(guestService.scanCheckIn).toHaveBeenCalledOnce();
    expect(planningService.createGift).toHaveBeenCalledTimes(2);
  });

  it("preserves deliberate local-draft attendance without contacting server endpoints", async () => {
    const { container } = show("wed-local"); await ready(); await scanToken(container);
    await waitFor(() => expect(storage.saveManualCheckIns).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ guestId: 2 })]), "wed-local", { throwOnError: true }));
    expect(guestService.scanCheckIn).not.toHaveBeenCalled();
    expect(invitationService.get).not.toHaveBeenCalled();
  });

  it("undoes server attendance by guest ID and retains the guest and gifts", async () => {
    guestService.checkInList.mockResolvedValueOnce([result]).mockResolvedValue([]);
    const { container } = show(); await ready();
    fireEvent.click(container.querySelectorAll(".checkin-guest-table")[1].querySelector("button"));
    await waitFor(() => expect(guestService.undoCheckIn).toHaveBeenCalledWith("10", 2));
    expect(storage.saveManualCheckIns).not.toHaveBeenCalled();
    expect(storage.saveManualGuests).not.toHaveBeenCalled();
    expect(storage.saveWeddingGifts).not.toHaveBeenCalled();
  });

  it("keeps attendance intact when server undo fails", async () => {
    guestService.checkInList.mockResolvedValue([result]);
    guestService.undoCheckIn.mockRejectedValue(new Error("Undo denied"));
    const { container } = show(); await ready();
    fireEvent.click(container.querySelectorAll(".checkin-guest-table")[1].querySelector("button"));
    expect(await screen.findByText("Undo denied")).toBeInTheDocument();
    expect(container.querySelectorAll(".checkin-guest-table")[1]).toHaveTextContent("Known guest");
    expect(storage.saveManualCheckIns).not.toHaveBeenCalled();
  });

  it("does not report local draft attendance as saved when browser storage rejects the write", async () => {
    storage.saveManualCheckIns.mockImplementationOnce(() => { throw new Error("Local storage full; not saved"); });
    const { container } = show("wed-local"); await ready(); await scanToken(container);
    expect(await screen.findByText("Local storage full; not saved")).toBeInTheDocument();
    expect(container.querySelectorAll(".checkin-guest-table")[1]).not.toHaveTextContent("Known guest");
  });

  it("enforces read-only attendance mode when collaborator lacks MANAGE_CHECKIN permission", async () => {
    guestService.checkInRoster.mockResolvedValue({ items: [{ id: 2, guestName: "Known guest" }], totalElements: 1, totalPages: 1 });
    guestService.checkInList.mockResolvedValue([result]);
    show("10", { isOwner: false, can: (p) => p === "VIEW_EVENT" });
    await ready();
    expect(await screen.findByText(/MANAGE_CHECKIN permission is required/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check in", exact: true })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Camera test scan" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });

  it("blocks offline server check-in attempts explicitly instead of recording offline attendance", async () => {
    const onLineSpy = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
    try {
      const { container } = show("10"); await ready();
      await scanToken(container);
      expect(await screen.findByText(/live server verification required/i)).toBeInTheDocument();
      expect(guestService.scanCheckIn).not.toHaveBeenCalled();
      expect(storage.saveManualCheckIns).not.toHaveBeenCalled();
    } finally {
      onLineSpy.mockRestore();
    }
  });
});
