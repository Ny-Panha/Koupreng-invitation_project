import { useId, useState } from "react";
import { AlertTriangle, ShieldCheck, X } from "lucide-react";
import AdminDialog from "../../layouts/components/AdminDialog";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { ActionButton } from "./AdminUI";

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  summaryRows = [],
  reasonRequired = false,
  reasonLabel,
  reasonPlaceholder,
  confirmLabel,
  danger = false,
  busy = false,
  error = "",
}) {
  const { lang } = useAdminLanguage();
  const en = lang === "en";
  const dialogId = useId();
  const reasonId = useId();
  const [reason, setReason] = useState("");

  if (!open) return null;

  const canConfirm = !busy && (!reasonRequired || reason.trim().length >= 3);

  const handleClose = () => {
    if (busy) return;
    setReason("");
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canConfirm) return;
    await onConfirm(reason.trim());
    setReason("");
  };

  return (
    <AdminDialog
      id={dialogId}
      label={title}
      className="w-[min(94vw,480px)]"
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit} className="admin-dialog-panel space-y-4">
        <div className="admin-dialog-heading">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                danger
                  ? "bg-[var(--ui-theme-danger-soft)] text-[var(--ui-theme-danger)] border-[color-mix(in_srgb,var(--ui-theme-danger)_35%,transparent)]"
                  : "bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)] border-[color-mix(in_srgb,var(--ui-theme-gold)_35%,transparent)]"
              }`}
            >
              {danger ? <AlertTriangle size={18} aria-hidden="true" /> : <ShieldCheck size={18} aria-hidden="true" />}
            </span>
            <div>
              <h2>{title}</h2>
              {description && <p>{description}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            aria-label={en ? "Close dialog" : "បិទប្រអប់"}
            className="admin-icon-button"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {summaryRows.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-3.5 text-xs">
            {summaryRows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-[var(--ui-theme-muted)] font-medium">{k}</dt>
                <dd className="text-right font-semibold tabular-nums text-[var(--ui-theme-ink)]">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {reasonRequired && (
          <div className="space-y-1.5">
            <label htmlFor={reasonId} className="block text-xs font-semibold text-[var(--ui-theme-ink)]">
              {reasonLabel || (en ? "Audit reason (required)" : "មូលហេតុសម្រាប់កំណត់ហេតុ (ចាំបាច់)")}
            </label>
            <textarea
              id={reasonId}
              rows={3}
              required
              minLength={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                reasonPlaceholder ||
                (en ? "State why this action is being taken..." : "បញ្ជាក់មូលហេតុនៃសកម្មភាពនេះ...")
              }
              className="w-full rounded-xl border border-[var(--ui-theme-control-border)] bg-[var(--ui-theme-surface)] p-3 text-sm text-[var(--ui-theme-ink)] outline-none focus:border-[var(--ui-theme-focus)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--ui-theme-focus)_22%,transparent)]"
            />
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-[var(--ui-theme-danger)] bg-[var(--ui-theme-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ui-theme-danger)]">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <ActionButton variant="ghost" onClick={handleClose} disabled={busy}>
            {en ? "Cancel" : "បោះបង់"}
          </ActionButton>
          <ActionButton type="submit" variant={danger ? "danger" : "primary"} disabled={!canConfirm}>
            {busy ? (en ? "Processing…" : "កំពុងដំណើរការ…") : confirmLabel || (en ? "Confirm" : "បញ្ជាក់")}
          </ActionButton>
        </div>
      </form>
    </AdminDialog>
  );
}
