import { useId, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import AdminDialog from "../../layouts/components/AdminDialog";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { ActionButton } from "./AdminUI";

const SIZE_CLASSES = {
  compact: "admin-modal--compact",
  standard: "admin-modal--standard",
  large: "admin-modal--large",
};

/**
 * Unified V8.0 centered viewport modal shell built on native modal `<dialog>`.
 * Provides consistent header, scrollable body, sticky footer, focus trap, and optional dirty-form protection.
 */
export default function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  badge,
  size = "standard",
  busy = false,
  dirty = false,
  dirtyWarning,
  headerExtra = null,
  footer = null,
  initialFocusRef,
  returnFocusRef,
  className = "",
  bodyClassName = "",
  children,
}) {
  const { lang } = useAdminLanguage();
  const en = lang === "en";
  const dialogId = useId();
  const titleId = useId();
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  if (!open) return null;

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.standard;

  const attemptClose = () => {
    if (busy) return;
    if (dirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    onClose();
  };

  const handleConfirmDiscard = () => {
    setConfirmDiscard(false);
    onClose();
  };

  return (
    <AdminDialog
      id={dialogId}
      label={title}
      onClose={attemptClose}
      initialFocusRef={initialFocusRef}
      returnFocusRef={returnFocusRef}
      className={`admin-modal-dialog ${sizeClass} ${className}`.trim()}
    >
      <div className="admin-modal-shell" onClick={(e) => e.stopPropagation()}>
        <header className="admin-modal-header">
          <div className="flex items-start gap-3 min-w-0">
            {Icon && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--ka-radius-md)] bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)]">
                <Icon size={18} aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id={titleId}
                  className="text-base font-bold tracking-tight text-[var(--ka-text)] leading-snug"
                >
                  {title}
                </h2>
                {badge}
              </div>
              {subtitle && (
                <p className="mt-0.5 text-xs text-[var(--ka-text-muted)] truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={attemptClose}
            disabled={busy}
            aria-label={en ? "Close dialog" : "បិទប្រអប់"}
            className="admin-icon-button shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {headerExtra && (
          <div className="border-b border-[var(--ka-border-subtle)] bg-[var(--ka-surface-1)] px-5 py-2.5 shrink-0">
            {headerExtra}
          </div>
        )}

        {confirmDiscard && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-[color-mix(in_srgb,var(--ui-theme-warning)_35%,transparent)] bg-[var(--ui-theme-warning-soft)] px-5 py-2.5 text-xs text-[var(--ui-theme-warning)] shrink-0"
          >
            <span className="inline-flex items-center gap-2 font-semibold">
              <AlertTriangle size={15} aria-hidden="true" />
              {dirtyWarning ||
                (en
                  ? "Discard unsaved changes?"
                  : "បោះបង់ការកែប្រែដែលមិនទាន់រក្សាទុក?")}
            </span>
            <div className="flex items-center gap-2">
              <ActionButton
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDiscard(false)}
              >
                {en ? "Keep editing" : "បន្តកែ"}
              </ActionButton>
              <ActionButton
                variant="danger"
                size="sm"
                onClick={handleConfirmDiscard}
              >
                {en ? "Discard" : "បោះបង់"}
              </ActionButton>
            </div>
          </div>
        )}

        <div className={`admin-modal-body ${bodyClassName}`.trim()}>
          {children}
        </div>

        {footer && <footer className="admin-modal-footer">{footer}</footer>}
      </div>
    </AdminDialog>
  );
}
