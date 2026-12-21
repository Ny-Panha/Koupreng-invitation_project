import { useEffect, useRef, useState } from 'react';
import { Download, QrCode, Share2 } from 'lucide-react';
import { copyText } from '@/features/guests/model/guestMappers';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { isInAppBrowser } from '@/shared/telegram/telegramWebApp';
import { buildTicketFilename, createStandaloneQrPngFile } from './ticketFormat';
import { renderTicket, ticketBlob } from './ticketRenderer';

export default function TicketActions({ ticket, ready, languageMode }) {
  const uiLanguage = useLanguageStore((state) => state.lang);
  const en = languageMode ? String(languageMode).toLowerCase() === 'en' : uiLanguage === 'en';
  const [busy, setBusy] = useState(false);
  const [activeAction, setActiveAction] = useState('');
  const inFlight = useRef(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');
  const [fallbackImageUrl, setFallbackImageUrl] = useState('');
  const inAppBrowser = isInAppBrowser();

  useEffect(() => {
    return () => {
      if (fallbackImageUrl) URL.revokeObjectURL(fallbackImageUrl);
    };
  }, [fallbackImageUrl]);

  async function perform(actionName, action) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setActiveAction(actionName);
    setFailed(false);
    setMessage('');
    try {
      await action();
    } catch (error) {
      if (error.name !== 'AbortError') {
        setFailed(true);
        setMessage(
          error.message ||
            (en ? 'The action failed. Please retry.' : 'សកម្មភាពមិនបានសម្រេចទេ។ សូមព្យាយាមម្ដងទៀត។')
        );
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
      setActiveAction('');
    }
  }

  function triggerBlobDownload(fileObj) {
    const url = URL.createObjectURL(fileObj);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileObj.name;
    anchor.click();
    if (inAppBrowser) {
      if (fallbackImageUrl) URL.revokeObjectURL(fallbackImageUrl);
      setFallbackImageUrl(url);
      setMessage(
        en
          ? 'In-app browser detected: if auto-download is blocked, long-press the image below to save.'
          : 'ប្រើប្រាស់ក្នុងកម្មវិធីផ្ញើសារ៖ បើទាញយកស្វ័យប្រវត្តិមិនបាន សូមចុចឱ្យជាប់លើរូបភាពខាងក្រោមដើម្បីរក្សាទុក។'
      );
      return false;
    }
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }

  async function renderTicketFile(scale = 3) {
    const canvas = document.createElement('canvas');
    await renderTicket(canvas, { ...ticket, languageMode: ticket.languageMode || languageMode || uiLanguage }, scale);
    const filename = buildTicketFilename(ticket, 'ticket');
    return new File([await ticketBlob(canvas)], filename, { type: 'image/png' });
  }

  async function downloadTicket() {
    const png = await renderTicketFile(3);
    if (triggerBlobDownload(png)) {
      setMessage(en ? 'Ticket downloaded (1173 × 2016 PNG)' : 'បានទាញយកសំបុត្ររួចរាល់');
    }
  }

  async function downloadQrOnly() {
    const qrFile = await createStandaloneQrPngFile(ticket);
    if (triggerBlobDownload(qrFile)) {
      setMessage(en ? 'QR code downloaded' : 'បានទាញយក QR រួចរាល់');
    }
  }

  async function shareTicket() {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const png = await renderTicketFile(3);
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [png] })) {
          await navigator.share({
            files: [png],
            title: ticket.guestName ? `${ticket.title || 'Ticket'} · ${ticket.guestName}` : ticket.title || 'Ticket',
            text: ticket.invitationUrl || undefined,
          });
          setMessage(en ? 'Ticket shared successfully.' : 'បានចែករំលែកសំបុត្រដោយជោគជ័យ។');
          return;
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
      try {
        await navigator.share({
          url: ticket.invitationUrl,
          title: ticket.guestName || ticket.title || (en ? 'Digital Invitation Ticket' : 'សំបុត្រឌីជីថល'),
        });
        setMessage(en ? 'Invitation shared successfully.' : 'បានចែករំលែកសំបុត្រអញ្ជើញរួចរាល់។');
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    if (ticket.invitationUrl && (await copyText(ticket.invitationUrl))) {
      setMessage(en ? 'Invitation link copied' : 'បានចម្លងតំណសំបុត្រអញ្ជើញរួចរាល់');
      return;
    }

    await downloadTicket();
  }

  return (
    <div className="ticket-actions ticket-royal-actions">
      <div className="ticket-actions-primary-row">
        <button
          type="button"
          className="ticket-btn ticket-btn--gold"
          disabled={!ready || busy}
          onClick={() => perform('download-ticket', downloadTicket)}
        >
          <Download size={18} strokeWidth={1.85} aria-hidden="true" />
          <span>
            {activeAction === 'download-ticket'
              ? en
                ? 'Preparing…'
                : 'កំពុងទាញយក…'
              : en
                ? 'Download Ticket'
                : 'ទាញយកសំបុត្រ'}
          </span>
        </button>

        <button
          type="button"
          className="ticket-btn ticket-btn--outline"
          disabled={!ready || busy}
          onClick={() => perform('share-ticket', shareTicket)}
        >
          <Share2 size={17} strokeWidth={1.85} aria-hidden="true" />
          <span>
            {activeAction === 'share-ticket'
              ? en
                ? 'Sharing…'
                : 'កំពុងចែករំលែក…'
              : en
                ? 'Share'
                : 'ចែករំលែក'}
          </span>
        </button>
      </div>

      <button
        type="button"
        className="ticket-btn ticket-btn--outline ticket-btn--full"
        disabled={!ready || busy}
        onClick={() => perform('download-qr', downloadQrOnly)}
      >
        <QrCode size={17} strokeWidth={1.85} aria-hidden="true" />
        <span>
          {activeAction === 'download-qr'
            ? en
              ? 'Preparing QR…'
              : 'កំពុងរៀបចំ QR…'
            : en
              ? 'Download QR Only'
              : 'ទាញយកតែ QR'}
        </span>
      </button>

      {fallbackImageUrl && (
        <div className="ticket-fallback-card">
          <img
            src={fallbackImageUrl}
            alt={en ? 'Saved invitation ticket preview' : 'រូបភាពកាតអញ្ជើញសម្រាប់រក្សាទុក'}
          />
          <button
            type="button"
            className="ticket-btn ticket-btn--outline"
            onClick={() => {
              URL.revokeObjectURL(fallbackImageUrl);
              setFallbackImageUrl('');
            }}
          >
            {en ? 'Hide image preview' : 'បិទរូបភាព'}
          </button>
        </div>
      )}

      {(busy || message) && (
        <p
          className={`ticket-status-msg ${failed ? 'is-error' : ''}`}
          role={failed ? 'alert' : 'status'}
          aria-live={failed ? 'assertive' : 'polite'}
        >
          {busy ? (en ? 'Preparing…' : 'កំពុងរៀបចំ…') : message}
        </p>
      )}
    </div>
  );
}
