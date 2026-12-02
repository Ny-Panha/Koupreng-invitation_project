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
  const healthStatus = healthSummary.status || (state.health ? "OK" : "UNKNOWN");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={copy("Infrastructure & Runtime", "ហេដ្ឋារចនាសម្ព័ន្ធ និងប្រព័ន្ធ")}
        title={copy("Platform Operations & Health", "ប្រតិបត្តិការ និងសុខភាពប្រព័ន្ធ")}
        subtitle={copy(
          "Live backend telemetry, Telegram bot readiness, and read-only server security policy posture.",
          "ទិន្នន័យសុខភាពប្រព័ន្ធផ្ទាល់ ស្ថានភាព Telegram Bot និងគោលការណ៍សុវត្ថិភាពម៉ាស៊ីនមេ។"
        )}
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
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={copy("System Posture", "ស្ថានភាពប្រព័ន្ធ")}
              value={String(healthStatus)}
              note={copy("Reported by /v1/admin/system-health", "រាយការណ៍ពី /v1/admin/system-health")}
              icon={healthStatus === "OK" ? CheckCircle2 : AlertTriangle}
              tone={healthStatus === "OK" ? "emerald" : "amber"}
            />
            <StatCard
              label={copy("Pending Payments", "ការទូទាត់រង់ចាំ")}
              value={String(healthSummary.pendingPayments ?? 0)}
              note={copy(
                `${healthSummary.rejectedPayments ?? 0} failed / rejected`,
                `${healthSummary.rejectedPayments ?? 0} បរាជ័យ / បដិសេធ`
              )}
              icon={Activity}
              tone="amber"
            />
            <StatCard
              label={copy("Failed Notifications", "សារជូនដំណឹងបរាជ័យ")}
              value={String(healthSummary.failedNotifications ?? systemSummary.failedNotifications ?? 0)}
              note={copy(
                `${systemSummary.totalNotifications ?? 0} total dispatches`,
                `សរុប ${systemSummary.totalNotifications ?? 0} សារ`
              )}
              icon={Server}
              tone={(healthSummary.failedNotifications ?? 0) > 0 ? "rose" : "cyan"}
            />
            <StatCard
              label={copy("Audit Events", "ព្រឹត្តិការណ៍សវនកម្ម")}
              value={String(healthSummary.auditLogEvents ?? 0)}
              note={copy(
                `${systemSummary.totalUsers ?? healthSummary.totalUsers ?? 0} accounts tracked`,
                `${systemSummary.totalUsers ?? healthSummary.totalUsers ?? 0} គណនី`
              )}
              icon={Database}
              tone="purple"
            />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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

              <div className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] p-3.5 text-xs space-y-2">
                <div className="font-semibold flex items-center gap-1.5">
                  <Lock size={14} className="text-[var(--ui-theme-gold)]" />
                  <span>{copy("Immutable Security & Payment Invariants (Server Enforced)", "គោលការណ៍សុវត្ថិភាព និងការទូទាត់ (អនុវត្តដោយម៉ាស៊ីនមេ)")}</span>
                </div>
                <ul className="space-y-1.5 text-[var(--ui-theme-muted)]">
                  <li>
                    <strong className="text-[var(--ui-theme-ink)]">RBAC Separation:</strong> ADMIN-only control plane; USER &amp; STAFF excluded from <code>/api/v1/admin/**</code>.
                  </li>
                  <li>
                    <strong className="text-[var(--ui-theme-ink)]">Payment Reconciliation:</strong> Pessimistic row locks + unique <code>payway_transaction_id</code> replay protection.
                  </li>
                  <li>
                    <strong className="text-[var(--ui-theme-ink)]">Currency Integrity:</strong> Strict USD (2dp) / KHR (0dp) separation; server-owned package &amp; template pricing.
                  </li>
                </ul>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
