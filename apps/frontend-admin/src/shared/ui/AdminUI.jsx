import { RefreshCw, AlertCircle, Inbox, Search, X, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import AnimatedNumber from "./AnimatedNumber";
import { AdminSkeleton } from "./AdminSkeleton";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";

export { AnimatedNumber };

export function AdminPageHeader({ title, subtitle, actions, eyebrow, meta }) {
  return (
    <header className="page-head">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-semibold text-[var(--ui-theme-gold)] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
        {meta && <div className="mt-1.5 text-xs text-[var(--ui-theme-muted)]">{meta}</div>}
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {actions}
        </div>
      )}
    </header>
  );
}

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "bronze",
  trend,
  badge,
  to,
  className = "",
  style = {},
}) {
  const toneClasses = {
    amber: "text-[var(--ui-theme-gold)] bg-[var(--ui-theme-gold-soft)]",
    bronze: "text-[var(--ui-theme-gold)] bg-[var(--ui-theme-gold-soft)]",
    emerald: "text-[var(--ui-theme-success)] bg-[var(--ui-theme-success-soft)]",
    cyan: "text-[var(--ui-theme-info)] bg-[var(--ui-theme-info-soft)]",
    purple: "text-[var(--ui-theme-action)] bg-[var(--ui-theme-action-soft)]",
    rose: "text-[var(--ui-theme-danger)] bg-[var(--ui-theme-danger-soft)]",
  };

  const selectedTone = toneClasses[tone] || toneClasses.bronze;
  const displayValue =
    typeof value === "number" ? <AnimatedNumber value={value} /> : (value ?? "—");

  const body = (
    <article
      style={style}
      className={`group relative overflow-hidden rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ui-theme-surface)] p-[var(--ui-card-pad)] transition-colors hover:border-[var(--ka-border-strong)] ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--ka-text-muted)] truncate">
          {label}
        </span>
        {Icon && (
          <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--ka-radius-xs)] ${selectedTone}`}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-2 mt-1.5">
        <strong className="block text-2xl sm:text-[26px] font-semibold tracking-tight tabular-nums text-[var(--ka-text)]">
          {displayValue}
        </strong>
        {trend && (
          <span className="inline-flex items-center text-xs font-semibold tabular-nums text-[var(--ui-theme-success)]">
            {trend}
          </span>
        )}
        {badge && (
          <span className="ml-auto rounded-[var(--ka-radius-xs)] bg-[var(--ui-theme-gold-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ui-theme-gold)]">
            {badge}
          </span>
        )}
      </div>

      {note && (
        <p className="text-xs text-[var(--ka-text-muted)] mt-1.5 truncate">
          {note}
        </p>
      )}
    </article>
  );

  if (to) {
    return (
      <Link to={to} className="block no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-theme-focus)] rounded-[var(--ui-radius-panel)]">
        {body}
      </Link>
    );
  }
  return body;
}

export function StatusBadge({ status, tone, label }) {
  const value = status || "—";
  const normalized = String(value).toUpperCase();

  const variant =
    tone ||
    (["ACTIVE", "PAID", "DELIVERED", "OK", "PUBLISHED", "SUCCESS", "COMPLETED", "VERIFIED", "SENT"].includes(normalized)
      ? "green"
      : ["FAILED", "REJECTED", "CANCELLED", "SUSPENDED", "ERROR", "CRITICAL", "DISABLED", "RESTRICTED", "BLOCKED"].includes(normalized)
      ? "red"
      : ["PENDING", "WARNING", "DRAFT", "REPORTED", "IN_PROGRESS", "REVIEW_REQUIRED", "PAID_PENDING_REVIEW", "DETECTED", "MATCHED_UNVERIFIED"].includes(normalized)
      ? "amber"
      : ["PREMIUM", "PRO", "SUPER_ADMIN"].includes(normalized)
      ? "gold"
      : ["INFO", "STAFF"].includes(normalized)
      ? "info"
      : "gray");

  const badgeStyles = {
    green: "bg-[var(--ui-theme-success-soft)] text-[var(--ui-theme-success)] border-[color-mix(in_srgb,var(--ui-theme-success)_35%,transparent)]",
    red: "bg-[var(--ui-theme-danger-soft)] text-[var(--ui-theme-danger)] border-[color-mix(in_srgb,var(--ui-theme-danger)_35%,transparent)]",
    amber: "bg-[var(--ui-theme-warning-soft)] text-[var(--ui-theme-warning)] border-[color-mix(in_srgb,var(--ui-theme-warning)_35%,transparent)]",
    gold: "bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)] border-[color-mix(in_srgb,var(--ui-theme-gold)_38%,transparent)] font-bold",
    info: "bg-[var(--ui-theme-info-soft)] text-[var(--ui-theme-info)] border-[color-mix(in_srgb,var(--ui-theme-info)_35%,transparent)]",
    gray: "bg-[var(--ui-theme-subtle)] text-[var(--ui-theme-muted)] border-[var(--ui-theme-border)]",
  };

  const dotColors = {
    green: "bg-[var(--ui-theme-success)]",
    red: "bg-[var(--ui-theme-danger)]",
    amber: "bg-[var(--ui-theme-warning)]",
    gold: "bg-[var(--ui-theme-gold)]",
    info: "bg-[var(--ui-theme-info)]",
    gray: "bg-[var(--ui-theme-muted)]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--ka-radius-xs)] border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        badgeStyles[variant] || badgeStyles.gray
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColors[variant] || dotColors.gray}`} aria-hidden="true" />
      {label || value}
    </span>
  );
}

export function ActionButton({ variant = "ghost", size, className = "", ...props }) {
  const base =
    "ui-motion-action inline-flex items-center justify-center gap-1.5 font-semibold rounded-[var(--ui-radius-control)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-theme-focus)] disabled:opacity-50 disabled:cursor-not-allowed";
  const sizeStyles =
    size === "sm"
      ? "min-h-8 px-3 py-1 text-xs"
      : "min-h-[var(--ui-control-min-height)] px-4 py-2 text-xs sm:text-sm";

  const variants = {
    primary:
      "bg-[var(--ui-theme-action)] text-[var(--ui-theme-on-action)] font-semibold hover:bg-[var(--ui-theme-action-hover)]",
    ghost:
      "border border-[var(--ui-theme-control-border)] bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] hover:bg-[var(--ui-theme-hover)]",
    danger:
      "bg-[var(--ui-theme-danger-soft)] text-[var(--ui-theme-danger)] border border-[color-mix(in_srgb,var(--ui-theme-danger)_45%,transparent)] hover:brightness-95",
  };

  return (
    <button
      type="button"
      className={`${base} ${sizeStyles} ${variants[variant] || variants.ghost} ${className}`.trim()}
      {...props}
    />
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
  showIcon = true,
  onClear,
  loading = false,
  ariaLabel,
  clearLabel,
}) {
  const adminLang = useAdminLanguage();
  const lang = adminLang?.lang === "en" ? "en" : "km";
  const hasClear = Boolean(value && onClear);
  const hasTrail = hasClear || loading;
  const dualTrail = hasClear && loading;
  const resolvedClearLabel = clearLabel || (lang === "en" ? "Clear search" : "សម្អាតការស្វែងរក");

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && value && onClear) {
      event.preventDefault();
      onClear();
    }
  };

  return (
    <div
      className={`ka-search-wrap ${className}`.trim()}
      data-has-icon={showIcon ? "true" : "false"}
      data-has-trail={hasTrail ? "true" : "false"}
      data-dual-trail={dualTrail ? "true" : "false"}
    >
      {showIcon && (
        <Search
          size={16}
          aria-hidden="true"
          className="ka-search-icon"
        />
      )}
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className="ka-search-input"
      />
      {loading && (
        <Loader2
          size={15}
          aria-hidden="true"
          className="ka-search-spinner animate-spin"
        />
      )}
      {hasClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label={resolvedClearLabel}
          className="ka-search-clear"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function FilterTabs({ items, active, onChange }) {
  return (
    <div
      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--ui-radius-control)] bg-[var(--ui-theme-subtle)] border border-[var(--ui-theme-border)]"
      role="tablist"
    >
      {items.map((item) => {
        const key = item.key ?? item.value ?? item;
        const label = item.label ?? item;
        const isActive = active === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`ui-motion-action rounded-[var(--ui-radius-compact)] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              isActive
                ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-xs border border-[var(--ui-theme-border)]"
                : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)] border border-transparent"
            }`}
            onClick={() => onChange(key)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function DataTable({ columns, rows, getRowKey, emptyLabel, onRowClick, selectedKey, className = "", ariaLabel }) {
  if (!rows?.length) return <EmptyState label={emptyLabel} />;

  return (
    <div
      className={`table-wrap ${className}`.trim()}
      tabIndex={0}
      role="region"
      aria-label={ariaLabel || "Data table"}
    >
      <table className="data">
        <thead className="sticky top-0 z-10">
          <tr>
            {columns.map((column) => (
              <th scope="col"
                key={column.key}
                className={column.align === "right" ? "text-right" : ""}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const key = getRowKey ? getRowKey(row, index) : row.id ?? index;
            const isSelected = selectedKey != null && key === selectedKey;
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`${onRowClick ? "cursor-pointer" : ""} ${isSelected ? "bg-[var(--ui-theme-selection)]" : ""}`.trim()}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    data-card-primary={column.primary ? "true" : undefined}
                    data-card-actions={column.actions ? "true" : undefined}
                    data-label={typeof column.header === "string" ? column.header : undefined}
                    className={`${column.align === "right" ? "text-right tabular-nums" : ""} ${column.wrap ? "whitespace-normal" : "whitespace-nowrap"}`.trim()}
                  >
                    {column.render ? column.render(row) : row[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function LoadingState({ label, layout = "table" }) {
  return <AdminSkeleton label={label} layout={layout} />;
}

export function ErrorStateView({ message, onRetry }) {
  const { lang } = useAdminLanguage();
  const isEn = lang === "en";
  const fallbackMsg = isEn ? "Unable to retrieve data" : "មិនអាចទាញយកទិន្នន័យបានទេ";
  const retryText = isEn ? "Retry" : "ព្យាយាមម្តងទៀត";

  return (
    <div className="state state-error" role="alert">
      <AlertCircle className="h-7 w-7" aria-hidden="true" />
      <p className="text-sm font-semibold">{message || fallbackMsg}</p>
      {onRetry && (
        <ActionButton variant="ghost" size="sm" className="mt-2" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{retryText}</span>
        </ActionButton>
      )}
    </div>
  );
}

export function MetricRibbon({ items = [], className = "" }) {
  if (!items.length) return null;
  return (
    <section className={`silk-ribbon ${className}`.trim()} aria-label="Key metrics">
      {items.map((item) => {
        const displayValue =
          typeof item.value === "number" ? <AnimatedNumber value={item.value} /> : (item.value ?? "—");
        const content = (
          <div className="silk-ribbon-cell h-full transition-colors hover:bg-[var(--ka-hover)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[var(--ka-text-muted)] truncate">
                {item.label}
              </span>
              {item.badge && (
                <span className="rounded-[var(--ka-radius-xs)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-2)] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--ka-text-muted)]">
                  {item.badge}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <strong className="text-[24px] sm:text-[26px] font-semibold tracking-tight tabular-nums text-[var(--ka-text)]">
                {displayValue}
              </strong>
            </div>
            {item.note && (
              <p className="mt-1 text-[11.5px] font-medium text-[var(--ka-accent)] truncate">
                {item.note}
              </p>
            )}
          </div>
        );
        return item.to ? (
          <Link key={item.id || item.label} to={item.to} className="block no-underline">
            {content}
          </Link>
        ) : (
          <div key={item.id || item.label}>{content}</div>
        );
      })}
    </section>
  );
}

export function EmptyState({ label }) {
  const { lang } = useAdminLanguage();
  const fallback = lang === "en" ? "No data available" : "មិនមានទិន្នន័យទេ";

  return (
    <div className="state">
      <Inbox className="h-7 w-7 opacity-60" aria-hidden="true" />
      <span className="text-sm font-medium">{label || fallback}</span>
    </div>
  );
}
