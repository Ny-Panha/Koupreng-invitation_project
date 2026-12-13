import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import PaymentQrCard from "./PaymentQrCard";
import { statusMessage } from "./paymentStatus";
import { paymentService } from "./paymentService";
import heroBg from "../../assets/icons/background.webp";
import "./PaymentPages.css";
import { packagePrice } from "../marketing/model/packagePresentation";
import { useLanguageStore } from '@/stores/useLanguageStore';
import { templateUsePath } from "../templates/model/templateIdentity";
import HostedPaymentPanel from "./HostedPaymentPanel";
import { hostedPaymentStage, isHostedPayment } from "./hostedPayment";

function HostedTemplateStatus({ order, onStatusChange, en }) {
  const [checking, setChecking] = useState(false);
  const [requestingReview, setRequestingReview] = useState(false);
  const [hasConnectionError, setHasConnectionError] = useState(false);
  const inFlight = useRef(false);
  const { orderCode } = order;
  const refreshStatus = useCallback(async (requestReview = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (requestReview) setRequestingReview(true);
    else setChecking(true);
    try {
      if (requestReview) await paymentService.claimPayment(orderCode);
      const latest = await paymentService.getTemplateOrder(orderCode);
      if (latest?.orderCode !== orderCode || !latest.status || !isHostedPayment(latest)) throw new Error("Invalid checkout response");
      onStatusChange((current) => current?.orderCode === orderCode && current.status !== "PAID" &&
        (current.status !== "CANCELLED" || latest.status === "PAID") ? latest : current);
      setHasConnectionError(false);
    } catch {
      setHasConnectionError(true);
    } finally {
      inFlight.current = false;
      setRequestingReview(false);
      setChecking(false);
    }
  }, [orderCode, onStatusChange]);

  useEffect(() => {
    if (!["pending", "review", "verifying"].includes(hostedPaymentStage(order.status))) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) void refreshStatus();
    }, 12000);
    return () => window.clearInterval(timer);
  }, [order.status, refreshStatus]);

  const cancelCheckout = async () => {
    const latest = await paymentService.cancelCheckout(orderCode);
    if (latest?.orderCode !== orderCode || latest.status !== "CANCELLED") throw new Error("Checkout closure unavailable");
    onStatusChange((current) => current?.orderCode === orderCode && current.status !== "PAID"
      ? { ...current, status: latest.status, checkoutUrl: null, paymentLink: null } : current);
  };

  return <main className="kp-hosted-page">
    <nav className="kp-hosted-page-nav" aria-label={en ? "Checkout navigation" : "ជម្រើសការទូទាត់"}>
      <Link to="/templates/browse"><ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />{en ? "Back to templates" : "ត្រឡប់ទៅមើលគំរូ"}</Link>
      <Link to="/app/payments">{en ? "Payment history" : "ប្រវត្តិការទូទាត់"}</Link>
    </nav>
    <HostedPaymentPanel
      order={order}
      title={order.templateName || (en ? "Template payment" : "ការទូទាត់គំរូ")}
      status={order.status}
      checking={checking || requestingReview}
      hasConnectionError={hasConnectionError}
      onRefresh={() => refreshStatus()}
      onRequestReview={() => refreshStatus(true)}
      requestingReview={requestingReview}
      onCancel={cancelCheckout}
      paidAction={order.templateId && <Link className="kp-hosted-button" to={templateUsePath(order.templateId, true)}>
        {en ? "Use template" : "ប្រើគំរូនេះ"}
      </Link>}
    />
  </main>;
}

export default function PaymentStatusPage() {
  const en = useLanguageStore(state => state.lang) === 'en';
  const navigate = useNavigate();
  const { orderCode } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleRetry = async () => {
    if (!order?.templateId || !order.templateName || !order.packageName || packagePrice({ price: order.amount, currency: order.currency }, "en") === null) {
      setError("Could not verify this offer. Open the template catalog before starting another order.");
      return;
    }
    try {
      setLoading(true);
      const response = await paymentService.createStaticPaymentOrder({
        templateId: order.templateId,
        templateName: order.templateName,
        packageName: order.packageName,
        amount: order.amount,
        currency: order.currency,
      });
      navigate(`/payments/${response.orderCode}/status`, { replace: true });
      setOrder(response);
    } catch (err) {
      setError(err.message || "Failed to generate new payment order");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true); setOrder(null); setError("");
    paymentService
      .getTemplateOrder(orderCode)
      .then((data) => {
        if (!data || Array.isArray(data) || data.orderCode !== orderCode || !data.status) throw new Error("Payment details are unavailable. Check your payment history or try again.");
        if (active) {
          setOrder(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Could not load payment status");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [orderCode]);

  if (isHostedPayment(order) && order.orderCode === orderCode) {
    return <HostedTemplateStatus key={orderCode} order={order} onStatusChange={setOrder} en={en} />;
  }

  return (
    <div className="checkout-theme-wrapper">
      {/* Background Decor */}
      <div
        className="checkout-bg"
        style={{ backgroundImage: `url(${heroBg})` }}
      >
        <div className="checkout-overlay"></div>
      </div>

      <main className="checkout-main-container" style={{ maxWidth: "860px" }}>
        {/* Navigation Bar */}
        <div className="checkout-nav-bar">
          <Link className="checkout-back-btn" to="/templates/browse">
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{en ? 'Back to templates' : 'ត្រឡប់ទៅមើលគំរូ'}</span>
          </Link>
          <div className="checkout-secure-tag">
            <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{en ? 'Payment verification' : 'ការផ្ទៀងផ្ទាត់ការទូទាត់'}</span>
          </div>
        </div>

        {/* Hero Header */}
        <header className="checkout-header">
          <span className="checkout-kicker">
            <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" /> {en ? 'Payment status' : 'ស្ថានភាពការទូទាត់'}
          </span>
          <h1 className="checkout-title">
            {en ? 'Review your payment' : 'ពិនិត្យការទូទាត់របស់អ្នក'}
          </h1>
          <div className="checkout-divider">
            <span></span>
            <div className="diamond"></div>
            <span></span>
          </div>
          <p className="checkout-subtitle">
            {order
              ? statusMessage(order.status, en ? 'en' : 'km')
              : en ? 'Check your payment details' : 'សូមពិនិត្យព័ត៌មានការទូទាត់'}
          </p>
        </header>

        {loading && (!order ? <PageSkeleton /> : <LoadingRegion label={en ? 'Updating payment details…' : 'កំពុងធ្វើបច្ចុប្បន្នភាពការទូទាត់…'} />)}

        {error && (
          <div className="checkout-alert-error" role="alert">
            <span>⚠️ {error}</span>
            <Link to="/app/payments">{en ? 'Payment history' : 'ប្រវត្តិការទូទាត់'}</Link>
          </div>
        )}

        {order && <PaymentQrCard order={order} onStatusChange={setOrder} onRetry={handleRetry} />}

        <div className="payment-footer-links">
          <Link to="/app/events">{en ? 'My events' : 'ព្រឹត្តិការណ៍របស់ខ្ញុំ'}</Link>
          <span>•</span>
          <Link to="/templates/browse">{en ? 'Browse templates' : 'ស្វែងរកគំរូសំបុត្រអញ្ជើញ'}</Link>
        </div>
      </main>
    </div>
  );
}
