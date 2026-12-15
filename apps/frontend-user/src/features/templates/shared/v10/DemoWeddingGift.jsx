import { useState } from 'react';
import { QRCode } from 'react-qr-code';
import { ceremonyTheme } from './ceremonyTheme';
import './v10-sections.css';

export default function DemoWeddingGift({ variant, english, heading = true }) {
  const [unavailable, setUnavailable] = useState(false);
  const localPreview = import.meta.env.DEV && /^\/templates\/[^/]+\/preview\/?$/.test(window.location.pathname);
  return (
    <section className="kp-demo-gift" id="kp-demo-gift" data-tx-section="gift" data-demo-wedding-gift
      data-ceremony={variant} style={ceremonyTheme(variant)} lang={english ? 'en' : 'km'}>
      {heading && <h2>{english ? 'Wedding Gift' : 'អំណោយជូនគូស្វាមីភរិយា'}</h2>}
      <p className="kp-demo-gift-note">
        <strong lang="en">DEMO</strong>
        {english ? 'Preview only. Please do not send money.' : 'សម្រាប់បង្ហាញជាគំរូ។ សូមកុំផ្ទេរប្រាក់។'}
      </p>
      {localPreview ? (
        unavailable ? <p role="status">{english ? 'Local demo image unavailable.' : 'រករូបភាពគំរូមិនឃើញ។'}</p> : (
          <div className="kp-demo-gift-code">
            <img src="/__local-demo/gift-qr.jpg" width="854" height="1618" loading="lazy" decoding="async"
              alt={english ? 'Local demo ABA KHQR' : 'រូបភាព ABA KHQR សម្រាប់បង្ហាញ'} onError={() => setUnavailable(true)} />
          </div>
        )
      ) : (
        <div className="kp-demo-gift-code kp-demo-gift-test-code">
          <QRCode value="KOUPRENG-DEMO:NON-PAYABLE" size={160} title={english ? 'Non-payable demo QR' : 'QR គំរូសម្រាប់បង្ហាញ'} />
        </div>
      )}
    </section>
  );
}
