import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Aurora, BlurText, ShinyText, SpotlightCard } from "@/shared/ui/vendor";
import { useLanguageStore } from "../../../stores/useLanguageStore";
import "../AuthPage.css";
import BrandLogo from "@/shared/branding/BrandLogo";
import DisplayPreferences from '@/shared/preferences/DisplayPreferences';
import LoginInvitationScene from './LoginInvitationScene';

export default function AuthLayout({ children, variant = "default", persistent = false }) {
  const { lang, setLang } = useLanguageStore();
  const reduced = useReducedMotion();
  const copy = (km, en) => (lang === "en" ? en : km);
  const isRegister = variant === "register";
  const isIllustrated = variant === "login" || isRegister;

  const asideKicker = isRegister
    ? copy("ចាប់ផ្ដើមរឿងរ៉ាវស្នេហារបស់អ្នក", "Begin Your Celebration")
    : copy("ស្ទូឌីយ៉ូធៀបអញ្ជើញឌីជីថលខ្មែរ", "Khmer Digital Atelier");

  const asideHeading = isRegister
    ? copy("បង្កើតគណនី ដើម្បីរចនា\nធៀបអញ្ជើញដ៏មានន័យ", "Craft your signature\nwedding invitation today.")
    : copy("រាល់ពិធីមង្គល\nចាប់ផ្ដើមដោយការអញ្ជើញដ៏ថ្លៃថ្នូរ", "Every celebration begins with an heirloom welcome.");

  const asideDesc = isRegister
    ? copy(
        "ជ្រើសរើសគំរូប្រណីត បន្ថែមរូបថត និងកម្មវិធីពិធី រួចផ្ញើតំណភ្ជាប់ជូនភ្ញៀវកិត្តិយសបានភ្លាមៗ។",
        "Choose a curated Khmer-English template, personalize your story, and share guest links via Telegram or web."
      )
    : copy(
        "គ្រប់គ្រងធៀបអញ្ជើញ បញ្ជីភ្ញៀវ តុអង្គុយ ចំណងដៃ និងការស្កេន QR ចូលពិធីនៅកន្លែងតែមួយ។",
        "Design Khmer-English wedding invitations, track RSVPs, arrange tables, and greet guests smoothly from one studio."
      );

  return (
    <div className={`auth-page auth-page--centered auth-page--split${persistent ? ' auth-page--persistent' : ''}`} lang={lang} data-auth-variant={variant}>
      <aside
        className={`auth-editorial-aside${isIllustrated ? ' auth-editorial-aside--illustrated' : ''}`}
        aria-hidden={isIllustrated ? undefined : true}
        aria-label={isIllustrated ? copy('សិល្បៈធៀបអញ្ជើញ', 'Invitation artwork') : undefined}
      >
        {isIllustrated ? <LoginInvitationScene lang={lang} reduced={Boolean(reduced)} /> : <>
        <Aurora variant="emerald" opacity={0.72} />
        <svg className="auth-editorial-arch" viewBox="0 0 480 480" fill="none">
          <path d="M60 460V220C60 120.589 140.589 40 240 40C339.411 40 420 120.589 420 220V460" stroke="currentColor" strokeWidth="1" />
          <path d="M90 460V224C90 141.157 157.157 74 240 74C322.843 74 390 141.157 390 224V460" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 6" />
        </svg>

        <div className="auth-editorial-inner">
          <SpotlightCard className="auth-editorial-frame">
            <span className="auth-editorial-kicker">
              <ShinyText text={asideKicker} speed={6} />
            </span>
            <h2 className="auth-editorial-heading">
              <BlurText text={asideHeading} trigger="mount" delay={35} />
            </h2>
            <p className="auth-editorial-desc">{asideDesc}</p>

            <div className="auth-editorial-vignette">
              <div className="auth-editorial-vignette-badge">
                <Sparkles size={13} />
                <span>{isRegister ? copy("គំរូប្រពៃណី និងទំនើប", "Heritage & Modern") : copy("កន្លែងរៀបចំពិធី", "Host Studio")}</span>
              </div>
              <p className="auth-editorial-vignette-title">
                {isRegister
                  ? copy("សូត្រមង្គល · ផ្កាមាសខ្មែរ · រាជឧទ្យាន", "Silk Heritage · Khmer Floral Gold · Royal Garden")
                  : copy("RSVP · តុអង្គុយ · ចំណងដៃ USD / KHR", "Live RSVP · Table Seating · USD & KHR Ledger")}
              </p>
            </div>

            <ul className="auth-editorial-pillars">
              <li>{copy("អក្សរខ្មែរ និងអង់គ្លេសស្អាតគ្រប់អេក្រង់", "Bilingual Khmer & English editorial typography")}</li>
              <li>{copy("តាមដានការឆ្លើយតប RSVP និងតុអង្គុយភ្លាមៗ", "Live RSVP ledger & guest table coordination")}</li>
              <li>{copy("កត់ត្រាចំណងដៃ USD / KHR ដោយឡែកច្បាស់លាស់", "Clean USD & KHR gift accounting")}</li>
            </ul>
          </SpotlightCard>
        </div>
        </>}
      </aside>

      <div className="auth-main-pane">
        <div className="auth-centered-container">
          <div className="auth-top-bar">
            <Link to="/" className="auth-home-link">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{copy("ត្រឡប់ទៅទំព័រដើម", "Back to home")}</span>
            </Link>
            <div className="auth-preferences">
              <div className="auth-lang-pill" role="group" aria-label={copy("ជ្រើសរើសភាសា", "Language selection")}>
                <button
                  type="button"
                  className={`auth-lang-btn${lang === "km" ? " active" : ""}`}
                  onClick={() => setLang("km")}
                  aria-pressed={lang === "km"}
                  lang="km"
                >
                  ភាសាខ្មែរ
                </button>
                <span className="auth-lang-sep" aria-hidden="true">/</span>
                <button
                  type="button"
                  className={`auth-lang-btn${lang === "en" ? " active" : ""}`}
                  onClick={() => setLang("en")}
                  aria-pressed={lang === "en"}
                  lang="en"
                >
                  English
                </button>
              </div>
              <DisplayPreferences language={false} compact />
            </div>
          </div>

          <motion.div
            className="auth-card-wrap"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link to="/" className="auth-brand" aria-label={copy("គូព្រេង · ទំព័រដើម", "Koupreng · Home")}><BrandLogo variant="auth" priority decorative /></Link>
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

