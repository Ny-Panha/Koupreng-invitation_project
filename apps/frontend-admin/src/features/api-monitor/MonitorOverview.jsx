import { Activity, CheckCircle2, AlertTriangle, XCircle, Clock, Zap, Pause, Play, Wifi } from "lucide-react";

export function MonitorOverview({ stats, status, isPaused, onTogglePause, onReconnect, onClear, lang }) {
  const total = stats?.totalRequests ?? 0;
  const success = stats?.successCount ?? 0;
  const clientErr = stats?.clientErrorCount ?? 0;
  const serverErr = stats?.serverErrorCount ?? 0;
  const slow = stats?.slowRequestsCount ?? 0;
  const avgDuration = stats?.avgDurationMs ?? 0;
  const p95Duration = stats?.p95DurationMs ?? 0;

  const successRate = total > 0 ? ((success / total) * 100).toFixed(1) : "100.0";

  return (
    <div className="space-y-4">
      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              {status === "connected" && !isPaused ? (
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--ui-theme-success)]" />
              ) : isPaused ? (
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--ui-theme-warning)]" />
              ) : (
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--ui-theme-danger)]" />
              )}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ka-text)]">
              {status === "connected" && !isPaused
                ? lang === "km"
                  ? "កំពុងភ្ជាប់ផ្ទាល់"
                  : "Live Stream Active"
                : isPaused
                ? lang === "km"
                  ? "ផ្អាកជាបណ្ដោះអាសន្ន"
                  : "Streaming Paused"
                : status === "connecting"
                ? lang === "km"
                  ? "កំពុងតភ្ជាប់..."
                  : "Connecting..."
                : lang === "km"
                ? "ដាច់ការតភ្ជាប់"
                : "Disconnected"}
            </span>
          </div>

          <span className="hidden text-xs text-[var(--ka-text-muted)] sm:inline" aria-hidden="true">·</span>

          <span className="text-xs text-[var(--ka-text-muted)]">
            {lang === "km" ? "ច្រក" : "Endpoint"}:{" "}
            <code className="rounded bg-[var(--ka-surface-2)] border border-[var(--ka-border-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ka-text)]">
              /api/v1/admin/dev-monitor/stream
            </code>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePause}
            className={isPaused ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm"}
          >
            {isPaused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
            {isPaused
              ? lang === "km"
                ? "បន្តផ្សាយ"
                : "Resume"
              : lang === "km"
              ? "ផ្អាក"
              : "Pause"}
          </button>

          {status !== "connected" && (
            <button
              type="button"
              onClick={onReconnect}
              className="btn btn-primary btn-sm"
            >
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              {lang === "km" ? "តភ្ជាប់ឡើងវិញ" : "Reconnect"}
            </button>
          )}

          <button
            type="button"
            onClick={onClear}
            className="btn btn-ghost btn-sm"
          >
            {lang === "km" ? "សម្អាតប្រវត្តិ" : "Clear History"}
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
          <div className="flex items-center justify-between text-[var(--ka-text-muted)]">
            <span className="text-xs font-medium">{lang === "km" ? "សំណើទាំងអស់" : "Total Requests"}</span>
            <Activity className="h-4 w-4 text-[var(--ui-theme-info)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight tabular-nums text-[var(--ka-text)]">{total}</span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--ka-text-muted)] tabular-nums">
            {stats?.userAppCount ?? 0} user / {stats?.adminAppCount ?? 0} admin
          </p>
        </div>

        <div className="rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
          <div className="flex items-center justify-between text-[var(--ka-text-muted)]">
            <span className="text-xs font-medium">{lang === "km" ? "អត្រាជោគជ័យ" : "Success Rate"}</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--ui-theme-success)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight tabular-nums text-[var(--ui-theme-success)]">{successRate}%</span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--ka-text-muted)] tabular-nums">
            {success} {lang === "km" ? "ជោគជ័យ" : "2xx / 3xx ok"}
          </p>
        </div>

        <div className="rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
          <div className="flex items-center justify-between text-[var(--ka-text-muted)]">
            <span className="text-xs font-medium">{lang === "km" ? "កំហុសអ្នកប្រើ (4xx)" : "Client Errors"}</span>
            <AlertTriangle className="h-4 w-4 text-[var(--ui-theme-warning)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight tabular-nums text-[var(--ui-theme-warning)]">{clientErr}</span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--ka-text-muted)]">
            {clientErr > 0 ? (lang === "km" ? "ទាមទារការពិនិត្យ" : "4xx validation/auth") : (lang === "km" ? "គ្មានកំហុស" : "None")}
          </p>
        </div>

        <div className="rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
          <div className="flex items-center justify-between text-[var(--ka-text-muted)]">
            <span className="text-xs font-medium">{lang === "km" ? "កំហុសប្រព័ន្ធ (5xx)" : "Server Errors"}</span>
            <XCircle className="h-4 w-4 text-[var(--ui-theme-danger)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-2xl font-bold tracking-tight tabular-nums ${serverErr > 0 ? "text-[var(--ui-theme-danger)]" : "text-[var(--ka-text)]"}`}>
              {serverErr}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--ka-text-muted)]">
            {serverErr > 0 ? (lang === "km" ? "ត្រូវការដោះស្រាយជាបន្ទាន់" : "Immediate attention") : (lang === "km" ? "មានស្ថេរភាព" : "Zero errors")}
          </p>
        </div>

        <div className="rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
          <div className="flex items-center justify-between text-[var(--ka-text-muted)]">
            <span className="text-xs font-medium">{lang === "km" ? "សំណើយឺត (≥500ms)" : "Slow Requests"}</span>
            <Clock className="h-4 w-4 text-[var(--ui-theme-gold)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-2xl font-bold tracking-tight tabular-nums ${slow > 0 ? "text-[var(--ui-theme-warning)]" : "text-[var(--ka-text)]"}`}>
              {slow}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--ka-text-muted)]">
            {slow > 0 ? (lang === "km" ? "កម្រិតខ្ពស់ជាងធម្មតា" : "Above threshold") : (lang === "km" ? "ដំណើរការលឿន" : "Optimal")}
          </p>
        </div>

        <div className="rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
          <div className="flex items-center justify-between text-[var(--ka-text-muted)]">
            <span className="text-xs font-medium">{lang === "km" ? "ល្បឿនមធ្យម / P95" : "Avg / P95 Latency"}</span>
            <Zap className="h-4 w-4 text-[var(--ui-theme-gold)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-xl font-bold tracking-tight text-[var(--ka-text)]">{avgDuration}ms</span>
            <span className="text-xs text-[var(--ka-text-muted)]">/ {p95Duration}ms</span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--ka-text-muted)]">
            {lang === "km" ? "រង្វាស់ Monotonic clock" : "Monotonic clock ms"}
          </p>
        </div>
      </div>
    </div>
  );
}

