import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Layers3, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import api from "../../shared/api/adminService";
import { useResource } from "../../shared/hooks";
import { ActionButton, AdminModal } from "../../shared/ui";
import { formatDateTime } from "../../shared/utils";
import "./customer-access.css";

const emptyCatalog = () => Promise.resolve([]);
const initial = { name: "", email: "", phone: "", password: "", manual: false, plan: "", days: "", startDate: "", reason: "" };

export default function CustomerAccessDialog({ mode, customer, subscriptions = [], onClose, onSaved }) {
  const { lang } = useAdminLanguage();
  const copy = (en, km) => lang === "en" ? en : km;
  const create = mode === "create", reset = mode === "reset", grant = mode === "grant";
  const current = subscriptions.find(item => item.active && item.paymentStatus === "PAID")
    || subscriptions.find(item => item.active);
  const currentGrant = current?.grantSource === "ADMIN_GRANT";
  const scheduled = subscriptions.find(item => item.grantSource === "ADMIN_GRANT" && item.status === "SCHEDULED");
  const [action, setAction] = useState(() => {
    if (!current || currentGrant) return "GRANT_IMMEDIATE";
    if (scheduled) return "REVOKE";
    return current.endDate ? "SCHEDULE_AFTER_CURRENT" : "";
  });
  const [form, setForm] = useState(initial);
  const [receipt, setReceipt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const key = useRef(null);
  const formId = useId();
  const catalog = useResource(reset ? emptyCatalog : api.grantCatalog);
  const catalogPlans = Array.isArray(catalog.data) ? catalog.data : Array.isArray(catalog.data?.plans) ? catalog.data.plans : [];
  const selectedPlan = catalogPlans.find(item => String(item.id ?? item.code) === form.plan);
  const isReplacement = grant && ["GRANT_IMMEDIATE", "SCHEDULE_AFTER_CURRENT"].includes(action);
  const needsReason = reset || (grant && Boolean(action)) || Boolean(form.plan);
  const needsDuration = (grant && Boolean(action) && action !== "REVOKE") || (create && Boolean(form.plan));
  const title = create ? copy("Create customer", "បង្កើតអតិថិជន")
    : reset ? copy("Reset activation", "កំណត់ការធ្វើឱ្យសកម្មឡើងវិញ")
      : copy("Manage subscription access", "គ្រប់គ្រងសិទ្ធិជាវ");
  const icon = create ? UserPlus : reset ? KeyRound : Layers3;
  const planAction = (event) => {
    setAction(event.target.value);
    setForm(old => ({ ...old, days: "", startDate: "" }));
    key.current = null;
    setError("");
  };
  const update = (field) => (event) => {
    setForm(old => ({ ...old, [field]: event.target.value }));
    key.current = null;
  };

  useEffect(() => {
    if (!receipt?.temporaryPassword) return undefined;
    const timeout = setTimeout(() => {
      setReceipt(currentReceipt => currentReceipt ? { ...currentReceipt, temporaryPassword: null } : null);
      setVisible(false);
    }, 120_000);
    return () => clearTimeout(timeout);
  }, [receipt?.temporaryPassword]);

  const submit = async (event) => {
    event.preventDefault();
    if (inFlight.current) return;
    setError("");
    if (create && !form.email.trim() && !form.phone.trim()) {
      setError(copy("Enter an email address or phone number.", "បញ្ចូលអ៊ីមែល ឬលេខទូរសព្ទ។"));
      return;
    }
    if (form.manual && (!/\p{Lu}/u.test(form.password) || !/\p{Ll}/u.test(form.password)
      || !/\p{Nd}/u.test(form.password) || new TextEncoder().encode(form.password).length > 72)) {
      setError(copy("Use uppercase and lowercase letters and a number, up to 72 UTF-8 bytes.", "ប្រើអក្សរធំ អក្សរតូច និងលេខ។"));
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      key.current ??= crypto.randomUUID();
      const credential = { passwordMode: form.manual ? "MANUAL" : "GENERATED",
        temporaryPassword: form.manual ? form.password : undefined };
      const plan = {
        packageId: form.plan ? Number(form.plan) : undefined,
        durationDays: form.days ? Number(form.days) : undefined,
      };
      if (create || reset) {
        const result = create ? await api.createCustomer({
          fullName: form.name.trim(), email: form.email.trim() || undefined, phone: form.phone.trim() || undefined,
          ...credential, ...plan, grantReason: form.reason.trim() || undefined, idempotencyKey: key.current,
        }) : await api.resetCustomerActivation(customer.id, { ...credential, reason: form.reason.trim() });
        setForm(initial);
        setReceipt(result);
        void onSaved?.();
      } else {
        await api.changeSubscriptionGrant(customer.id, {
          action, ...plan,
          startDate: form.startDate ? new Date(`${form.startDate}T00:00:00+07:00`).toISOString() : undefined,
          reason: form.reason.trim(), idempotencyKey: key.current,
        });
        void onSaved?.();
        onClose();
      }
    } catch (failure) {
      setError(failure.message || copy("The change could not be saved.", "មិនអាចរក្សាទុកការផ្លាស់ប្តូរបានទេ។"));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const copySecret = async () => {
    if (!receipt?.temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(receipt.temporaryPassword);
      setReceipt(currentReceipt => currentReceipt ? { ...currentReceipt, temporaryPassword: null } : null);
      setVisible(false);
      setMessage(copy("Password copied.", "បានចម្លងពាក្យសម្ងាត់។"));
    } catch {
      setMessage(copy("Clipboard unavailable. Reveal the password to copy it.", "មិនអាចចម្លងបានទេ។ សូមបង្ហាញពាក្យសម្ងាត់។"));
    }
  };

  return <AdminModal open onClose={onClose} title={receipt ? copy("Activation receipt", "បង្កាន់ដៃគណនី") : title}
    icon={receipt ? Check : icon} busy={busy} dirty={!receipt && Boolean(form.name || form.email || form.phone || form.password || form.reason)}
    footer={<><ActionButton variant="ghost" onClick={onClose} disabled={busy}>{receipt ? copy("Done", "រួចរាល់") : copy("Cancel", "បោះបង់")}</ActionButton>
      {!receipt && <ActionButton variant="primary" type="submit" form={formId} disabled={busy || (grant && !action) || (isReplacement && !catalog.data?.length)}>
        {busy ? copy("Saving…", "កំពុងរក្សាទុក…") : create ? title : reset ? copy("Issue password", "ចេញពាក្យសម្ងាត់") : copy("Save access", "រក្សាទុកសិទ្ធិ")}
      </ActionButton>}</>}>
    {receipt ? <section className="customer-receipt">
      <header><strong>{receipt.customer?.fullName}</strong><span>{copy("Password change required", "ត្រូវប្តូរពាក្យសម្ងាត់")}</span></header>
      <dl><dt>{copy("Sign-in address", "ព័ត៌មានចូលគណនី")}</dt><dd>{receipt.loginIdentifiers?.join(" / ") || "—"}</dd>
        {receipt.subscription && <><dt>{copy("Plan", "កញ្ចប់")}</dt><dd>{receipt.subscription.packageName}</dd></>}
        <dt>{copy("Credential expires", "ពាក្យសម្ងាត់ផុតកំណត់")}</dt><dd>{formatDateTime(receipt.tempPasswordExpiresAt, lang)}</dd>
      </dl>
      {receipt.temporaryPassword ? <div className="customer-secret">
        <span>{copy("Share the temporary password directly with the customer.", "ចែករំលែកពាក្យសម្ងាត់បណ្ដោះអាសន្នជាមួយអតិថិជនដោយផ្ទាល់។")}</span>
        <div>
          <code aria-label={copy("Temporary password", "ពាក្យសម្ងាត់បណ្ដោះអាសន្ន")}>{visible ? receipt.temporaryPassword : "••••••••••••"}</code>
          <ActionButton variant="ghost" size="sm" aria-pressed={visible} onClick={() => setVisible(value => !value)}>
            {visible ? <EyeOff size={16} /> : <Eye size={16} />}{visible ? copy("Hide", "លាក់") : copy("Reveal", "បង្ហាញ")}
          </ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={copySecret}><Copy size={16} />{copy("Copy", "ចម្លង")}</ActionButton>
        </div>
      </div> : !message && <p>{copy("The password is no longer available. Reset activation to issue a new one.", "ពាក្យសម្ងាត់លែងមាន។ សូមចេញពាក្យសម្ងាត់ថ្មី។")}</p>}
      {message && <p role="status">{message}</p>}
    </section> : <form id={formId} onSubmit={submit} className="customer-access-form">
      {customer && <div className="customer-access-identity"><strong>{customer.fullName || customer.email || customer.phone}</strong>
        <span>{current?.packageName || copy("No active subscription", "គ្មានការជាវសកម្ម")}
          {current && <small>{currentGrant ? copy("Complimentary", "ឥតគិតថ្លៃ") : copy("Paid", "បានបង់ប្រាក់")}
            {current.endDate && ` · ${formatDateTime(current.endDate, lang)}`}</small>}
          {scheduled && <small>{copy("Scheduled", "បានកំណត់ពេល")} · {scheduled.packageName} · {formatDateTime(scheduled.startDate, lang)}</small>}
        </span></div>}
      {create && <fieldset><legend>{copy("Sign-in details", "ព័ត៌មានចូលគណនី")}</legend><label>{copy("Full name", "ឈ្មោះពេញ")}<input className="input" required maxLength={120} value={form.name} onChange={update("name")} /></label>
        <div className="customer-access-grid">
          <label>{copy("Email", "អ៊ីមែល")}<input className="input" type="email" autoComplete="email" maxLength={255} value={form.email} onChange={update("email")} /></label>
          <label>{copy("Phone", "ទូរសព្ទ")}<input className="input" type="tel" maxLength={30} value={form.phone} onChange={update("phone")} placeholder="+855" autoComplete="tel" /></label>
        </div></fieldset>}
      {(create || reset) && <div className="customer-credential-options">
        <KeyRound size={16} aria-hidden="true" /><div><strong>{copy("Temporary password", "ពាក្យសម្ងាត់បណ្ដោះអាសន្ន")}</strong>
          <small>{copy("Valid for 24 hours. The customer chooses a new password on first sign-in.", "មានសុពលភាព ២៤ ម៉ោង។ អតិថិជនត្រូវកំណត់ពាក្យសម្ងាត់ថ្មីនៅពេលចូលលើកដំបូង។")}</small></div>
        <label className="customer-manual-option"><input type="checkbox" checked={form.manual} onChange={event => setForm(old => ({ ...old, manual: event.target.checked, password: "" }))} />
          {copy("Set manually", "កំណត់ដោយដៃ")}</label>
      </div>}
      {form.manual && <label>{copy("Temporary password", "ពាក្យសម្ងាត់បណ្ដោះអាសន្ន")}<input className="input" type="password" autoComplete="new-password"
        required minLength={8} maxLength={72} value={form.password} onChange={update("password")} /></label>}
      {grant && (action ? <label>{copy("Access change", "ការផ្លាស់ប្ដូរសិទ្ធិ")}<select className="input" value={action} onChange={planAction}>
        {(!current || currentGrant) && <option value="GRANT_IMMEDIATE">{copy(current ? "Replace grant now" : "Grant access now", "ផ្តល់សិទ្ធិឥឡូវនេះ")}</option>}
        {current?.endDate && !scheduled && <option value="SCHEDULE_AFTER_CURRENT">
          {currentGrant ? copy("Start after current grant ends", "ចាប់ផ្តើមក្រោយសិទ្ធិបច្ចុប្បន្នផុតកំណត់")
            : copy("Start after paid access ends", "ចាប់ផ្តើមក្រោយការជាវបង់ប្រាក់ផុតកំណត់")}
        </option>}
        {currentGrant && <option value="EXTEND">{copy("Extend grant", "ពន្យារសិទ្ធិ")}</option>}
        {(currentGrant || scheduled) && <option value="REVOKE">{scheduled ? copy("Cancel scheduled access", "បោះបង់សិទ្ធិដែលបានកំណត់ពេល")
          : copy("Revoke complimentary access", "ដកសិទ្ធិឥតគិតថ្លៃ")}</option>}
      </select></label> : <p className="customer-muted">{copy("Paid access has no expiration date.", "សិទ្ធិបង់ប្រាក់គ្មានថ្ងៃផុតកំណត់។")}</p>)}
      {(create || isReplacement) && <fieldset disabled={catalog.loading}>
        <legend>{copy("Complimentary plan", "កញ្ចប់ឥតគិតថ្លៃ")}</legend>
        {catalog.loading ? <p className="customer-muted" role="status">{copy("Loading plans…", "កំពុងផ្ទុកកញ្ចប់…")}</p>
          : <div className="customer-tier-options">
            {create && <label className="customer-tier">
              <input type="radio" name={`${formId}-plan`} value="" checked={!form.plan} onChange={update("plan")} />
              {copy("Standard access", "សិទ្ធិស្តង់ដារ")}
            </label>}
            {catalog.data?.map(plan => <label className="customer-tier" key={plan.id}>
              <input type="radio" name={`${formId}-plan`} required={isReplacement} value={plan.id}
                checked={form.plan === String(plan.id)} onChange={update("plan")} />
              {plan.packageName}
              {plan.durationDays > 0 && <small>{plan.durationDays} {copy("days", "ថ្ងៃ")}</small>}
            </label>)}
          </div>}
      </fieldset>}
      {(create || isReplacement) && !catalog.loading && !catalog.data?.length && <p className="customer-muted">
        {copy("No eligible plans available.", "មិនមានកញ្ចប់សម្រាប់ផ្តល់សិទ្ធិទេ។")} <Link to="/packages">{copy("Open packages", "បើកកញ្ចប់")}</Link>
      </p>}
      {selectedPlan && (!grant || isReplacement) && <p className="customer-muted">
        {selectedPlan.maxInvitations ?? "—"} {copy("invitations", "សំបុត្រអញ្ជើញ")} · {selectedPlan.maxGuestsPerInvitation ?? "—"} {copy("guests per invitation", "ភ្ញៀវក្នុងមួយសំបុត្រ")}
      </p>}
      {grant && !current && action === "GRANT_IMMEDIATE" && <label>
        {copy("Start date (optional, ICT)", "ថ្ងៃចាប់ផ្តើម (ជាជម្រើស ម៉ោងកម្ពុជា)")}
        <input className="input" type="date" min={new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Phnom_Penh" })}
          value={form.startDate} onChange={update("startDate")} />
      </label>}
      {needsDuration && <label>{copy("Duration in days", "រយៈពេលគិតជាថ្ងៃ")}<input className="input" type="number" min={1} max={3650}
        placeholder={String(action === "EXTEND" ? 30 : selectedPlan?.durationDays || 30)} value={form.days} onChange={update("days")} /></label>}
      {needsReason && <label>{copy("Reason", "មូលហេតុ")}<input className="input" required minLength={3} maxLength={240} value={form.reason} onChange={update("reason")} /></label>}
      {reset && <p className="customer-muted">{copy("Issuing a new credential signs the customer out on all devices.", "ការចេញពាក្យសម្ងាត់ថ្មីនឹងបិទវគ្គចូលនៅគ្រប់ឧបករណ៍។")}</p>}
      {action === "REVOKE" && <p className="customer-muted">{copy("This ends complimentary access. Customer data is retained.", "វានឹងបញ្ចប់សិទ្ធិឥតគិតថ្លៃ។ ទិន្នន័យអតិថិជនត្រូវបានរក្សាទុក។")}</p>}
      {error && <p role="alert" className="customer-access-error">{error}</p>}
    </form>}
  </AdminModal>;
}
