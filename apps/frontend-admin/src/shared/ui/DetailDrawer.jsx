import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";

export default function DetailDrawer({
  open,
  onClose,
  title,
  subtitle,
  widthClass = "max-w-2xl",
  footer,
  children,
}) {
  const { lang } = useAdminLanguage();
  const titleId = useId();
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="ka-drawer-backdrop fixed inset-0 z-[var(--ka-z-drawer)] flex items-end sm:items-stretch sm:justify-end bg-[var(--ui-theme-scrim)] backdrop-blur-[3px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`ka-drawer-panel flex max-h-[90dvh] sm:max-h-none sm:h-full w-full ${widthClass} flex-col rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-[var(--ui-theme-shadow-elevated)] outline-none`}
      >
        <div
          className="sm:hidden mx-auto mt-2 mb-0.5 h-1 w-9 shrink-0 rounded-full bg-[color-mix(in_srgb,var(--ui-theme-border-strong)_55%,transparent)]"
          aria-hidden="true"
        />
        <header className="flex items-start justify-between gap-4 border-b border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] px-5 sm:px-6 py-3.5 sm:py-4 rounded-t-2xl sm:rounded-none">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base sm:text-lg font-bold text-[var(--ui-theme-ink)] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--ui-theme-muted)] truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "en" ? "Close panel" : "បិទផ្ទាំង"}
            className="flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] text-[var(--ui-theme-muted)] hover:bg-[var(--ui-theme-hover)] hover:text-[var(--ui-theme-ink)] cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 sm:py-5 space-y-5">
          {children}
        </div>

        {footer && (
          <footer className="border-t border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] px-5 sm:px-6 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] flex items-center justify-end gap-2.5 flex-wrap">
            {footer}
          </footer>
        )}
      </aside>
      <style>{`
        .ka-drawer-panel {
          animation: ka-sheet-up var(--ka-dur-drawer) var(--ka-ease-drawer) both;
        }
        @media (min-width: 640px) {
          .ka-drawer-panel {
            animation: ka-drawer-in var(--ka-dur-drawer) var(--ka-ease-drawer) both;
          }
        }
        @keyframes ka-drawer-in {
          from { opacity: 0; transform: translateX(24px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .ka-drawer-panel { animation: none; }
        }
      `}</style>
    </div>
  );
}
