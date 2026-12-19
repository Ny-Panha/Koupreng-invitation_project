import { QrCode, ExternalLink, AlertCircle } from "lucide-react";
import { useLanguageStore } from "@/stores/useLanguageStore";

export function QrPreview({
  qrData,
  onRetry,
  context,
  statusBadge,
  guestMeta,
  destinationSummary,
  children,
}) {
  const en = useLanguageStore((state) => state.lang) === "en";
  if (!qrData) {
    return (
      <div className="qr-empty">
        <QrCode size={36} className="qr-empty-icon" aria-hidden="true" />
        <p>{en ? "No QR code is available yet." : "មិនទាន់មានកូដ QR នៅឡើយទេ។"}</p>
      </div>
    );
  }

  const qrImageUrl = qrData.qrCodeDataUri || qrData.qrImageUrl || qrData.qrUrl || qrData.imageUrl;
  const safePathLabel = (() => {
    if (!qrData.invitationUrl) return "";
    try {
      const url = new URL(qrData.invitationUrl);
      return `${url.host}${url.pathname}`;
    } catch {
      return "";
    }
  })();

  return (
    <div className="qr-card">
      <div className="qr-matrix-column">
        <div className="qr-frame">
          {qrImageUrl ? (
            <img src={qrImageUrl} alt="QR Code" className="qr-image" />
          ) : (
            <div className="qr-placeholder">
              <QrCode size={56} className="qr-icon-placeholder" aria-hidden="true" />
              <p>
                {en
                  ? "The QR image is unavailable. Reload it before printing or sharing."
                  : "មិនមានរូបភាព QR ទេ។ សូមផ្ទុកឡើងវិញ មុនបោះពុម្ព ឬចែករំលែក។"}
              </p>
              {onRetry && (
                <button type="button" className="workspace-button" onClick={onRetry}>
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{en ? "Reload QR" : "ផ្ទុក QR ឡើងវិញ"}</span>
                </button>
              )}
            </div>
          )}
        </div>
        {qrData.title && (
          <p className="qr-print-caption" aria-hidden="true">
            {qrData.title}
          </p>
        )}
      </div>

      <div className="qr-details">
        <div className="qr-details-head">
          {context}
          {statusBadge}
        </div>

        {qrData.title && <h2 className="qr-title">{qrData.title}</h2>}

        {qrData.guestName && (
          <p className="qr-guest">
            {en ? "Guest:" : "ភ្ញៀវកិត្តិយស៖"} <strong>{qrData.guestName}</strong>
          </p>
        )}

        {guestMeta}

        {safePathLabel && (
          <div className="qr-url-row">
            <span className="qr-destination">{safePathLabel}</span>
          </div>
        )}

        {destinationSummary && <p className="qr-scan-summary">{destinationSummary}</p>}

        <div className="qr-actions">
          {children}
          {qrData.invitationUrl && (
            <a
              href={qrData.invitationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="workspace-button"
            >
              <span>{en ? "Open invitation" : "បើកធៀបអញ្ជើញ"}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default QrPreview;
