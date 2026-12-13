import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Lock, QrCode, ShieldCheck } from "lucide-react";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { packagePrice } from "../marketing/model/packagePresentation";

import { getTemplateById, KEEP_TEMPLATE_CODE } from "../templates/data/templatesData";
import { templateCatalogService } from "@/features/templates/api/templateCatalogApi";
import { RETIRED_TEMPLATE_CODES } from "@/features/templates/model/catalogPolicy";
import { paymentService } from "./paymentService";
import { checkoutOffer } from "./checkoutOffer";
import { canStartHostedPayment } from "./hostedPayment";
import { usePaymentCapabilities } from "./usePaymentCapabilities";
import heroBg from "../../assets/icons/background.webp";
import "./PaymentPages.css";

export default function TemplateCheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const lang = useLanguageStore(state => state.lang);
  const returnToCandidate = location.state?.returnTo;
  const backTo = typeof returnToCandidate === "string" && returnToCandidate.startsWith("/") && !returnToCandidate.startsWith("//")
    ? returnToCandidate
    : "/templates";
  const copy = useCallback((kh, en) => lang === "en" ? en : kh, [lang]);
  const { templateId = KEEP_TEMPLATE_CODE } = useParams();
  const [catalogList, setCatalogList] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [orderConflict, setOrderConflict] = useState(false);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [payerName, setPayerName] = useState("");
  const [payerAccountLast3, setPayerAccountLast3] = useState("");
  const capabilities = usePaymentCapabilities();
  const attempt = useRef(null);
  const submitting = useRef(false);
  const error = orderError || catalogError;

  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    templateCatalogService
      .list({ force: true })
      .then((templates) => {
        if (active) {
          setCatalogList(
            (templates || []).filter(
              (item) =>
                (!item?.status || String(item.status).toUpperCase() === "ACTIVE") &&
                !RETIRED_TEMPLATE_CODES.has(String(item?.code || item?.slug || "").toLowerCase())
            )
          );
          setCatalogError("");
        }
      })
      .catch((err) => {
        if (active) {
          setCatalogError(err.message || copy("មិនអាចផ្ទុកបញ្ជីគំរូបានទេ។", "Could not load template catalog"));
        }
      })
      .finally(() => {
        if (active) {
          setCatalogLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [catalogRevision, copy]);

  const matchedTemplate = useMemo(() => {
    const fromCatalog = catalogList.find(
      (item) =>
        String(item.id) === String(templateId) ||
        item.code === templateId ||
        item.slug === templateId
    );

    if (fromCatalog) {
      return {
        ...fromCatalog,
        id: fromCatalog.id,
        name: fromCatalog.name,
        image: fromCatalog.thumbnailUrl || "/facebook/all/03-card/cover-card.jpg",
        category: fromCatalog.category || "TRADITIONAL",
        description: fromCatalog.description,
      };
    }

    const fallback = getTemplateById(templateId);

    return {
      id: null,
      name: fallback?.name || "Template unavailable",
      image: fallback?.image || "/facebook/all/03-card/cover-card.jpg",
      category: fallback?.category || "TRADITIONAL",
      description: fallback?.description,
    };
  }, [catalogList, templateId]);

  const checkout = useMemo(
    () => ({
      templateId: matchedTemplate.id,
      templateName: matchedTemplate.name,
      packageName: "Premium",
      ...checkoutOffer(matchedTemplate.id ? matchedTemplate : null, templateId),
    }),
    [matchedTemplate, templateId]
  );

  const hosted = canStartHostedPayment(capabilities, checkout.currency);
  const payerDetailsValid = payerName.trim() && /^[0-9]{3}$/.test(payerAccountLast3);
  const createOrder = async () => {
    if (submitting.current || (hosted && !payerDetailsValid)) return;
    if (!checkout.templateId || !checkout.eligible) {
      setOrderError(copy("បញ្ជីគំរូមិនទាន់មានការផ្ដល់ជូនសកម្មទេ។ សូមផ្ទុកឡើងវិញ ហើយសាកល្បងម្ដងទៀត។", "Template catalog is not available yet. Please refresh and try again."));
      return;
    }
    submitting.current = true;
    setCreating(true);
    setOrderError("");

    try {
      if (hosted && attempt.current?.productId !== checkout.templateId) {
        attempt.current = { productId: checkout.templateId, key: crypto.randomUUID(),
          payerName: payerName.trim(), payerAccountLast3 };
      }
      const activeAttempt = attempt.current?.productId === checkout.templateId ? attempt.current : null;
      let response;
      if (activeAttempt) {
        const session = await paymentService.checkout({ purpose: "TEMPLATE", productId: checkout.templateId,
          payerName: activeAttempt.payerName, payerAccountLast3: activeAttempt.payerAccountLast3 }, activeAttempt.key);
        if (session?.purpose === "TEMPLATE" && session.paymentId) {
          response = { ...session, templateId: checkout.templateId, templateName: session.productName,
            paymentLink: session.checkout?.checkoutUrl };
        }
      } else {
        response = await paymentService.createStaticPaymentOrder(checkout);
      }
      if (!response?.orderCode || !/^[A-Za-z0-9_-]{1,100}$/.test(response.orderCode) || Number(response.templateId) !== Number(checkout.templateId) || !response.status) {
        throw new Error(copy("ម៉ាស៊ីនមេមិនបានបញ្ជាក់ការបញ្ជាទិញទេ។ សូមពិនិត្យប្រវត្តិការទូទាត់ មុនសាកម្ដងទៀត។", "The server did not confirm this order. Check payment history before trying again."));
      }
      const paymentLink = response.paymentLink || "";

      const orderSnapshot = { orderCode: response.orderCode, templateId: response.templateId, templateName: response.templateName,
        packageName: response.packageName, amount: response.amount, currency: response.currency, paymentLink, status: response.status };
      try { sessionStorage.setItem("lastTemplatePaymentOrder", JSON.stringify(orderSnapshot)); }
      catch { /* The confirmed server order remains usable when tab storage is unavailable. */ }

      attempt.current = null;
      navigate(`/payments/${response.orderCode}/status`);

    } catch (err) {
      const status = Number(err?.status || err?.response?.status || 0);
      if ([403, 404, 409].includes(status)) {
        setCatalogRevision((value) => value + 1);
      }
      if (status === 409) {
        setOrderConflict(true);
      }
      setOrderError(err.message || copy("មិនអាចបង្កើតការបញ្ជាទិញបានទេ។", "Could not create payment order"));
    } finally {
      submitting.current = false;
      setCreating(false);
    }
  };

  const amountLabel = checkout.eligible ? packagePrice({price: checkout.amount, currency: checkout.currency}, lang) : null;
  const previewPath = `/templates/${encodeURIComponent(matchedTemplate.code || templateId)}`;
  return <div className="checkout-theme-wrapper">
    <div className="checkout-bg" style={{backgroundImage:`url(${heroBg})`}} aria-hidden="true"><div className="checkout-overlay"/></div>
    <section className="checkout-main-container" aria-busy={creating || catalogLoading}>
      <nav className="checkout-nav-bar" aria-label={copy("ជម្រើសការទូទាត់", "Checkout navigation")}><Link className="checkout-back-btn" to={backTo}><ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true"/>{backTo === "/app/events/new" ? copy("ត្រឡប់ទៅបង្កើតកម្មវិធី", "Back to event setup") : copy("ត្រឡប់ទៅគំរូ", "Back to designs")}</Link><Link to="/app/payments">{copy("ប្រវត្តិការទូទាត់", "Payment history")}</Link></nav>
      <header className="checkout-header"><p className="checkout-kicker">{copy("សិទ្ធិប្រើគំរូ", "Template access")}</p><h1 className="checkout-title">{copy("ពិនិត្យមុនទូទាត់", "Review your template order")}</h1><p className="checkout-subtitle">{copy("ពិនិត្យគំរូ តម្លៃ និងរូបិយប័ណ្ណ។ ការបញ្ជាទិញនឹងត្រូវបង្កើតមុនបង្ហាញតំណទូទាត់។", "Check the design, amount and currency. Your order is created before its payment link is shown.")}</p></header>
      {error && (
        <div className="checkout-alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="checkout-retry-btn"
            disabled={catalogLoading || creating}
            onClick={() => {
              setOrderError("");
              setOrderConflict(false);
              setCatalogError("");
              setCatalogRevision((value) => value + 1);
            }}
            style={{ marginInlineStart: "12px", minHeight: "36px", padding: "6px 12px", borderRadius: "8px", border: "1px solid currentColor", background: "transparent", color: "inherit", fontWeight: 700, cursor: "pointer" }}
          >
            {copy("ផ្ទុកការផ្ដល់ជូនឡើងវិញ", "Refresh offer")}
          </button>
        </div>
      )}
      <div className="checkout-grid-layout">
        <div className="checkout-left-col">
          <article className="checkout-card checkout-template-card"><div className="checkout-template-media"><img src={matchedTemplate.image} alt={checkout.templateName} className="checkout-template-thumb"/></div><div className="checkout-template-info"><h2 className="checkout-template-name">{checkout.templateName}</h2><p>{copy("មើលគំរូនេះ និងពិនិត្យព័ត៌មាន មុនស្នើការបញ្ជាទិញ។", "Preview this design and review its details before creating an order.")}</p><Link to={previewPath}>{copy("មើលគំរូ", "Preview design")}</Link></div></article>
          <article className="checkout-card checkout-method-card"><h2 className="checkout-section-title">{hosted ? <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" /> : <QrCode size={18} strokeWidth={1.75} aria-hidden="true"/>}ABA PayWay</h2><p>{hosted
            ? copy("អ្នកនឹងបន្តការទូទាត់នៅគេហទំព័រ ABA PayWay។ សូមពិនិត្យអ្នកទទួល ចំនួន និងរូបិយប័ណ្ណនៅ ABA។", "Continue on ABA PayWay and check the merchant, amount, and currency before paying.")
            : copy("QR នៅទំព័របន្ទាប់បើកតំណ PayWay។ វាមិនមែនជា KHQR ផ្ទាល់ខ្លួន ដែលកំណត់ចំនួនទឹកប្រាក់ជាមុនទេ។ សូមពិនិត្យអ្នកទទួល ចំនួនទឹកប្រាក់ និងរូបិយប័ណ្ណក្នុង PayWay។", "The QR on the next page opens a PayWay link. It is not a personalized KHQR payload with a locked amount. Check the recipient, amount and currency in PayWay.")}</p><p>{copy("សិទ្ធិប្រើគំរូបើកក្រោយការផ្ទៀងផ្ទាត់ការទូទាត់។", "Template access starts after payment verification.")}</p></article>
        </div>
        <aside className="checkout-card checkout-summary-card"><h2 className="checkout-summary-heading">{copy("សង្ខេបការបញ្ជាទិញ", "Order summary")}</h2><dl className="checkout-summary-rows"><div className="checkout-summary-row"><dt>{copy("គំរូ", "Design")}</dt><dd>{checkout.templateName}</dd></div><div className="checkout-summary-row"><dt>{copy("តម្លៃដែលបានអនុម័ត", "Approved offer")}</dt><dd>{amountLabel || copy("មិនមានការផ្ដល់ជូនបច្ចុប្បន្ន", "Current offer unavailable")}</dd></div></dl><p>{copy("តម្លៃ និងសិទ្ធិប្រើប្រាស់នឹងត្រូវពិនិត្យម្ដងទៀតពេលម៉ាស៊ីនមេបង្កើតការបញ្ជាទិញ។", "The server checks the amount and eligibility again when creating your order.")}</p>
          {hosted && <div className="checkout-payer-fields">
            <label>{copy("ឈ្មោះពេញលើគណនី ABA", "Full ABA account name")}
              <input value={payerName} onChange={event => setPayerName(event.target.value)} maxLength={120} disabled={creating} />
            </label>
            <label>{copy("លេខ ៣ ខ្ទង់ចុងក្រោយនៃគណនី ABA", "Last 3 digits of the ABA account")}
              <input value={payerAccountLast3} onChange={event => setPayerAccountLast3(event.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                inputMode="numeric" maxLength={3} autoComplete="off" disabled={creating} />
            </label>
          </div>}
          <button type="button" className="checkout-pay-btn" disabled={creating || catalogLoading || orderConflict || !checkout.templateId || !checkout.eligible || !amountLabel || (hosted && !payerDetailsValid)} onClick={createOrder}><Lock size={16} strokeWidth={1.75} aria-hidden="true"/>{creating ? copy("កំពុងបង្កើតការបញ្ជាទិញ…", "Creating order…") : catalogLoading ? copy("កំពុងផ្ទុកការផ្ដល់ជូន…", "Loading offer…") : copy("បង្កើតការបញ្ជាទិញ", "Create payment order")}</button>
          {!catalogLoading && !checkout.eligible && <p role="status">{copy("មិនទាន់មានការផ្ដល់ជូនដែលបានអនុម័តសម្រាប់គំរូនេះទេ។ សូមត្រឡប់ទៅគំរូ ឬទាក់ទងក្រុមការងារ។", "An approved offer is unavailable for this design. Return to the catalog or contact support.")}</p>}
          <p className="checkout-guarantee-item"><ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true"/>{copy("សិទ្ធិត្រូវការការផ្ទៀងផ្ទាត់ការទូទាត់", "Access requires verified payment")}</p><Link to="/contact">{copy("ជំនួយការទូទាត់", "Payment help")}</Link>
        </aside>
      </div>
    </section>
  </div>;
}
