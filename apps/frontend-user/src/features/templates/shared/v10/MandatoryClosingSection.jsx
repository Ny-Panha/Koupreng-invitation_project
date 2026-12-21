import { FaEnvelope, FaFacebookF, FaInstagram, FaPhone, FaTelegram, FaTiktok } from 'react-icons/fa6';
import BrandLogo from '@/shared/branding/BrandLogo';
import InvitationBranding from '../InvitationBranding';
import { eventToday, formatNumerals } from '../eventDateTime';
import { DEMO_CLOSING_CONTENT } from '../../data/khmerWeddingDemoV10';
import './v10-sections.css';

function safeExternalUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

/**
 * Mandatory, structurally locked final closing section rendered across every
 * Koupreng wedding template. Follows the centered ceremonial composition of
 * Pink Palace Editorial on the active template's existing reading surface.
 *
 * Cannot be deleted, disabled, hidden, or moved from the final position.
 */
export default function MandatoryClosingSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  variant = 'default',
  isWedding = true,
  showBrandLogo = true,
  showHeading = true,
  showMessage = Boolean(content.hasHostContent || content.isHostedInvitation || content.slug),
  showApology = false,
  showCouple = false,
  showContactDetails = false,
  useSampleSocials = true,
  className = '',
}) {
  const bilingual = ['both', 'bilingual'].includes(String(content?.languageMode).toLowerCase());
  const heading = english
    ? (content.thankYouTitleEn || content.thankYouTitle || DEMO_CLOSING_CONTENT.thankYouTitleEn)
    : (content.thankYouTitle || 'សូមអរគុណ');
  const messageKm = content.thankYouText || DEMO_CLOSING_CONTENT.thankYouText;
  const messageEn = content.thankYouTextEn || content.footerThanksEn || (english && content.thankYouText) || DEMO_CLOSING_CONTENT.thankYouTextEn;

  const apologyTitle = english
    ? (content.apologyTitleEn || content.apologyTitle || '')
    : (content.apologyTitle || '');
  const apologyText = english
    ? (content.apologyTextEn || content.apologyText || '')
    : (content.apologyText || '');

  const groom = english ? (content.groomEn || content.groomNameEn || content.groom || content.groomName) : (content.groom || content.groomName);
  const bride = english ? (content.brideEn || content.brideNameEn || content.bride || content.brideName) : (content.bride || content.brideName);
  const coupleDisplay = [groom, bride].filter(Boolean).join(' & ');
  const date = (english && content.dateTextEn) || content.dateText;

  const rawSocials = content.socialLinks || content.contact || {};
  const hasCustomSocials = ['telegram', 'tiktok', 'facebook', 'instagram'].some(
    (platform) => Boolean(safeExternalUrl(rawSocials?.[platform]))
  );
  const socialSource = hasCustomSocials || !useSampleSocials ? rawSocials : DEMO_CLOSING_CONTENT.contact;
  const phone = showContactDetails && typeof content.contact?.phone === 'string' && content.contact.phone.trim();
  const email = showContactDetails && typeof content.contact?.email === 'string' && content.contact.email.trim();
  const links = [
    { id: 'telegram', label: 'Telegram', url: safeExternalUrl(socialSource?.telegram), Icon: FaTelegram },
    { id: 'tiktok', label: 'TikTok', url: safeExternalUrl(socialSource?.tiktok), Icon: FaTiktok },
    { id: 'facebook', label: 'Facebook', url: safeExternalUrl(socialSource?.facebook), Icon: FaFacebookF },
    { id: 'instagram', label: 'Instagram', url: safeExternalUrl(socialSource?.instagram), Icon: FaInstagram },
    { id: 'phone', label: phone, url: phone && `tel:${phone.replace(/\s+/g, '')}`, Icon: FaPhone },
    { id: 'email', label: email, url: email && `mailto:${email}`, Icon: FaEnvelope },
  ].filter((item) => Boolean(item.url));

  const rawYear = String(content.copyrightYear || eventToday().slice(0, 4) || new Date().getFullYear());
  const year = formatNumerals(rawYear, english ? 'latin' : 'khmer');
  const brandDisabled = content.showBrandMark === false;
  const customBrandMark = content.brandMark || content.brandMarkUrl || content.design?.brandMark;
  const subtitle = isWedding
    ? (english ? 'Koupreng · Digital Wedding Invitations' : 'គូព្រេង · សំបុត្រអញ្ជើញអាពាហ៍ពិពាហ៍បែបឌីជីថល')
    : (english ? 'Koupreng · Digital Invitations' : 'គូព្រេង · សំបុត្រអញ្ជើញបែបឌីជីថល');

  return (
    <footer
      className={`kp-v10-closing kp-v10-closing--${variant} ${className}`.trim()}
      data-mandatory-closing="true"
      data-tx-section="closing"
      data-section-key="closing"
      data-preview-section="closing"
      aria-labelledby={showHeading ? 'kp-v10-closing-heading' : undefined}
      lang={english ? 'en' : 'km'}
    >
      <div className="kp-v10-closing-frame">
        <div className="kp-v10-closing-ornament" aria-hidden="true">
          <svg viewBox="0 0 180 28" width="160" height="26" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
            <path d="M12 14h52c6 0 11-5 15-10 4 5 9 10 15 10h0c6 0 11-5 15-10 4 5 9 10 15 10h44" />
            <path d="M90 4c-5 4-5 12 0 18 5-6 5-14 0-18Z" />
            <circle cx="58" cy="14" r="2.2" fill="currentColor" />
            <circle cx="122" cy="14" r="2.2" fill="currentColor" />
          </svg>
        </div>

        {showHeading && (
          <h2 id="kp-v10-closing-heading" className="kp-v10-closing-title">
            {heading}
          </h2>
        )}

        {(showBrandLogo || customBrandMark) && !brandDisabled && (
          <div className="kp-v10-closing-brand">
            {showBrandLogo && <BrandLogo variant="invitation" />}
            {customBrandMark &&
              <InvitationBranding content={content} language={english ? 'en' : 'km'} />}
          </div>
        )}

        {showCouple && (coupleDisplay || date) && (
          <div className="kp-v10-closing-couple">
            {coupleDisplay && <p>{coupleDisplay}</p>}
            {date && <p>{date}</p>}
          </div>
        )}

        {showHeading && showMessage && (
          <>
            <p className="kp-v10-closing-message">
              {english ? messageEn : messageKm}
            </p>
            {bilingual && !english && messageEn && messageEn !== messageKm && (
              <p className="kp-v10-closing-message-en" lang="en">{messageEn}</p>
            )}
          </>
        )}

        {showMessage && showApology && apologyText && (
          <div className="kp-v10-closing-apology">
            {apologyTitle && <h3>{apologyTitle}</h3>}
            <p>{apologyText}</p>
          </div>
        )}

        {links.length > 0 && (
          <ul className="kp-v10-closing-socials" aria-label={english ? 'Social and contact links' : 'បណ្ដាញសង្គម និងទំនាក់ទំនង'}>
            {links.map(({ id, label, url, Icon }) => (
              <li key={id} data-platform={id}>
                <a href={url} target={/^https?:/i.test(url) ? '_blank' : undefined} rel="noopener noreferrer" aria-label={label} title={label}>
                  <Icon aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}

        <small className="kp-v10-closing-copyright">
          © {year} {subtitle}
        </small>
      </div>
    </footer>
  );
}
