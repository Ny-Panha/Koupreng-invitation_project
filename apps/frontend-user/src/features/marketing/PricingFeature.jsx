import { useEffect, useState } from "react";
import { CardGridSkeleton } from '@/shared/ui/LoadingState';
import { Link } from "react-router-dom";
import { Check, Minus, ArrowUpRight, Languages, Send, UsersRound, MapPin, ShieldCheck } from "lucide-react";
import { useAuth } from "../auth/hooks/useAuth";
import { useLanguageStore } from "../../stores/useLanguageStore";
import PricingFactors from "./components/PricingFactors";
import { packagePrice, packageLimit } from "./model/packagePresentation";
import { usePackageCatalog } from "./model/usePackageCatalog";
import subscriptionService from "../subscriptions/subscriptionService";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/shared/ui/vendor";
import "./MarketingPages.css";

export default function PricingFeature() {
  const lang = useLanguageStore(state => state.lang);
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
    ["maxInvitations", copy("ចំនួនសន្លឹកការ", "Invitations")],
    ["maxGuestsPerInvitation", copy("ភ្ញៀវក្នុងមួយសន្លឹកការ", "Guests per invitation")],
    ["durationDays", copy("រយៈពេល (ថ្ងៃ)", "Duration (days)")],
    ["premiumTemplatesEnabled", copy("សិទ្ធិគំរូប្រណិត", "Premium template access"), true],
    ["seatingEnabled", copy("ការរៀបចំកន្លែងអង្គុយ", "Seating management"), true],
    ["qrCheckInEnabled", copy("ស្កេនចូលពិធី", "QR check-in"), true],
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
    if (price === null) return copy("សួរអំពីកញ្ចប់នេះ", "Ask about this package");
    if (isAuthenticated) return copy("មើលកញ្ចប់ និងសិទ្ធិប្រើប្រាស់", "View package & eligibility");
    return copy("ចូលគណនីដើម្បីជ្រើសរើស", "Sign in to select package");
  };

  const questions = [
    [copy("តើការមើលគំរូផ្តល់សិទ្ធិប្រណិតទេ?", "Does a preview include premium access?"), copy("ការមើលគំរូជួយអ្នកស្វែងយល់ពីរចនាបទ។ សិទ្ធិប្រើប្រាស់គំរូប្រណិតត្រូវពិនិត្យតាមគណនី និងការបញ្ជាក់ការទូទាត់។", "A preview helps you explore the design. Premium access is checked against your account and confirmed payment.")],
    [copy("កញ្ចប់ និងគំរូប្រណិតខុសគ្នាដូចម្តេច?", "How do packages and individual designs differ?"), copy("កញ្ចប់កំណត់រយៈពេល កម្រិតប្រើប្រាស់ និងមុខងារដែលរួមបញ្ចូល។ ការទិញគំរូប្រណិតមួយមានការពិនិត្យសិទ្ធិ និងទំព័រទូទាត់របស់វា។ សូមពិនិត្យព័ត៌មានមុនបញ្ជាក់។", "A package defines duration, limits and included tools. An individual premium design has its own access and checkout checks. Review the details before confirming.")],
    [copy("ពេលណាសិទ្ធិត្រូវបានបើក?", "When is access activated?"), copy("ធ្វើតាមការណែនាំក្នុងគណនីរបស់អ្នក។ ការទូទាត់ដែលតម្រូវត្រូវបានពិនិត្យ និងបញ្ជាក់ មុនបើកសិទ្ធិ។ ការផ្ញើព័ត៌មានទូទាត់មិនមែនជាការបញ្ជាក់ភ្លាមៗទេ។", "Follow the instructions in your account. Required payments are verified before access is activated; sending payment details is not instant approval.")],
  ];

  const includedEverywhere = [
    [Languages, copy("ភាសាខ្មែរ និងអង់គ្លេស", "Khmer & English"), copy("ប្តូរភាសាងាយស្រួលសម្រាប់ភ្ញៀវគ្រប់រូប", "Seamless bilingual view for every guest")],
    [Send, copy("ចែករំលែក Telegram & Web", "Telegram & Web links"), copy("ផ្ញើតំណភ្ជាប់ផ្ទាល់ខ្លួនក្នុងមួយវិនាទី", "Share personalized links in seconds")],
    [UsersRound, copy("តាមដានចម្លើយ RSVP ផ្ទាល់", "Live RSVP tracking"), copy("ដឹងចំនួនភ្ញៀវចូលរួមភ្លាមៗ", "Know confirmed guests in real time")],
    [MapPin, copy("ផែនទី និងកម្មវិធីពិធី", "Schedule & Google Maps"), copy("បង្ហាញម៉ោង និងទីតាំងពិធីច្បាស់លាស់", "Clear ceremony timeline and directions")],
  ];

  return <div className="kp-product-page kp-plans-page" lang={lang}>
    <header className="kp-page-intro kp-plans-masthead">
      <div>
        <p className="kp-hero-kicker">
          <span className="kp-hero-kicker-rule" aria-hidden="true" />
          <span>{copy("កញ្ចប់ និងសិទ្ធិប្រើប្រាស់", "Packages & pricing")}</span>
        </p>
        <h1>{copy("តម្លៃច្បាស់លាស់\nសម្រាប់ថ្ងៃពិសេសរបស់អ្នក។", "Transparent pricing\nfor memorable celebrations.")}</h1>
      </div>
      <div className="kp-plans-masthead-side">
        <p>{copy("ជ្រើសរើសកញ្ចប់ដែលស័ក្តិសមនឹងចំនួនភ្ញៀវ និងមុខងារពិធីរបស់អ្នក។", "Compare packages and choose the tier that fits your celebration. Sign in whenever you are ready to checkout.")}</p>
        <Link className="kp-text-link" to="/templates">
          {copy("ស្វែងរកគំរូជាមុន", "Explore designs first")}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </header>

    <section className="kp-page-section kp-plans-catalog-section" aria-label={copy("កញ្ចប់បច្ចុប្បន្ន", "Current packages")}>
      {catalog.status === "loading" && (
        <CardGridSkeleton variant="pricing" label={copy("កំពុងផ្ទុកកញ្ចប់បច្ចុប្បន្ន…", "Loading current packages…")} />
      )}

      {catalog.status === "error" && (
        <div className="kp-page-state kp-page-state--inline" role="alert">
          <div>
            <h2>{copy("មិនអាចផ្ទុកកញ្ចប់បាន", "Packages could not be loaded")}</h2>
            <p>{copy("សូមសាកម្ដងទៀត ដើម្បីមើលព័ត៌មានបច្ចុប្បន្ន។", "Try again to load the current offers.")}</p>
          </div>
          <button className="kp-button" type="button" onClick={reload}>
            {copy("សាកម្ដងទៀត", "Try again")}
          </button>
        </div>
      )}

      {catalog.status === "restricted" && (
        <div className="kp-page-state kp-page-state--inline" role="alert">
          <div>
            <h2>{copy("ត្រូវការចូលគណនីឡើងវិញ", "Sign in to check your access")}</h2>
            <p>{copy("មិនអាចមើលកញ្ចប់ដោយប្រើសម័យគណនីនេះបានទេ។", "Your current session cannot view these packages.")}</p>
          </div>
          <Link className="kp-button" to="/login?next=%2Fpricing">
            {copy("ចូលគណនី", "Sign in")}
          </Link>
        </div>
      )}

      {catalog.status === "ready" && plans.length === 0 && (
        <div className="kp-page-state kp-page-state--inline" role="status">
          <div>
            <h2>{copy("មិនទាន់មានកញ្ចប់បច្ចុប្បន្នទេ", "No packages are currently available")}</h2>
            <p>{copy("អ្នកអាចមើលគំរូ ឬទាក់ទងក្រុមការងារសម្រាប់ព័ត៌មានបន្ថែម។", "Explore the invitation collection or contact us for more information.")}</p>
          </div>
          <Link className="kp-text-link" to="/contact">{copy("ទាក់ទងក្រុមការងារ", "Contact the team")}</Link>
        </div>
      )}

      {catalog.status === "ready" && plans.length > 0 && (
        <div className="kp-plan-grid">
          {plans.map((plan, index) => {
            const price = packagePrice(plan, lang);
            const code = String(plan.code || "").toUpperCase();
            const isCurrentPlan = Boolean(currentPlanCode && code && currentPlanCode === code);
            return (
              <article key={plan.id || index} className={`kp-plan-card${isCurrentPlan ? " kp-plan-card--current" : ""}`}>
                <div>
                  <div className="kp-plan-card-top">
                    <h3>{plan.packageName || plan.code}</h3>
                    {isCurrentPlan && (
                      <span className="kp-plan-badge kp-plan-badge--current">
                        {copy("កញ្ចប់បច្ចុប្បន្ន", "Current plan")}
                      </span>
                    )}
                  </div>
                  <p className={`kp-plan-price${price === null ? " kp-plan-price--missing" : String(price).length > 10 ? " kp-plan-price--long" : ""}`}>{price ?? copy("តម្លៃមិនទាន់មាន", "Price unavailable")}</p>
                  <p className="kp-plan-lead">{plan.description}</p>
                </div>
                <dl>
                  {rows.filter(([key, , boolean]) => boolean ? plan[key] === true : plan[key] != null).map(([key, label, boolean]) => (
                    <div key={key}>
                      <dt>{label}</dt>
                      <dd>{value(plan, key, boolean)}</dd>
                    </div>
                  ))}
                </dl>
                <Link
                  to={planActionUrl(plan, price)}
                  className={`kp-button${price === null ? " kp-button--outline" : ""}`}
                >
                  {planActionLabel(price)}
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>

    {catalog.status === "ready" && plans.length > 0 && (
      <section className="kp-page-section kp-plan-compare" aria-labelledby="kp-compare-title">
        <div className="kp-page-section-head">
          <h2 id="kp-compare-title">{copy("ប្រៀបធៀបព័ត៌មានលម្អិត", "Compare the details")}</h2>
          <p>{copy("មុខងារ និងកម្រិតខាងក្រោមគឺជាព័ត៌មានពីកញ្ចប់បច្ចុប្បន្ន។", "Features and limits below come from the current package catalog.")}</p>
        </div>
        <div className="kp-compare-table" tabIndex={0} role="region" aria-labelledby="kp-compare-title">
          <table>
            <caption className="sr-only">{copy("តារាងប្រៀបធៀបកញ្ចប់", "Package feature comparison")}</caption>
            <thead>
              <tr>
                <th scope="col">{copy("ព័ត៌មាន", "Details")}</th>
                {plans.map((plan, index) => <th scope="col" key={plan.id || index}>{plan.packageName || plan.code}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(([key, label, boolean]) => (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  {plans.map((plan, index) => <td key={plan.id || index}><span>{value(plan, key, boolean)}</span></td>)}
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

    <section className="kp-page-section kp-pricing-included" aria-labelledby="kp-included-title">
      <div className="kp-pricing-included-head">
        <h2 id="kp-included-title">{copy("គ្រប់កញ្ចប់រួមបញ្ចូលស្រាប់", "Included with every celebration")}</h2>
        <p className="kp-pricing-trust">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{copy("ទូទាត់តាម KHQR / ABA PayWay · បង់តែម្តងសម្រាប់ពិធីមួយ · គ្មានថ្លៃបន្តប្រចាំខែ", "KHQR & ABA PayWay · One-time payment per event · No recurring fees")}</span>
        </p>
      </div>
      <div className="kp-included-grid">
        {includedEverywhere.map(([Icon, title, desc]) => (
          <div className="kp-included-item" key={title}>
            <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{desc}</p>
          </div>
        ))}
      </div>
    </section>

    <section className="kp-page-section kp-pricing-how" aria-label={copy("របៀបដំណើរការ", "How packages work")}>
      <PricingFactors copy={copy} />
    </section>

    <section className="kp-page-section kp-access-note">
      <div>
        <p className="kp-page-label">{copy("ស្វែងយល់ពីសិទ្ធិប្រើប្រាស់", "Understanding access")}</p>
        <h2>{copy("មើលគំរូដោយសេរី។\nពិនិត្យសិទ្ធិមុនជ្រើសរើស។", "Explore the design.\nReview your access.")}</h2>
        <p>{copy("រចនាបទសន្លឹកការ និងកញ្ចប់សេវាកម្មមានព័ត៌មានសិទ្ធិរបស់វា។ ពិនិត្យព័ត៌មានក្នុងគណនី មុនបង្កើត ឬបញ្ជាក់ការទូទាត់។", "Invitation designs and service packages have their own access details. Review your account information before creating an invitation or confirming a payment.")}</p>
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

    <section className="kp-guidance-strip">
      <div>
        <h2>{copy("ចង់ជ្រើសរើសឱ្យត្រូវតាមពិធីរបស់អ្នក?", "Planning something specific?")}</h2>
        <p>{copy("ប្រាប់យើងអំពីពិធី និងមុខងារដែលអ្នកត្រូវការ។", "Tell us about your event and the tools you need.")}</p>
      </div>
      <Link to="/contact" className="kp-button kp-button--outline">
        {copy("ទាក់ទងក្រុមការងារ", "Contact the team")}
        <ArrowUpRight size={18} aria-hidden="true" />
      </Link>
    </section>
  </div>;
}
