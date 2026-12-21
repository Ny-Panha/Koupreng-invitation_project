import { useEffect, useState } from "react";
import { paymentService } from "./paymentService";

const retryable = new Set(["WAITING_FOR_EVIDENCE", "EVIDENCE_RECEIVED"]);
const states = new Set(["READY", "WAITING_FOR_EVIDENCE", "EVIDENCE_RECEIVED"]);

export default function PaymentRecovery({ orderCode, online, copy, onRefresh }) {
  const [state, setState] = useState(null);
  const [transactionId, setTransactionId] = useState("");
  const [approvalCode, setApprovalCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const watching = retryable.has(state);

  useEffect(() => {
    if (typeof paymentService.recoveryStatus !== "function" || !online) return;
    let active = true;
    let checking = false;
    const read = async () => {
      if (checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const next = await paymentService.recoveryStatus(orderCode);
        if (active) setState(next);
      } catch { /* The next visible poll can retry without another receipt submission. */ }
      finally { checking = false; }
    };
    void read();
    const interval = watching ? window.setInterval(read, 12000) : null;
    return () => { active = false; if (interval != null) window.clearInterval(interval); };
  }, [orderCode, online, watching]);

  useEffect(() => {
    if (state === "PAID") void onRefresh();
  }, [state, onRefresh]);

  if (!states.has(state)) return null;
  const submit = async (event) => {
    event.preventDefault();
    if (saving || !online) return;
    setSaving(true);
    setError(false);
    try {
      const next = await paymentService.submitRecovery(orderCode, { transactionId, approvalCode });
      setTransactionId("");
      setApprovalCode("");
      setState(next);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };
  return (
    <details className="kp-hosted-close kp-payment-recovery">
      <summary>{copy("ស្វែងរកប្រតិបត្តិការ ABA", "Find my ABA payment")}</summary>
      <p>{copy("ប្រើលេខប្រតិបត្តិការ និងលេខអនុម័តដែលមានលើបង្កាន់ដៃ ABA។", "Use the transaction ID and approval code printed on your ABA receipt.")}</p>
      <form onSubmit={submit}>
        <label>{copy("លេខប្រតិបត្តិការ", "Transaction ID")}
          <input required inputMode="numeric" pattern="[0-9]{1,32}" maxLength={32} autoComplete="off"
            value={transactionId} onChange={event => setTransactionId(event.target.value)} />
        </label>
        <label>{copy("លេខអនុម័ត (APV)", "Approval code (APV)")}
          <input required inputMode="numeric" pattern="[0-9]{1,32}" maxLength={32} autoComplete="off"
            value={approvalCode} onChange={event => setApprovalCode(event.target.value)} />
        </label>
        <button className="kp-hosted-button" type="submit" disabled={saving || !online}>
          {saving ? copy("កំពុងរក្សាទុក…", "Saving…") : copy("ស្វែងរកការទូទាត់", "Look up payment")}
        </button>
      </form>
      {error && <p role="alert">{copy("មិនអាចរក្សាទុកបានទេ។ សូមសាកល្បងម្ដងទៀត។", "Could not save the lookup. Please try again.")}</p>}
      <p role="status">
        {state === "WAITING_FOR_EVIDENCE" && copy("កំពុងរង់ចាំព័ត៌មានត្រូវគ្នាពី ABA។ យើងនឹងបន្តពិនិត្យ។", "Waiting for a matching ABA alert. We’ll keep checking.")}
        {state === "EVIDENCE_RECEIVED" && copy("បានទទួលព័ត៌មានត្រូវគ្នាពី ABA។ ការទូទាត់កំពុងរង់ចាំការផ្ទៀងផ្ទាត់។ សូមកុំបង់ម្ដងទៀត។", "We found a matching ABA alert. Verification is still pending. Please avoid paying again.")}
      </p>
    </details>
  );
}
