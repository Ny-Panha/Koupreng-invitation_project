import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Printer, QrCode, Share2 } from 'lucide-react';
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
  const [copiedLink, setCopiedLink] = useState(false);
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

  async function renderTicketFile(scale = 2) {
    const canvas = document.createElement('canvas');
    await renderTicket(canvas, { ...ticket, languageMode: ticket.languageMode || languageMode || uiLanguage }, scale);
    const filename = buildTicketFilename(ticket, 'ticket');
    return new File([await ticketBlob(canvas)], filename, { type: 'image/png' });
  }

  async function downloadTicket(scale = 2) {
    const png = await renderTicketFile(scale);
    if (triggerBlobDownload(png)) {
      setMessage(
        en
          ? `Ticket downloaded (${600 * scale} × ${900 * scale}px PNG)`
          : `បានទាញយកសំបុត្ររួចរាល់ (${600 * scale} × ${900 * scale}px)`
      );
    }
  }

  async function downloadQrOnly() {
    const qrFile = await createStandaloneQrPngFile(ticket);
    if (triggerBlobDownload(qrFile)) {
      setMessage(en ? 'QR code downloaded (PNG)' : 'បានទាញយករូបភាព QR រួចរាល់ (PNG)');
    }
  }

  async function shareTicket() {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const png = await renderTicketFile(2);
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
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
      setMessage(
        en
          ? 'Personalized link copied. You can also download the PNG ticket above.'
          : 'បានចម្លងតំណសំបុត្រអញ្ជើញ។ លោកអ្នកក៏អាចទាញយកសំបុត្រ PNG ផងដែរ។'
      );
      return;
    }

    await downloadTicket(2);
  }

  async function handleCopyLink() {
    if (!(await copyText(ticket.invitationUrl))) {
      throw new Error(
        en
          ? 'Copy is unavailable. Please download the ticket to share it.'
          : 'មិនអាចចម្លងបានទេ។ សូមទាញយកសំបុត្រដើម្បីចែករំលែក។'
      );
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2400);
    setMessage(en ? 'Invitation link copied' : 'បានចម្លងតំណសំបុត្រអញ្ជើញ');
  }

  return (
    <div className="ticket-actions ticket-royal-actions">
      <div className="ticket-actions-primary-row">
        <button
          type="button"
          className="ticket-btn ticket-btn--gold"
          disabled={!ready || busy}
          onClick={() => perform('download-ticket', () => downloadTicket(2))}
        >
          <Download size={18} aria-hidden="true" />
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
          <Share2 size={18} aria-hidden="true" />
          <span>
            {activeAction === 'share-ticket'
              ? en
                ? 'Sharing…'
                : 'កំពុងចែករំលែក…'
              : en
                ? 'Share Ticket'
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
        <QrCode size={18} aria-hidden="true" />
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

      <div className="ticket-actions-utility-row">
        <button
          type="button"
          className="ticket-btn-subtle"
          disabled={!ready || busy}
          onClick={() => window.print?.()}
        >
          <Printer size={15} aria-hidden="true" />
          <span>{en ? 'Print / PDF' : 'បោះពុម្ព / PDF'}</span>
        </button>

        <button
          type="button"
          className="ticket-btn-subtle"
          disabled={busy || !ticket.invitationUrl}
          onClick={() => perform('copy-link', handleCopyLink)}
        >
          {copiedLink ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          <span>{en ? 'Copy invitation link' : 'ចម្លងតំណសំបុត្រអញ្ជើញ'}</span>
        </button>

        <button
          type="button"
          className="ticket-btn-subtle"
          disabled={!ready || busy}
          onClick={() => perform('download-3x', () => downloadTicket(3))}
        >
          <span>{en ? 'Ultra HD · 3×' : 'ច្បាស់ខ្លាំង · 3×'}</span>
        </button>

        {ticket.kind !== 'GUEST' && ticket.invitationUrl && (
          <a
            className="ticket-btn-subtle"
            href={`https://t.me/share/url?url=${encodeURIComponent(ticket.invitationUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            Telegram
          </a>
        )}
      </div>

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

      <p className="ticket-security-note">
        {ticket.kind === 'GUEST'
          ? en
            ? 'Share this personal ticket only with its invited guest.'
            : 'សំបុត្រ និងកូដ QR នេះសម្រាប់ផ្ញើជូនភ្ញៀវម្ចាស់ឈ្មោះនេះតែប៉ុណ្ណោះ។'
          : en
            ? 'This QR opens the general event invitation. Use a personal ticket for guest check-in.'
            : 'QR នេះបើកធៀបអញ្ជើញទូទៅ។ សូមប្រើសំបុត្រភ្ញៀវផ្ទាល់ខ្លួនសម្រាប់ស្កេនចូលពិធី។'}
      </p>

      <p
        className={`ticket-status-msg ${failed ? 'is-error' : ''}`}
        role={failed ? 'alert' : 'status'}
        aria-live={failed ? 'assertive' : 'polite'}
      >
        {busy ? (en ? 'Preparing…' : 'កំពុងរៀបចំ…') : message}
      </p>
    </div>
  );
}
