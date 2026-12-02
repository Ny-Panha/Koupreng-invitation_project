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
      className="fixed inset-0 z-[var(--ka-z-drawer)] flex justify-end bg-[var(--ui-theme-scrim)] backdrop-blur-[2px]"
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
        className={`flex h-full w-full ${widthClass} flex-col border-l border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-[var(--ui-theme-shadow-elevated)] outline-none`}
        style={{
          animation: "ka-drawer-in var(--ka-dur-drawer) var(--ka-ease-drawer) both",
        }}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] px-6 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold text-[var(--ui-theme-ink)] truncate">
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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] text-[var(--ui-theme-muted)] hover:bg-[var(--ui-theme-hover)] hover:text-[var(--ui-theme-ink)] cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5 space-y-5">
          {children}
        </div>

        {footer && (
          <footer className="border-t border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] px-6 py-3.5 flex items-center justify-end gap-2.5 flex-wrap">
            {footer}
          </footer>
        )}
      </aside>
      <style>{`
        @keyframes ka-drawer-in {
          from { opacity: 0; transform: translateX(24px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes ka-drawer-in { from { opacity: 1; transform: none; } to { opacity: 1; transform: none; } }
        }
      `}</style>
    </div>
  );
}
