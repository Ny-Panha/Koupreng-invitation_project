import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { useCallback, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Shield,
  Sparkles,
  User,
} from "lucide-react";
import {
  ActionButton,
  AdminPageHeader,
  Empty,
  ErrorState,
  FilterTabs,
  Loading,
  StatusBadge,
} from "../../shared/ui";
import { useResource } from "../../shared/hooks";
import { formatDate, formatDateTime, formatMoney } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import CustomerAccessDialog from "./CustomerAccessDialog";

function maskValue(value, masked) {
  if (!value) return "—";
  if (!masked) return value;
  const s = String(value);
  if (s.includes("@")) {
    const [local, domain] = s.split("@");
    return `${local.slice(0, 2)}${"•".repeat(Math.max(2, local.length - 2))}@${domain}`;
  }
  return s.length > 5 ? `${s.slice(0, 3)}••••${s.slice(-2)}` : "••••";
}

export default function AdminUserDetailPage() {
  const { lang, t } = useAdminLanguage();
  const isEn = lang === "en";
  const { userId } = useParams();
  const [params, setParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("invitations");
  const [maskPii, setMaskPii] = useState(false);
  const [requestedMode, setAccessMode] = useState(null);

  const load = useCallback(async () => {
    const [user, invitations] = await Promise.all([
      adminManagementService.user(userId),
      adminManagementService.userInvitations(userId),
    ]);

    const [paymentsRes, logsRes, subscriptionsRes] = await Promise.allSettled([
      typeof adminManagementService.payments === "function" ? adminManagementService.payments() : Promise.resolve([]),
      typeof adminManagementService.systemLogs === "function" ? adminManagementService.systemLogs() : Promise.resolve([]),
      typeof adminManagementService.customerSubscriptions === "function" && user?.role === "USER"
        ? adminManagementService.customerSubscriptions(userId) : Promise.resolve([]),
    ]);

    const allPayments = paymentsRes.status === "fulfilled" && Array.isArray(paymentsRes.value) ? paymentsRes.value : [];
    const userPayments = allPayments.filter(
      (p) =>
        (p.userId != null && String(p.userId) === String(userId)) ||
        (user?.email && p.userEmail && p.userEmail.toLowerCase() === user.email.toLowerCase())
    );

    const allLogs = logsRes.status === "fulfilled" && Array.isArray(logsRes.value) ? logsRes.value : [];
    const userLogs = allLogs.filter(
      (log) =>
        (log.actorUserId != null && String(log.actorUserId) === String(userId)) ||
        (String(log.resourceType || "").toUpperCase() === "USER" && String(log.resourceId) === String(userId)) ||
        (user?.email && log.actorEmail && log.actorEmail.toLowerCase() === user.email.toLowerCase())
    );

    return { user, invitations, userPayments, userLogs,
      subscriptions: subscriptionsRes.status === "fulfilled" ? subscriptionsRes.value : null };
  }, [userId]);

  const { data, loading, refreshing, error, reload } = useResource(load);

  if (loading) return <Loading />;
  if (!data) return <ErrorState onRetry={reload} />;

  const { user, invitations, userPayments = [], userLogs = [], subscriptions } = data;
  const accessMode = user.role === "USER" && (requestedMode || (params.get("access") === "grant" && subscriptions ? "grant" : null));
  const closeAccess = () => {
    setAccessMode(null);
    if (params.has("access")) {
      const next = new URLSearchParams(params);
      next.delete("access");
      setParams(next, { replace: true });
    }
  };
  const userInitials = (user.fullName || user.email || "U").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        eyebrow={isEn ? "CUSTOMER 360" : "ព័ត៌មានគណនីអ្នកប្រើប្រាស់ ៣៦០°"}
        title={user.fullName || user.email || (isEn ? `User #${user.id}` : `អ្នកប្រើប្រាស់ #${user.id}`)}
        subtitle={t("users.detailSubtitle", "ព័ត៌មានលម្អិតអ្នកប្រើប្រាស់ និងបញ្ជីសំបុត្រអញ្ជើញ")}
        actions={
          <>
            {user.role === "USER" && <>
              <ActionButton variant="ghost" size="sm" onClick={() => setAccessMode("reset")}>
                {isEn ? "Reset activation" : "កំណត់ការធ្វើឱ្យសកម្មឡើងវិញ"}
              </ActionButton>
              <ActionButton variant="primary" size="sm" disabled={!subscriptions} onClick={() => setAccessMode("grant")}>
                {isEn ? "Manage plan" : "គ្រប់គ្រងកញ្ចប់"}
              </ActionButton>
            </>}
            <ActionButton
              variant="ghost"
              size="sm"
              onClick={() => setMaskPii((v) => !v)}
              aria-pressed={maskPii}
            >
              {maskPii ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
              <span>{maskPii ? (isEn ? "Reveal PII" : "បង្ហាញ PII") : (isEn ? "Mask PII" : "បិទបាំង PII")}</span>
            </ActionButton>
            <Link to="/users" className="btn btn-ghost btn-sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("users.back", "ត្រឡប់ក្រោយ")}</span>
            </Link>
          </>
        }
      />

      {accessMode && <CustomerAccessDialog key={`${user.id}:${accessMode}`} mode={accessMode}
        customer={user} subscriptions={subscriptions || []} onClose={closeAccess} onSaved={reload} />}

      <section className="card space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[var(--ui-theme-border)]">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--ui-theme-border-strong)] bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)] font-bold text-lg">
              {userInitials}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-lg font-bold text-[var(--ui-theme-ink)]">
                  {user.fullName || (isEn ? "No name specified" : "មិនបានបញ្ជាក់ឈ្មោះ")}
                </span>
                <StatusBadge status={user.status} />
                <StatusBadge status={user.role} tone="gold" />
              </div>
              <p className="text-xs text-[var(--ui-theme-muted)] mt-1 flex items-center gap-2 flex-wrap tabular-nums">
                <span>ID: #{user.id}</span>
                <span>•</span>
                <span>
                  {invitations?.length || 0} {isEn ? "invitations owned" : "សំបុត្រអញ្ជើញជាម្ចាស់"}
                </span>
                <span>•</span>
                <span>
                  {userPayments.length} {isEn ? "orders" : "ការបញ្ជាទិញ"}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <DetailCard icon={Mail} label={t("users.colEmail", "អ៊ីមែល")} value={maskValue(user.email, maskPii)} />
          <DetailCard icon={Phone} label={t("users.colPhone", "លេខទូរស័ព្ទ")} value={maskValue(user.phone, maskPii)} />
          <DetailCard icon={Shield} label={t("users.colRole", "តួនាទី")} value={user.role} />
          <DetailCard icon={User} label={t("users.colStatus", "ស្ថានភាព")} value={user.status} />
          <DetailCard icon={Calendar} label={t("users.colCreated", "កាលបរិច្ឆេទបង្កើត")} value={formatDate(user.createdAt, lang)} />
          <DetailCard icon={Clock} label={t("users.colUpdated", "កាលបរិច្ឆេទកែប្រែ")} value={formatDate(user.updatedAt, lang)} />
        </div>
      </section>

      <section className="card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <FilterTabs
            active={activeTab}
            onChange={setActiveTab}
            items={[
              {
                key: "invitations",
                label: `${t("users.invitationsTitle", "បញ្ជីសំបុត្រអញ្ជើញ")} (${invitations?.length || 0})`,
              },
              {
                key: "payments",
                label: `${isEn ? "Payments & Orders" : "ការទូទាត់"} (${userPayments.length})`,
              },
              {
                key: "audit",
                label: `${isEn ? "Audit Activity" : "សកម្មភាពកំណត់ហេតុ"} (${userLogs.length})`,
              },
            ]}
          />
          <span className="text-xs text-[var(--ui-theme-muted)]">
            {isEn ? "Scoped view: private guest lists & gifts excluded" : "ទិន្នន័យសង្ខេប៖ មិនបង្ហាញបញ្ជីភ្ញៀវឯកជនទេ"}
          </span>
        </div>

        {activeTab === "invitations" && (
          !invitations?.length ? (
            <Empty label={t("users.noInvitations", "មិនមានសំបុត្រអញ្ជើញទេ")} />
          ) : (
            <div className="table-wrap" tabIndex={0} role="region" aria-label={isEn ? "User invitations" : "សំបុត្រអញ្ជើញរបស់អ្នកប្រើប្រាស់"}>
              <table className="data">
                <thead>
                  <tr>
                    <th>{t("invitations.colId", "ID")}</th>
                    <th>{t("invitations.colTitle", "Title")}</th>
                    <th>{t("invitations.colStatus", "Status")}</th>
                    <th>{t("invitations.colEvent", "Event date")}</th>
                    <th>{t("invitations.colModeration", "Moderation")}</th>
                  </tr>
                </thead>
                <tbody>
                  {invitations.map((invitation) => (
                    <tr key={invitation.id}>
                      <td className="font-mono text-xs tabular-nums">#{invitation.id}</td>
                      <td>
                        <div className="flex items-center gap-2 font-semibold text-[var(--ui-theme-ink)]">
                          <Sparkles size={14} className="text-[var(--ui-theme-gold)]" aria-hidden="true" />
                          <span>{invitation.title || invitation.slug || (isEn ? "Untitled Invitation" : "សំបុត្រអញ្ជើញគ្មានចំណងជើង")}</span>
                        </div>
                      </td>
                      <td><StatusBadge status={invitation.status} /></td>
                      <td className="tabular-nums text-xs text-[var(--ui-theme-muted)]">{formatDate(invitation.eventDate, lang)}</td>
                      <td><StatusBadge status={invitation.moderationStatus || "ACTIVE"} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {activeTab === "payments" && (
          !userPayments.length ? (
            <Empty label={isEn ? "No payment orders linked to this customer." : "មិនមានការបញ្ជាទិញភ្ជាប់នឹងគណនីនេះទេ។"} />
          ) : (
            <div className="table-wrap" tabIndex={0} role="region" aria-label={isEn ? "Customer payments" : "ការទូទាត់របស់គណនី"}>
              <table className="data">
                <thead>
                  <tr>
                    <th>{isEn ? "Order Code" : "លេខបញ្ជាទិញ"}</th>
                    <th>{isEn ? "Item" : "មុខទំនិញ"}</th>
                    <th className="text-right">{isEn ? "Amount" : "ទឹកប្រាក់"}</th>
                    <th>{isEn ? "Status" : "ស្ថានភាព"}</th>
                    <th>{isEn ? "Created" : "បង្កើតនៅ"}</th>
                  </tr>
                </thead>
                <tbody>
                  {userPayments.map((payment) => (
                    <tr key={payment.orderCode}>
                      <td className="font-mono text-xs font-semibold">
                        <Link to={`/payments?search=${encodeURIComponent(payment.orderCode)}`} className="inline-flex items-center gap-1 hover:underline">
                          <CreditCard size={13} aria-hidden="true" />
                          {payment.orderCode}
                        </Link>
                      </td>
                      <td>{payment.templateName || payment.packageName || payment.itemType}</td>
                      <td className="text-right tabular-nums font-semibold">
                        {formatMoney(payment.paidAmount ?? payment.amount, payment.currency)}
                      </td>
                      <td><StatusBadge status={payment.status} /></td>
                      <td className="tabular-nums text-xs text-[var(--ui-theme-muted)]">{formatDateTime(payment.createdAt, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {activeTab === "audit" && (
          !userLogs.length ? (
            <Empty label={isEn ? "No recent audit events recorded for this account." : "គ្មានកំណត់ហេតុថ្មីៗសម្រាប់គណនីនេះទេ។"} />
          ) : (
            <div className="table-wrap" tabIndex={0} role="region" aria-label={isEn ? "Customer audit activity" : "សកម្មភាពកំណត់ហេតុ"}>
              <table className="data">
                <thead>
                  <tr>
                    <th>{isEn ? "Time (ICT)" : "ពេលវេលា"}</th>
                    <th>{isEn ? "Action" : "សកម្មភាព"}</th>
                    <th>{isEn ? "Description" : "ការពិពណ៌នា"}</th>
                  </tr>
                </thead>
                <tbody>
                  {userLogs.slice(0, 30).map((log) => (
                    <tr key={log.id}>
                      <td className="tabular-nums text-xs text-[var(--ui-theme-muted)]">{formatDateTime(log.createdAt, lang)}</td>
                      <td>
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold">
                          <Activity size={13} className="text-[var(--ui-theme-gold)]" aria-hidden="true" />
                          {log.action}
                        </span>
                      </td>
                      <td className="whitespace-normal text-xs">{log.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>
    </div>
  );
}

function DetailCard({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 p-3.5 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)]">
      {Icon && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)]">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold text-[var(--ui-theme-muted)]">{label}</span>
        <strong className="block text-sm font-semibold text-[var(--ui-theme-ink)] mt-0.5 truncate">{value || "—"}</strong>
      </div>
    </div>
  );
}
