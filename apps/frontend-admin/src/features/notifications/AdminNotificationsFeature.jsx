import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Bot,
  ExternalLink,
  Mail,
  RotateCw,
  Send,
  ShieldAlert,
  User,
  Users,
  XCircle,
} from "lucide-react";
import {
  ActionButton,
  AdminModal,
  AdminPageHeader,
  Empty,
  ErrorState,
  FilterTabs,
  Loading,
  SearchInput,
  StatCard,
  StatusBadge,
  Toast,
} from "../../shared/ui";
import { useResource, useToast } from "../../shared/hooks";
import { formatDateTime } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";

const EMPTY_FORM = {
  audienceMode: "USER", // "USER" | "BROADCAST"
  recipientId: "",
  type: "SYSTEM_ALERT",
  channel: "SYSTEM",
  title: "",
  message: "",
};

export default function AdminNotificationsPage() {
  const { lang, t } = useAdminLanguage();
  const en = lang === "en";
  const { data, setData, loading, refreshing, error, reload } = useResource(
    adminManagementService.notifications
  );
  const [form, setForm] = useState(EMPTY_FORM);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [busy, setBusy] = useState(false);
  const [showComposerModal, setShowComposerModal] = useState(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const { toast, show, clear } = useToast();

  const notifications = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (channelFilter !== "ALL" && item.channel !== channelFilter) return false;
      if (!q) return true;
      return [item.title, item.message, item.recipientEmail, item.type, item.status]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [data, query, statusFilter, channelFilter]);

  const setField = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const resetComposer = () => {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setShowBroadcastModal(false);
    setShowComposerModal(false);
  };

  const validateForm = () => {
    const errors = {};
    if (!form.title.trim()) {
      errors.title = en ? "Title is required" : "សូមបញ្ចូលចំណងជើង";
    }
    if (!form.message.trim()) {
      errors.message = en ? "Message is required" : "សូមបញ្ចូលខ្លឹមសារសារ";
    }
    if (form.audienceMode === "USER") {
      const idNum = Number(form.recipientId);
      if (!form.recipientId || Number.isNaN(idNum) || idNum <= 0) {
        errors.recipientId = t(
          "notifications.invalidRecipient",
          "Please provide a valid numeric User ID."
        );
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (form.audienceMode === "BROADCAST") {
      setShowBroadcastModal(true);
      return;
    }

    executeDispatch();
  };

  const executeDispatch = async () => {
    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
        channel: form.channel,
        userId: form.audienceMode === "USER" ? Number(form.recipientId) : null,
      };

      const created = await adminManagementService.createNotification(payload);
      setData((prev) => [created, ...(prev || [])]);
      resetComposer();
      show(
        en
          ? `Notification saved. Server status: ${created?.status || "QUEUED"}`
          : `បានរក្សាទុកការជូនដំណឹង (${created?.status || "QUEUED"})`
      );
    } catch (err) {
      show(
        err?.message ||
          t("notifications.toastFail", "Could not send notification"),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const channelMetrics = useMemo(() => {
    const rows = data || [];
    return {
      total: rows.length,
      telegram: rows.filter((r) => String(r.channel || "").toUpperCase() === "TELEGRAM").length,
      email: rows.filter((r) => String(r.channel || "").toUpperCase() === "EMAIL").length,
      failed: rows.filter((r) => ["FAILED", "CANCELLED"].includes(String(r.status || "").toUpperCase())).length,
    };
  }, [data]);

  const statusTabs = useMemo(
    () => [
      { key: "ALL", label: t("notifications.filterAll", "All Statuses") },
      { key: "PENDING", label: "PENDING" },
      { key: "SENT", label: "SENT" },
      { key: "DELIVERED", label: "DELIVERED" },
      { key: "FAILED", label: "FAILED" },
      { key: "READ", label: "READ" },
    ],
    [t]
  );

  return (
    <div className="space-y-5">
      <RefreshStatus
        active={refreshing}
        error={Boolean(error && data)}
        onRetry={reload}
      />

      <AdminPageHeader
        title={t("notifications.title", "Notifications")}
        actions={
          <>
            <ActionButton variant="ghost" size="sm" onClick={reload}>
              <RotateCw size={14} aria-hidden="true" />
              <span>{t("common.refresh", "Refresh")}</span>
            </ActionButton>
            <ActionButton
              variant="primary"
              size="sm"
              onClick={() => {
                setFieldErrors({});
                setShowComposerModal(true);
              }}
            >
              <Send size={14} aria-hidden="true" />
              <span>{t("notifications.sendBtn", "Send Notification")}</span>
            </ActionButton>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className="rounded-[var(--ui-radius-panel)] bg-[#172723] p-5 text-[#eaf5f0]" aria-labelledby="failed-dispatch-title">
        <div className="flex items-center gap-2">
          <XCircle size={17} aria-hidden="true" />
          <h2 id="failed-dispatch-title" className="text-sm font-semibold">{en ? "Failed deliveries" : "បរាជ័យការផ្ញើ"}</h2>
        </div>
        <p className="my-3 font-mono text-3xl font-semibold">{data ? channelMetrics.failed : "—"}</p>
        <button type="button" className="min-h-9 text-start text-sm font-semibold text-[#a5e6d0] hover:underline"
          disabled={!data} aria-pressed={statusFilter === "FAILED"}
          onClick={() => { setChannelFilter("ALL"); setStatusFilter(statusFilter === "FAILED" ? "ALL" : "FAILED"); }}>
          {en ? "Show failed dispatches" : "មើលការផ្ញើដែលបានបរាជ័យ"}
        </button>
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label={en ? "Total Dispatches" : "ការផ្ញើសរុប"}
          value={channelMetrics.total}
          icon={Bell}
          tone="bronze"
        />
        <StatCard
          label="Telegram"
          value={channelMetrics.telegram}
          icon={Bot}
          tone="cyan"
        />
        <StatCard
          label={en ? "Email Channel" : "ប៉ុស្តិ៍អ៊ីមែល"}
          value={channelMetrics.email}
          icon={Mail}
          tone="emerald"
        />
      </div>
      </div>

      <section className="card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onChange={(val) => setQuery(typeof val === "string" ? val : "")}
              onClear={() => setQuery("")}
              placeholder={t("notifications.searchPlaceholder", "Search notifications...")}
              className="min-w-[220px]"
            />

            <select
              className="select text-xs"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              aria-label={t("notifications.channelLabel", "Channel")}
            >
              <option value="ALL">{t("notifications.channelAll", "All Channels")}</option>
              <option value="SYSTEM">SYSTEM</option>
              <option value="EMAIL">EMAIL</option>
              <option value="TELEGRAM">TELEGRAM</option>
            </select>
          </div>

          <FilterTabs items={statusTabs} active={statusFilter} onChange={setStatusFilter} />
        </div>

        {loading ? (
          <Loading />
        ) : error && !data ? (
          <ErrorState onRetry={reload} />
        ) : notifications.length === 0 ? (
          <Empty label={en ? "No notifications found" : "មិនមានការជូនដំណឹងទេ"} />
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label={en ? "Notification History Table" : "តារាងប្រវត្តិការជូនដំណឹង"}
            className="table-wrap"
          >
            <table className="data">
              <thead>
                <tr>
                  <th scope="col" className="w-16">
                    {t("users.colId", "ID")}
                  </th>
                  <th scope="col">{t("notifications.colType", "Type")}</th>
                  <th scope="col">{t("notifications.colChannel", "Channel")}</th>
                  <th scope="col">{t("notifications.colTitle", "Title")}</th>
                  <th scope="col">{t("notifications.colRecipient", "Recipient")}</th>
                  <th scope="col">{t("notifications.colStatus", "Status")}</th>
                  <th scope="col">{t("notifications.colSentAt", "Created")}</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((item) => (
                  <tr key={item.id}>
                    <td className="font-mono text-xs text-[var(--ka-text-muted)] tabular-nums">
                      #{item.id}
                    </td>
                    <td>
                      <StatusBadge status={item.type} tone="gray" label={item.type} />
                    </td>
                    <td className="text-xs font-medium text-[var(--ka-text)]">
                      {item.channel}
                    </td>
                    <td>
                      <strong className="text-sm font-semibold text-[var(--ka-text)]">
                        {item.title}
                      </strong>
                      <div className="text-xs text-[var(--ka-text-muted)] line-clamp-1 max-w-sm mt-0.5">
                        {item.message}
                      </div>
                      {item.actionUrl && (
                        <div className="mt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ui-theme-gold)] font-mono">
                            <ExternalLink size={12} aria-hidden="true" />
                            {item.actionUrl}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="text-xs">
                      {item.recipientEmail ? (
                        <span className="text-[var(--ka-text)]">{item.recipientEmail}</span>
                      ) : item.recipientId ? (
                        <span className="font-mono text-[var(--ka-text-muted)]">
                          User #{item.recipientId}
                        </span>
                      ) : (
                        <StatusBadge
                          status="BROADCAST"
                          tone="gold"
                          label={en ? "System Broadcast" : "ការផ្សាយទូទៅ"}
                        />
                      )}
                    </td>
                    <td>
                      <div className="space-y-0.5">
                        <StatusBadge
                          status={item.status}
                          tone={item.status === "SENT" ? "info" : undefined}
                        />
                        {item.errorMessage && (
                          <div className="text-[11px] text-[var(--ui-theme-danger)] font-mono">
                            {item.errorMessage}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="text-xs text-[var(--ka-text-muted)] whitespace-nowrap tabular-nums">
                      {formatDateTime(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AdminModal
        open={showComposerModal}
        onClose={resetComposer}
        title={t("notifications.createTitle", "Send Notification")}
        icon={Send}
        size="standard"
        busy={busy}
        dirty={Boolean(form.title || form.message || form.recipientId)}
        footer={
          <>
            <ActionButton variant="ghost" disabled={busy} onClick={resetComposer}>
              {t("notifications.cancelBtn", "Cancel")}
            </ActionButton>
            <button
              type="submit"
              form="notification-composer-form"
              className="btn btn-primary"
              disabled={busy}
            >
              {busy ? (
                t("notifications.sending", "Sending...")
              ) : (
                <>
                  <Send size={14} aria-hidden="true" />
                  <span>{t("notifications.sendBtn", "Send Notification")}</span>
                </>
              )}
            </button>
          </>
        }
      >
        <form id="notification-composer-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <span className="block text-xs font-semibold text-[var(--ka-text)] mb-1.5">
              {t("notifications.audienceLabel", "Target Audience")}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setField("audienceMode", "USER")}
                className={`flex items-center gap-2.5 p-3 rounded-[var(--ka-radius-md)] border text-left transition-colors cursor-pointer ${
                  form.audienceMode === "USER"
                    ? "border-[var(--ui-theme-action)] bg-[var(--ui-theme-action-soft)] text-[var(--ka-text)]"
                    : "border-[var(--ka-border-default)] hover:bg-[var(--ka-hover)] text-[var(--ka-text-muted)]"
                }`}
              >
                <User size={16} className="shrink-0 text-[var(--ui-theme-action)]" aria-hidden="true" />
                <span className="text-xs font-semibold">
                  {t("notifications.audienceUser", "Single User")}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setField("audienceMode", "BROADCAST")}
                className={`flex items-center gap-2.5 p-3 rounded-[var(--ka-radius-md)] border text-left transition-colors cursor-pointer ${
                  form.audienceMode === "BROADCAST"
                    ? "border-[var(--ui-theme-gold)] bg-[var(--ui-theme-gold-soft)] text-[var(--ka-text)]"
                    : "border-[var(--ka-border-default)] hover:bg-[var(--ka-hover)] text-[var(--ka-text-muted)]"
                }`}
              >
                <Users size={16} className="shrink-0 text-[var(--ui-theme-gold)]" aria-hidden="true" />
                <span className="text-xs font-semibold">
                  {t("notifications.audienceBroadcast", "All Users Broadcast")}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {form.audienceMode === "USER" && (
              <div>
                <label htmlFor="notif-user-id" className="block text-xs font-semibold text-[var(--ka-text)] mb-1">
                  {t("notifications.userIdLabel", "Recipient User ID")}{" "}
                  <span className="text-[var(--ui-theme-danger)]">*</span>
                </label>
                <input
                  id="notif-user-id"
                  className={`text-input w-full ${fieldErrors.recipientId ? "border-[var(--ui-theme-danger)]" : ""}`}
                  type="number"
                  min="1"
                  disabled={busy}
                  value={form.recipientId}
                  onChange={(e) => setField("recipientId", e.target.value)}
                  placeholder={t("notifications.userIdPlaceholder", "e.g. 101")}
                />
                {fieldErrors.recipientId && (
                  <p className="text-[11px] text-[var(--ui-theme-danger)] mt-1">{fieldErrors.recipientId}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="notif-type" className="block text-xs font-semibold text-[var(--ka-text)] mb-1">
                {t("notifications.typeLabel", "Type")}
              </label>
              <select
                id="notif-type"
                className="select w-full"
                value={form.type}
                disabled={busy}
                onChange={(e) => setField("type", e.target.value)}
              >
                <option value="SYSTEM_ALERT">{en ? "System Alert" : "ការជូនដំណឹងប្រព័ន្ធ"}</option>
                <option value="ADMIN_NOTICE">{en ? "Admin Notice" : "សេចក្តីជូនដំណឹង Admin"}</option>
              </select>
            </div>

            <div>
              <label htmlFor="notif-channel" className="block text-xs font-semibold text-[var(--ka-text)] mb-1">
                {t("notifications.channelLabel", "Channel")}
              </label>
              <select
                id="notif-channel"
                className="select w-full"
                value={form.channel}
                disabled={busy}
                onChange={(e) => setField("channel", e.target.value)}
              >
                <option value="SYSTEM">{en ? "System (In-App)" : "ប្រព័ន្ធក្នុងកម្មវិធី (System)"}</option>
                <option value="EMAIL">{en ? "Email Delivery" : "ផ្ញើតាមអ៊ីមែល (Email)"}</option>
                <option value="TELEGRAM">{en ? "Telegram Merchant Alert" : "Telegram Alert"}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="notif-title" className="block text-xs font-semibold text-[var(--ka-text)] mb-1">
                {t("notifications.titleLabel", "Title")}{" "}
                <span className="text-[var(--ui-theme-danger)]">*</span>
              </label>
              <input
                id="notif-title"
                className={`text-input w-full ${fieldErrors.title ? "border-[var(--ui-theme-danger)]" : ""}`}
                value={form.title}
                disabled={busy}
                onChange={(e) => setField("title", e.target.value)}
                placeholder={t("notifications.titlePlaceholder", "Notification title...")}
              />
              {fieldErrors.title && (
                <p className="text-[11px] text-[var(--ui-theme-danger)] mt-1">{fieldErrors.title}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="notif-message" className="block text-xs font-semibold text-[var(--ka-text)] mb-1">
                {t("notifications.messageLabel", "Message Content")}{" "}
                <span className="text-[var(--ui-theme-danger)]">*</span>
              </label>
              <textarea
                id="notif-message"
                className={`text-input w-full py-2 min-h-[96px] ${fieldErrors.message ? "border-[var(--ui-theme-danger)]" : ""}`}
                rows={4}
                value={form.message}
                disabled={busy}
                onChange={(e) => setField("message", e.target.value)}
                placeholder={t("notifications.messagePlaceholder", "Write notification message here...")}
              />
              {fieldErrors.message && (
                <p className="text-[11px] text-[var(--ui-theme-danger)] mt-1">{fieldErrors.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-[var(--ka-radius-md)] border border-[var(--ka-border-subtle)] bg-[var(--ka-surface-2)] px-3 py-2 text-[11px] text-[var(--ka-text-muted)]">
            <ShieldAlert size={14} className="shrink-0 text-[var(--ui-theme-gold)]" aria-hidden="true" />
            <span>
              {t(
                "notifications.paymentNotice",
                "Payment confirmations are automated financial records and cannot be manually drafted."
              )}
            </span>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={showBroadcastModal}
        onClose={() => !busy && setShowBroadcastModal(false)}
        title={t("notifications.broadcastConfirmTitle", "Confirm Broadcast Announcement")}
        icon={AlertTriangle}
        size="compact"
        busy={busy}
        footer={
          <>
            <ActionButton variant="ghost" disabled={busy} onClick={() => setShowBroadcastModal(false)}>
              {t("notifications.cancelBtn", "Cancel")}
            </ActionButton>
            <ActionButton variant="primary" disabled={busy} onClick={executeDispatch}>
              {busy
                ? t("notifications.sending", "Sending...")
                : t("notifications.broadcastConfirmBtn", "Confirm & Broadcast")}
            </ActionButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="rounded-[var(--ka-radius-md)] border border-[color-mix(in_srgb,var(--ui-theme-warning)_35%,transparent)] bg-[var(--ui-theme-warning-soft)] p-3 text-[var(--ui-theme-warning)] font-semibold">
            {t(
              "notifications.broadcastConfirmWarning",
              "You are about to broadcast this notification to all active users on the platform. This action cannot be undone once confirmed."
            )}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-[var(--ka-radius-md)] border border-[var(--ka-border-subtle)] bg-[var(--ka-surface-2)] p-3">
            <dt className="text-[var(--ka-text-muted)] font-medium">{en ? "Title" : "ចំណងជើង"}</dt>
            <dd className="text-right font-semibold text-[var(--ka-text)]">{form.title}</dd>
            <dt className="text-[var(--ka-text-muted)] font-medium">{en ? "Type / Channel" : "ប្រភេទ / ប៉ុស្តិ៍"}</dt>
            <dd className="text-right font-mono text-[var(--ka-text)]">{form.type} · {form.channel}</dd>
            <dt className="text-[var(--ka-text-muted)] font-medium">{en ? "Audience" : "ទស្សនិកជន"}</dt>
            <dd className="text-right font-semibold text-[var(--ka-text)]">
              {en ? "All Active Platform Users" : "អ្នកប្រើប្រាស់សកម្មទាំងអស់"}
            </dd>
          </dl>
        </div>
      </AdminModal>

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
