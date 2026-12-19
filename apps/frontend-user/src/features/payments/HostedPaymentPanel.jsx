import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Check, CircleHelp, Clock3, Copy, Landmark, ReceiptText, RefreshCw, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { packagePrice } from "../marketing/model/packagePresentation";
import { hostedPaymentStage, hostedPaymentUrl } from "./hostedPayment";
import PaymentRecovery from "./PaymentRecovery";
import "./HostedPaymentPanel.css";

function remainingSeconds(deadline) {
  return Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : null;
}

function Countdown({ deadline, onEnd, locale }) {
  const [seconds, setSeconds] = useState(() => remainingSeconds(deadline));
  useEffect(() => {
    const tick = () => {
      const seconds = remainingSeconds(deadline);
      setSeconds(seconds);
      if (seconds === 0) onEnd();
    };
    const timer = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(timer);
  }, [deadline, onEnd]);

  const number = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  return <bdi role="timer" className="kp-hosted-countdown">{number.format(Math.floor(seconds / 60))}:{number.format(seconds % 60)}</bdi>;
}

export default function HostedPaymentPanel({
  order, status, title, checking, hasConnectionError, onRefresh, onRequestReview, requestingReview, onCancel, paidAction, headingLevel = "h1",
}) {
  const lang = useLanguageStore((state) => state.lang);
  const copy = (km, en) => lang === "en" ? en : km;
  const locale = copy("km-KH", "en-US");
  const [copied, setCopied] = useState(null);
  const [expiredDeadline, setExpiredDeadline] = useState(null);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState(false);
  const deadline = Date.parse(order.expiresAt || order.checkout?.expiresAt);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const stage = hostedPaymentStage(status);
  const expired = stage === "pending" && (expiredDeadline === deadline || remainingSeconds(deadline) === 0);
  const currentStage = expired ? "expired" : stage;
  const paid = currentStage === "paid";
  const abaReference = currentStage === "pending" && /^KPR-(?:EVT|SUB)/.test(order.paymentNote || "");
  const reference = abaReference ? order.paymentNote : order.orderCode;
  const amount = packagePrice({ price: order.amount, currency: order.currency }, lang);
  const bankUrl = currentStage === "pending" && amount && hostedPaymentUrl(order);
  const review = ["review", "verifying"].includes(currentStage);
  const markExpired = useCallback(() => setExpiredDeadline(deadline), [deadline]);
  const statusCopy = {
    pending: [copy("រង់ចាំការទូទាត់", "Awaiting payment"), copy("បន្តការទូទាត់នៅគេហទំព័រ ABA PayWay។ សូមត្រឡប់មកទីនេះដើម្បីពិនិត្យការបញ្ជាក់។", "Complete your payment on ABA PayWay. Return here to check for confirmation.")],
    review: [copy("ត្រូវការពិនិត្យការទូទាត់", "Payment under review"), copy("កំពុងរង់ចាំការផ្ទៀងផ្ទាត់កំណត់ត្រាពីធនាគារ។ សូមកុំទូទាត់ម្ដងទៀត។", "Waiting for verification of the bank record. Please avoid paying again.")],
    verifying: [copy("កំពុងផ្ទៀងផ្ទាត់", "Verifying payment"), copy("ការទូទាត់របស់អ្នកកំពុងត្រូវបានផ្ទៀងផ្ទាត់។ សូមរង់ចាំការបញ្ជាក់។", "Your payment is being checked. Please wait for confirmation.")],
    paid: [copy("បានផ្ទៀងផ្ទាត់ការទូទាត់", "Payment verified"), copy("បង្កាន់ដៃរបស់អ្នករួចរាល់ហើយ។", "Your receipt is ready.")],
    expired: [copy("ការបញ្ជាទិញផុតកំណត់", "Checkout window ended"), copy("បើអ្នកបានទូទាត់ សូមរក្សាបង្កាន់ដៃ ABA ហើយពិនិត្យស្ថានភាពមុនពេលបង់ម្ដងទៀត។", "If you already paid, keep your ABA receipt and check the payment status before paying again.")],
    cancelled: [copy("បានបិទការបញ្ជាទិញ", "Checkout closed"), copy("បើអ្នកបានទូទាត់ សូមទាក់ទងជំនួយដើម្បីពិនិត្យការផ្ទេរប្រាក់។", "If you already paid, contact support to check the transfer.")],
    failed: [copy("ការបញ្ជាទិញមិនបានបញ្ចប់", "Checkout did not complete"), copy("សូមទាក់ទងជំនួយ បើប្រាក់ត្រូវបានដកពីគណនីរបស់អ្នក។", "Contact support if your account was charged.")],
    unavailable: [copy("មិនទាន់មានស្ថានភាពទូទាត់", "Payment status unavailable"), copy("សូមពិនិត្យស្ថានភាពឡើងវិញ ឬទាក់ទងជំនួយ។", "Check the status again or contact support.")],
  };
  const [statusLabel, statusDescription] = statusCopy[currentStage];
  const StatusIcon = paid ? ShieldCheck : review ? ReceiptText : Clock3;
  const Heading = headingLevel;

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const closeCheckout = async () => {
    setClosing(true);
    setCloseError(false);
    try {
      await onCancel();
    } catch {
      setCloseError(true);
    } finally {
      setClosing(false);
    }
  };

  return (
    <section className="kp-hosted" lang={lang} data-stage={currentStage}>
      <div className="kp-hosted-summary">
        <div className="kp-hosted-brand"><Landmark size={18} aria-hidden="true" />KoupReng Pay</div>
        <Heading>{title}</Heading>
        <dl className="kp-hosted-order">
          <div>
            <dt>{paid ? copy("ចំនួនបានទូទាត់", "Amount paid") : copy("ចំនួនត្រូវទូទាត់", "Order amount")}</dt>
            <dd className="kp-hosted-amount">
              <bdi>{amount || copy("មិនទាន់មាន", "Unavailable")}</bdi>{amount && <span>{order.currency}</span>}
            </dd>
          </div>
          {order.merchantName && <div><dt>{copy("អ្នកទទួល", "Merchant")}</dt><dd>{order.merchantName}</dd></div>}
          <div className="kp-hosted-reference">
            <dt>{copy("លេខកូដបញ្ជាទិញ", "Order reference")}</dt>
            <dd>
              <bdi>{reference}</bdi>
              <button type="button" className="kp-hosted-copy" onClick={copyReference}>
                {copied === true ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copy("ចម្លង", "Copy")}
              </button>
            </dd>
          </div>
        </dl>
        <span className="sr-only" role="status">{copied === true
          ? copy("បានចម្លងលេខកូដ។", "Order reference copied.")
          : copied === false ? copy("សូមចម្លងលេខកូដដោយខ្លួនឯង។", "Select and copy the order reference.") : ""}</span>
      </div>
      <div className="kp-hosted-action">
        <div className="kp-hosted-status" role="status">
          <StatusIcon size={21} aria-hidden="true" />
          <div><strong>{statusLabel}</strong><p>{statusDescription}</p></div>
        </div>
        <ol className="kp-hosted-progress" aria-label={copy("ដំណើរការទូទាត់", "Payment progress")}>
          <li data-complete="true"><Check size={15} aria-hidden="true" />{copy("បានបង្កើតការបញ្ជាទិញ", "Order created")}</li>
          <li aria-current={currentStage === "pending" || review ? "step" : undefined} data-complete={paid || undefined}>{copy("ការទូទាត់ និងផ្ទៀងផ្ទាត់", "Payment and verification")}</li>
          <li aria-current={paid ? "step" : undefined} data-complete={paid || undefined}>{copy("បង្កាន់ដៃរួចរាល់", "Receipt ready")}</li>
        </ol>
        {currentStage === "pending" && (
          <div className="kp-hosted-bank">
            {bankUrl ? <>
              {abaReference && <p>{copy("ចម្លងលេខយោងខាងលើ ហើយបញ្ចូលវាក្នុងប្រអប់ Remark របស់ ABA។ ប្រសិនបើ ABA មិនបង្ហាញប្រអប់នេះ សូមកុំទូទាត់។", "Paste the reference above into ABA’s Remark field. If ABA does not show that field, stop before paying.")}</p>}
              <p>{copy("ពិនិត្យអ្នកទទួល ចំនួន និងរូបិយប័ណ្ណក្នុង ABA មុនបញ្ជាក់ការទូទាត់។ រក្សាទុកលេខយោងប្រតិបត្តិការរបស់ ABA។", "Check the merchant, amount, and currency in ABA before paying. Keep your ABA transaction reference.")}</p>
              <a className="kp-hosted-button primary" href={bankUrl} target="_blank" rel="noopener noreferrer">
                {copy("បើក ABA PayWay", "Open ABA PayWay")}<ArrowUpRight size={18} aria-hidden="true" />
                <span className="sr-only">{copy(" (បើកផ្ទាំងថ្មី)", " (opens in a new tab)")}</span>
              </a>
            </> : <p role="status">{copy("តំណទូទាត់មិនទាន់មានទេ។ សូមពិនិត្យស្ថានភាព ឬទាក់ទងជំនួយ។", "The checkout link is unavailable. Check the status or contact support.")}</p>}
            {Number.isFinite(deadline) && <p className="kp-hosted-deadline">{copy("ពេលនៅសល់សម្រាប់ការបញ្ជាទិញ", "Order time remaining")} <Countdown key={deadline} deadline={deadline} onEnd={markExpired} locale={locale} /></p>}
          </div>
        )}
        {(!online || hasConnectionError) && <p className="kp-hosted-connection" role="alert">{copy("មិនអាចពិនិត្យព័ត៌មានថ្មីបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្ដងទៀត។", "Could not check for updates. Check your connection and try again.")}</p>}
        <div className="kp-hosted-tools">
          {paid ? <><Link className="kp-hosted-button primary" to={`/app/payments/${encodeURIComponent(order.orderCode)}`}>
            <ReceiptText size={17} aria-hidden="true" />{copy("មើលបង្កាន់ដៃ", "View receipt")}
          </Link>{paidAction}</> : <>
            <button type="button" className="kp-hosted-button" onClick={onRefresh} disabled={checking || !online}>
              <RefreshCw size={16} className={checking ? "kp-hosted-checking" : undefined} aria-hidden="true" />{checking ? copy("កំពុងពិនិត្យ…", "Checking…") : copy("ពិនិត្យស្ថានភាព", "Check order status")}
            </button>
            {currentStage === "pending" && !abaReference && onRequestReview && <button type="button" className="kp-hosted-button" onClick={onRequestReview} disabled={requestingReview || checking || !online}>
              {requestingReview ? copy("កំពុងស្នើពិនិត្យ…", "Requesting review…") : copy("ស្នើពិនិត្យការទូទាត់", "Request payment review")}
            </button>}
          </>}
          <Link className="kp-hosted-button" to="/contact"><CircleHelp size={16} aria-hidden="true" />{copy("ជំនួយការទូទាត់", "Payment support")}</Link>
        </div>
        {!paid && <PaymentRecovery key={order.orderCode} orderCode={order.orderCode}
          online={online} copy={copy} onRefresh={onRefresh} />}
        {currentStage === "pending" && Number.isFinite(deadline) && onCancel && (
          <details className="kp-hosted-close">
            <summary>{copy("បិទការបញ្ជាទិញ", "Close checkout")}</summary>
            <p>{copy("វាបិទការបញ្ជាទិញនៅ KoupReng ប៉ុណ្ណោះ។ បើអ្នកបានទូទាត់ សូមទាក់ទងជំនួយ។ ABA គ្រប់គ្រងប្រតិបត្តិការធនាគារ។", "This closes the order in KoupReng. ABA controls bank transfers. If you already paid, contact support.")}</p>
            <button type="button" className="kp-hosted-button" onClick={closeCheckout} disabled={closing || checking || !online}>
              {closing ? copy("កំពុងបិទ…", "Closing…") : copy("បញ្ជាក់ការបិទនៅ KoupReng", "Confirm local closure")}
            </button>
            {closeError && <p role="alert">{copy("មិនអាចបិទការបញ្ជាទិញបានទេ។ សូមពិនិត្យស្ថានភាព។", "Could not close the checkout. Check your order status.")}</p>}
          </details>
        )}
      </div>
    </section>
  );
}
