import { useEffect, useMemo, useRef, useState } from 'react';
import { QrCode, RotateCcw, X } from 'lucide-react';
import { PageSkeleton } from '@/shared/ui/LoadingState';
import { useLanguageStore } from '@/stores/useLanguageStore';
import Modal from '@/shared/ui/Modal';
import { ticketService } from './ticketApi';
import { localizeTicket } from './ticketLocalization';
import TicketPreview from './TicketPreview';
import TicketActions from './TicketActions';
import './tickets.css';

export default function TicketModal({
  eventId,
  guestId,
  guestName: initialGuestName,
  slug,
  publicParams,
  onClose,
  displayContent,
}) {
  const uiLanguage = useLanguageStore((state) => state.lang);
  const en = displayContent?.languageMode ? String(displayContent.languageMode).toLowerCase() === 'en' : uiLanguage === 'en';
  const [state, setState] = useState({ loading: true });
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const requestSeqRef = useRef(0);
  const token = publicParams?.token;
  const accessToken = publicParams?.accessToken;

  useEffect(() => {
    let active = true;
    const seq = ++requestSeqRef.current;
    setReady(false);
    setState({ loading: true });
    const request = slug
      ? ticketService.publicTicket(slug, { token, accessToken })
      : ticketService.ticket(eventId, guestId);

    request
      .then((ticket) => {
        if (active && seq === requestSeqRef.current) {
          setState({ ticket });
        }
      })
      .catch((error) => {
        if (active && seq === requestSeqRef.current) {
          setState({
            error:
              error.message ||
              (en ? 'Ticket unavailable for this invitation or package.' : 'មិនអាចបើកសំបុត្រឌីជីថលសម្រាប់កម្មវិធី ឬកញ្ចប់នេះបានទេ។'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [eventId, guestId, slug, token, accessToken, retry, en]);

  const ticket = useMemo(() => localizeTicket(state.ticket, displayContent), [state.ticket, displayContent]);
  const effectiveLangMode = ticket?.languageMode || displayContent?.languageMode || uiLanguage;
  const headingIsEn = String(effectiveLangMode).toLowerCase() === 'en';
  const displayGuestName = ticket?.guestName || initialGuestName || ticket?.title || '';

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="md"
      showHeader={false}
      className="ticket-royal-dialog"
      backdropClassName="ticket-royal-backdrop"
      ariaLabel={headingIsEn ? 'Digital Invitation Ticket' : 'សំបុត្រឌីជីថល'}
    >
      <div className="ticket-royal-shell" data-ticket-state={state.loading ? 'loading' : state.error ? 'error' : 'ready'}>
        <button
          type="button"
          className="ticket-royal-close"
          onClick={onClose}
          aria-label={headingIsEn ? 'Close digital ticket' : 'បិទសំបុត្រឌីជីថល'}
          title={headingIsEn ? 'Close' : 'បិទ'}
        >
          <X size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <header className="ticket-royal-header">
          <div className="ticket-royal-crest" aria-hidden="true">
            <span className="ticket-royal-line" />
            <QrCode size={16} strokeWidth={1.75} className="ticket-royal-crest-icon" />
            <span className="ticket-royal-line" />
          </div>

          <h2 className="ticket-royal-heading">
            {headingIsEn ? 'Digital Invitation Ticket' : 'សំបុត្រឌីជីថល'}
          </h2>

          {displayGuestName && (
            <p className="ticket-royal-guest-sub" data-testid="ticket-modal-guest-name">
              {displayGuestName}
            </p>
          )}
        </header>

        <div className="ticket-royal-body">
          {state.loading && (
            <div className="ticket-royal-skeleton">
              <PageSkeleton
                layout="ticket"
                label={headingIsEn ? 'Crafting personalized ticket…' : 'កំពុងរៀបចំសំបុត្រឌីជីថល…'}
              />
            </div>
          )}

          {state.error && (
            <div className="ticket-royal-error" role="alert">
              <p>{state.error}</p>
              <button
                type="button"
                className="ticket-btn ticket-btn--outline"
                onClick={() => setRetry((n) => n + 1)}
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>{headingIsEn ? 'Retry' : 'ព្យាយាមម្ដងទៀត'}</span>
              </button>
            </div>
          )}

          {ticket && (
            <div className="ticket-royal-content">
              <TicketPreview ticket={ticket} onReady={setReady} />
              <TicketActions languageMode={effectiveLangMode} ticket={ticket} ready={ready} />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
