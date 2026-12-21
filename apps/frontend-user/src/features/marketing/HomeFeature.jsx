import { useLanguageStore } from "../../stores/useLanguageStore";
import { CeremonialDivider } from "@/shared/ui/KouprengOrnaments";
import LandingHero from "./components/LandingHero";
import LandingPillars from "./components/LandingPillars";
import LandingProduct from "./components/LandingProduct";
import InvitationShowcase from "./components/InvitationShowcase";
import LandingStory from "./components/LandingStory";
import LandingConversion from "./components/LandingConversion";
import { TemplateGrid } from "../templates/components/TemplateGrid";
import { usePublicTemplateCatalog } from "../templates/hooks/usePublicTemplateCatalog";
import "./MarketingFeature.css";
import "./MarketingPages.css";

export default function Home() {
  const lang = useLanguageStore((state) => state.lang);
  const catalog = usePublicTemplateCatalog(lang);
  const copy = (km, en) => lang === "en" ? en : km;
  return (
    <div className="kp-landing" lang={lang}>
      <LandingHero copy={copy} templates={catalog.items} />
      <div className="kp-chapter-divider" aria-hidden="true"><CeremonialDivider /></div>
      <TemplateGrid featured catalog={catalog} />
      <div className="kp-chapter-divider" aria-hidden="true"><CeremonialDivider /></div>
      <LandingPillars copy={copy} />
      <div className="kp-chapter-divider" aria-hidden="true"><CeremonialDivider /></div>
      <InvitationShowcase copy={copy} />
      <LandingProduct copy={copy} lang={lang} />
      <div className="kp-chapter-divider" aria-hidden="true"><CeremonialDivider /></div>
      <LandingStory copy={copy} />
      <LandingConversion copy={copy} />
    </div>
  );
}
