import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Database,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react";
import { AdminPageHeader, ErrorState, Loading, StatCard } from "../../shared/ui";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";

export default function AdminOperationsFeature() {
  const { lang } = useAdminLanguage();
  const copy = useCallback((en, km) => (lang === "en" ? en : km), [lang]);

  const [state, setState] = useState({
    loading: true,
    error: "",
    health: null,
    alerts: null,
    systemReport: null,
    telegramConfig: null,
  });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const [healthRes, alertsRes, systemRes, tgRes] = await Promise.allSettled([
        adminManagementService.systemHealth(),
        adminManagementService.alerts(),
        adminManagementService.systemReport(),
        adminManagementService.telegramAdminConfig(),
      ]);

      setState({
        loading: false,
        error:
          healthRes.status === "rejected" && alertsRes.status === "rejected"
            ? copy("Could not reach backend operations endpoints.", "មិនអាចទាក់ទងសេវាប្រតិបត្តិការបានទេ។")
            : "",
        health: healthRes.status === "fulfilled" ? healthRes.value : null,
        alerts: alertsRes.status === "fulfilled" ? alertsRes.value : null,
        systemReport: systemRes.status === "fulfilled" ? systemRes.value : null,
        telegramConfig: tgRes.status === "fulfilled" ? tgRes.value : null,
      });
    } catch (err) {
      setState({
        loading: false,
        error: err?.message || copy("Operations probe failed", "ការត្រួតពិនិត្យប្រតិបត្តិការបរាជ័យ"),
        health: null,
        alerts: null,
        systemReport: null,
        telegramConfig: null,
      });
    }
  }, [copy]);

  useEffect(() => {
    void load();
  }, [load]);

  const healthSummary = state.health?.summary || {};
  const systemSummary = state.systemReport?.summary || {};
  const alertRows = Array.isArray(state.alerts?.rows) ? state.alerts.rows : [];
  const healthStatus = healthSummary.status || "UNKNOWN";
  const statusLabel = healthStatus === "OK" ? copy("Healthy", "ដំណើរការល្អ")
    : healthStatus === "UNKNOWN" ? copy("Unavailable", "មិនអាចប្រើបាន") : healthStatus;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={copy("Platform Operations & Health", "ប្រតិបត្តិការ និងសុខភាពប្រព័ន្ធ")}
        actions={
          <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
            <RefreshCw size={14} className={state.loading ? "animate-spin" : ""} />
            <span>{copy("Refresh Telemetry", "ផ្ទុកឡើងវិញ")}</span>
          </button>
        }
      />

      {state.loading ? (
        <Loading />
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[1fr_2fr]" aria-label={copy("System health", "សុខភាពប្រព័ន្ធ")}>
            <div className="flex min-w-0 flex-col justify-between gap-5 rounded-[var(--ui-radius-panel)] bg-[#172723] p-5 text-[#eaf5f0]">
              <div className="flex items-center gap-2.5">
                {healthStatus === "OK" ? <CheckCircle2 size={20} aria-hidden="true" /> : <AlertTriangle size={20} aria-hidden="true" />}
                <h2 className="text-sm font-semibold">{copy("System status", "ស្ថានភាពប្រព័ន្ធ")}</h2>
              </div>
              <p className="text-3xl font-semibold">{statusLabel}</p>
              <Link to="/system-logs" className="w-fit text-sm font-semibold text-[#a5e6d0] hover:underline">
                {copy("Open audit log", "បើកកំណត់ហេតុសវនកម្ម")}
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label={copy("Pending Payments", "ការទូទាត់រង់ចាំ")}
              value={String(healthSummary.pendingPayments ?? "—")}
              note={copy(
                `${healthSummary.rejectedPayments ?? 0} failed / rejected`,
                `${healthSummary.rejectedPayments ?? 0} បរាជ័យ / បដិសេធ`
              )}
              icon={Activity}
              tone="amber"
            />
            <StatCard
              label={copy("Failed Notifications", "សារជូនដំណឹងបរាជ័យ")}
              value={String(healthSummary.failedNotifications ?? systemSummary.failedNotifications ?? "—")}
              note={copy(
                `${systemSummary.totalNotifications ?? 0} total dispatches`,
                `សរុប ${systemSummary.totalNotifications ?? 0} សារ`
              )}
              icon={Server}
              tone={(healthSummary.failedNotifications ?? 0) > 0 ? "rose" : "cyan"}
            />
            <StatCard
              label={copy("Audit Events", "ព្រឹត្តិការណ៍សវនកម្ម")}
              value={String(healthSummary.auditLogEvents ?? "—")}
              note={copy(
                `${systemSummary.totalUsers ?? healthSummary.totalUsers ?? 0} accounts tracked`,
                `${systemSummary.totalUsers ?? healthSummary.totalUsers ?? 0} គណនី`
              )}
              icon={Database}
              tone="purple"
            />
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-5">
            {/* Active System Alerts */}
            <section className="card space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--ui-theme-border)] pb-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <AlertTriangle size={16} className="text-[var(--ui-theme-gold)]" />
                  <span>{copy("Active Operational Alerts", "ការជូនដំណឹងប្រតិបត្តិការសកម្ម")}</span>
                </h2>
                <span className="badge badge-gray">{alertRows.length}</span>
              </div>

              <div className="space-y-2.5">
                {alertRows.length === 0 ? (
                  <p className="text-xs text-[var(--ui-theme-muted)]">
                    {copy("No alerts reported.", "មិនមានការជូនដំណឹងទេ។")}
                  </p>
                ) : (
                  alertRows.map((alert, idx) => (
                    <div
                      key={`${alert.title || "alert"}-${idx}`}
                      className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-3.5 text-xs flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`badge ${
                              alert.severity === "OK"
                                ? "badge-green"
                                : alert.severity === "WARNING"
                                ? "badge-amber"
                                : "badge-gray"
                            }`}
                          >
                            {alert.severity || "INFO"}
                          </span>
                          <strong>{alert.title}</strong>
                        </div>
                        <p className="text-[var(--ui-theme-muted)]">{alert.description}</p>
                      </div>
                      <strong className="font-mono text-sm">{alert.count ?? 0}</strong>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Telegram Bot Configuration & Policy Posture */}
            <section className="card space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--ui-theme-border)] pb-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Bot size={16} className="text-[var(--ui-theme-gold)]" />
                  <span>{copy("Telegram Bot & Server Policy Posture", "ការកំណត់ Telegram Bot និងគោលការណ៍ម៉ាស៊ីនមេ")}</span>
                </h2>
                <Link to="/notifications" className="text-xs font-semibold text-[var(--ui-theme-primary)] hover:underline">
                  {copy("Notification Ops →", "មជ្ឈមណ្ឌលសារ →")}
                </Link>
              </div>

              <div className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-3.5 text-xs space-y-2">
                <div className="font-semibold flex items-center gap-1.5 text-[var(--ui-theme-ink)]">
                  <ShieldCheck size={14} className="text-[var(--ui-theme-success)]" />
                  <span>{copy("Telegram Mini App Admin Runtime", "ព័ត៌មាន Telegram Mini App Admin")}</span>
                </div>
                {state.telegramConfig ? (
                  <dl className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <dt className="text-[var(--ui-theme-muted)]">Bot Username</dt>
                      <dd className="font-mono font-semibold">{state.telegramConfig.botUsername || "Configured on server"}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ui-theme-muted)]">WebApp Verification</dt>
                      <dd className="font-mono font-semibold">HMAC-SHA256 initData</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-[var(--ui-theme-muted)]">
                    {copy(
                      "Telegram runtime config unavailable or disabled in this profile.",
                      "ការកំណត់ Telegram មិនត្រូវបានបើកក្នុងទម្រង់នេះទេ។"
                    )}
                  </p>
                )}
              </div>

              <details className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] p-3.5 text-xs">
                <summary className="cursor-pointer font-semibold flex items-center gap-1.5 text-[var(--ui-theme-ink)]">
                  <Lock size={14} className="text-[var(--ui-theme-gold)]" />
                  <span>{copy("Server Policy Controls", "គោលការណ៍សុវត្ថិភាពម៉ាស៊ីនមេ")}</span>
                </summary>
                <dl className="grid grid-cols-1 gap-2 pt-3 text-[var(--ui-theme-muted)]">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-semibold text-[var(--ui-theme-ink)]">RBAC</dt>
                    <dd className="font-mono">ADMIN control plane</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-semibold text-[var(--ui-theme-ink)]">Reconciliation</dt>
                    <dd className="font-mono">Row lock + unique transaction ID</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-semibold text-[var(--ui-theme-ink)]">Currencies</dt>
                    <dd className="font-mono">USD (2dp) / KHR (0dp)</dd>
                  </div>
                </dl>
              </details>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
