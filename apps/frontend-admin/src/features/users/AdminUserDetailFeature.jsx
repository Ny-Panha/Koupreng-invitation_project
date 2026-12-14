import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { useCallback, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Shield,
  Sparkles,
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
import "./customer-access.css";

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
  const [copyStatus, setCopyStatus] = useState("");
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

    const subscriptions = subscriptionsRes.status === "fulfilled" ? subscriptionsRes.value : null;
    const grantIds = new Set((subscriptions || []).map(item => String(item.id)));
    const allLogs = logsRes.status === "fulfilled" && Array.isArray(logsRes.value) ? logsRes.value : [];
    const userLogs = allLogs.filter(
      (log) =>
        (log.actorUserId != null && String(log.actorUserId) === String(userId)) ||
        (String(log.resourceType || "").toUpperCase() === "USER" && String(log.resourceId) === String(userId)) ||
        (String(log.resourceType || "").toUpperCase() === "SUBSCRIPTION" && grantIds.has(String(log.resourceId))) ||
        (user?.email && log.actorEmail && log.actorEmail.toLowerCase() === user.email.toLowerCase())
    );

    return { user, invitations, userPayments, userLogs, subscriptions };
  }, [userId]);

  const { data, loading, refreshing, error, reload } = useResource(load);

  if (loading) return <Loading layout="user-detail" />;
  if (!data) return <ErrorState onRetry={reload} />;

  const { user, invitations, userPayments = [], userLogs = [], subscriptions } = data;
  const activePlan = subscriptions?.find(item => item.active && item.paymentStatus === "PAID") || subscriptions?.find(item => item.active);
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
              <span>{maskPii ? (isEn ? "Reveal PII" : "បង្ហាញព័ត៌មានផ្ទាល់ខ្លួន") : (isEn ? "Mask PII" : "លាក់ព័ត៌មានផ្ទាល់ខ្លួន")}</span>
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

      <div className="customer-360-workspace">
        <aside className="customer-360-profile" aria-label={isEn ? "Account profile" : "ព័ត៌មានគណនី"}>
          <header>
            <span className="customer-monogram" aria-hidden="true">{userInitials}</span>
            <div><strong className="font-mono">#{user.id}</strong>
              <div><StatusBadge status={user.status} /> <StatusBadge status={user.role} tone="gold" /></div>
            </div>
          </header>
          <dl>
            <DetailRow icon={Mail} label={t("users.colEmail", "អ៊ីមែល")} value={maskValue(user.email, maskPii)} />
            <DetailRow icon={Phone} label={t("users.colPhone", "លេខទូរស័ព្ទ")} value={maskValue(user.phone, maskPii)} />
            {user.role === "USER" && <>
              <DetailRow icon={Shield} label={isEn ? "Sign-in" : "ការចូលគណនី"} value={user.mustChangePassword
                ? (isEn ? "Activation required" : "ត្រូវធ្វើឱ្យសកម្ម") : (isEn ? "Standard sign-in" : "ការចូលធម្មតា")} />
              {user.mustChangePassword && user.tempPasswordExpiresAt &&
                <DetailRow icon={Clock} label={isEn ? "Credential expiration" : "ពាក្យសម្ងាត់ផុតកំណត់"} value={formatDateTime(user.tempPasswordExpiresAt, lang)} />}
            </>}
            <DetailRow icon={Calendar} label={t("users.colCreated", "កាលបរិច្ឆេទបង្កើត")} value={formatDate(user.createdAt, lang)} />
            <DetailRow icon={Clock} label={t("users.colUpdated", "កាលបរិច្ឆេទកែប្រែ")} value={formatDate(user.updatedAt, lang)} />
            {user.role === 'USER' && <DetailRow icon={Sparkles} label={isEn ? 'Active plan' : 'កញ្ចប់សកម្ម'}
              value={subscriptions == null ? (isEn ? 'Unavailable' : 'មិនអាចទាញយកបាន') : activePlan?.packageName || (isEn ? 'No active plan' : 'គ្មានកញ្ចប់សកម្ម')} />}
          </dl>
          {navigator.clipboard && <ActionButton variant="ghost" size="sm" onClick={async () => {
            try {
              await navigator.clipboard.writeText(String(user.id));
              setCopyStatus(isEn ? 'Account ID copied' : 'បានចម្លងលេខសម្គាល់គណនី');
            } catch {
              setCopyStatus(isEn ? 'Could not copy account ID' : 'មិនអាចចម្លងលេខសម្គាល់គណនីបានទេ');
            }
          }}>
            <Copy size={15} aria-hidden="true" />{isEn ? 'Copy account ID' : 'ចម្លងលេខសម្គាល់គណនី'}
          </ActionButton>}
          <span role="status">{copyStatus}</span>
        </aside>

        <section className="customer-360-history" aria-label={isEn ? "Customer activity" : "សកម្មភាពអតិថិជន"}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <FilterTabs
            active={activeTab}
            onChange={setActiveTab}
            items={[
              {
                key: "invitations",
                label: `${t("users.invitationsTitle", "បញ្ជីធៀបអញ្ជើញ")} (${invitations?.length || 0})`,
              },
              {
                key: "payments",
                label: `${isEn ? "Payments & Orders" : "ការទូទាត់"} (${userPayments.length})`,
              },
              ...(user.role === "USER" ? [{
                key: "plans",
                label: isEn ? "Plan history" : "ប្រវត្តិកញ្ចប់",
              }] : []),
              {
                key: "audit",
                label: `${isEn ? "Audit Activity" : "សកម្មភាពកំណត់ហេតុ"} (${userLogs.length})`,
              },
            ]}
          />
        </div>

        {activeTab === "invitations" && (
          !invitations?.length ? (
            <Empty label={t("users.noInvitations", "មិនមានធៀបអញ្ជើញទេ")} />
          ) : (
            <div className="table-wrap" tabIndex={0} role="region" aria-label={isEn ? "User invitations" : "ធៀបអញ្ជើញរបស់អ្នកប្រើប្រាស់"}>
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
                      <td data-label={t("invitations.colId", "ID")} className="font-mono text-xs tabular-nums">#{invitation.id}</td>
                      <td data-label={t("invitations.colTitle", "Title")} data-card-primary="true">
                        <div className="flex items-center gap-2 font-semibold text-[var(--ui-theme-ink)]">
                          <Sparkles size={14} className="text-[var(--ui-theme-gold)]" aria-hidden="true" />
                          <span>{invitation.title || invitation.slug || (isEn ? "Untitled Invitation" : "ធៀបអញ្ជើញគ្មានចំណងជើង")}</span>
                        </div>
                      </td>
                      <td data-label={t("invitations.colStatus", "Status")}><StatusBadge status={invitation.status} /></td>
                      <td data-label={t("invitations.colEvent", "Event date")} className="tabular-nums text-xs text-[var(--ui-theme-muted)]">{formatDate(invitation.eventDate, lang)}</td>
                      <td data-label={t("invitations.colModeration", "Moderation")}><StatusBadge status={invitation.moderationStatus || "ACTIVE"} /></td>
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
                      <td data-label={isEn ? "Order Code" : "លេខបញ្ជាទិញ"} data-card-primary="true" className="font-mono text-xs font-semibold">
                        <Link to={`/payments?search=${encodeURIComponent(payment.orderCode)}`} className="inline-flex items-center gap-1 hover:underline">
                          <CreditCard size={13} aria-hidden="true" />
                          {payment.orderCode}
                        </Link>
                      </td>
                      <td data-label={isEn ? "Item" : "មុខទំនិញ"}>{payment.templateName || payment.packageName || payment.itemType}</td>
                      <td data-label={isEn ? "Amount" : "ទឹកប្រាក់"} className="text-right tabular-nums font-semibold">
                        {formatMoney(payment.paidAmount ?? payment.amount, payment.currency)}
                      </td>
                      <td data-label={isEn ? "Status" : "ស្ថានភាព"}><StatusBadge status={payment.status} /></td>
                      <td data-label={isEn ? "Created" : "បង្កើតនៅ"} className="tabular-nums text-xs text-[var(--ui-theme-muted)]">{formatDateTime(payment.createdAt, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {activeTab === "plans" && (
          subscriptions == null ? <ErrorState onRetry={reload} />
            : !subscriptions.length ? <Empty label={isEn ? "No plan history" : "គ្មានប្រវត្តិកញ្ចប់"} />
              : <ol className="customer-plan-history">
                {subscriptions.map(item => <li key={item.id}>
                  <div><strong>{item.packageName}</strong><StatusBadge status={item.status} /></div>
                  <p>{item.grantSource === "ADMIN_GRANT" ? (isEn ? "Complimentary" : "ឥតគិតថ្លៃ") : (isEn ? "Paid subscription" : "ការជាវបង់ប្រាក់")}</p>
                  <p className="font-mono">{formatDateTime(item.startDate, lang)} – {item.endDate ? formatDateTime(item.endDate, lang) : (isEn ? "No end date" : "គ្មានថ្ងៃបញ្ចប់")}</p>
                </li>)}
              </ol>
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
                      <td data-label={isEn ? "Time (ICT)" : "ពេលវេលា"} className="tabular-nums text-xs text-[var(--ui-theme-muted)]">{formatDateTime(log.createdAt, lang)}</td>
                      <td data-label={isEn ? "Action" : "សកម្មភាព"} data-card-primary="true">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold">
                          <Activity size={13} className="text-[var(--ui-theme-gold)]" aria-hidden="true" />
                          {log.action}
                        </span>
                      </td>
                      <td data-label={isEn ? "Description" : "ការពិពណ៌នា"} className="whitespace-normal text-xs">{log.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        </section>
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div>
      <dt><Icon size={15} aria-hidden="true" />{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}
