import { Link, useInRouterContext } from 'react-router-dom';
import { QRCode } from 'react-qr-code';
import { Armchair, ArrowUpRight, QrCode, Sparkles } from 'lucide-react';
import './v10-sections.css';

/**
 * QR TYPE A — Event Access QR & Find Your Seat Portal Card.
 * Strictly separated from QR TYPE B (Gift / KHQR payment).
 */
export default function TemplateGuestQrAccessSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  theme = 'light',
  variant = 'default',
  className = '',
}) {
  const isHosted = Boolean(content?.hasHostContent || content?.slug);
  const templateKey = content?.code || content?.slug || content?.templateCode || content?.id || 'khmer-celestial';
  const welcomeUrl = isHosted && content?.welcomeToken && content?.slug
    ? `/welcome/${encodeURIComponent(content.slug)}?w=${encodeURIComponent(content.welcomeToken)}`
    : !isHosted
      ? `/templates/${encodeURIComponent(String(templateKey))}/welcome`
      : '';

  const inRouter = useInRouterContext();
  if (isHosted && content?.enabledSections?.welcomeQr === false) return null;

  const qrDestination = typeof window !== 'undefined' && welcomeUrl
    ? `${window.location.origin}${welcomeUrl}`
    : welcomeUrl;

  return (
    <section
      id="guest-qr"
      className={`kp-v10-section kp-v10-guest-qr kp-v10-guest-qr--${variant} ${className}`.trim()}
      data-theme={theme}
      data-tx-section="guest-qr"
      data-section-key="ticketsQr"
      data-preview-section="ticketsQr"
      aria-labelledby="kp-v10-guest-qr-title"
      lang={english ? 'en' : 'km'}
    >
      <div className="kp-v10-guest-qr-card">
        <div className="kp-v10-guest-qr-copy">
          <span className="kp-v10-kicker">
            <Sparkles size={15} aria-hidden="true" />
            <span>{english ? 'EVENT ACCESS QR · GUEST PORTAL' : 'QR ចូលកម្មវិធី · ស្វែងរកកន្លែងអង្គុយ'}</span>
          </span>
          <h2 id="kp-v10-guest-qr-title" className="kp-v10-title">
            {english
              ? 'Scan to Find Your Seat & Wedding Programme'
              : 'សូមស្កេន QR ដើម្បីស្វែងរកកន្លែងអង្គុយ និងមើលកម្មវិធីមង្គលការ'}
          </h2>
          <p className="kp-v10-subtitle">
            {english
              ? 'Access your personal seat assignment, reception floor plan, two-day ceremony timeline, food & drinks menu, wishes, and memories.'
              : 'ស្វែងរកលេខតុ និងកៅអីរបស់អ្នក មើលប្លង់សាល កាលវិភាគកម្មវិធី ២ ថ្ងៃ មុខម្ហូប ពាក្យជូនពរ និងអនុស្សាវរីយ៍។'}
          </p>

          <div className="kp-v10-guest-qr-actions">
            {welcomeUrl ? (
              inRouter ? (
                <Link to={welcomeUrl} className="kp-v10-btn">
                  <Armchair size={16} aria-hidden="true" />
                  <span>{english ? 'Find Your Seat & Open Guest Portal' : 'ស្វែងរកកន្លែងអង្គុយ & បើកទំព័រភ្ញៀវ'}</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <a href={welcomeUrl} className="kp-v10-btn">
                  <Armchair size={16} aria-hidden="true" />
                  <span>{english ? 'Find Your Seat & Open Guest Portal' : 'ស្វែងរកកន្លែងអង្គុយ & បើកទំព័រភ្ញៀវ'}</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )
            ) : (
              <p className="kp-v10-muted">
                {english
                  ? 'Guest portal link will appear once the host activates the Event Welcome QR.'
                  : 'តំណភ្ញៀវនឹងបង្ហាញនៅពេលម្ចាស់កម្មវិធីបើកដំណើរការ QR ស្វាគមន៍។'}
              </p>
            )}
          </div>
        </div>

        <div className="kp-v10-guest-qr-box" aria-label={english ? 'Event Access QR Code' : 'កូដ QR ចូលកម្មវិធី'}>
          {qrDestination ? (
            <div className="kp-v10-qr-frame">
              <QRCode
                value={qrDestination}
                size={136}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#171411"
              />
            </div>
          ) : (
            <div className="kp-v10-qr-placeholder">
              <QrCode size={48} aria-hidden="true" />
            </div>
          )}
          <span className="kp-v10-qr-badge">
            {isHosted
              ? (english ? 'Event Access QR (Not for Payment)' : 'QR ចូលទំព័រភ្ញៀវ (មិនមែនសម្រាប់ទូទាត់)')
              : (english ? 'Demo Guest Portal QR' : 'គំរូ QR ទំព័រភ្ញៀវ')}
          </span>
        </div>
      </div>
    </section>
  );
}
