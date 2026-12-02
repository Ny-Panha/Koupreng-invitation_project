import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { useMemo, useState } from "react";
import {
  FileText,
  RotateCw,
  ShieldCheck,
  User,
  Clock,
  Copy,
  Check,
  Eye,
} from "lucide-react";
import { AdminPageHeader, DetailDrawer, Loading, ErrorState, Empty, SearchInput } from "../../shared/ui";
import { useResource } from "../../shared/hooks";
import {
  formatDateTime,
  redactSecrets,
  formatAndRedactMetadata,
} from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";

export default function AdminSystemLogsPage() {
  const { lang, t } = useAdminLanguage();
  const { data, loading, refreshing, error, reload } = useResource(
    adminManagementService.systemLogs
  );
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [resourceFilter, setResourceFilter] = useState("ALL");
  const [activeLog, setActiveLog] = useState(null);
  const [copied, setCopied] = useState(false);

  const logs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter((log) => {
      if (actionFilter !== "ALL") {
        const act = String(log.action || "").toUpperCase();
        if (!act.includes(actionFilter)) return false;
      }
      if (resourceFilter !== "ALL") {
        const res = String(log.resourceType || "").toUpperCase();
        if (res !== resourceFilter) return false;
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
  }, [data, query, actionFilter, resourceFilter]);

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
  };

  return (
    <div className="space-y-6">
      <RefreshStatus
        active={refreshing}
        error={Boolean(error && data)}
        onRetry={reload}
      />

      <AdminPageHeader
        eyebrow={lang === "en" ? "Security & Audit" : "សុវត្ថិភាព និងសវនកម្ម"}
        title={t("systemLogs.title", "System Logs")}
        subtitle={t(
          "systemLogs.subtitle",
          "Auditable administrative actions and system security events"
        )}
        actions={
          <>
            <span className="badge badge-green inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{lang === "en" ? "Immutable Audit Trail" : "កំណត់ហេតុមិនអាចកែប្រែ"}</span>
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
              <RotateCw className="h-3.5 w-3.5" />
              <span>{t("common.refresh", "Refresh")}</span>
            </button>
          </>
        }
      />

      <section className="card space-y-4">
        {/* Filters Toolbar */}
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
              className="select py-1.5 text-xs"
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
            </select>

            {/* Resource Filter */}
            <select
              className="select py-1.5 text-xs"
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
              <option value="REPORT">REPORT</option>
              <option value="SYSTEM">SYSTEM</option>
            </select>

            {(query || actionFilter !== "ALL" || resourceFilter !== "ALL") && (
              <button
                type="button"
                onClick={resetFilters}
                className="btn btn-ghost py-1 px-2.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200"
              >
                {lang === "en" ? "Reset" : "កំណត់ឡើងវិញ"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
            <span>
              {lang === "en" ? "Showing" : "បង្ហាញ"}{" "}
              <strong className="text-slate-900 dark:text-zinc-100">
                {logs.length}
              </strong>{" "}
              {lang === "en" ? "events" : "ព្រឹត្តិការណ៍"}
            </span>
            <span className="text-slate-300 dark:text-zinc-700">|</span>
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Clock className="h-3 w-3 text-amber-500" />
              Asia/Phnom_Penh (ICT)
            </span>
          </div>
        </div>

        {/* Sensitive data note banner */}
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          <span>
            {t(
              "systemLogs.redactedNotice",
              "Sensitive tokens, passwords, and secrets are automatically redacted."
            )}
          </span>
        </div>

        {loading ? (
          <Loading />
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
            aria-label="System Audit Logs Table"
            className="table-wrap overflow-x-auto rounded-xl border border-slate-100 dark:border-zinc-800/80"
          >
            <table className="data w-full text-xs">
              <thead className="bg-slate-50/70 dark:bg-zinc-800/40 text-slate-600 dark:text-zinc-400">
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
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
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
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="whitespace-nowrap font-mono text-slate-500 text-[11px]">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-zinc-200">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {log.actorEmail ||
                              (log.actorUserId ? `User #${log.actorUserId}` : (
                                <span className="text-slate-400 italic">
                                  {lang === "en" ? "System" : "ប្រព័ន្ធ"}
                                </span>
                              ))}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge font-mono text-[10px] ${
                            isCreate
                              ? "badge-green"
                              : isDelete
                              ? "badge-rose bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                              : isPayment
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                              : isLogin
                              ? "badge-sky bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
                              : "badge-gray"
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td>
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          {log.resourceType || "—"}
                        </span>
                        {log.resourceId && (
                          <span className="ml-1 font-mono text-[10px] text-slate-400">
                            #{log.resourceId}
                          </span>
                        )}
                      </td>
                      <td>
                        <div
                          className="max-w-xs truncate text-[var(--ui-theme-muted)]"
                          title={sanitizedDescription}
                        >
                          {sanitizedDescription || "—"}
                        </div>
                      </td>
                      <td className="font-mono text-[11px] text-[var(--ui-theme-muted)] whitespace-nowrap">
                        {log.ipAddress || "—"}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setActiveLog(log)}
                          className="btn btn-ghost btn-sm"
                          title={t("systemLogs.inspectDetails", "Inspect Details")}
                        >
                          <Eye className="h-3.5 w-3.5 text-[var(--ui-theme-gold)]" />
                          <span>{t("systemLogs.inspectDetails", "Inspect")}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
                    {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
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
