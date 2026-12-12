import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText } from '@/features/guests/model/guestMappers';
import TicketActions from './TicketActions';
import PublicTicketAccess from './PublicTicketAccess';
import { createStandaloneQrPngFile } from './ticketFormat';

vi.mock('./ticketRenderer', () => ({
  renderTicket: vi.fn().mockResolvedValue(undefined),
  ticketBlob: vi.fn().mockResolvedValue(new Blob(['png'], { type: 'image/png' })),
}));

vi.mock('./ticketFormat', async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    createStandaloneQrPngFile: vi.fn().mockResolvedValue(new File(['qr'], 'Koupreng-QR-Guest.png', { type: 'image/png' })),
  };
});

vi.mock('@/features/guests/model/guestMappers', () => ({
  copyText: vi.fn().mockResolvedValue(true),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Phase 16 Ticket & In-App Browser Controls', () => {
  it('renders only the 3 reference actions and falls back to clipboard copy on Share when Web Share is unavailable', async () => {
    const guestTicket = { kind: 'GUEST', guestName: 'Sokha', invitationUrl: 'https://example.test/i/wed?token=secret-1' };
    render(<TicketActions ticket={guestTicket} ready={true} languageMode="EN" />);

    expect(screen.queryByRole('link', { name: 'Telegram' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Print / PDF' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy invitation link' })).toBeNull();

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Download Ticket' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download QR Only' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    await waitFor(() => {
      expect(copyText).toHaveBeenCalledWith('https://example.test/i/wed?token=secret-1');
      expect(screen.getByRole('status')).toHaveTextContent('Invitation link copied');
    });
  });

  it('treats native share cancellation (AbortError) gracefully without showing an error alert', async () => {
    const abortErr = Object.assign(new Error('Share canceled'), { name: 'AbortError' });
    const originalShare = navigator.share;
    const originalCanShare = navigator.canShare;
    Object.defineProperty(navigator, 'canShare', { value: vi.fn().mockReturnValue(true), configurable: true });
    Object.defineProperty(navigator, 'share', { value: vi.fn().mockRejectedValue(abortErr), configurable: true });

    try {
      const ticket = { kind: 'GUEST', guestName: 'Sokha', invitationUrl: 'https://example.test/i/wed?token=secret-1' };
      render(<TicketActions ticket={ticket} ready={true} languageMode="EN" />);
      fireEvent.click(screen.getByRole('button', { name: 'Share' }));

      await waitFor(() => {
        expect(navigator.share).toHaveBeenCalledTimes(1);
      });
      expect(screen.queryByRole('alert')).toBeNull();
    } finally {
      Object.defineProperty(navigator, 'share', { value: originalShare, configurable: true });
      Object.defineProperty(navigator, 'canShare', { value: originalCanShare, configurable: true });
    }
  });

  it('shows inline ticket image preview fallback when download is triggered inside an in-app browser', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 TelegramBot Android');
    if (!URL.createObjectURL) URL.createObjectURL = vi.fn();
    if (!URL.revokeObjectURL) URL.revokeObjectURL = vi.fn();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:ticket-preview');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    render(<TicketActions ticket={{ kind: 'GUEST', invitationUrl: 'https://example.test/i/wed?token=secret' }} ready={true} languageMode="KH" />);
    fireEvent.click(screen.getByRole('button', { name: 'ទាញយកសំបុត្រ' }));

    await waitFor(() => {
      expect(screen.getByAltText('រូបភាពកាតអញ្ជើញសម្រាប់រក្សាទុក')).toHaveAttribute('src', 'blob:ticket-preview');
    });
  });

  it('exports standalone QR PNG when Download QR Only is clicked', async () => {
    if (!URL.createObjectURL) URL.createObjectURL = vi.fn();
    if (!URL.revokeObjectURL) URL.revokeObjectURL = vi.fn();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:qr-only');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const ticket = { kind: 'GUEST', guestName: 'Sokha', qrCodeDataUri: 'data:image/png;base64,abc', invitationUrl: 'https://example.test/i/wed?token=secret' };
    render(<TicketActions ticket={ticket} ready={true} languageMode="EN" />);
    fireEvent.click(screen.getByRole('button', { name: 'Download QR Only' }));

    await waitFor(() => expect(createStandaloneQrPngFile).toHaveBeenCalledWith(ticket));
  });

  it('hides PublicTicketAccess while a guest types in an RSVP field', async () => {
    render(
      <div>
        <input aria-label="Guest name" />
        <PublicTicketAccess slug="wed" languageMode="EN" />
      </div>
    );
    const btn = screen.getByRole('button', { name: 'Invitation ticket' });
    expect(btn).not.toHaveAttribute('data-keyboard-hidden');

    fireEvent.focusIn(screen.getByLabelText('Guest name'));
    expect(btn).toHaveAttribute('data-keyboard-hidden', 'true');
    expect(btn).toHaveAttribute('tabindex', '-1');
  });
});
