import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLanguageStore } from '@/stores/useLanguageStore';
import TicketModal from './TicketModal';
import { ticketService } from './ticketApi';
import { normalizeTicketDesign, resolveTicketPalette } from './ticketCatalog';
import {
  buildTicketFilename,
  formatEnglishDateTimeLine,
  formatKhmerDateLabel,
  formatKhmerTimeLabel,
} from './ticketFormat';
import GuestDetailsDrawer from '@/features/guests/components/GuestDetailsDrawer';

vi.mock('./ticketApi', () => ({
  ticketService: {
    ticket: vi.fn(),
    publicTicket: vi.fn(),
  },
}));

vi.mock('./ticketRenderer', () => ({
  renderTicket: vi.fn().mockResolvedValue(undefined),
  ticketBlob: vi.fn().mockResolvedValue(new Blob(['png'], { type: 'image/png' })),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  useLanguageStore.setState({ lang: 'km' });
});

describe('Koupreng V7.1 Digital Ticket & Guest Details Regression', () => {
  it('formats Khmer & English dates, Khmer clock, and sanitized download filenames without hardcoding', () => {
    expect(formatKhmerDateLabel('2026-12-05')).toBe('ថ្ងៃសៅរ៍ ទី៥ ខែធ្នូ ឆ្នាំ២០២៦');
    expect(formatKhmerTimeLabel('17:00:00')).toBe('វេលាម៉ោង ៥:០០ ល្ងាច');
    expect(formatKhmerTimeLabel('08:30')).toBe('វេលាម៉ោង ៨:៣០ ព្រឹក');
    expect(formatEnglishDateTimeLine('2026-12-05', '17:00:00')).toBe('Saturday, December 5, 2026 • 05:00 PM');
    expect(buildTicketFilename({ title: 'Sokha & Pisey', guestName: 'Chan Family' })).toBe(
      'Koupreng-Sokha-Pisey-Chan-Family.png'
    );
    expect(buildTicketFilename({ guestName: 'រ៉ាណា' }, 'qr')).toBe('Koupreng-QR-រ៉ាណា.png');
  });

  it('guards against paper-colored default primaryColor and normalizes legacy design aliases', () => {
    const normalized = normalizeTicketDesign({
      layout: 'GOLD',
      primaryColor: '#fffaf0',
      cornerOrnament: 'KBACH',
      backgroundPattern: 'SILK',
      qrPosition: 'BOTTOM_CENTER',
    });
    expect(normalized.cornerOrnament).toBe('KBACH_CLASSIC');
    expect(normalized.backgroundPattern).toBe('SILK_STRIPE');
    expect(normalized.qrPosition).toBe('BOTTOM');

    const palette = resolveTicketPalette(normalized);
    expect(palette.primary).toBe('#292622');
    expect(palette.paper).toBe('#ffffff');
  });

  it('ignores stale TicketModal async responses during rapid guest switching and supports retry on failure', async () => {
    let resolveFirst;
    let resolveSecond;
    ticketService.ticket
      .mockImplementationOnce(() => new Promise((res) => { resolveFirst = res; }))
      .mockImplementationOnce(() => new Promise((res) => { resolveSecond = res; }))
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        kind: 'GUEST',
        title: 'Wedding',
        guestName: 'Recovered Guest',
        invitationUrl: 'https://example.test/i/wed?token=rec',
        qrCodeDataUri: 'data:image/png;base64,abc',
      });

    const { rerender } = render(<TicketModal eventId={1} guestId={101} guestName="First Guest" onClose={vi.fn()} />);
    rerender(<TicketModal eventId={1} guestId={102} guestName="Second Guest" onClose={vi.fn()} />);

    // Resolving the stale first guest request must NOT leak "First Guest" into the modal
    await act(async () => {
      resolveFirst({
        kind: 'GUEST',
        title: 'Wedding',
        guestName: 'Stale Leak Guest',
        invitationUrl: 'https://example.test/i/wed?token=stale',
        qrCodeDataUri: 'data:image/png;base64,abc',
      });
    });
    expect(screen.queryByText('Stale Leak Guest')).not.toBeInTheDocument();

    // Resolving second guest displays Second Guest cleanly
    await act(async () => {
      resolveSecond({
        kind: 'GUEST',
        title: 'Wedding',
        guestName: 'Second Guest',
        invitationUrl: 'https://example.test/i/wed?token=second',
        qrCodeDataUri: 'data:image/png;base64,abc',
      });
    });
    expect(await screen.findByTestId('ticket-modal-guest-name')).toHaveTextContent('Second Guest');

    // Error state & retry recovery
    rerender(<TicketModal eventId={1} guestId={103} onClose={vi.fn()} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
    fireEvent.click(screen.getByRole('button', { name: /ព្យាយាមម្ដងទៀត|Retry/ }));
    expect(await screen.findByTestId('ticket-modal-guest-name')).toHaveTextContent('Recovered Guest');
  });

  it('renders GuestDetailsDrawer with real data, empty fallbacks, private note authorization, and quick ticket action', () => {
    const guest = {
      id: 9,
      name: 'សុខ រ៉ាណា',
      source: 'backend',
      count: 2,
      seat: '',
      phone: '',
      group: 'GROOM',
      category: 'Family',
      sendStatus: 'SENT',
      rsvpStatus: 'ATTENDING',
      note: 'VIP family table secret note',
      inviteToken: 'tok-9',
    };
    const onOpenTicket = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(
      <GuestDetailsDrawer
        guest={guest}
        currentDraft={{ slug: 'demo-wedding' }}
        lang="en"
        canViewPrivateNotes={false}
        onOpenTicket={onOpenTicket}
        onClose={onClose}
      />
    );

    expect(screen.getByText('សុខ រ៉ាណា')).toBeInTheDocument();
    expect(screen.getByText('No table assigned yet')).toBeInTheDocument();
    expect(screen.getByText('Not provided')).toBeInTheDocument();
    expect(screen.queryByText('VIP family table secret note')).not.toBeInTheDocument();

    rerender(
      <GuestDetailsDrawer
        guest={guest}
        currentDraft={{ slug: 'demo-wedding' }}
        lang="en"
        canViewPrivateNotes={true}
        onOpenTicket={onOpenTicket}
        onClose={onClose}
      />
    );
    expect(screen.getByText('VIP family table secret note')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'View Digital Ticket' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpenTicket).toHaveBeenCalledWith(guest);
  });
});
