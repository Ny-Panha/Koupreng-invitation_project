import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import SavedFiltersBar from "../../shared/ui/SavedFiltersBar";
import { useMemo, useState } from "react";
import {
  FileText,
  Download,
  RotateCw,
  ShieldCheck,
  User,
  Clock,
  Copy,
  Check,
  Eye,
} from "lucide-react";
import { AdminPageHeader, DetailDrawer, Loading, ErrorState, Empty, SearchInput, StatusBadge } from "../../shared/ui";
import { useResource } from "../../shared/hooks";
import {
  formatDateTime,
  redactSecrets,
  formatAndRedactMetadata,
} from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import { buildRedactedAuditLogsCsv } from "./auditCsv";

function isAccessAudit(action) {
  return action === "CUSTOMER_PROVISIONED" || action.startsWith("CUSTOMER_ACTIVATION_")
    || action.startsWith("ADMIN_SUBSCRIPTION_");
}

import "./audit-workspace.css";

export default function AdminSystemLogsPage() {
  const { lang, t } = useAdminLanguage();
  const { data, loading, refreshing, error, reload } = useResource(
    adminManagementService.systemLogs
  );
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [resourceFilter, setResourceFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [activeLog, setActiveLog] = useState(null);
  const [copied, setCopied] = useState(false);

  const logs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter((log) => {
      if (actionFilter !== "ALL") {
        const act = String(log.action || "").toUpperCase();
        if (actionFilter === "CUSTOMER_ACCESS" ? !isAccessAudit(act) : !act.includes(actionFilter)) return false;
      }
      if (resourceFilter !== "ALL") {
        const res = String(log.resourceType || "").toUpperCase();
        if (res !== resourceFilter) return false;
      }
      if (fromDate || toDate) {
        const day = String(log.createdAt || "").slice(0, 10);
        if (fromDate && (!day || day < fromDate)) return false;
        if (toDate && (!day || day > toDate)) return false;
      }
      if (!q) return true;
      return [
        log.action,
        log.resourceType,
        log.actorEmail,
        log.actorUserId,
        log.description,
        log.ipAddress,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [data, query, actionFilter, resourceFilter, fromDate, toDate]);

  const handleExportCsv = () => {
    if (!logs.length) return;
    const csv = buildRedactedAuditLogsCsv(logs);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "koupreng-audit-logs.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyMetadata = (text) => {
    if (!navigator.clipboard || !text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetFilters = () => {
    setQuery("");
    setActionFilter("ALL");
    setResourceFilter("ALL");
    setFromDate("");
    setToDate("");
  };

  return (
    <div className="space-y-6">
      <RefreshStatus
        active={refreshing}
        error={Boolean(error && data)}
        onRetry={reload}
      />

      <AdminPageHeader
        title={t("systemLogs.title", "System Logs")}
        actions={
          <>
            <span
              className="badge badge-green inline-flex items-center gap-1.5"
              title={t("systemLogs.redactedNotice", "Sensitive tokens, passwords, and secrets are automatically redacted.")}
            >
              <ShieldCheck size={13} aria-hidden="true" />
              <span>{lang === "en" ? "Immutable · Redacted" : "មិនអាចកែប្រែ · លាក់ទិន្នន័យសម្ងាត់"}</span>
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!logs.length}
              onClick={handleExportCsv}
            >
              <Download size={14} aria-hidden="true" />
              <span>{lang === "en" ? "Export CSV" : "នាំចេញ CSV"}</span>
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
              <RotateCw size={14} aria-hidden="true" />
              <span>{t("common.refresh", "Refresh")}</span>
            </button>
          </>
        }
      />

      <div className="audit-workspace">
        <div className="audit-workspace-switches" role="group"
          aria-label={lang === "en" ? "Audit view" : "ទិដ្ឋភាពសវនកម្ម"}>
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={actionFilter === "ALL"} onClick={resetFilters}>
            {lang === "en" ? "All audit events" : "ព្រឹត្តិការណ៍សវនកម្មទាំងអស់"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={actionFilter === "CUSTOMER_ACCESS"}
            onClick={() => { resetFilters(); setActionFilter("CUSTOMER_ACCESS"); }}>
            <ShieldCheck size={14} aria-hidden="true" />
            {lang === "en" ? "Account and plan changes" : "ការផ្លាស់ប្តូរគណនី និងកញ្ចប់"}
          </button>
        </div>
        <SavedFiltersBar route="system-logs" filters={{ actionFilter, resourceFilter, fromDate, toDate }} reset={resetFilters}
          apply={view => {
            setQuery('');
            setActionFilter(typeof view.actionFilter === 'string' ? view.actionFilter : 'ALL');
            setResourceFilter(typeof view.resourceFilter === 'string' ? view.resourceFilter : 'ALL');
            setFromDate(/^\d{4}-\d{2}-\d{2}$/.test(view.fromDate || '') ? view.fromDate : '');
            setToDate(/^\d{4}-\d{2}-\d{2}$/.test(view.toDate || '') ? view.toDate : '');
          }} />
        <section className="card space-y-4 min-w-0" aria-label={lang === "en" ? "Audit event history" : "ប្រវត្តិព្រឹត្តិការណ៍សវនកម្ម"}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="min-w-[220px] sm:min-w-[280px]">
              <SearchInput
                value={query}
                onChange={(val) => setQuery(typeof val === "string" ? val : "")}
                onClear={() => setQuery("")}
                placeholder={t("systemLogs.searchPlaceholder", "Search logs...")}
              />
            </div>

            {/* Action Filter */}
            <select
              className="select text-xs"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label={t("systemLogs.filterAction", "All Actions")}
            >
              <option value="ALL">
                {t("systemLogs.filterAction", "All Actions")}
              </option>
              <option value="LOGIN">LOGIN</option>
              <option value="CREATE">CREATE / ADD</option>
              <option value="UPDATE">UPDATE / CHANGE</option>
              <option value="DELETE">DEACTIVATE / DELETE</option>
              <option value="PAYMENT">PAYMENT</option>
              <option value="NOTIFICATION">NOTIFICATION</option>
              <option value="REPORT">REPORT EXPORT</option>
              <option value="CUSTOMER_ACCESS">{lang === "en" ? "Account and plan changes" : "ការផ្លាស់ប្តូរគណនី និងកញ្ចប់"}</option>
            </select>

            {/* Resource Filter */}
            <select
              className="select text-xs"
              value={resourceFilter}
              onChange={(e) => setResourceFilter(e.target.value)}
              aria-label={t("systemLogs.filterResource", "All Resources")}
            >
              <option value="ALL">
                {t("systemLogs.filterResource", "All Resources")}
              </option>
              <option value="USER">USER</option>
              <option value="TEMPLATE">TEMPLATE</option>
              <option value="INVITATION">INVITATION</option>
              <option value="NOTIFICATION">NOTIFICATION</option>
              <option value="PAYMENT">PAYMENT</option>
              <option value="PACKAGE">PACKAGE</option>
              <option value="SUBSCRIPTION">SUBSCRIPTION</option>
              <option value="REPORT">REPORT</option>
              <option value="SYSTEM">SYSTEM</option>
            </select>

            <input
              type="date"
              className="text-input text-xs"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label={lang === "en" ? "From date" : "ចាប់ពីថ្ងៃ"}
            />
            <input
              type="date"
              className="text-input text-xs"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label={lang === "en" ? "To date" : "ដល់ថ្ងៃ"}
            />

            {(query || actionFilter !== "ALL" || resourceFilter !== "ALL" || fromDate || toDate) && (
              <button
                type="button"
                onClick={resetFilters}
                className="btn btn-ghost btn-sm"
              >
                {lang === "en" ? "Reset" : "កំណត់ឡើងវិញ"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--ka-text-muted)]">
            <span className="tabular-nums">
              {lang === "en" ? "Showing" : "បង្ហាញ"}{" "}
              <strong className="text-[var(--ka-text)]">{logs.length}</strong>{" "}
              {lang === "en" ? "events" : "ព្រឹត្តិការណ៍"}
            </span>
            <span className="text-[var(--ka-border-strong)]">|</span>
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Clock size={12} className="text-[var(--ui-theme-gold)]" aria-hidden="true" />
              ICT
            </span>
          </div>
        </div>

        {loading ? (
          <Loading layout="system-logs" rows={7} />
        ) : error && !data ? (
          <ErrorState onRetry={reload} />
        ) : logs.length === 0 ? (
          <Empty
            label={
              lang === "en" ? "No audit logs found" : "មិនមានកំណត់ហេតុទេ"
            }
          />
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label={lang === "en" ? "System Audit Logs Table" : "តារាងកំណត់ហេតុប្រព័ន្ធ"}
            className="table-wrap"
          >
            <table className="data text-xs">
              <thead>
                <tr>
                  <th scope="col" className="whitespace-nowrap">
                    {t("systemLogs.colTimestamp", "Timestamp (ICT)")}
                  </th>
                  <th scope="col">{t("systemLogs.colActor", "Actor")}</th>
                  <th scope="col">{t("systemLogs.colAction", "Action")}</th>
                  <th scope="col">{t("systemLogs.colResource", "Resource")}</th>
                  <th scope="col">{t("systemLogs.colDescription", "Description")}</th>
                  <th scope="col">{t("systemLogs.colIp", "IP Address")}</th>
                  <th scope="col" className="text-right">
                    {lang === "en" ? "Details" : "លម្អិត"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const sanitizedDescription = redactSecrets(log.description);
                  const actionUpper = String(log.action || "").toUpperCase();
                  const isCreate = actionUpper.includes("CREATE");
                  const isDelete =
                    actionUpper.includes("DELETE") ||
                    actionUpper.includes("DEACTIVATE");
                  const isPayment = actionUpper.includes("PAYMENT");
                  const isLogin = actionUpper.includes("LOGIN");

                  return (
                    <tr key={log.id}>
                      <td data-label={t("systemLogs.colTimestamp", "Timestamp (ICT)")} className="whitespace-nowrap font-mono text-[var(--ka-text-muted)] text-[11px] tabular-nums">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td data-label={t("systemLogs.colActor", "Actor")}>
                        <div className="flex items-center gap-1.5 font-medium text-[var(--ka-text)]">
                          <User size={13} className="text-[var(--ka-text-muted)]" aria-hidden="true" />
                          <span>
                            {log.actorEmail ||
                              (log.actorUserId ? `User #${log.actorUserId}` : (
                                <span className="text-[var(--ka-text-muted)] italic">
                                  {lang === "en" ? "System" : "ប្រព័ន្ធ"}
                                </span>
                              ))}
                          </span>
                        </div>
                      </td>
                      <td data-label={t("systemLogs.colAction", "Action")}>
                        <StatusBadge
                          status={log.action}
                          tone={
                            isCreate
                              ? "green"
                              : isDelete
                              ? "red"
                              : isPayment
                              ? "gold"
                              : isLogin
                              ? "info"
                              : "gray"
                          }
                          label={log.action}
                        />
                      </td>
                      <td data-label={t("systemLogs.colResource", "Resource")}>
                        <span className="font-semibold text-[var(--ka-text)]">
                          {log.resourceType || "—"}
                        </span>
                        {log.resourceId && (
                          <span className="ml-1 font-mono text-[10px] text-[var(--ka-text-muted)]">
                            #{log.resourceId}
                          </span>
                        )}
                      </td>
                      <td data-label={t("systemLogs.colDescription", "Description")}>
                        <div
                          className="max-w-xs truncate text-[var(--ui-theme-muted)]"
                          title={sanitizedDescription}
                        >
                          {sanitizedDescription || "—"}
                        </div>
                      </td>
                      <td data-label={t("systemLogs.colIp", "IP Address")} className="font-mono text-[11px] text-[var(--ui-theme-muted)] whitespace-nowrap">
                        {log.ipAddress || "—"}
                      </td>
                      <td data-label={lang === "en" ? "Details" : "លម្អិត"} data-card-actions="true" className="text-right whitespace-nowrap">
                        <div className="row-actions justify-end">
                          <button
                            type="button"
                            onClick={() => setActiveLog(log)}
                            className="btn btn-ghost btn-sm"
                            title={t("systemLogs.inspectDetails", "Inspect Details")}
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--ui-theme-gold)]" />
                            <span>{t("systemLogs.inspectDetails", "Inspect")}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </section>
      </div>

      <DetailDrawer
        open={Boolean(activeLog)}
        onClose={() => setActiveLog(null)}
        title={activeLog ? `${t("systemLogs.drawerTitle", "Audit Log Entry")} #${activeLog.id}` : ""}
        subtitle={activeLog ? `${formatDateTime(activeLog.createdAt, lang)} · Asia/Phnom_Penh (ICT)` : ""}
        footer={
          activeLog ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveLog(null)}>
              {lang === "en" ? "Close" : "បិទ"}
            </button>
          ) : null
        }
      >
        {activeLog && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-[var(--ui-theme-muted)] font-medium">
                    {t("systemLogs.colAction", "Action")}
                  </span>
                  <div className="mt-0.5 font-mono text-xs font-bold">{activeLog.action}</div>
                </div>

                <div>
                  <span className="text-[11px] text-[var(--ui-theme-muted)] font-medium">
                    {t("systemLogs.colResource", "Resource")}
                  </span>
                  <div className="mt-0.5 font-semibold">
                    {activeLog.resourceType || "—"} {activeLog.resourceId && `#${activeLog.resourceId}`}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-[var(--ui-theme-muted)] font-medium">
                    {t("systemLogs.colActor", "Actor")}
                  </span>
                  <div className="mt-0.5 font-medium">
                    {activeLog.actorEmail || (activeLog.actorUserId ? `User #${activeLog.actorUserId}` : "System")}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-[var(--ui-theme-muted)] font-medium">
                    {t("systemLogs.colIp", "IP Address")}
                  </span>
                  <div className="mt-0.5 font-mono">{activeLog.ipAddress || "—"}</div>
                </div>
              </div>

              {activeLog.userAgent && (
                <div className="pt-2 border-t border-[var(--ui-theme-border)]">
                  <span className="text-[11px] text-[var(--ui-theme-muted)] font-medium">User Agent</span>
                  <div className="mt-0.5 font-mono text-[11px] text-[var(--ui-theme-muted)] break-all">
                    {activeLog.userAgent}
                  </div>
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold mb-1 flex items-center gap-1.5">
                <FileText size={13} />
                <span>{t("systemLogs.colDescription", "Description")}</span>
              </h4>
              <div className="p-3 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] select-text leading-relaxed">
                {redactSecrets(activeLog.description) || "—"}
              </div>
            </div>

            {activeLog.metadataJson && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-xs font-semibold">Metadata (JSON)</h4>
                  <button
                    type="button"
                    onClick={() => copyMetadata(formatAndRedactMetadata(activeLog.metadataJson))}
                    className="btn btn-ghost btn-sm"
                  >
                    {copied ? <Check size={12} className="text-[var(--ui-theme-success)]" /> : <Copy size={12} />}
                    <span>
                      {copied ? t("systemLogs.copiedJson", "Copied!") : t("systemLogs.copyJson", "Copy JSON")}
                    </span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl border border-[var(--ui-theme-border)] bg-[#111310] text-[#F1EDE4] font-mono text-[11px] overflow-x-auto select-all max-h-60">
                  {formatAndRedactMetadata(activeLog.metadataJson)}
                </pre>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
