import { Link } from "react-router-dom";
import { useLanguageStore } from "../../stores/useLanguageStore";
import "./MarketingChrome.css";
import BrandLogo from '@/shared/branding/BrandLogo';

export default function Footer() {
  const lang = useLanguageStore((state) => state.lang);
  const copy = (km, en) => lang === "en" ? en : km;
  return (
    <footer className="kp-footer">
      <div className="kp-footer-divider" aria-hidden="true">
        <span className="kp-footer-divider-line" />
        <svg className="kp-footer-divider-crest" width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L14.9 8.1L21 11L14.9 13.9L12 20L9.1 13.9L3 11L9.1 8.1L12 2Z" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="12" cy="11" r="2.2" fill="currentColor" />
        </svg>
        <span className="kp-footer-divider-line" />
      </div>
      <div className="kp-footer-grid">
        <div className="kp-footer-brand">
          <Link to="/" aria-label={copy("គូព្រេង · ទំព័រដើម", "Koupreng · Home")}>
            <BrandLogo variant="footer" decorative />
          </Link>
          <p>{copy("ធៀបការឌីជីថល និងការគ្រប់គ្រងភ្ញៀវកិត្តិយស ឱ្យកាន់តែងាយស្រួលសម្រាប់ថ្ងៃមង្គលរបស់អ្នក។", "Thoughtful invitations and guest management for your celebration.")}</p>
          <p className="kp-footer-heritage">{copy("គូព្រេង · ស្ទូឌីយ៉ូធៀបអញ្ជើញឌីជីថលខ្មែរ", "Cambodian Digital Atelier · Koupreng")}</p>
        </div>
        <nav aria-label={copy("ស្វែងរក", "Explore")}><p>{copy("ស្វែងរក", "Explore")}</p><Link to="/templates">{copy("គំរូធៀបអញ្ជើញ", "Invitation designs")}</Link><Link to="/pricing">{copy("តម្លៃ និងកញ្ចប់", "Packages & access")}</Link><Link to="/venues">{copy("ទីតាំងពិធី", "Venues")}</Link></nav>
        <nav aria-label={copy("ជំនួយ", "Support")}><p>{copy("នៅក្បែរអ្នកជានិច្ច", "Here for you")}</p><Link to="/contact">{copy("ទាក់ទងមកយើង", "Contact us")}</Link><Link to="/contact">{copy("សួរព័ត៌មានបន្ថែម", "Help with your invitation")}</Link><Link to="/login">{copy("ចូលគណនី", "Log in")}</Link></nav>
      </div>
      <div className="kp-footer-bottom"><span>© {new Date().getFullYear()} Koupreng. {copy("រក្សាសិទ្ធិគ្រប់យ៉ាង។", "All rights reserved.")}</span><span>{copy("រចនាដោយក្ដីស្រឡាញ់ សម្រាប់ពិធីមង្គលខ្មែរ", "Made with care for Cambodian celebrations")}</span></div>
    </footer>
  );
}
