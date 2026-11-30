import laVie from "../templates/birthday/la-vie/config/template.json";
import { Link } from "react-router-dom";
import thumbnail from "../templates/birthday/la-vie/assets/thumbnail.webp";
import { useLanguageStore } from "../../stores/useLanguageStore";
import LandingHero from "./components/LandingHero";
import LandingProduct from "./components/LandingProduct";
import InvitationShowcase from "./components/InvitationShowcase";
import LandingStory from "./components/LandingStory";
import LandingConversion from "./components/LandingConversion";
import TemplateGrid from "../templates/components/TemplateGrid";
import "./MarketingFeature.css";
import "./MarketingPages.css";

export default function Home() {
  const lang = useLanguageStore((state) => state.lang);
  const copy = (km, en) => lang === "en" ? en : km;
  return (
    <div className="kp-landing" lang={lang}>
      <LandingHero copy={copy} />
      <TemplateGrid featured />
      <section className="kp-section kp-collection" aria-labelledby="birthday-collection">
        <div className="kp-section-heading"><h2 id="birthday-collection">{copy("ធៀបខួបកំណើត", "Birthday invitations")}</h2></div>
        <article className="kp-birthday-card">
          <img src={thumbnail} alt={copy("ស្រោមសំបុត្រ La Vie", "La Vie invitation envelope")} loading="lazy" />
          <div><p>{copy("ខួបកំណើត", "Birthday")}</p><h3>{laVie.name}</h3>
            <Link className="kp-text-link" to={laVie.previewPath}>{copy("មើលគំរូ", "Preview")} ↗</Link>
          </div>
        </article>
      </section>
      <InvitationShowcase copy={copy} />
      <LandingProduct copy={copy} lang={lang} />
      <LandingStory copy={copy} />
      <LandingConversion copy={copy} />
    </div>
  );
}
