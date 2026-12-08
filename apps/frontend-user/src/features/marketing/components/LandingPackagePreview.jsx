import { Link } from "react-router-dom";
import { Check, ArrowUpRight } from "lucide-react";
import { ShinyText, SpotlightCard, StarBorder } from "@/shared/ui/vendor";
import { useLanguageStore } from "../../../stores/useLanguageStore";
import { packageLimit, packagePrice } from "../model/packagePresentation";
import { usePackageCatalog } from "../model/usePackageCatalog";

export default function LandingPackagePreview({ copy }) {
  const lang = useLanguageStore((state) => state.lang);
  const { catalog, reload } = usePackageCatalog();

  if (catalog.status === "loading") {
    return (
      <div className="kp-package-preview-state">
        <p role="status">{copy("កំពុងទាញយកកញ្ចប់សេវាកម្មបច្ចុប្បន្ន…", "Loading current packages…")}</p>
        <div className="kp-pricing-tier-grid" aria-hidden="true">
          {[1, 2, 3].map((key) => <div className="kp-plan-skeleton" key={key} />)}
        </div>
      </div>
    );
  }
  if (catalog.status === "error") {
    return (
      <div className="kp-page-state" role="alert">
        <p>{copy("មិនអាចទាញយកកញ្ចប់សេវាកម្មបច្ចុប្បន្នបានទេ។ សូមព្យាយាមម្ដងទៀត។", "Current packages could not be loaded. Try again.")}</p>
        <button type="button" className="kp-button" onClick={reload}>{copy("ព្យាយាមម្ដងទៀត", "Try again")}</button>
      </div>
    );
  }
  if (catalog.status === "restricted") {
    return (
      <div className="kp-page-state" role="status">
        <p>{copy("សូមចូលគណនីដើម្បីពិនិត្យកញ្ចប់សេវាកម្ម និងសិទ្ធិប្រើប្រាស់បច្ចុប្បន្ន។", "Sign in to review current packages and your eligibility.")}</p>
        <Link className="kp-button" to="/login?next=%2Fapp%2Fpackages">{copy("ចូលគណនី", "Sign in")}</Link>
      </div>
    );
  }
  if (!catalog.items.length) {
    return (
      <div className="kp-page-state" role="status">
        <p>{copy("មិនទាន់មានកញ្ចប់បង្ហាញនៅពេលនេះទេ។ អ្នកអាចមើលគំរូធៀប ឬទាក់ទងក្រុមការងារ។", "No packages are currently available. Explore designs or contact the team.")}</p>
        <Link className="kp-text-link" to="/contact">{copy("ទាក់ទងក្រុមការងារ", "Contact the team")}</Link>
      </div>
    );
  }

  const visiblePlans = catalog.items.slice(0, 3);
  const featuredIndex = visiblePlans.length > 1 ? 1 : -1;

  return (
    <div className="kp-pricing-tier-grid" aria-label={copy("កញ្ចប់សេវាកម្មបច្ចុប្បន្ន", "Current packages")}>
      {visiblePlans.map((plan, index) => {
        const price = packagePrice(plan, lang);
        const isFeatured = index === featuredIndex;
        const facts = [
          `${copy("ចំនួនធៀបអញ្ជើញ", "Invitations")}: ${packageLimit(plan.maxInvitations, lang)}`,
          `${copy("ភ្ញៀវក្នុងមួយធៀប", "Guests per invitation")}: ${packageLimit(plan.maxGuestsPerInvitation, lang)}`,
          ...(plan.premiumTemplatesEnabled === true ? [copy("រួមបញ្ចូលការប្រើគំរូប្រណីត", "Premium template access included")] : []),
          ...(plan.seatingEnabled === true ? [copy("រួមបញ្ចូលការរៀបចំតុអង្គុយ", "Seating management included")] : []),
          ...(plan.qrCheckInEnabled === true ? [copy("រួមបញ្ចូលការស្កេនកូដ QR ចូលពិធី", "QR check-in included")] : []),
        ];
        const cardNode = (
          <SpotlightCard
            as="article"
            className={`kp-pricing-card${isFeatured ? " kp-pricing-card--featured" : ""}`}
            key={plan.id || plan.code}
          >
            <div className="kp-pricing-card-header">
              <div className="kp-pricing-card-title-row">
                <h3>{plan.packageName || plan.code}</h3>
                {isFeatured && (
                  <span className="kp-pricing-tier-tag">
                    <ShinyText text={copy("ពេញនិយម", "Signature")} />
                  </span>
                )}
              </div>
              <p className="kp-pricing-amount">{price || copy("តម្លៃមិនបានបញ្ជាក់", "Price not specified")}</p>
              <p className="kp-pricing-desc">
                {plan.currency || ""}
                {Number.isInteger(plan.durationDays) && plan.durationDays >= 0 ? ` / ${packageLimit(plan.durationDays, lang)} ${copy("ថ្ងៃ", "days")}` : ""}
              </p>
            </div>
            <ul className="kp-pricing-features">
              {facts.map((fact) => (
                <li key={fact}>
                  <Check size={16} aria-hidden="true" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
            <Link to="/pricing" className={`kp-button${isFeatured ? "" : " kp-button--outline"}`}>
              <span>{copy("មើលព័ត៌មានកញ្ចប់", "Review package details")}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </SpotlightCard>
        );

        return isFeatured ? (
          <StarBorder key={plan.id || plan.code} radius="16px" speed={8}>
            {cardNode}
          </StarBorder>
        ) : (
          cardNode
        );
      })}
    </div>
  );
}
