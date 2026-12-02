import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  CalendarHeart,
  CreditCard,
  ExternalLink,
  LifeBuoy,
  RefreshCw,
} from "lucide-react";
import { AdminPageHeader, Empty, ErrorState, Loading, SearchInput, StatCard } from "../../shared/ui";
import { formatDateTime } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";

export default function AdminSupportFeature() {
  const { lang } = useAdminLanguage();
  const copy = useCallback((en, km) => (lang === "en" ? en : km), [lang]);

  const [query, setQuery] = useState("");
  const [state, setState] = useState({
    loading: true,
    error: "",
    payments: [],
    invitations: [],
    notifications: [],
  });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const [payments, invitations, notifications] = await Promise.all([
        adminManagementService.payments(),
        adminManagementService.invitations(),
        adminManagementService.notifications(),
      ]);
      setState({
        loading: false,
        error: "",
        payments: Array.isArray(payments) ? payments : [],
        invitations: Array.isArray(invitations) ? invitations : [],
        notifications: Array.isArray(notifications) ? notifications : [],
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err?.message || copy("Failed to load support queues", "មិនអាចផ្ទុកបញ្ជីការគាំទ្របានទេ"),
      }));
    }
  }, [copy]);

  useEffect(() => {
    void load();
  }, [load]);

  const queues = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (...fields) =>
      !q || fields.filter(Boolean).some((v) => String(v).toLowerCase().includes(q));

    const pendingPayments = state.payments
      .filter((p) => String(p.status || "").includes("PENDING") || p.status === "REVIEW_REQUIRED")
      .filter((p) => match(p.orderCode, p.payerName, p.templateName, p.packageName));

    const flaggedInvitations = state.invitations
      .filter(
        (inv) =>
          inv.moderationStatus === "HIDDEN" ||
          inv.moderationStatus === "FLAGGED" ||
          inv.status === "SUSPENDED"
      )
      .filter((inv) => match(inv.title, inv.slug, inv.ownerName, inv.ownerEmail));

    const failedNotifications = state.notifications
      .filter((n) => n.status === "FAILED")
      .filter((n) => match(n.title, n.message, n.recipientEmail, n.errorMessage));

    return { pendingPayments, flaggedInvitations, failedNotifications };
  }, [state.payments, state.invitations, state.notifications, query]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={copy("Support & Intervention Queue", "មជ្ឈមណ្ឌលគាំទ្រ និងដោះស្រាយបញ្ហា")}
        actions={
          <>
            <Link to="/notifications" className="btn btn-primary btn-sm">
              <Bell size={14} />
              <span>{copy("Send Notice", "ផ្ញើសារជូនដំណឹង")}</span>
            </Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
              <RefreshCw size={14} className={state.loading ? "animate-spin" : ""} />
              <span>{copy("Refresh", "ផ្ទុកឡើងវិញ")}</span>
            </button>
          </>
        }
      />

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label={copy("Pending KHQR Reviews", "ការទូទាត់រង់ចាំផ្ទៀងផ្ទាត់")}
          value={String(queues.pendingPayments.length)}
          icon={CreditCard}
          tone="amber"
        />
        <StatCard
          label={copy("Moderated Invitations", "កម្មវិធីផ្អាក ឬសម្គាល់ទុក")}
          value={String(queues.flaggedInvitations.length)}
          icon={CalendarHeart}
          tone="purple"
        />
        <StatCard
          label={copy("Failed Deliveries", "សារផ្ញើបរាជ័យ")}
          value={String(queues.failedNotifications.length)}
          icon={AlertCircle}
          tone="rose"
        />
      </section>

      <section className="card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ka-text-muted)]">
            <LifeBuoy size={15} className="text-[var(--ui-theme-gold)]" aria-hidden="true" />
            <span>{copy("Active Triage Queues", "បញ្ជីត្រួតពិនិត្យបច្ចុប្បន្ន")}</span>
          </div>
          <div className="w-full sm:w-72">
            <SearchInput
              value={query}
              onChange={(val) => setQuery(typeof val === "string" ? val : "")}
              onClear={() => setQuery("")}
              placeholder={copy("Filter queues...", "ស្វែងរកក្នុងជួរគាំទ្រ...")}
            />
          </div>
        </div>

        {state.loading ? (
          <Loading />
        ) : state.error ? (
          <ErrorState message={state.error} onRetry={load} />
        ) : queues.pendingPayments.length === 0 &&
          queues.flaggedInvitations.length === 0 &&
          queues.failedNotifications.length === 0 ? (
          <Empty label={copy("Zero open triage items — queues are clear", "គ្មានករណីត្រូវការដោះស្រាយទេ")} />
        ) : (
          <div className="space-y-6">
            {queues.pendingPayments.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">{copy("Pending Payment Verification", "ការទូទាត់រង់ចាំផ្ទៀងផ្ទាត់")}</h2>
                  <Link to="/payments?status=PENDING" className="text-xs font-semibold text-[var(--ui-theme-primary)] hover:underline">
                    {copy("Open Payments Ledger →", "បើកបញ្ជីការទូទាត់ →")}
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {queues.pendingPayments.slice(0, 6).map((p) => (
                    <div
                      key={p.orderCode}
                      className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-3.5 text-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-bold">{p.orderCode}</div>
                        <div className="text-[var(--ui-theme-muted)] truncate">
                          {p.templateName || p.packageName || "Order"} · {p.payerName || "No claimant"}
                        </div>
                      </div>
                      <Link to={`/payments?search=${encodeURIComponent(p.orderCode)}`} className="btn btn-primary btn-sm shrink-0">
                        <span>{copy("Reconcile", "ផ្ទៀងផ្ទាត់")}</span>
                        <ExternalLink size={11} />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {queues.flaggedInvitations.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">{copy("Moderated / Suspended Events", "កម្មវិធីដែលត្រូវបានផ្អាក ឬលាក់")}</h2>
                  <Link to="/invitations" className="text-xs font-semibold text-[var(--ui-theme-primary)] hover:underline">
                    {copy("Open Events Ops →", "បើកការគ្រប់គ្រងកម្មវិធី →")}
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {queues.flaggedInvitations.slice(0, 6).map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-3.5 text-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{inv.title || `Invitation #${inv.id}`}</div>
                        <div className="text-[var(--ui-theme-muted)]">
                          {inv.moderationStatus || inv.status} · {inv.ownerName || inv.ownerEmail || "Owner"}
                        </div>
                      </div>
                      <Link to="/invitations" className="btn btn-ghost btn-sm shrink-0">
                        {copy("Review", "ពិនិត្យ")}
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {queues.failedNotifications.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">{copy("Failed Notification Dispatches", "ការផ្ញើសារជូនដំណឹងបរាជ័យ")}</h2>
                  <Link to="/notifications" className="text-xs font-semibold text-[var(--ui-theme-primary)] hover:underline">
                    {copy("Open Notifications →", "បើកការជូនដំណឹង →")}
                  </Link>
                </div>
                <div className="space-y-2">
                  {queues.failedNotifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-[var(--ka-radius-md)] border border-[color-mix(in_srgb,var(--ui-theme-danger)_30%,transparent)] bg-[var(--ui-theme-danger-soft)] p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--ka-text)]">
                          #{n.id} · {n.title} ({n.channel})
                        </div>
                        <div className="text-[var(--ui-theme-danger)] font-mono text-[11px]">
                          {n.errorMessage || "Delivery error"}
                        </div>
                      </div>
                      <span className="text-[11px] text-[var(--ui-theme-muted)]">{formatDateTime(n.createdAt, lang)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
