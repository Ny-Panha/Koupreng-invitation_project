import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GuestTable from "./GuestTable";
import { useLanguageStore } from "@/stores/useLanguageStore";

afterEach(cleanup);

const groups = [
  { id: "groom", name: "Groom Side" },
  { id: "bride", name: "Bride Side" },
];
const categories = [
  { id: "friend", name: "Friend" },
  { id: "family", name: "Family" },
];

describe("GuestTable", () => {
  it("marks the guest as sent when Telegram sharing is clicked", () => {
    useLanguageStore.setState({ lang: 'en' });
    const onMarkAsSent = vi.fn();
    render(<GuestTable guests={[{id:501,name:'Sample guest',source:'backend',inviteToken:'fixture-link-only',sendStatus:'PENDING'}]} currentDraft={{slug:'sample-event'}} onMarkAsSent={onMarkAsSent} />);
    const trigger = screen.getByLabelText('More actions: Sample guest');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const share=screen.getByRole('menuitem',{name:'Share invitation for Sample guest via Telegram'});
    expect(share).toHaveAttribute('target','_blank');
    expect(share.closest('[role="menu"]')).toBeInTheDocument();
    fireEvent.click(share);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(onMarkAsSent).toHaveBeenCalledTimes(1);
    expect(onMarkAsSent).toHaveBeenCalledWith(expect.objectContaining({ id: 501 }));
    useLanguageStore.setState({lang:'km'});
  });

  it.each([true, false])("updates send status only when copying a message succeeds (%s)", async copied => {
    useLanguageStore.setState({ lang: "en" });
    const guest = { id: 501, name: "Sample guest", inviteToken: "fixture-link-only", sendStatus: "PENDING" };
    const onCopyLink = vi.fn().mockResolvedValue(copied);
    const onMarkAsSent = vi.fn();
    render(<GuestTable guests={[guest]} currentDraft={{ slug: "sample-event" }} onCopyLink={onCopyLink} onMarkAsSent={onMarkAsSent} />);
    fireEvent.click(screen.getByLabelText("More actions: Sample guest"));
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy invitation message" }));
    await waitFor(() => expect(onCopyLink).toHaveBeenCalledWith(expect.stringContaining("fixture-link-only"), guest));
    expect(onMarkAsSent).toHaveBeenCalledTimes(copied ? 1 : 0);
    useLanguageStore.setState({ lang: "km" });
  });
  it("opens personalized Digital Ticket directly from row Invitation button and from More Actions", () => {
    useLanguageStore.setState({ lang: "km" });
    const guest = { id: 501, name: "Sokha", source: "backend", rsvpStatus: "ATTENDING", count: 2 };
    const onShowTicket = vi.fn();
    const onInspectGuest = vi.fn();
    render(<GuestTable guests={[guest]} onShowTicket={onShowTicket} onInspectGuest={onInspectGuest} />);
    expect(screen.getByText("RSVP: ចូលរួម")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /បើកសំបុត្រអញ្ជើញឌីជីថលសម្រាប់ Sokha/ }));
    expect(onShowTicket).toHaveBeenCalledWith(guest);
    fireEvent.click(screen.getByLabelText("សកម្មភាពផ្សេងទៀត: Sokha"));
    fireEvent.click(screen.getByRole("menuitem", { name: "ព័ត៌មានលម្អិត" }));
    expect(onInspectGuest).toHaveBeenCalledWith(guest);
    fireEvent.click(screen.getByLabelText("សកម្មភាពផ្សេងទៀត: Sokha"));
    fireEvent.click(screen.getByRole("menuitem", { name: "សំបុត្រឌីជីថល" }));
    expect(onShowTicket).toHaveBeenCalledTimes(2);
  });
  it("renders empty state with call to action when no guests are present", () => {
    const onOpenAddGuest = vi.fn();
    render(
      <GuestTable
        groups={groups}
        categories={categories}
        guests={[]}
        emptyMessage="មិនទាន់មានឈ្មោះភ្ញៀវទេ។"
        onOpenAddGuest={onOpenAddGuest}
      />
    );

    expect(screen.getByText("មិនទាន់មានឈ្មោះភ្ញៀវទេ។")).toBeInTheDocument();
    const addBtn = screen.getByRole("button", { name: "បន្ថែមភ្ញៀវ" });
    expect(addBtn).toBeInTheDocument();
    fireEvent.click(addBtn);
    expect(onOpenAddGuest).toHaveBeenCalledTimes(1);
  });

  it("uses the host add-dialog action without showing the competing inline editor", () => {
    const onOpenAddGuest = vi.fn();
    render(<GuestTable guests={[]} groups={groups} categories={categories} onOpenAddGuest={onOpenAddGuest} />);
    expect(screen.queryByRole("textbox", { name: "ឈ្មោះ" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /បន្ថែមភ្ញៀវ/ }));
    expect(onOpenAddGuest).toHaveBeenCalledTimes(1);
  });

  it('delegates editing to the guest dialog without changing record identity', () => {
    const onEdit = vi.fn();
    const guest = { id:14, name:'Old Name', count:1, group:'Groom Side', category:'Friend' };
    render(<GuestTable guests={[guest]} onEdit={onEdit} />);
    fireEvent.click(screen.getByRole('button', { name:'កែប្រែ' }));
    expect(onEdit).toHaveBeenCalledWith(guest);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
  it('does not expose an edit action without a managing callback', () => {
    render(<GuestTable guests={[{id:10,name:'Read only guest'}]} />);
    expect(screen.queryByRole('button',{name:'កែប្រែ'})).not.toBeInTheDocument();
  });

  it('keeps only one guest row menu open at a time, separates delete, flips near bottom edge, and closes on Escape', () => {
    useLanguageStore.setState({ lang: 'en' });
    const guests = [
      { id: 101, name: 'Row One', source: 'backend', inviteToken: 'tok_1' },
      { id: 102, name: 'Row Two', source: 'backend', inviteToken: 'tok_2' },
    ];
    const onDelete = vi.fn();
    render(<GuestTable guests={guests} currentDraft={{ slug: 'sample-event' }} onDelete={onDelete} />);

    const trigger1 = screen.getByLabelText('More actions: Row One');
    const trigger2 = screen.getByLabelText('More actions: Row Two');

    vi.spyOn(trigger2, 'getBoundingClientRect').mockReturnValue({
      top: window.innerHeight - 28,
      bottom: window.innerHeight - 4,
      left: 700,
      right: 736,
      width: 36,
      height: 24,
      x: 700,
      y: window.innerHeight - 28,
      toJSON: () => ({}),
    });

    fireEvent.click(trigger1);
    expect(trigger1).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(screen.getByRole('separator')).toBeInTheDocument();

    fireEvent.click(trigger2);
    expect(trigger1).toHaveAttribute('aria-expanded', 'false');
    expect(trigger2).toHaveAttribute('aria-expanded', 'true');
    const menus = screen.getAllByRole('menu');
    expect(menus).toHaveLength(1);
    expect(menus[0].style.transformOrigin).toBe('bottom right');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger2).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    useLanguageStore.setState({ lang: 'km' });
  });
});
