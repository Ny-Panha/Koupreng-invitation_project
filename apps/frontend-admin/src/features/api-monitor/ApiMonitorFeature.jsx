import { useMemo, useState } from "react";
import {
  ExternalLink,
  Layers,
  Table,
  Keyboard,
  ShieldAlert,
  Database,
  Combine,
} from "lucide-react";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { USER_APP_URL } from "../../shared/config/runtime";
import { useApiMonitorStream } from "./useApiMonitorStream";
import { useQaSessionRecorder } from "./useQaSessionRecorder";
import { MonitorOverview } from "./MonitorOverview";
import { RequestMetricsChart } from "./RequestMetricsChart";
import { QaSessionBar } from "./QaSessionBar";
import { RequestFilters } from "./RequestFilters";
import { LiveRequestTable } from "./LiveRequestTable";
import { RequestWaterfall } from "./RequestWaterfall";
import { RequestDetailsDrawer } from "./RequestDetailsDrawer";
import { SlowRequestsPanel } from "./SlowRequestsPanel";
import { ErrorInvestigationPanel } from "./ErrorInvestigationPanel";
import { SqlDiagnosticsPanel } from "./SqlDiagnosticsPanel";
import { ApiMonitorCommandPalette } from "./ApiMonitorCommandPalette";

export default function ApiMonitorFeature() {
  const { lang, t } = useAdminLanguage();

  const {
    events,
    stats,
    status,
    errorMessage,
    isPaused,
    selectedEvent,
    setSelectedEvent,
    togglePause,
    clearHistory,
    clearLocalBuffer,
    reconnect,
  } = useApiMonitorStream();

  const {
    isRecording,
    activeSession,
    startSession,
    stopSession,
    addNote,
    exportSanitizedData,
  } = useQaSessionRecorder();

  // View state: 'table' | 'waterfall' | 'errors' | 'sql' | 'both'
  const [viewMode, setViewMode] = useState("table");
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [clearError, setClearError] = useState(null);
  const [clearBusy, setClearBusy] = useState(false);

  const handleConfirmServerClear = async () => {
    setClearBusy(true);
    setClearError(null);
    try {
      await clearHistory();
      setIsClearModalOpen(false);
    } catch (err) {
      setClearError(err?.message || "Failed to clear server telemetry history");
    } finally {
      setClearBusy(false);
    }
  };

  const handleLocalClear = () => {
    clearLocalBuffer();
    setIsClearModalOpen(false);
  };

  // Filters state
  const [search, setSearch] = useState("");
  const [appFilter, setAppFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [slowOnly, setSlowOnly] = useState(false);
  const [timeRange, setTimeRange] = useState("ALL"); // 'ALL' | '1m' | '5m' | '15m'
  const [nPlusOneOnly, setNPlusOneOnly] = useState(false);

  // Filter events
  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    let maxAgeMs = Infinity;
    if (timeRange === "1m") maxAgeMs = 60 * 1000;
    else if (timeRange === "5m") maxAgeMs = 5 * 60 * 1000;
    else if (timeRange === "15m") maxAgeMs = 15 * 60 * 1000;

    return events.filter((ev) => {
      // Time window check
      if (maxAgeMs !== Infinity) {
        const evTime = new Date(ev.timestamp).getTime();
        if (now - evTime > maxAgeMs) {
          return false;
        }
      }

      if (q) {
        const matches =
          ev.path?.toLowerCase().includes(q) ||
          ev.requestId?.toLowerCase().includes(q) ||
          ev.actionId?.toLowerCase().includes(q) ||
          ev.clientAction?.toLowerCase().includes(q) ||
          ev.userPrincipal?.toLowerCase().includes(q) ||
          ev.errorCode?.toLowerCase().includes(q) ||
          ev.controller?.toLowerCase().includes(q);
        if (!matches) return false;
      }

      if (appFilter !== "ALL") {
        if (!ev.clientApp?.toLowerCase().includes(appFilter.toLowerCase())) {
          return false;
        }
      }

      if (methodFilter !== "ALL") {
        if (ev.method?.toUpperCase() !== methodFilter.toUpperCase()) {
          return false;
        }
      }

      if (statusFilter !== "ALL") {
        if (statusFilter === "2xx" && (ev.status < 200 || ev.status >= 300)) return false;
        if (statusFilter === "4xx" && (ev.status < 400 || ev.status >= 500)) return false;
        if (statusFilter === "5xx" && ev.status < 500) return false;
      }

      if (slowOnly && !ev.slow) {
        return false;
      }

      if (nPlusOneOnly && !ev.nPlusOneDetected) {
        return false;
      }

      return true;
    });
  }, [events, search, appFilter, methodFilter, statusFilter, slowOnly, timeRange, nPlusOneOnly]);

  const handleResetFilters = () => {
    setSearch("");
    setAppFilter("ALL");
    setMethodFilter("ALL");
    setStatusFilter("ALL");
    setSlowOnly(false);
    setTimeRange("ALL");
    setNPlusOneOnly(false);
  };

  const handleFilterByAction = (actionId) => {
    setSearch(actionId);
  };

  const handleShowInWaterfall = (event) => {
    setViewMode("waterfall");
    setSelectedEvent(event);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="page-head">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="page-title">
              {lang === "km" ? "ត្រួតពិនិត្យ API ផ្ទាល់" : "Developer API Monitor"}
            </h1>
            <span className="rounded-[var(--ka-radius-xs)] border border-[color-mix(in_srgb,var(--ui-theme-gold)_38%,transparent)] bg-[var(--ui-theme-gold-soft)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--ui-theme-gold)]">
              SSE · DEV
            </span>
          </div>
          <p className="page-subtitle">
            {lang === "km"
              ? "ការតាមដានសំណើ HTTP, Waterfall, SQL Diagnostics និង QA Sessions"
              : "Live HTTP request stream, waterfall timing, SQL diagnostics & QA sessions"}
          </p>
        </div>

        {/* Quick Diagnostic Links & Tools */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            className="btn btn-ghost btn-sm"
            aria-label="Command Palette (Ctrl+K)"
            title="Command Palette (Ctrl+K)"
          >
            <Keyboard className="h-3.5 w-3.5 text-[var(--ui-theme-gold)]" aria-hidden="true" />
            <span>{lang === "km" ? "ស្វែងរក" : "Palette"}</span>
            <kbd className="rounded bg-[var(--ka-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ka-text-muted)]">
              Ctrl+K
            </kbd>
          </button>

          <a
            href={USER_APP_URL || "http://localhost:5173"}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost btn-sm"
          >
            <span>{lang === "km" ? "គេហទំព័រភ្ញៀវ" : "User Web"}</span>
            <ExternalLink className="h-3 w-3 text-[var(--ka-text-muted)]" aria-hidden="true" />
          </a>

          <a
            href="/swagger-ui.html"
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost btn-sm"
          >
            <span>Swagger UI</span>
            <ExternalLink className="h-3 w-3 text-[var(--ka-text-muted)]" aria-hidden="true" />
          </a>

          <a
            href="/docs"
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost btn-sm"
          >
            <span>Scalar Docs</span>
            <ExternalLink className="h-3 w-3 text-[var(--ka-text-muted)]" aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Error alert if stream disconnected */}
      {errorMessage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <div className="flex items-center justify-between">
            <span className="font-semibold">{errorMessage}</span>
            <button
              type="button"
              onClick={reconnect}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
            >
              {lang === "km" ? "ព្យាយាមម្ដងទៀត" : "Retry Connection"}
            </button>
          </div>
        </div>
      )}

      {/* QA Session Recording Bar */}
      <QaSessionBar
        isRecording={isRecording}
        activeSession={activeSession}
        onStartSession={startSession}
        onStopSession={stopSession}
        onAddNote={addNote}
        onExport={(format) => exportSanitizedData(events, format)}
        eventsCount={events.length}
        lang={lang}
      />

      {/* Metrics Overview */}
      <MonitorOverview
        stats={stats}
        status={status}
        isPaused={isPaused}
        onTogglePause={togglePause}
        onReconnect={reconnect}
        onClear={() => setIsClearModalOpen(true)}
        t={t}
        lang={lang}
      />

      <details className="rounded-[var(--ui-radius-panel)] border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)]">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
          {lang === "km" ? "និន្នាការសំណើ និងសំណើយឺត" : "Request trends and slow endpoints"}
        </summary>
        <div className="space-y-4 border-t border-[var(--ui-theme-border)] p-4">
          <RequestMetricsChart events={events} stats={stats} lang={lang} />
          {stats?.topEndpoints?.length > 0 && (
            <SlowRequestsPanel topEndpoints={stats.topEndpoints} lang={lang} />
          )}
        </div>
      </details>

      {/* View Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ka-border-default)] pb-3">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--ka-border-default)] bg-[var(--ka-surface-2)] p-1">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "table"
                ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs border border-[var(--ka-border-default)]"
                : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
            }`}
          >
            <Table className="h-3.5 w-3.5" />
            <span>{lang === "km" ? "តារាងសំណើ (Live Table)" : "Live Table"}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("waterfall")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "waterfall"
                ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs border border-[var(--ka-border-default)]"
                : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{lang === "km" ? "គំនូសតាង Waterfall" : "Request Waterfall"}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("errors")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "errors"
                ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs border border-[var(--ka-border-default)]"
                : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[var(--ui-theme-danger)]" />
            <span>{lang === "km" ? "ស៊ើបអង្កេតកំហុស (Errors)" : "Error Triage"}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("sql")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "sql"
                ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs border border-[var(--ka-border-default)]"
                : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
            }`}
          >
            <Database className="h-3.5 w-3.5 text-[var(--ui-theme-info)]" />
            <span>{lang === "km" ? "ការវិភាគ SQL" : "SQL Diagnostics"}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("both")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "both"
                ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs border border-[var(--ka-border-default)]"
                : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
            }`}
          >
            <Combine className="h-3.5 w-3.5" />
            <span>{lang === "km" ? "ទាំងពីរ (Combined)" : "Combined View"}</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <RequestFilters
        search={search}
        onSearchChange={setSearch}
        appFilter={appFilter}
        onAppFilterChange={setAppFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        methodFilter={methodFilter}
        onMethodFilterChange={setMethodFilter}
        slowOnly={slowOnly}
        onSlowOnlyChange={setSlowOnly}
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        nPlusOneOnly={nPlusOneOnly}
        onNPlusOneOnlyChange={setNPlusOneOnly}
        onResetFilters={handleResetFilters}
        t={t}
        lang={lang}
      />

      {/* Waterfall Component (if mode is waterfall or both) */}
      {(viewMode === "waterfall" || viewMode === "both") && (
        <RequestWaterfall
          events={filteredEvents}
          onSelectEvent={setSelectedEvent}
          selectedEventId={selectedEvent?.id}
          lang={lang}
        />
      )}

      {/* Real-time Requests Table (if mode is table or both) */}
      {(viewMode === "table" || viewMode === "both") && (
        <LiveRequestTable
          events={filteredEvents}
          onSelectEvent={setSelectedEvent}
          onFilterByAction={handleFilterByAction}
          selectedEventId={selectedEvent?.id}
          searchQuery={search}
          lang={lang}
        />
      )}

      {/* Dedicated Error Investigation View */}
      {viewMode === "errors" && (
        <ErrorInvestigationPanel
          events={filteredEvents}
          onSelectEvent={setSelectedEvent}
          selectedEventId={selectedEvent?.id}
          lang={lang}
        />
      )}

      {/* Dedicated SQL Diagnostics View */}
      {viewMode === "sql" && (
        <SqlDiagnosticsPanel
          events={filteredEvents}
          onSelectEvent={setSelectedEvent}
          selectedEventId={selectedEvent?.id}
          lang={lang}
        />
      )}

      {/* Multi-Tab Request Details Drawer */}
      {selectedEvent && (
        <RequestDetailsDrawer
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onFilterByAction={handleFilterByAction}
          onShowInWaterfall={handleShowInWaterfall}
          lang={lang}
        />
      )}

      {/* Command Palette */}
      <ApiMonitorCommandPalette
        isOpen={isPaletteOpen}
        onClose={setIsPaletteOpen}
        isPaused={isPaused}
        onTogglePause={togglePause}
        onClear={() => setIsClearModalOpen(true)}
        onSelectViewMode={setViewMode}
        onSetAppFilter={setAppFilter}
        onSetStatusFilter={setStatusFilter}
        onSetSlowOnly={setSlowOnly}
        onResetFilters={handleResetFilters}
        onStartQaSession={startSession}
        onExport={(fmt) => exportSanitizedData(events, fmt)}
        lang={lang}
      />

      {/* Clear Telemetry Confirmation Modal */}
      {isClearModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-telemetry-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--ka-surface-1)] border border-[var(--ka-border-default)] p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[var(--ui-theme-danger-soft)] text-[var(--ui-theme-danger)] flex items-center justify-center shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h4
                  id="clear-telemetry-title"
                  className="text-base font-bold text-[var(--ka-text)]"
                >
                  {lang === "km" ? "សម្អាតប្រវត្តិទិន្នន័យ API" : "Clear API Telemetry History"}
                </h4>
                <p className="text-xs text-[var(--ka-text-muted)] mt-0.5">
                  {lang === "km"
                    ? "ជ្រើសរើសជម្រើសសម្អាតទិន្នន័យ Telemetry"
                    : "Select server purge or local buffer reset"}
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--ka-text-secondary)] leading-relaxed">
              {lang === "km"
                ? "ការសម្អាតប្រវត្តិលើ Server នឹងលុបទិន្នន័យ API telemetry សម្រាប់គ្រប់ Admin session ទាំងអស់។ អ្នកក៏អាចជ្រើសរើសសម្អាតតែផ្ទាំងទិដ្ឋភាពក្នុង browser របស់អ្នកបានផងដែរ។"
                : "Clearing server history will permanently purge API telemetry for all active admin sessions on the server. Alternatively, you can clear only your local browser view."}
            </p>

            {clearError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300"
              >
                {clearError}
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost text-xs w-full sm:w-auto"
                disabled={clearBusy}
                onClick={() => setIsClearModalOpen(false)}
              >
                {lang === "en" ? "Cancel" : "បោះបង់"}
              </button>

              <button
                type="button"
                className="btn btn-ghost border border-slate-200 dark:border-zinc-700 text-xs text-slate-700 dark:text-zinc-300 w-full sm:w-auto"
                disabled={clearBusy}
                onClick={handleLocalClear}
              >
                {lang === "en" ? "Clear Local View Only" : "សម្អាតតែក្នុង Browser"}
              </button>

              <button
                type="button"
                className="btn btn-danger text-xs font-semibold w-full sm:w-auto"
                disabled={clearBusy}
                onClick={handleConfirmServerClear}
              >
                {clearBusy ? (
                  <>
                    <span className="animate-spin text-xs">⟳</span>
                    {lang === "en" ? "Clearing..." : "កំពុងសម្អាត..."}
                  </>
                ) : (
                  lang === "en" ? "Clear Server History" : "សម្អាតលើ Server"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
