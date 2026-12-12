import { useEffect, useRef, useState } from "react";
import { copyText } from "@/features/guests/model/guestMappers";
import { renderTicket, ticketBlob } from "./ticketRenderer";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { isInAppBrowser } from "@/shared/telegram/telegramWebApp";
import { Download, Share2, Copy, Printer } from "lucide-react";

export default function TicketActions({ ticket, ready, languageMode }) {
  const uiLanguage = useLanguageStore(state => state.lang);
  const en = languageMode ? String(languageMode).toLowerCase() === "en" : uiLanguage === "en";
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [fallbackImageUrl, setFallbackImageUrl] = useState("");
  const [preparedShare, setPreparedShare] = useState(null);
  const inAppBrowser = isInAppBrowser();

  useEffect(() => {
    return () => {
      if (fallbackImageUrl) URL.revokeObjectURL(fallbackImageUrl);
    };
  }, [fallbackImageUrl]);

  async function perform(action) {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setFailed(false); setMessage("");
    try { await action(); }
    catch (error) {
      if (error.name !== "AbortError") {
        setFailed(true);
        setMessage(error.message || (en ? "The action failed. Please retry." : "សកម្មភាពមិនបានសម្រេចទេ។ សូមព្យាយាមម្ដងទៀត។"));
      }
    } finally { inFlight.current = false; setBusy(false); }
  }
  async function file(scale = 2) {
    const canvas = document.createElement("canvas");
    await renderTicket(canvas, { ...ticket, languageMode: ticket.languageMode || languageMode || uiLanguage }, scale);
    const name = String(ticket.title || 'event').normalize('NFKC').replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 60);
    return new File([await ticketBlob(canvas)], `koupreng-ticket-${name}-${scale}x.png`, { type: "image/png" });
  }
  async function download(scale) {
    const png = await file(scale);
    const url = URL.createObjectURL(png);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = png.name;
    anchor.click();
    if (inAppBrowser) {
      if (fallbackImageUrl) URL.revokeObjectURL(fallbackImageUrl);
      setFallbackImageUrl(url);
      setMessage(en
        ? "In-app browser detected: if auto-download is blocked, long-press the ticket image below to save."
        : "ប្រើប្រាស់ក្នុងកម្មវិធីផ្ញើសារ៖ បើទាញយកស្វ័យប្រវត្តិមិនបាន សូមចុចឱ្យជាប់លើរូបភាពកាតខាងក្រោមដើម្បីរក្សាទុក។");
      return;
    }
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(en ? `PNG ready · ${600 * scale} × ${900 * scale}px` : `រួចរាល់ · ${600 * scale} × ${900 * scale}px`);
  }
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ url: ticket.invitationUrl, title: en ? "Invitation" : "សំបុត្រអញ្ជើញ" }); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    if (!await copyText(ticket.invitationUrl)) {
      throw new Error(en ? "Copy is unavailable. Please download the ticket to share it." : "មិនអាចចម្លងបានទេ។ សូមទាញយករូបភាពកាតដើម្បីចែករំលែក។");
    }
    setMessage(en ? "Invitation link copied. You can also download the PNG to send it." : "បានចម្លងតំណសំបុត្រអញ្ជើញ។ លោកអ្នកក៏អាចទាញយកជា PNG បានដែរ។");
  }
  async function shareImage() {
    if (preparedShare?.ticket === ticket) {
      await navigator.share({ files: [preparedShare.png], title: en ? "Invitation ticket" : "កាតអញ្ជើញ" });
      return;
    }
    const png = await file();
    if (!navigator.canShare?.({ files: [png] })) {
      setMessage(en ? "Download the PNG to share it." : "ទាញយក PNG ដើម្បីចែករំលែក។");
      return;
    }
    setPreparedShare({ ticket, png });
    setMessage(en ? "Ticket image ready to share." : "រូបភាពកាតអាចចែករំលែកបាន។");
  }
  return <div className="ticket-actions">
    <div>
      <button type="button" disabled={!ready || busy} onClick={() => perform(() => download(2))}><Download size={18} aria-hidden="true" />{en ? "Download PNG · 2×" : "ទាញយក PNG · 2×"}</button>
      <button type="button" disabled={!ready || busy} onClick={() => perform(() => download(3))}>PNG · 3×</button>
      <button type="button" disabled={!ready || busy} onClick={() => window.print?.()}><Printer size={18} aria-hidden="true" />{en ? "Print / PDF" : "បោះពុម្ព / PDF"}</button>
      <button type="button" disabled={!ready || busy} onClick={() => perform(share)}><Share2 size={18} aria-hidden="true" />{en ? "Share" : "ចែករំលែក"}</button>
      {typeof navigator.share === "function" && typeof navigator.canShare === "function" && (
        <button type="button" disabled={!ready || busy} onClick={() => perform(shareImage)}>
          {preparedShare?.ticket === ticket
            ? (en ? "Share PNG" : "ចែករំលែក PNG")
            : (en ? "Prepare PNG to share" : "រៀបចំ PNG សម្រាប់ចែករំលែក")}
        </button>
      )}
      <button type="button" disabled={busy} onClick={() => perform(async () => { if (!await copyText(ticket.invitationUrl)) throw new Error(en ? "Copy is unavailable. Please download the ticket to share it." : "មិនអាចចម្លងបានទេ។ សូមទាញយកកាតដើម្បីចែករំលែក។"); setMessage(en ? "Invitation link copied" : "បានចម្លងតំណសំបុត្រអញ្ជើញ"); })}><Copy size={18} aria-hidden="true" />{en ? "Copy invitation link" : "ចម្លងតំណសំបុត្រអញ្ជើញ"}</button>
      {ticket.kind !== "GUEST" && (
        <a href={`https://t.me/share/url?url=${encodeURIComponent(ticket.invitationUrl)}`} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Telegram</a>
      )}
    </div>
    {fallbackImageUrl && (
      <div className="ticket-fallback-card">
        <img src={fallbackImageUrl} alt={en ? "Saved invitation ticket preview" : "រូបភាពកាតអញ្ជើញសម្រាប់រក្សាទុក"} />
        <button type="button" onClick={() => { URL.revokeObjectURL(fallbackImageUrl); setFallbackImageUrl(""); }}>
          {en ? "Hide image preview" : "បិទរូបភាព"}
        </button>
      </div>
    )}
    <p>{ticket.kind === "GUEST" ? (en ? "Share this personal ticket only with its guest." : "កាត និងតំណនេះសម្រាប់ភ្ញៀវនេះតែប៉ុណ្ណោះ។") : (en ? "This QR opens the general invitation. Use a personal ticket for guest check-in." : "QR នេះបើកសំបុត្រអញ្ជើញទូទៅ។ ប្រើកាតផ្ទាល់ខ្លួនសម្រាប់ការកត់ត្រាវត្តមានភ្ញៀវ។")}</p>
    <p role={failed ? 'alert' : 'status'} aria-live={failed ? 'assertive' : 'polite'}>{busy ? (en ? "Preparing…" : "កំពុងរៀបចំ…") : message}</p>
  </div>;
}
