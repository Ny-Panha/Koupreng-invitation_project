import { useId } from "react";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import AdminDialog from "../../layouts/components/AdminDialog";
import { AdminIcon } from "../icons/iconRegistry";

export default function DetailDrawer({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
}) {
  const { lang } = useAdminLanguage();
  const titleId = useId();
  if (!open) return null;

  return (
    <AdminDialog
      labelledBy={titleId}
      onClose={onClose}
      className="ka-detail-drawer"
    >
      <div
        className="admin-modal-shell"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="sm:hidden mx-auto mt-2 mb-0.5 h-1 w-9 shrink-0 rounded-full bg-[color-mix(in_srgb,var(--ui-theme-border-strong)_55%,transparent)]"
          aria-hidden="true"
        />
        <header className="admin-modal-header">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base sm:text-lg font-bold text-[var(--ui-theme-ink)] break-words">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--ui-theme-muted)] break-words">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "en" ? "Close panel" : "បិទផ្ទាំង"}
            className="admin-icon-button shrink-0"
          >
            <AdminIcon name="close" size={18} />
          </button>
        </header>

        <div className="admin-modal-body space-y-5">
          {children}
        </div>

        {footer && (
          <footer className="admin-modal-footer ka-detail-drawer__footer">
            {footer}
          </footer>
        )}
      </div>
    </AdminDialog>
  );
}
