import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { QRCode } from 'react-qr-code';
import { ceremonyTheme } from './ceremonyTheme';
import './v10-sections.css';

const DEMO_GIFT_QR_URL = '/images/demo/demo-gift-qr.webp';

const TRANSPARENT_DEMO_OVERRIDES = {
  celestial: {
    '--ceremony-ink': '#21362b',
    '--ceremony-accent': '#705025',
    '--ceremony-line': 'rgba(50, 78, 57, 0.28)',
  },
  'canva-khmer': {
    '--ceremony-ink': '#092f66',
    '--ceremony-accent': '#8f6216',
    '--ceremony-line': 'rgba(9, 47, 102, 0.22)',
  },
};

const DEMO_GIFT_REFERENCE = {
  bankName: 'ABA Bank · KHQR',
  accountName: '',
  accounts: [
    { currency: 'USD', number: '008 523 247' },
    { currency: 'KHR', number: '500 671 467' },
  ],
};

export default function DemoWeddingGift({
  variant,
  english,
  heading = true,
  isWeddingDemo = true,
}) {
  const [unavailable, setUnavailable] = useState(false);
  const [copiedCurrency, setCopiedCurrency] = useState('');

  const copyAccount = async (accountNumber, currency) => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(accountNumber);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const input = document.createElement('textarea');
        input.value = accountNumber;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      } catch {
        // Ignore clipboard fallback errors.
      }
    }
    setCopiedCurrency(currency);
    window.setTimeout(() => setCopiedCurrency(''), 2000);
  };

  const qrAlt = DEMO_GIFT_REFERENCE.accountName
    ? (english ? `Demo ABA KHQR for ${DEMO_GIFT_REFERENCE.accountName}` : `រូបភាព ABA KHQR សម្រាប់បង្ហាញ (${DEMO_GIFT_REFERENCE.accountName})`)
    : (english ? 'Demo ABA KHQR' : 'រូបភាព ABA KHQR សម្រាប់បង្ហាញ');

  return (
    <section
      className="kp-demo-gift"
      id="kp-demo-gift"
      data-tx-section="gift"
      data-demo-wedding-gift={isWeddingDemo ? '' : undefined}
      data-ceremony={variant}
      style={{ ...ceremonyTheme(variant), ...(TRANSPARENT_DEMO_OVERRIDES[variant] || {}) }}
      lang={english ? 'en' : 'km'}
    >
      {heading && <h2>{english ? 'Wedding Gift' : 'អំណោយជូនគូស្វាមីភរិយា'}</h2>}
      <p className="kp-demo-gift-note">
        <strong lang="en">DEMO</strong>
        <span>{english ? 'Preview only. Please do not send money.' : 'សម្រាប់បង្ហាញជាគំរូ។ សូមកុំផ្ទេរប្រាក់។'}</span>
      </p>

      <div className="kp-demo-gift-account-head">
        <span className="kp-demo-gift-bank" lang="en">{DEMO_GIFT_REFERENCE.bankName}</span>
        {DEMO_GIFT_REFERENCE.accountName && (
          <p className="kp-demo-gift-holder" lang="en">{DEMO_GIFT_REFERENCE.accountName}</p>
        )}
      </div>

      {!unavailable ? (
        <div className="kp-demo-gift-code">
          <img
            src={DEMO_GIFT_QR_URL}
            width="720"
            height="720"
            loading="eager"
            decoding="sync"
            alt={qrAlt}
            onError={() => setUnavailable(true)}
          />
        </div>
      ) : (
        <div className="kp-demo-gift-code kp-demo-gift-test-code">
          <QRCode value="KOUPRENG-DEMO:NON-PAYABLE" size={160} title={english ? 'Non-payable demo QR' : 'QR គំរូសម្រាប់បង្ហាញ'} />
        </div>
      )}

      <dl
        className="kp-demo-gift-accounts"
        aria-label={english ? 'Demo bank account numbers' : 'លេខគណនីធនាគារគំរូ'}
      >
        {DEMO_GIFT_REFERENCE.accounts.map(({ currency, number }) => (
          <div className="kp-demo-gift-account-row" key={currency}>
            <dt lang="en">{currency} :</dt>
            <dd>
              <span lang="en">{number}</span>
              <button
                type="button"
                className="kp-demo-gift-copy"
                onClick={() => copyAccount(number, currency)}
                aria-label={english ? `Copy ${currency} account number ${number}` : `ចម្លងលេខគណនី ${currency} ${number}`}
                title={english ? 'Copy account number' : 'ចម្លងលេខគណនី'}
              >
                {copiedCurrency === currency ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              </button>
            </dd>
          </div>
        ))}
      </dl>

      {copiedCurrency && (
        <p className="kp-demo-gift-copied" role="status" aria-live="polite">
          {english ? `Copied ${copiedCurrency} account number` : `បានចម្លងលេខគណនី ${copiedCurrency}`}
        </p>
      )}
    </section>
  );
}
