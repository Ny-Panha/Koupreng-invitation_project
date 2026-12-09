import { useEffect, useState } from "react";
import { CardGridSkeleton } from '@/shared/ui/LoadingState';
import { Link, useLocation } from "react-router-dom";
import { Check, Minus, ArrowLeft, ArrowUpRight, ShieldCheck, Eye, CreditCard } from "lucide-react";
import { useAuth } from "../auth/hooks/useAuth";
import { useLanguageStore } from "../../stores/useLanguageStore";
import PricingFactors from "./components/PricingFactors";
import { packagePrice, packageLimit } from "./model/packagePresentation";
import { usePackageCatalog } from "./model/usePackageCatalog";
import subscriptionService from "../subscriptions/subscriptionService";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  BlurText,
  FadeContent,
  Magnet,
  ShinyText,
  SpotlightCard,
  StarBorder,
} from "@/shared/ui/vendor";
import { CeremonialDivider, KbachCornerOrnament, KouprengCrestMark } from "@/shared/ui/KouprengOrnaments";
import AtelierBackdrop from "./components/AtelierBackdrop";
import "./MarketingPages.css";

export default function PricingFeature() {
  const lang = useLanguageStore(state => state.lang);
  const location = useLocation();
  const returnToCandidate = location.state?.returnTo;
  const returnTo = typeof returnToCandidate === "string" && returnToCandidate.startsWith("/") && !returnToCandidate.startsWith("//")
    ? returnToCandidate
    : null;
  const copy = (km, en) => lang === "en" ? en : km;
  const { isAuthenticated } = useAuth();
  const { catalog, reload } = usePackageCatalog();
  const [currentPlanCode, setCurrentPlanCode] = useState(null);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || typeof subscriptionService?.current !== "function") {
      setCurrentPlanCode(null);
      return;
    }
    subscriptionService.current().then((sub) => {
      if (!active) return;
      const code = sub?.active === true ? sub.packagePlan?.code : null;
      setCurrentPlanCode(code ? String(code).toUpperCase() : null);
    }).catch(() => {
      if (active) setCurrentPlanCode(null);
    });
    return () => { active = false; };
  }, [isAuthenticated]);

  const rows = [
    ["maxInvitations", copy("ចំនួនធៀបអញ្ជើញ", "Invitations")],
    ["maxGuestsPerInvitation", copy("ភ្ញៀវក្នុងមួយធៀប", "Guests per invitation")],
    ["durationDays", copy("សុពលភាព (ថ្ងៃ)", "Duration (days)")],
    ["premiumTemplatesEnabled", copy("ប្រើគំរូប្រណីត", "Premium template access"), true],
    ["seatingEnabled", copy("រៀបចំតុអង្គុយភ្ញៀវ", "Seating management"), true],
    ["qrCheckInEnabled", copy("ស្កេនកូដ QR ចូលពិធី", "QR check-in"), true],
  ];

  const value = (plan, key, boolean) => boolean
    ? plan[key] === true ? <><Check size={16} aria-hidden="true" />{copy("រួមបញ្ចូល", "Included")}</>
      : plan[key] === false ? <><Minus size={16} aria-hidden="true" />{copy("មិនរួមបញ្ចូល", "Not included")}</> : copy("មិនបានបញ្ជាក់", "Not specified")
    : packageLimit(plan[key], lang);

  const plans = catalog.items;

  const planActionUrl = (plan, price) => {
    if (price === null) return "/contact";
    const packageParam = plan.code ? `?package=${encodeURIComponent(plan.code)}` : "";
    if (isAuthenticated) {
      return `/dashboard/packages${packageParam}`;
    }
    return `/login?next=${encodeURIComponent(`/dashboard/packages${packageParam}`)}`;
  };

  const planActionLabel = (price) => {
    if (price === null) return copy("សាកសួរអំពីកញ្ចប់នេះ", "Ask about this package");
    if (isAuthenticated) return copy("ពិនិត្យកញ្ចប់ និងសិទ្ធិរបស់អ្នក", "View package & eligibility");
    return copy("ចូលគណនីដើម្បីជ្រើសកញ្ចប់", "Sign in to select package");
  };

  const questions = [
    [copy("តើការមើលគំរូធៀបជាមុន អាចប្រើគំរូប្រណីតបានភ្លាមទេ?", "Does a preview include premium access?"), copy("ការមើលគំរូជាមុនជួយឱ្យអ្នកពិនិត្យមើលពណ៌ និងរចនាបទសិន។ ដើម្បីប្រើប្រាស់គំរូប្រណីត ត្រូវមានកញ្ចប់ ឬសិទ្ធិគំរូដែលបានទូទាត់ និងផ្ទៀងផ្ទាត់រួចរាល់ក្នុងគណនីរបស់អ្នក។", "A preview helps you explore the design. Premium access is checked against your account and confirmed payment.")],
    [copy("កញ្ចប់សេវាកម្ម និងការទិញគំរូប្រណីតនីមួយៗខុសគ្នាដូចម្ដេច?", "How do packages and individual designs differ?"), copy("កញ្ចប់សេវាកម្មកំណត់ចំនួនធៀប ចំនួនភ្ញៀវ រយៈពេលប្រើប្រាស់ និងមុខងារគ្រប់គ្រងកម្មវិធី។ ចំណែកការទិញគំរូប្រណីតនីមួយៗ មានតម្លៃ និងលក្ខខណ្ឌដាច់ដោយឡែក ដែលអ្នកអាចពិនិត្យមុនបញ្ជាក់ការទិញ។", "A package defines duration, limits and included tools. An individual premium design has its own access and checkout checks. Review the details before confirming.")],
    [copy("តើក្រោយទូទាត់ប្រាក់ ពេលណាទើបកញ្ចប់ដំណើរការ?", "When is access activated?"), copy("សូមធ្វើតាមជំហានទូទាត់នៅក្នុងគណនីរបស់អ្នក។ រាល់ការទូទាត់ត្រូវរង់ចាំការបញ្ជាក់ពីធនាគារ ឬការពិនិត្យរួចរាល់ជាមុន ទើបសិទ្ធិកញ្ចប់ត្រូវបានបើកឱ្យប្រើប្រាស់។", "Follow the instructions in your account. Required payments are verified before access is activated; sending payment details is not instant approval.")],
  ];

  const featuredPlanIndex = plans.length >= 2
    ? (() => {
        const premiumIdx = plans.findIndex((p) => p.premiumTemplatesEnabled === true && packagePrice(p, lang) !== null);
        return premiumIdx >= 0 ? premiumIdx : (plans.length >= 3 ? 1 : -1);
      })()
    : -1;

  return <div className="kp-product-page kp-plans-page" lang={lang}>
    <AtelierBackdrop variant="pricing" />
    <header className="kp-page-intro kp-plans-intro">
      <div className="kp-plans-intro-copy">
        {returnTo === "/app/events/new" && (
          <Link className="kp-text-link kp-plans-back-link" to={returnTo}>
            <ArrowLeft size={16} aria-hidden="true" />
            {copy("ត្រឡប់ទៅបង្កើតកម្មវិធី", "Back to event setup")}
          </Link>
        )}
        <p className="kp-page-label kp-page-label--crest">
          <KouprengCrestMark size={18} />
          <ShinyText text={copy("តម្លៃ និងកញ្ចប់សេវាកម្ម", "Packages & pricing")} speed={5.5} />
        </p>
        <h1>
          <BlurText
            text={copy("តម្លៃច្បាស់លាស់\nសម្រាប់ថ្ងៃមង្គលរបស់អ្នក។", "Transparent pricing\nfor memorable celebrations.")}
            trigger="mount"
          />
        </h1>
        <p>{copy("គំរូធៀបកំណត់រចនាបទ រីឯកញ្ចប់កំណត់ចំនួនភ្ញៀវ និងមុខងារគ្រប់គ្រង។ ជ្រើសរើសកញ្ចប់ដែលត្រូវនឹងពិធីរបស់អ្នក ហើយចូលគណនីនៅពេលអ្នកត្រៀមខ្លួនរួចរាល់។", "Compare packages and choose the tier that fits your wedding celebration. Sign in whenever you are ready to checkout.")}</p>
        <Link className="kp-text-link" to="/templates">
          {copy("មើលគំរូធៀបជាមុនសិន", "Explore designs first")}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <SpotlightCard as="ul" className="kp-plans-trust-list" aria-label={copy("ចំណុចទុកចិត្ត", "Service standards")}>
        <li>
          <span className="kp-trust-icon" aria-hidden="true"><Eye size={15} /></span>
          <span>{copy("មើលគំរូធៀបពេញលេញជាមុនបានដោយសេរី", "Preview complete designs before choosing")}</span>
        </li>
        <li>
          <span className="kp-trust-icon" aria-hidden="true"><CreditCard size={15} /></span>
          <span>{copy("ទូទាត់តាម ABA PayWay ដោយមានការផ្ទៀងផ្ទាត់ត្រឹមត្រូវ", "Verified ABA PayWay confirmation")}</span>
        </li>
        <li>
          <span className="kp-trust-icon" aria-hidden="true"><ShieldCheck size={15} /></span>
          <span>{copy("តម្លៃជា USD ឬ KHR ច្បាស់លាស់ គ្មានការបូកថ្លៃបន្ថែមលាក់កំបាំង", "Clear USD or KHR pricing with zero hidden fees")}</span>
        </li>
      </SpotlightCard>
    </header>

    <section className="kp-page-section" aria-label={copy("កញ្ចប់បច្ចុប្បន្ន", "Current packages")}>
      {catalog.status === "loading" && (
        <CardGridSkeleton variant="pricing" label={copy("កំពុងផ្ទុកកញ្ចប់បច្ចុប្បន្ន…", "Loading current packages…")} />
      )}

      {catalog.status === "error" && (
        <div className="kp-page-state" role="alert">
          <h2>{copy("មិនអាចទាញយកព័ត៌មានកញ្ចប់បានទេ", "Packages could not be loaded")}</h2>
          <p>{copy("សូមព្យាយាមម្ដងទៀត ដើម្បីពិនិត្យតម្លៃកញ្ចប់បច្ចុប្បន្ន។", "Try again to load the current offers.")}</p>
          <button className="kp-button" type="button" onClick={reload}>
            {copy("ព្យាយាមម្ដងទៀត", "Try again")}
          </button>
        </div>
      )}

      {catalog.status === "restricted" && (
        <div className="kp-page-state" role="alert">
          <h2>{copy("សូមចូលគណនីជាមុនសិន", "Sign in to check your access")}</h2>
          <p>{copy("មិនអាចពិនិត្យកញ្ចប់សេវាកម្មជាមួយការចូលប្រើប្រាស់បច្ចុប្បន្នបានទេ។", "Your current session cannot view these packages.")}</p>
          <Link className="kp-button" to="/login?next=%2Fpricing">
            {copy("ចូលគណនី", "Sign in")}
          </Link>
        </div>
      )}

      {catalog.status === "ready" && plans.length === 0 && (
        <div className="kp-page-state" role="status">
          <h2>{copy("មិនទាន់មានកញ្ចប់បង្ហាញនៅពេលនេះទេ", "No packages are currently available")}</h2>
          <p>{copy("អ្នកអាចចូលមើលគំរូធៀប ឬទាក់ទងមកក្រុមការងារសម្រាប់ព័ត៌មានបន្ថែម។", "Explore the invitation collection or contact us for more information.")}</p>
          <Link className="kp-text-link" to="/contact">{copy("ទាក់ទងក្រុមការងារ", "Contact the team")}</Link>
        </div>
      )}

      {catalog.status === "ready" && plans.length > 0 && (
        <div className="kp-plan-grid">
          {plans.map((plan, index) => {
            const price = packagePrice(plan, lang);
            const code = String(plan.code || "").toUpperCase();
            const isCurrentPlan = Boolean(currentPlanCode && code && currentPlanCode === code);
            const isFeatured = index === featuredPlanIndex;
            const cardEl = (
              <SpotlightCard
                key={plan.id || index}
                as="article"
                className={`kp-plan-card${isFeatured ? " kp-plan-card--featured" : ""}${isCurrentPlan ? " kp-plan-card--current" : ""}`}
              >
                <div>
                  {isFeatured && <KbachCornerOrnament corner="top-right" size={28} className="kp-plan-corner kp-plan-corner--tr" />}
                  <div className="kp-plan-card-top">
                    <h3>{plan.packageName || plan.code}</h3>
                    {isCurrentPlan ? (
                      <span className="kp-plan-badge kp-plan-badge--current">
                        {copy("កញ្ចប់បច្ចុប្បន្ន", "Current plan")}
                      </span>
                    ) : isFeatured ? (
                      <span className="kp-plan-badge">
                        <ShinyText text={copy("ពេញនិយម", "Signature")} />
                      </span>
                    ) : null}
                  </div>
                  <p className={`kp-plan-price${price === null ? " kp-plan-price--missing" : String(price).length > 10 ? " kp-plan-price--long" : ""}`}>{price ?? copy("តម្លៃមិនទាន់មាន", "Price unavailable")}</p>
                  <p className="kp-plan-lead">{plan.description}</p>
                </div>
                <dl>
                  {rows.filter(([key]) => plan[key] != null).map(([key, label, boolean]) => {
                    const isExcluded = Boolean(boolean && plan[key] === false);
                    return (
                      <div key={key} className={isExcluded ? "kp-plan-feature--muted" : undefined}>
                        <dt>{label}</dt>
                        <dd>{value(plan, key, boolean)}</dd>
                      </div>
                    );
                  })}
                </dl>
                <Link
                  to={planActionUrl(plan, price)}
                  className={`kp-button${price === null && !isFeatured ? " kp-button--outline" : ""}`}
                >
                  {planActionLabel(price)}
                </Link>
              </SpotlightCard>
            );

            return (
              <FadeContent key={plan.id || index} blur={false} delay={Math.min(index * 0.06, 0.2)} className="kp-plan-reveal">
                {isFeatured ? (
                  <StarBorder radius="16px" speed={8}>
                    {cardEl}
                  </StarBorder>
                ) : (
                  cardEl
                )}
              </FadeContent>
            );
          })}
        </div>
      )}
    </section>

    {catalog.status === "ready" && plans.length > 0 && (
      <section className="kp-page-section kp-plan-compare" aria-labelledby="kp-compare-title">
        <div className="kp-page-section-head">
          <h2 id="kp-compare-title">{copy("ប្រៀបធៀបមុខងារលម្អិតនៃកញ្ចប់នីមួយៗ", "Compare the details")}</h2>
          <p>{copy("ទិន្នន័យមុខងារ និងចំនួនកំណត់ខាងក្រោម យកចេញពីកញ្ចប់សេវាកម្មបច្ចុប្បន្ន។", "Features and limits below come from the current package catalog.")}</p>
        </div>
        <div className="kp-compare-table" tabIndex={0} role="region" aria-labelledby="kp-compare-title">
          <table>
            <caption className="sr-only">{copy("តារាងប្រៀបធៀបកញ្ចប់", "Package feature comparison")}</caption>
            <thead>
              <tr>
                <th scope="col">{copy("ព័ត៌មាន", "Details")}</th>
                {plans.map((plan, index) => (
                  <th scope="col" key={plan.id || index} className={index === featuredPlanIndex ? "kp-compare-col--featured" : undefined}>
                    {plan.packageName || plan.code}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([key, label, boolean]) => (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  {plans.map((plan, index) => (
                    <td key={plan.id || index} className={index === featuredPlanIndex ? "kp-compare-col--featured" : undefined}>
                      <span>{value(plan, key, boolean)}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="kp-compare-mobile">
          {plans.map((plan, index) => (
            <details key={plan.id || index}>
              <summary>{plan.packageName || plan.code}</summary>
              <dl>
                {rows.map(([key, label, boolean]) => (
                  <div key={key}>
                    <dt>{label}</dt>
                    <dd>{value(plan, key, boolean)}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </div>
      </section>
    )}

    <div className="kp-chapter-divider kp-pricing-divider" aria-hidden="true"><CeremonialDivider /></div>

    <section className="kp-page-section kp-price-factors-section" aria-label={copy("ជំហានជ្រើសរើស", "How packages work")}>
      <PricingFactors copy={copy} />
    </section>

    <section className="kp-page-section kp-access-note">
      <div>
        <p className="kp-page-label">{copy("ព័ត៌មានអំពីសិទ្ធិប្រើប្រាស់", "Understanding access")}</p>
        <h2>{copy("មើលគំរូធៀបដោយសេរី។\nពិនិត្យសិទ្ធិឱ្យច្បាស់មុនទូទាត់។", "Explore the design.\nReview your access.")}</h2>
        <p>{copy("គំរូធៀប និងកញ្ចប់សេវាកម្មមានលក្ខខណ្ឌរៀងៗខ្លួន។ សូមពិនិត្យព័ត៌មានក្នុងគណនីរបស់អ្នកមុនពេលបង្កើតធៀប ឬបញ្ជាក់ការបង់ប្រាក់។", "Invitation designs and service packages have their own access details. Review your account information before creating an invitation or confirming a payment.")}</p>
      </div>
      <div className="kp-page-faq">
        <Accordion type="single" collapsible defaultValue="item-0">
          {questions.map(([question, answer], idx) => (
            <AccordionItem key={question} value={`item-${idx}`}>
              <AccordionTrigger>{question}</AccordionTrigger>
              <AccordionContent>{answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>

    <SpotlightCard as="section" className="kp-guidance-strip">
      <KbachCornerOrnament corner="top-left" size={26} className="kp-guidance-corner kp-guidance-corner--tl" />
      <div>
        <h2>{copy("មិនប្រាកដថាកញ្ចប់ណាត្រូវនឹងកម្មវិធីរបស់អ្នកមែនទេ?", "Planning something specific?")}</h2>
        <p>{copy("ប្រាប់យើងអំពីចំនួនភ្ញៀវ និងតម្រូវការពិធីរបស់អ្នក ដើម្បីទទួលបានការណែនាំ។", "Tell us about your event and the tools you need.")}</p>
      </div>
      <Magnet strength={0.18} maxOffset={6}>
        <Link to="/contact" className="kp-button kp-button--outline">
          {copy("ទាក់ទងក្រុមការងារ", "Contact the team")}
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </Magnet>
    </SpotlightCard>
  </div>;
}
