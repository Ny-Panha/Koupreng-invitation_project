import { useEffect, useRef, useState } from 'react';
import { PageSkeleton } from '@/shared/ui/LoadingState';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { renderTicket } from './ticketRenderer';
import './tickets.css';

export default function TicketPreview({ ticket, canvasRef, onReady }) {
  const uiCopy = useUiCopy();
  const language = useLanguageStore((state) => state.lang);
  const localRef = useRef(null);
  const ref = canvasRef || localRef;
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [rendering, setRendering] = useState(true);
  const [hasRendered, setHasRendered] = useState(false);

  useEffect(() => {
    let active = true;
    onReady?.(false);
    setRendering(true);
    const buffer = document.createElement('canvas');
    renderTicket(buffer, { ...ticket, languageMode: ticket.languageMode || language })
      .then(() => {
        if (!active || !ref.current) return;
        ref.current.width = buffer.width;
        ref.current.height = buffer.height;
        ref.current.getContext('2d').drawImage(buffer, 0, 0);
        setRendering(false);
        setHasRendered(true);
        setError('');
        onReady?.(true);
      })
      .catch((err) => {
        if (active) {
          setRendering(false);
          setHasRendered(false);
          setError(err.message || 'The ticket could not be rendered. Check images and fonts, then retry.');
          onReady?.(false);
        }
      });
    return () => {
      active = false;
    };
  }, [ticket, ref, onReady, retry, language]);

  return (
    <div className="ticket-preview" data-rendered={hasRendered || undefined}>
      {rendering && !hasRendered && <PageSkeleton layout="ticket" />}
      {rendering && hasRendered && (
        <p className="ticket-updating-pill" role="status">
          {uiCopy('កំពុងធ្វើបច្ចុប្បន្នភាពសំបុត្រ…', 'Updating ticket preview…')}
        </p>
      )}
      <canvas
        hidden={!hasRendered}
        ref={ref}
        role="img"
        aria-label={`${ticket.title || ''} — ${ticket.guestName || 'General invitation'}. ${ticket.eventDate || ''} ${ticket.venueName || ''}`}
      />
      {error && (
        <div className="ticket-error-banner" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            {uiCopy('មើលជាមុនម្ដងទៀត', 'Retry preview')}
          </button>
        </div>
      )}
      <p className="ticket-text-equivalent">
        {[
          ticket.guestName,
          [ticket.eventDate, ticket.eventTime?.slice(0, 5)].filter(Boolean).join(' '),
          ticket.venueName,
          ticket.tableName && `${uiCopy('តុ', 'Table')} ${ticket.tableName}`,
          ticket.seatNumber && `${uiCopy('កៅអី', 'Seat')} ${ticket.seatNumber}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
    </div>
  );
}
