import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileSearch,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import AdminDialog from "../../layouts/components/AdminDialog";
import {
  AdminPageHeader,
  DetailDrawer,
  Empty,
  ErrorState,
  Loading,
  SearchInput,
  StatCard,
  Toast,
} from "../../shared/ui";
import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { useResource, useToast } from "../../shared/hooks";
import { formatDate, formatDateTime, formatMoney } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";

const emptyBankRecord = {
  reference: "",
  amount: "",
  currency: "",
  merchant: "",
  notes: "",
  successfulAndUnreversed: false,
};

function money(amount, currency = "USD") {
  if (amount === null || amount === undefined || amount === "") return "—";
  const num = Number(amount);
  if (Number.isNaN(num)) return `${currency || "USD"} ${amount}`;
  const code = String(currency || "USD").toUpperCase();
  if (code === "KHR") {
    return `KHR ${Math.round(num).toLocaleString("en-US")}`;
  }
  return `${code} ${num.toFixed(2)}`;
}

function escapeCsvCell(value) {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function isSettleable(status) {
  const normalized = String(status || "").toUpperCase();
  return normalized.includes("PENDING") || normalized === "REVIEW_REQUIRED" || normalized === "EXPIRED";
}

function statusBadgeClass(status) {
  const s = String(status || "").toUpperCase();
  if (s === "PAID") return "badge-green";
  if (s.includes("PENDING") || s === "REVIEW_REQUIRED" || s === "QR_CREATED" || s === "CHECKOUT_CREATED") {
    return "badge-amber";
  }
  if (s === "FAILED" || s === "REJECTED") return "badge-red";
  return "badge-gray";
}

export default function AdminPaymentsPage() {
  const { lang, t } = useAdminLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, refreshing, error, reload } = useResource(adminManagementService.payments);

  const initialStatus = searchParams.get("status") || "ALL";
  const initialQuery = searchParams.get("search") || "";

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState(initialStatus);

  // Side-by-side reconciliation drawer state
  const [inspectingOrder, setInspectingOrder] = useState(null);
  const [evidenceState, setEvidenceState] = useState({ loading: false, error: "", data: null });

  // Manual payment verification modal state
  const [verifyingPayment, setVerifyingPayment] = useState(null);
  const [bankRecord, setBankRecord] = useState(emptyBankRecord);
  const [modalError, setModalError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { toast, show, clear } = useToast();
  const copy = useCallback((en, km) => (lang === "en" ? en : km), [lang]);
  const updateBankRecord = (field, value) => setBankRecord((record) => ({ ...record, [field]: value }));

  useEffect(() => {
    const urlStatus = searchParams.get("status") || "ALL";
    const urlQuery = searchParams.get("search") || "";
    setStatusFilter(urlStatus);
    setQuery(urlQuery);
  }, [searchParams]);

  const syncFilterUrl = useCallback(
    (nextStatus, nextQuery) => {
      const next = new URLSearchParams(searchParams);
      if (nextStatus && nextStatus !== "ALL") next.set("status", nextStatus);
      else next.delete("status");
      if (nextQuery && nextQuery.trim()) next.set("search", nextQuery);
      else next.delete("search");
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleStatusChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    syncFilterUrl(nextStatus, query);
  };

  const handleQueryChange = (nextQuery) => {
    setQuery(nextQuery);
    syncFilterUrl(statusFilter, nextQuery);
  };

  const openReconciliationDrawer = async (payment) => {
    setInspectingOrder(payment);
    if (typeof adminManagementService.paymentEvidence !== "function") {
      setEvidenceState({ loading: false, error: "", data: null });
      return;
    }
    setEvidenceState({ loading: true, error: "", data: null });
    try {
      const res = await adminManagementService.paymentEvidence(payment.orderCode);
      setEvidenceState({ loading: false, error: "", data: res });
    } catch (err) {
      setEvidenceState({
        loading: false,
        error: err?.message || copy("Could not load detailed evidence", "មិនអាចផ្ទុកភស្តុតាងលម្អិតបានទេ"),
        data: null,
      });
    }
  };

  const handleOpenVerifyModal = (payment, prefillTxId = "") => {
    setVerifyingPayment(payment);
    setBankRecord({
      ...emptyBankRecord,
      reference: prefillTxId || "",
    });
    setModalError("");
  };

  const handleManualVerifySubmit = async (e) => {
    e.preventDefault();
    if (!verifyingPayment) return;
    const trimmedTx = bankRecord.reference.trim();
    if (!trimmedTx) {
      setModalError(copy("Transaction reference is required", "សូមបញ្ចូលលេខប្រតិបត្តិការ"));
      return;
    }

    setIsSubmitting(true);
    setModalError("");
    try {
      const payload = {
        orderCode: verifyingPayment.orderCode,
        confirmedBy: "admin",
        itemType:
          verifyingPayment.itemType ||
          (verifyingPayment.orderCode?.startsWith("SUB") ? "SUBSCRIPTION" : "TEMPLATE"),
        paywayTransactionId: trimmedTx,
        amount: bankRecord.amount,
        bankRecord: {
          currency: bankRecord.currency,
          merchant: bankRecord.merchant.trim(),
          notes: bankRecord.notes.trim(),
          successfulAndUnreversed: bankRecord.successfulAndUnreversed,
        },
      };

      await adminManagementService.confirmPayment(payload);

      show(
        t("payments.confirmSuccess", `Order ${verifyingPayment.orderCode} confirmed successfully!`, {
          code: verifyingPayment.orderCode,
        })
      );
      setVerifyingPayment(null);
      if (inspectingOrder?.orderCode === verifyingPayment.orderCode) {
        setInspectingOrder(null);
      }
      await reload();
    } catch (err) {
      setModalError(err?.message || copy("Failed to confirm payment", "បរាជ័យក្នុងការបញ្ជាក់ការទូទាត់"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const payments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter((payment) => {
      if (statusFilter === "PENDING") {
        const isPending = String(payment.status || "").includes("PENDING") || payment.status === "REVIEW_REQUIRED";
        if (!isPending) return false;
      } else if (statusFilter === "REVIEW") {
        const isReview = payment.status === "REVIEW_REQUIRED" || payment.status === "PAID_PENDING_REVIEW";
        if (!isReview) return false;
      } else if (statusFilter === "PAID") {
        if (payment.status !== "PAID") return false;
      } else if (statusFilter === "FAILED") {
        const isFailed = ["FAILED", "REJECTED", "CANCELLED", "EXPIRED"].includes(String(payment.status || ""));
        if (!isFailed) return false;
      }

      if (!q) return true;
      return [
        payment.orderCode,
        payment.templateName,
        payment.packageName,
        payment.status,
        payment.provider,
        payment.itemType,
        payment.paywayTransactionId,
        payment.payerName,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [data, query, statusFilter]);

  const totals = useMemo(() => {
    const rows = data || [];
    let paidUsd = 0;
    let paidKhr = 0;
    let pendingCount = 0;
    let paidCount = 0;
    let failedCount = 0;
    let reviewCount = 0;

    for (const row of rows) {
      const status = String(row.status || "").toUpperCase();
      if (status === "PAID") {
        paidCount += 1;
        const val = Number(row.paidAmount ?? row.amount ?? 0);
        if (!Number.isNaN(val)) {
          if (String(row.currency || "USD").toUpperCase() === "KHR") paidKhr += val;
          else paidUsd += val;
        }
      } else if (status.includes("PENDING") || status === "REVIEW_REQUIRED") {
        pendingCount += 1;
      } else if (["FAILED", "REJECTED", "CANCELLED", "EXPIRED"].includes(status)) {
        failedCount += 1;
      }

      if (status === "REVIEW_REQUIRED" || status === "PAID_PENDING_REVIEW") {
        reviewCount += 1;
      }
    }

    return {
      total: rows.length,
      pending: pendingCount,
      paid: paidCount,
      failed: failedCount,
      review: reviewCount,
      paidUsd,
      paidKhr,
    };
  }, [data]);

  const exportCsv = () => {
    const headers = [
      "Order Code",
      "Type",
      "Item",
      "Amount",
      "Currency",
      "Status",
      "Provider",
      "Payer",
      "Tx Reference",
      "Created At",
      "Paid At",
    ];
    const csvRows = [
      headers.map(escapeCsvCell).join(","),
      ...payments.map((p) =>
        [
          p.orderCode,
          p.itemType || (p.orderCode?.startsWith("SUB") ? "SUBSCRIPTION" : "TEMPLATE"),
          p.templateName || p.packageName || "",
          p.amount ?? "",
          p.currency || "USD",
          p.status || "",
          p.provider || "",
          p.payerName ? `${p.payerName}${p.payerAccountLast3 ? ` (*${p.payerAccountLast3})` : ""}` : "",
          p.paywayTransactionId || "",
          p.createdAt || "",
          p.paidAt || "",
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `koupreng-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    show(copy("Exported filtered payment ledger CSV", "បាននាំចេញរបាយការណ៍ការទូទាត់ CSV"));
  };

  const evidenceDetail = evidenceState.data;

  return (
    <div className="space-y-6">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        eyebrow={copy("Finance & Reconciliation", "ហិរញ្ញវត្ថុ និងការផ្ទៀងផ្ទាត់")}
        title={t("payments.title", "Payments")}
        subtitle={t(
          "payments.subtitle",
          "ABA PayWay and Telegram merchant alert verification ledger with strict USD/KHR currency separation."
        )}
        actions={
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={payments.length === 0}>
              <Download size={14} />
              <span>{copy("Export CSV", "នាំចេញ CSV")}</span>
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              <span>{t("common.refresh", "Refresh")}</span>
            </button>
          </>
        }
      />

      {/* KPI Metrics Strip — preserves count telemetry + separated USD & KHR revenue */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t("payments.statTotal", "Total")}
          value={String(totals.total)}
          note={copy("Recorded template & subscription orders", "ការបញ្ជាទិញគំរូ និងកញ្ចប់សរុប")}
          icon={Banknote}
          tone="amber"
        />
        <StatCard
          label={t("payments.statPending", "Pending")}
          value={String(totals.pending)}
          note={
            totals.review > 0
              ? copy(`${totals.review} flagged for manual check`, `${totals.review} ត្រូវការផ្ទៀងផ្ទាត់`)
              : copy("Awaiting settlement signal", "កំពុងរង់ចាំការបញ្ជាក់")
          }
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label={t("payments.statPaid", "Paid")}
          value={String(totals.paid)}
          note={copy("Confirmed & fulfilled", "បានបញ្ជាក់ និងបើកសិទ្ធិ")}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label={t("payments.statFailed", "Failed")}
          value={String(totals.failed)}
          note={copy("Rejected, cancelled, or expired", "បរាជ័យ បោះបង់ ឬផុតកំណត់")}
          icon={XCircle}
          tone="rose"
        />
      </section>

      <section
        aria-label={copy("Verified Revenue by Currency", "ចំណូលផ្ទៀងផ្ទាត់តាមរូបិយប័ណ្ណ")}
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ui-radius-panel)] border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] px-4 py-2.5 text-xs shadow-[var(--ui-theme-shadow)]"
      >
        <span className="font-semibold uppercase tracking-wider text-[var(--ui-theme-muted)]">
          {copy("Settled Revenue (Separated by Currency)", "ចំណូលបានទូទាត់រួច (បែងចែកតាមរូបិយប័ណ្ណ)")}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-baseline gap-2">
            <span className="badge badge-green">USD</span>
            <strong className="font-mono text-sm text-[var(--ui-theme-ink)]">
              {formatMoney(totals.paidUsd, "USD")}
            </strong>
          </div>
          <span className="text-[var(--ui-theme-border-strong)]" aria-hidden="true">|</span>
          <div className="flex items-baseline gap-2">
            <span className="badge badge-amber">KHR</span>
            <strong className="font-mono text-sm text-[var(--ui-theme-ink)]">
              {formatMoney(totals.paidKhr, "KHR")}
            </strong>
          </div>
        </div>
      </section>

      <section className="card space-y-4">
        <div className="toolbar flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label={t("payments.statusFilters", "Filter payments by status")}
          >
            {[
              ["ALL", lang === "en" ? `All (${totals.total})` : `ទាំងអស់ (${totals.total})`],
              ["PENDING", lang === "en" ? `Pending (${totals.pending})` : `កំពុងរង់ចាំ (${totals.pending})`],
              ["REVIEW", lang === "en" ? `Review Required (${totals.review})` : `ត្រូវការផ្ទៀងផ្ទាត់ (${totals.review})`],
              ["PAID", lang === "en" ? `Paid (${totals.paid})` : `បានទូទាត់ (${totals.paid})`],
              ["FAILED", lang === "en" ? `Failed / Expired (${totals.failed})` : `បរាជ័យ / ផុតកំណត់ (${totals.failed})`],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={statusFilter === value}
                className={`btn btn-sm ${statusFilter === value ? "btn-primary" : "btn-ghost"}`}
                onClick={() => handleStatusChange(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="w-full lg:w-72">
            <SearchInput
              value={query}
              onChange={(val) => handleQueryChange(typeof val === "string" ? val : val?.target?.value ?? "")}
              onClear={() => handleQueryChange("")}
              placeholder={t("payments.searchPlaceholder", "Search payments...")}
            />
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : error && !data ? (
          <ErrorState onRetry={reload} />
        ) : payments.length === 0 ? (
          <Empty label={t("payments.empty", copy("No matching payment orders found", "រកមិនឃើញទិន្នន័យការទូទាត់ទេ"))} />
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label={t("payments.title", "Payments")}>
            <table className="data">
              <thead>
                <tr>
                  <th>{t("payments.colOrder", "Order")}</th>
                  <th>{t("payments.colItem", "Item")}</th>
                  <th>{t("payments.colType", "Type")}</th>
                  <th>{t("payments.colAmount", "Amount")}</th>
                  <th>{t("payments.colStatus", "Status")}</th>
                  <th>{t("payments.colMethod", "Provider")}</th>
                  <th>{copy("Payer / Reference", "អ្នកបង់ / លេខកូដ")}</th>
                  <th>{copy("Created", "បង្កើត")}</th>
                  <th>{copy("Paid", "ទូទាត់")}</th>
                  <th>{t("payments.colActions", "Action")}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const settleable = isSettleable(payment.status);
                  return (
                    <tr key={payment.orderCode}>
                      <td>
                        <button
                          type="button"
                          onClick={() => openReconciliationDrawer(payment)}
                          className="font-mono font-bold text-[var(--ui-theme-primary)] hover:underline cursor-pointer text-left"
                        >
                          {payment.orderCode || "—"}
                        </button>
                      </td>
                      <td>{payment.templateName || payment.packageName || "—"}</td>
                      <td>
                        <span className="font-mono text-xs text-[var(--ui-theme-muted)]">
                          {payment.itemType || (payment.orderCode?.startsWith("SUB") ? "SUBSCRIPTION" : "TEMPLATE")}
                        </span>
                      </td>
                      <td className="font-mono font-semibold whitespace-nowrap">
                        {money(payment.amount, payment.currency)}
                      </td>
                      <td>
                        <span className={`badge ${statusBadgeClass(payment.status)}`}>{payment.status || "—"}</span>
                      </td>
                      <td className="text-xs text-[var(--ui-theme-muted)] max-w-[140px] truncate" title={payment.provider || ""}>
                        {payment.provider || "—"}
                      </td>
                      <td>
                        <div className="text-xs">
                          {payment.payerName && <span className="font-medium">{payment.payerName}</span>}
                          {payment.payerAccountLast3 && (
                            <span className="font-mono text-[var(--ui-theme-muted)]"> (*{payment.payerAccountLast3})</span>
                          )}
                          {payment.paywayTransactionId && (
                            <div
                              className="font-mono text-[11px] text-[var(--ui-theme-muted)] truncate max-w-[140px]"
                              title={payment.paywayTransactionId}
                            >
                              Tx: {payment.paywayTransactionId}
                            </div>
                          )}
                          {!payment.payerName && !payment.paywayTransactionId && "—"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-xs">{formatDate(payment.createdAt, lang)}</td>
                      <td className="whitespace-nowrap text-xs">{formatDate(payment.paidAt, lang)}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openReconciliationDrawer(payment)}
                            title={copy("Inspect reconciliation evidence", "ពិនិត្យភស្តុតាងផ្ទៀងផ្ទាត់")}
                          >
                            <Eye size={13} />
                            <span>{copy("Inspect", "ពិនិត្យ")}</span>
                          </button>
                          {settleable && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleOpenVerifyModal(payment)}
                            >
                              {t("payments.confirmBtn", "Confirm Payment")}
                            </button>
                          )}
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

      {/* Side-by-side Payment Reconciliation & Evidence Drawer */}
      <DetailDrawer
        open={Boolean(inspectingOrder)}
        onClose={() => setInspectingOrder(null)}
        title={inspectingOrder ? `${copy("Reconcile", "ផ្ទៀងផ្ទាត់")} · ${inspectingOrder.orderCode}` : ""}
        subtitle={
          inspectingOrder
            ? `${inspectingOrder.templateName || inspectingOrder.packageName || "Order"} · ${money(
                inspectingOrder.amount,
                inspectingOrder.currency
              )}`
            : ""
        }
        footer={
          inspectingOrder && isSettleable(inspectingOrder.status) ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInspectingOrder(null)}>
                {t("common.close", "Close")}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleOpenVerifyModal(inspectingOrder)}
              >
                <ShieldCheck size={14} />
                <span>{copy("Open Manual Verification", "បើកការផ្ទៀងផ្ទាត់ដោយដៃ")}</span>
              </button>
            </>
          ) : null
        }
      >
        {inspectingOrder && (
          <div className="space-y-5 text-sm">
            {/* Competing Order Risk Alert */}
            {evidenceDetail && evidenceDetail.competingPendingCount > 0 && (
              <div
                role="status"
                className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2.5"
              >
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <strong className="block font-semibold">
                    {copy(
                      `${evidenceDetail.competingPendingCount} competing pending order(s) at this exact amount`,
                      `មានការបញ្ជាទិញរង់ចាំចំនួន ${evidenceDetail.competingPendingCount} ទៀតដែលមានទឹកប្រាក់ដូចគ្នា`
                    )}
                  </strong>
                  <p className="mt-0.5 opacity-90">
                    {copy(
                      "Verify payer last 3 ABA digits, payer name, and exact bank timestamp before manual confirmation.",
                      "សូមផ្ទៀងផ្ទាត់លេខគណនី ABA ៣ ខ្ទង់ចុងក្រោយ ឈ្មោះអ្នកបង់ និងម៉ោងធនាគារជាក់លាក់មុនបញ្ជាក់។"
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Order Summary Card */}
            <div className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--ui-theme-muted)]">
                  {copy("Order Summary", "សង្ខេបការបញ្ជាទិញ")}
                </span>
                <span className={`badge ${statusBadgeClass(inspectingOrder.status)}`}>{inspectingOrder.status}</span>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs pt-1">
                <div>
                  <dt className="text-[var(--ui-theme-muted)]">{copy("Order Code", "លេខកូដបញ្ជាទិញ")}</dt>
                  <dd className="font-mono font-bold mt-0.5">{inspectingOrder.orderCode}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ui-theme-muted)]">{copy("Authoritative Amount", "ចំនួនទឹកប្រាក់ផ្លូវការ")}</dt>
                  <dd className="font-mono font-bold text-[var(--ui-theme-primary)] mt-0.5">
                    {money(inspectingOrder.amount, inspectingOrder.currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ui-theme-muted)]">{copy("Customer", "អតិថិជន")}</dt>
                  <dd className="mt-0.5">
                    {evidenceDetail?.customerId ? (
                      <Link
                        to={`/users/${evidenceDetail.customerId}`}
                        className="font-semibold text-[var(--ui-theme-primary)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>{evidenceDetail.customerName || evidenceDetail.customerEmail}</span>
                        <ExternalLink size={11} />
                      </Link>
                    ) : (
                      <span>{evidenceDetail?.customerName || inspectingOrder.payerName || "—"}</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--ui-theme-muted)]">{copy("Provider", "អ្នកផ្តល់សេវា")}</dt>
                  <dd className="font-mono mt-0.5 truncate">{inspectingOrder.provider || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ui-theme-muted)]">{copy("Created At", "បង្កើតនៅ")}</dt>
                  <dd className="mt-0.5">{formatDateTime(inspectingOrder.createdAt, lang)}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ui-theme-muted)]">{copy("Expires / Paid At", "ផុតកំណត់ / បង់នៅ")}</dt>
                  <dd className="mt-0.5">
                    {inspectingOrder.paidAt
                      ? formatDateTime(inspectingOrder.paidAt, lang)
                      : formatDateTime(inspectingOrder.expiresAt, lang)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Claimant vs Matched Evidence */}
            {evidenceState.loading ? (
              <Loading />
            ) : evidenceState.error ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                {evidenceState.error}
              </div>
            ) : evidenceDetail ? (
              <>
                <div className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ui-theme-muted)] flex items-center gap-1.5">
                    <FileSearch size={14} />
                    <span>{copy("Claimant vs Official Bank Evidence", "ភស្តុតាងអ្នកបង់ប្រាក់ និងធនាគារ")}</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-[var(--ui-theme-raised)] p-3 border border-[var(--ui-theme-border-subtle)] space-y-1">
                      <div className="font-semibold text-[var(--ui-theme-muted)]">
                        {copy("Customer Claim (Untrusted Input)", "ព័ត៌មានអ្នកប្រើប្រាស់បញ្ចូល")}
                      </div>
                      <div>
                        {copy("Payer Name:", "ឈ្មោះ៖")}{" "}
                        <strong>{evidenceDetail.claimantPayerName || "—"}</strong>
                      </div>
                      <div>
                        {copy("ABA Last 3:", "ABA ៣ ខ្ទង់៖")}{" "}
                        <strong className="font-mono">
                          {evidenceDetail.claimantLast3 ? `*${evidenceDetail.claimantLast3}` : "—"}
                        </strong>
                      </div>
                      <div>
                        {copy("Note:", "ចំណាំ៖")} <span>{evidenceDetail.paymentNote || "—"}</span>
                      </div>
                    </div>

                    <div className="rounded-lg bg-[var(--ui-theme-raised)] p-3 border border-[var(--ui-theme-border-subtle)] space-y-1">
                      <div className="font-semibold text-[var(--ui-theme-muted)]">
                        {copy("Recorded Settlement / Audit", "កំណត់ត្រាផ្ទៀងផ្ទាត់ផ្លូវការ")}
                      </div>
                      <div>
                        {copy("Tx ID:", "លេខប្រតិបត្តិការ៖")}{" "}
                        <strong className="font-mono">{evidenceDetail.paywayTransactionId || "—"}</strong>
                      </div>
                      <div>
                        {copy("Source:", "ប្រភព៖")}{" "}
                        <strong>{evidenceDetail.confirmSource || "—"}</strong>
                      </div>
                      <div>
                        {copy("Confirmed By:", "បញ្ជាក់ដោយ៖")}{" "}
                        <span>{evidenceDetail.confirmedBy || "—"}</span>
                      </div>
                    </div>
                  </div>

                  {evidenceDetail.matchedEvidence && (
                    <div className="rounded-lg border border-emerald-600/25 bg-emerald-500/5 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-emerald-800 dark:text-emerald-300">
                          {copy("Linked payment_evidence Record", "កំណត់ត្រា payment_evidence ដែលភ្ជាប់")}
                        </strong>
                        <span className="badge badge-green">{evidenceDetail.matchedEvidence.outcome}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <span>
                          {copy("Method:", "វិធីសាស្ត្រ៖")} {evidenceDetail.matchedEvidence.verificationMethod || "—"}
                        </span>
                        <span>
                          {copy("Trusted Bot:", "Bot គួរឱ្យទុកចិត្ត៖")}{" "}
                          {evidenceDetail.matchedEvidence.trusted ? "YES" : "NO"}
                        </span>
                        <span>
                          {copy("Merchant:", "ពាណិជ្ជករ៖")} {evidenceDetail.matchedEvidence.verifiedMerchant || "—"}
                        </span>
                        <span>
                          {copy("Payer:", "អ្នកបង់៖")} {evidenceDetail.matchedEvidence.payerName || "—"}{" "}
                          {evidenceDetail.matchedEvidence.payerLast3 ? `(*${evidenceDetail.matchedEvidence.payerLast3})` : ""}
                        </span>
                      </div>
                      {evidenceDetail.matchedEvidence.verificationNotes && (
                        <p className="pt-1 text-[var(--ui-theme-muted)]">
                          {copy("Notes:", "កំណត់ចំណាំ៖")} {evidenceDetail.matchedEvidence.verificationNotes}
                        </p>
                      )}
                    </div>
                  )}

                  {evidenceDetail.rawTelegramMessage && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-[var(--ui-theme-muted)]">
                        {copy("Raw ABA / Telegram Source Excerpt", "សារដើមពី ABA / Telegram")}
                      </span>
                      <pre className="whitespace-pre-wrap break-words rounded-lg bg-[var(--ui-theme-raised)] border border-[var(--ui-theme-border)] p-2.5 text-[11px] font-mono">
                        {evidenceDetail.rawTelegramMessage}
                      </pre>
                    </div>
                  )}
                </div>

                {/* Candidate Bank Signals Matching Amount + Currency */}
                <div className="rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ui-theme-muted)]">
                      {copy("Candidate Bank Alerts (Exact Amount & Currency)", "សារធនាគារដែលមានចំនួនទឹកប្រាក់ដូចគ្នា")}
                    </h3>
                    <span className="text-xs font-mono text-[var(--ui-theme-muted)]">
                      {evidenceDetail.candidateSignals?.length || 0}
                    </span>
                  </div>

                  {!evidenceDetail.candidateSignals || evidenceDetail.candidateSignals.length === 0 ? (
                    <p className="text-xs text-[var(--ui-theme-muted)]">
                      {copy(
                        "No payment_evidence alerts recorded yet for this exact amount & currency.",
                        "មិនទាន់មានសារ payment_evidence សម្រាប់ទឹកប្រាក់នេះនៅឡើយទេ។"
                      )}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {evidenceDetail.candidateSignals.map((sig) => (
                        <div
                          key={sig.transactionId}
                          className="rounded-lg border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-mono font-bold truncate">{sig.transactionId}</div>
                            <div className="text-[var(--ui-theme-muted)]">
                              {sig.payerName || "Unknown Payer"}{" "}
                              {sig.payerLast3 ? `(*${sig.payerLast3})` : ""} · {sig.outcome}
                              {sig.linkedOrderCode ? ` · Order: ${sig.linkedOrderCode}` : ""}
                            </div>
                          </div>
                          {isSettleable(inspectingOrder.status) && !sig.linkedOrderCode && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleOpenVerifyModal(inspectingOrder, sig.transactionId)}
                            >
                              {copy("Use Tx ID", "ប្រើលេខ Tx នេះ")}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}
      </DetailDrawer>

      {/* Manual Payment Verification Modal */}
      {verifyingPayment && (
        <AdminDialog
          label={lang === "en" ? "Manual Payment Verification" : "ផ្ទៀងផ្ទាត់ការទូទាត់ដោយដៃ"}
          onClose={() => !isSubmitting && setVerifyingPayment(null)}
          className="w-full max-w-lg p-0 rounded-2xl bg-transparent border-none"
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] p-6 shadow-2xl text-[var(--ui-theme-ink)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 border border-amber-500/20 dark:bg-amber-500/20 dark:text-amber-400">
                <ShieldAlert size={22} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 id="verify-modal-title" className="text-base font-bold">
                    {lang === "en" ? "Manual Payment Verification" : "ផ្ទៀងផ្ទាត់ការទូទាត់ដោយដៃ"}
                  </h3>
                  <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/25">
                    Privileged
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--ui-theme-muted)]">
                  {lang === "en"
                    ? "Verify bank evidence before settling this order manually."
                    : "សូមពិនិត្យមើលភស្តុតាងធនាគារមុននឹងបញ្ជាក់ការទូទាត់ដោយដៃ។"}
                </p>
              </div>
            </div>

            {modalError && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-xs font-semibold text-rose-600 dark:text-rose-400"
              >
                {modalError}
              </div>
            )}

            {/* Order Details Grid */}
            <div className="mt-4 rounded-xl bg-[var(--ui-theme-raised)] p-3.5 border border-[var(--ui-theme-border)] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--ui-theme-muted)]">Order Code:</span>
                <strong className="font-mono">{verifyingPayment.orderCode}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ui-theme-muted)]">Item / Package:</span>
                <span className="font-medium">
                  {verifyingPayment.templateName || verifyingPayment.packageName || "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ui-theme-muted)]">Order Type:</span>
                <span className="font-mono">
                  {verifyingPayment.itemType ||
                    (verifyingPayment.orderCode?.startsWith("SUB") ? "SUBSCRIPTION" : "TEMPLATE")}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--ui-theme-border)] pt-2">
                <span className="text-[var(--ui-theme-muted)] font-semibold">Authoritative Amount:</span>
                <strong className="text-sm font-extrabold text-[var(--ui-theme-primary)] font-mono">
                  {money(verifyingPayment.amount, verifyingPayment.currency)}
                </strong>
              </div>
            </div>

            <form onSubmit={handleManualVerifySubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="tx-ref" className="block text-xs font-semibold mb-1.5">
                  {lang === "en" ? "Official ABA transaction ID" : "លេខកូដប្រតិបត្តិការផ្លូវការរបស់ ABA"} *
                </label>
                <input
                  id="tx-ref"
                  type="text"
                  required
                  disabled={isSubmitting}
                  value={bankRecord.reference}
                  onChange={(e) => updateBankRecord("reference", e.target.value)}
                  maxLength={100}
                  placeholder="e.g. 2026110598765432"
                  className="text-input w-full font-mono text-xs"
                />
                <span className="text-[11px] text-[var(--ui-theme-muted)] mt-1 block">
                  {copy(
                    "Enter the ID from the official ABA Merchant Portal or Merchant App.",
                    "បញ្ចូលលេខកូដពី ABA Merchant Portal ឬ ABA Merchant App ផ្លូវការ។"
                  )}
                </span>
              </div>

              <fieldset disabled={isSubmitting} className="space-y-3">
                <legend className="text-xs font-semibold">
                  {copy("Official merchant record", "កំណត់ត្រាផ្លូវការរបស់ពាណិជ្ជករ")}
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs">
                    {copy("Bank record amount", "ចំនួនទឹកប្រាក់ក្នុងកំណត់ត្រាធនាគារ")}
                    <input
                      className="text-input w-full mt-1"
                      required
                      inputMode="decimal"
                      maxLength={15}
                      pattern={bankRecord.currency === "KHR" ? "[0-9]+" : "[0-9]+(?:[.][0-9]{1,2})?"}
                      value={bankRecord.amount}
                      onChange={(event) => updateBankRecord("amount", event.target.value)}
                    />
                  </label>
                  <label className="text-xs">
                    {copy("Bank record currency", "រូបិយប័ណ្ណក្នុងកំណត់ត្រាធនាគារ")}
                    <select
                      className="text-input w-full mt-1"
                      required
                      value={bankRecord.currency}
                      onChange={(event) => updateBankRecord("currency", event.target.value)}
                    >
                      <option value="">{copy("Select currency", "ជ្រើសរូបិយប័ណ្ណ")}</option>
                      <option value="USD">USD</option>
                      <option value="KHR">KHR</option>
                    </select>
                  </label>
                </div>
                <label className="block text-xs">
                  {copy("Merchant name on bank record", "ឈ្មោះពាណិជ្ជករក្នុងកំណត់ត្រាធនាគារ")}
                  <input
                    className="text-input w-full mt-1"
                    required
                    maxLength={120}
                    value={bankRecord.merchant}
                    onChange={(event) => updateBankRecord("merchant", event.target.value)}
                  />
                </label>
                <label className="block text-xs">
                  {copy(
                    "How did you match this transaction to the order?",
                    "តើអ្នកបានផ្គូផ្គងប្រតិបត្តិការនេះនឹងការបញ្ជាទិញដោយរបៀបណា?"
                  )}
                  <textarea
                    className="text-input w-full mt-1"
                    required
                    maxLength={280}
                    value={bankRecord.notes}
                    onChange={(event) => updateBankRecord("notes", event.target.value)}
                  />
                </label>
                <label className="flex items-start gap-2 text-xs">
                  <input
                    type="checkbox"
                    required
                    checked={bankRecord.successfulAndUnreversed}
                    onChange={(event) => updateBankRecord("successfulAndUnreversed", event.target.checked)}
                  />
                  {copy(
                    "I verified that the official bank record shows a successful payment with no reversal.",
                    "ខ្ញុំបានផ្ទៀងផ្ទាត់ថាកំណត់ត្រាផ្លូវការរបស់ធនាគារបង្ហាញការទូទាត់ជោគជ័យ និងគ្មានការលុបចោល។"
                  )}
                </label>
              </fieldset>

              <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2.5 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                <strong>{lang === "en" ? "Audit Invariant:" : "គោលការណ៍សវនកម្ម៖"}</strong>{" "}
                {lang === "en"
                  ? "Manual verification activates access entitlements immediately. The action is audited with your admin ID."
                  : "ការផ្ទៀងផ្ទាត់ដោយដៃនឹងបើកសិទ្ធិប្រើប្រាស់ភ្លាមៗ។ សកម្មភាពនេះត្រូវបានកត់ត្រាក្នុងប្រព័ន្ធសវនកម្ម។"}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={isSubmitting}
                  onClick={() => setVerifyingPayment(null)}
                >
                  {t("common.cancel", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={isSubmitting || !bankRecord.successfulAndUnreversed}
                >
                  {isSubmitting
                    ? lang === "en"
                      ? "Verifying..."
                      : "កំពុងផ្ទៀងផ្ទាត់..."
                    : lang === "en"
                    ? "Confirm & Settle Order"
                    : "បញ្ជាក់ការទូទាត់"}
                </button>
              </div>
            </form>
          </div>
        </AdminDialog>
      )}

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
