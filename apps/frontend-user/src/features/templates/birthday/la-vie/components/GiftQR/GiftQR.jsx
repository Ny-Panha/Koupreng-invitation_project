import { useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronDown, Copy, Gift } from "lucide-react";
import { GoldOrnamentDivider } from "../../assets/RoyalDecorations";

export default function GiftQR({ event, copy }) {
  const [selectedId, setSelectedId] = useState(event.gifts[0]?.id || "");
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = async (gift) => {
    try {
      await navigator.clipboard?.writeText(gift.accountNumber.replace(/\s+/g, ""));
    } catch {
      /* Fallback visual confirmation even if clipboard API is restricted */
    }
    setCopiedId(gift.id);
    window.setTimeout(() => setCopiedId((curr) => (curr === gift.id ? null : curr)), 2200);
  };

  return (
    <section id="lv-gift" className="lv-section">
      <motion.div
        className="lv-block"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55 }}
      >
        <p className="lv-section-kicker">{copy("ចំណងដៃអនុស្សាវរីយ៍", "BIRTHDAY GIFT")}</p>
        <h2 className="lv-section-title">{copy("អំណោយ", "Send a Gift")}</h2>
        <p className="lv-section-sub">
          {copy(
            "វត្តមានរបស់លោកអ្នកគឺជាអំណោយដ៏មានតម្លៃបំផុត។ ប្រសិនបើមានបំណងផ្ញើចំណងដៃ អាចស្កេន KHQR ខាងក្រោម។",
            "Your presence is our greatest gift. Should you wish to send a blessing, you may scan the KHQR below."
          )}
        </p>

        <div className="lv-gift-list">
          {event.gifts.map((gift) => {
            const isOpen = selectedId === gift.id;
            const isCopied = copiedId === gift.id;
            return (
              <div className={`lv-gift-item${isOpen ? " is-open" : ""}`} key={gift.id}>
                <button
                  type="button"
                  className="lv-gift-toggle"
                  aria-expanded={isOpen}
                  onClick={() => setSelectedId(isOpen ? "" : gift.id)}
                >
                  <span className="lv-gift-bank">
                    <Gift size={16} aria-hidden="true" />
                    <strong>{gift.bank}</strong>
                    <small>{gift.currency}</small>
                  </span>
                  <ChevronDown size={18} className="lv-gift-chevron" aria-hidden="true" />
                </button>

                {isOpen && (
                  <div className="lv-gift-body">
                    <div className="lv-qr-frame">
                      <span className="lv-qr-corner lv-qr-tl" aria-hidden="true" />
                      <span className="lv-qr-corner lv-qr-tr" aria-hidden="true" />
                      <span className="lv-qr-corner lv-qr-bl" aria-hidden="true" />
                      <span className="lv-qr-corner lv-qr-br" aria-hidden="true" />
                      <img
                        src={gift.qrImage}
                        alt={`${gift.bank} ${gift.currency} KHQR`}
                        width="220"
                        height="220"
                        loading="lazy"
                      />
                    </div>
                    <p className="lv-qr-hint">{copy("ស្កេនដើម្បីផ្ញើ", "Scan to send")}</p>
                    <p className="lv-qr-holder">{gift.holder}</p>
                    <div className="lv-qr-account-row">
                      <span>{gift.accountMasked}</span>
                      <button
                        type="button"
                        className="lv-copy-btn"
                        onClick={() => handleCopy(gift)}
                      >
                        {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        <span>{isCopied ? copy("បានចម្លង", "Copied") : copy("ចម្លង", "Copy")}</span>
                      </button>
                    </div>
                    <p className="lv-qr-note">
                      {copy("ស្កេនជាមួយកម្មវិធីធនាគារណាមួយក្នុងប្រទេសកម្ពុជា។", "Scan with any KHQR banking app in Cambodia.")}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <GoldOrnamentDivider />
      </motion.div>
    </section>
  );
}
