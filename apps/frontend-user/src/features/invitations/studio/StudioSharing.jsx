import { Check, Copy, Download, ExternalLink, Lock, Send, Share2, MessageCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import Modal from '@/shared/ui/Modal';

export default function StudioSharing({ open, onClose, english, onPublish, onUnpublish, unpublishing, visibility, publishedUrl, saving, canPublish = true }) {
  const text = (en, km) => english ? en : km;
  const [copyState, setCopyState] = useState('');
  const qrContainerRef = useRef(null);
  async function copyLink() {
    try { await navigator.clipboard.writeText(publishedUrl); setCopyState(text('Link copied','បានចម្លងតំណ')); }
    catch { setCopyState(text('Could not copy. Select and copy the link below.','មិនអាចចម្លងបាន។ សូមជ្រើសរើស និងចម្លងតំណខាងក្រោម។')); }
  }
  async function shareNative() {
    if (!publishedUrl) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: text('Wedding Invitation', 'សំបុត្រអញ្ជើញ'), url: publishedUrl });
        setCopyState(text('Share sheet opened', 'បានបើកការចែករំលែក'));
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await copyLink();
  }
  function downloadQrSvg() {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'koupreng-invitation-qr.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <Modal isOpen={open} onClose={onClose} size="md" className="invitation-studio studio-share-dialog"
    title={text('Share invitation', 'ចែករំលែកសំបុត្រអញ្ជើញ')}>
      <div className="studio-published-result studio-share-atelier">
        <div className="studio-published-status-row">
          <span className="studio-published-badge"><Check aria-hidden="true" size={16} /><strong>{text('Published','បានផ្សព្វផ្សាយ')}</strong></span>
          <span className="studio-visibility-tag"><Lock aria-hidden="true" size={14} />{visibility === 'PASSWORD_PROTECTED' ? text('Password protected', 'ការពារដោយពាក្យសម្ងាត់') : visibility === 'PRIVATE' ? text('Private links only', 'ឯកជន') : text('Public link', 'សាធារណៈ')}</span>
        </div>
        {publishedUrl && visibility !== "PRIVATE" && <div className="studio-share-grid">
          <div className="studio-qr-card" ref={qrContainerRef}>
            <QRCode value={publishedUrl} size={132} level="M" bgColor="#ffffff" fgColor="#141414" />
            <button type="button" className="studio-qr-download-btn" onClick={downloadQrSvg}><Download size={15} aria-hidden="true" />{text('Download QR', 'ទាញយក QR')}</button>
          </div>
          <div className="studio-share-details">
            <p className="studio-share-url">{publishedUrl}</p>
            <div className="studio-share-actions">
              <a href={publishedUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} aria-hidden="true" />{text('View invitation','មើលសំបុត្រអញ្ជើញ')}</a>
              <button type="button" onClick={copyLink}><Copy size={15} aria-hidden="true" />{text('Copy invitation link','ចម្លងតំណសំបុត្រអញ្ជើញ')}</button>
              <button type="button" onClick={shareNative}><Share2 size={15} aria-hidden="true" />{text('Share', 'ចែករំលែក')}</button>
              <a href={`https://t.me/share/url?url=${encodeURIComponent(publishedUrl)}`} target="_blank" rel="noreferrer"><Send size={15} aria-hidden="true" />Telegram</a>
              <a href={`https://wa.me/?text=${encodeURIComponent(publishedUrl)}`} target="_blank" rel="noreferrer"><MessageCircle size={15} aria-hidden="true" />WhatsApp</a>
            </div>
            {copyState && <p role="status" className="studio-copy-status">{copyState}</p>}
          </div>
        </div>}
        {visibility === 'PRIVATE' && <p>{text('Share personalized links from the guest list.', 'ចែករំលែកតំណផ្ទាល់ខ្លួនពីបញ្ជីភ្ញៀវ។')}</p>}
        {canPublish && (onPublish || onUnpublish) && (
          <div className="studio-unpublish-row">
            {onPublish && (
              <button type="button" className="studio-access-edit-btn" disabled={saving || unpublishing} onClick={onPublish}>
                <Lock aria-hidden="true" size={14} />
                {text('Visibility & password', 'ភាពមើលឃើញ និងពាក្យសម្ងាត់')}
              </button>
            )}
            {onUnpublish && (
              <button type="button" className="studio-unpublish-btn" disabled={saving || unpublishing} onClick={onUnpublish}>
                {unpublishing ? text('Unpublishing…', 'កំពុងផ្អាកផ្សព្វផ្សាយ…') : text('Unpublish invitation', 'ផ្អាកការផ្សព្វផ្សាយ')}
              </button>
            )}
          </div>
        )}
      </div>
  </Modal>;
}
