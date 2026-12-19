import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { findPotentialDuplicates, buildFollowUpMessage } from "./guestIntelligence";
import GuestActivityModal from "../components/GuestActivityModal";

afterEach(cleanup);

describe("V5.2 Guest Intelligence", () => {
  it("flags normalized phone and name duplicates for manual review without deleting records", () => {
    const guests = [
      { id: 1, name: "Sokha Chan", phone: "012 345 678", group: "Bride Side", count: 2 },
      { id: 2, name: "Chan Sokha", phone: "+85512345678", group: "Friends", count: 1 },
      { id: 3, name: "  Dara Kim ", phone: "099888777", group: "Groom Side", count: 1 },
      { id: 4, name: "dara kim", phone: "", group: "Colleague", count: 1 },
      { id: 5, name: "Unique Guest", phone: "011222333", group: "VIP", count: 2 },
    ];

    const groups = findPotentialDuplicates(guests);
    expect(groups).toHaveLength(2);
    expect(groups[0].reason).toBe("phone");
    expect(groups[0].records.map((r) => r.id)).toEqual([1, 2]);
    expect(groups[1].reason).toBe("name");
    expect(groups[1].records.map((r) => r.id)).toEqual([3, 4]);
    expect(guests).toHaveLength(5);
  });

  it("builds natural bilingual follow-up messages with personal invite URL", () => {
    const guest = { id: 10, name: "Visal", inviteToken: "tok-10" };
    const draft = { slug: "dara-sophea", title: "Dara & Sophea Wedding" };

    const enMsg = buildFollowUpMessage(guest, draft, null, "en");
    const kmMsg = buildFollowUpMessage(guest, draft, null, "km");

    expect(enMsg).toContain("Dear Visal");
    expect(enMsg).toContain("/w/dara-sophea?token=tok-10");
    expect(kmMsg).toContain("សូមគោរពជម្រាបសួរ Visal");
    expect(kmMsg).toContain("/w/dara-sophea?token=tok-10");
  });

  it("renders guest activity timeline and copies follow-up message on demand", () => {
    const onCopyReminder = vi.fn();
    render(
      <GuestActivityModal
        guest={{
          id: 1,
          name: "Sokha",
          phone: "012345678",
          count: 2,
          seat: "VIP-1",
          sendStatus: "SENT",
          inviteToken: "abc-123",
          createdAt: "2026-10-01T10:00:00Z",
          lastSentAt: "2026-10-02T10:00:00Z",
        }}
        currentDraft={{ slug: "wedding-demo", title: "Demo Wedding" }}
        lang="en"
        onCopyReminder={onCopyReminder}
        onClose={() => {}}
      />
    );

    expect(screen.getByRole("heading", { name: "Sokha" })).toBeInTheDocument();
    expect(screen.getByText("Invitation status: SENT")).toBeInTheDocument();
    expect(screen.getByText("Assigned to table VIP-1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Copy polite reminder/i }));
    expect(onCopyReminder).toHaveBeenCalledTimes(1);
  });
});
