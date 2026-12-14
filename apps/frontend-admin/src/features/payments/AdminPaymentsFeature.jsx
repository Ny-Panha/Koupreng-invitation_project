import SavedFiltersBar from "../../shared/ui/SavedFiltersBar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Eye,
  FileSearch,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  ActionButton,
  AdminModal,
  AdminPageHeader,
  DetailDrawer,
  Empty,
  ErrorState,
  Loading,
  SearchInput,
  Toast,
} from "../../shared/ui";
import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { useResource, useToast } from "../../shared/hooks";
import { formatDate, formatDateTime } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import AdminPaymentProviders from "./AdminPaymentProviders";
import AdminPaymentOperations from "./AdminPaymentOperations";
import "./payments-workspace.css";

const PAGE_SIZE = 25;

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

function minorUnits(amount, currency) {
  const match = String(amount ?? "").match(/^(\d+)(?:\.(\d{1,2}0*))?$/);
  if (!match) return 0n;
  if (currency === "KHR") return /^0*$/.test(match[2] || "") ? BigInt(match[1]) : 0n;
  return BigInt(match[1]) * 100n + BigInt((match[2] || "").slice(0, 2).padEnd(2, "0"));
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
  const [currencyFilter, setCurrencyFilter] = useState("");
  const [purposeFilter, setPurposeFilter] = useState("");
  const [providerFilter, setProviderFilter] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdThrough, setCreatedThrough] = useState("");
  const [page, setPage] = useState(0);
  const evidenceGeneration = useRef(0);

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
    setPage(0);
    syncFilterUrl(nextStatus, query);
  };

  const handleQueryChange = (nextQuery) => {
    setQuery(nextQuery);
    setPage(0);
    syncFilterUrl(statusFilter, nextQuery);
  };

  const openReconciliationDrawer = async (payment) => {
    const generation = ++evidenceGeneration.current;
    setInspectingOrder(payment);
    if (typeof adminManagementService.paymentEvidence !== "function") {
      setEvidenceState({ loading: false, error: "", data: null });
      return;
    }
    setEvidenceState({ loading: true, error: "", data: null });
    try {
      const res = await adminManagementService.paymentEvidence(payment.orderCode);
      if (evidenceGeneration.current !== generation) return;
      setEvidenceState({ loading: false, error: "", data: res });
    } catch (err) {
      if (evidenceGeneration.current !== generation) return;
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
      if (currencyFilter && payment.currency !== currencyFilter) return false;
      if (purposeFilter && payment.itemType !== purposeFilter) return false;
      if (providerFilter && payment.provider !== providerFilter) return false;
      const createdAt = payment.createdAt?.slice(0, 10);
      if (createdFrom && (!createdAt || createdAt < createdFrom)) return false;
      if (createdThrough && (!createdAt || createdAt > createdThrough)) return false;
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
  }, [data, query, statusFilter, currencyFilter, purposeFilter, providerFilter, createdFrom, createdThrough]);
  const providers = [...new Set((data || []).map((payment) => payment.provider).filter(Boolean))].sort();
  const totalPages = Math.max(1, Math.ceil(payments.length / PAGE_SIZE));
  const shownPage = Math.min(page, totalPages - 1);
  const displayedPayments = payments.slice(shownPage * PAGE_SIZE, (shownPage + 1) * PAGE_SIZE);
  const applyFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(0);
  };

  const totals = useMemo(() => {
    const rows = data || [];
    let paidUsd = 0n;
    let paidKhr = 0n;
    let pendingCount = 0;
    let paidCount = 0;
    let failedCount = 0;
    let reviewCount = 0;

    for (const row of rows) {
      const status = String(row.status || "").toUpperCase();
      if (status === "PAID") {
        paidCount += 1;
        const amount = row.paidAmount ?? row.amount;
        if (row.currency === "KHR") paidKhr += minorUnits(amount, "KHR");
        if (row.currency === "USD") paidUsd += minorUnits(amount, "USD");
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
    <div className="payments-workspace space-y-6">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        title={copy("KoupReng Pay", "ការទូទាត់ KoupReng Pay")}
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

      <div className="payment-overview">
      <section className="payment-settlement" aria-labelledby="payment-settlement-title">
        <div className="payment-settlement-heading">
          <ShieldCheck size={19} aria-hidden="true" />
          <h2 id="payment-settlement-title">{copy("Settled receipts", "ប្រាក់ទទួលដែលបានផ្ទៀងផ្ទាត់")}</h2>
        </div>
        <dl>
          <div>
            <dt>USD</dt>
            <dd>{data ? `$${(totals.paidUsd / 100n).toLocaleString("en-US")}.${String(totals.paidUsd % 100n).padStart(2, "0")}` : "—"}</dd>
          </div>
          <div>
            <dt>KHR</dt>
            <dd>{data ? <>{totals.paidKhr.toLocaleString("en-US")} <span style={{ fontFamily: "var(--font-sans)" }}>៛</span></> : "—"}</dd>
          </div>
        </dl>
      </section>
      <section className="payment-order-queue" aria-labelledby="payment-orders-title">
        <h2 id="payment-orders-title">{copy("Order queue", "ជួរបញ្ជាទិញ")}</h2>
        <div className="payment-state-list" role="group" aria-label={t("payments.statusFilters", "Filter payments by status")}>
          {[
            ["ALL", copy("All orders", "បញ្ជាទិញទាំងអស់"), totals.total],
            ["REVIEW", copy("Review required", "ត្រូវការផ្ទៀងផ្ទាត់"), totals.review],
            ["PENDING", copy("Pending", "កំពុងរង់ចាំ"), totals.pending],
            ["PAID", copy("Paid", "បានទូទាត់"), totals.paid],
            ["FAILED", copy("Failed / expired", "បរាជ័យ / ផុតកំណត់"), totals.failed],
          ].map(([value, label, total]) => <button type="button" key={value}
            aria-pressed={statusFilter === value} onClick={() => handleStatusChange(value)}>
            <span>{label}</span><strong>{total}</strong>
          </button>)}
        </div>
      </section>
      </div>

      {adminManagementService.paymentProviderHealth && <AdminPaymentProviders />}
      {adminManagementService.paymentReconciliationQueue && adminManagementService.paymentWebhookDeliveries && <AdminPaymentOperations />}

      <section className="card space-y-4">
        <div className="toolbar flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2>{copy("Matching transactions", "ប្រតិបត្តិការដែលត្រូវគ្នា")}</h2>
          <div className="w-full lg:w-72">
            <SearchInput
              value={query}
              onChange={(val) => handleQueryChange(typeof val === "string" ? val : val?.target?.value ?? "")}
              onClear={() => handleQueryChange("")}
              placeholder={t("payments.searchPlaceholder", "Search payments...")}
            />
          </div>
        </div>
        <SavedFiltersBar route="payments" filters={{ statusFilter, currencyFilter, purposeFilter, providerFilter, createdFrom, createdThrough }}
          presets={[[copy('Bank review', 'រង់ចាំផ្ទៀងផ្ទាត់'), { statusFilter: 'REVIEW' }], ['USD', { currencyFilter: 'USD' }], ['KHR', { currencyFilter: 'KHR' }]]}
          reset={() => {
            setQuery(""); setStatusFilter("ALL"); setCurrencyFilter(""); setPurposeFilter("");
            setProviderFilter(""); setCreatedFrom(""); setCreatedThrough(""); setPage(0);
            syncFilterUrl("ALL", "");
          }}
          apply={view => {
            const status = ['REVIEW','PENDING','PAID','FAILED'].includes(view.statusFilter) ? view.statusFilter : 'ALL';
            setQuery(""); setStatusFilter(status); setPage(0); syncFilterUrl(status, "");
            setCurrencyFilter(['USD','KHR'].includes(view.currencyFilter) ? view.currencyFilter : '');
            setPurposeFilter(['TEMPLATE','SUBSCRIPTION'].includes(view.purposeFilter) ? view.purposeFilter : '');
            setProviderFilter(providers.includes(view.providerFilter) ? view.providerFilter : '');
            setCreatedFrom(/^\d{4}-\d{2}-\d{2}$/.test(view.createdFrom || '') ? view.createdFrom : '');
            setCreatedThrough(/^\d{4}-\d{2}-\d{2}$/.test(view.createdThrough || '') ? view.createdThrough : '');
          }} />
        <div className="payment-filters" role="group" aria-label={copy("Payment filters", "តម្រងការទូទាត់")}>
          <label>{copy("Currency", "រូបិយប័ណ្ណ")}<select aria-label={copy("Currency", "រូបិយប័ណ្ណ")} value={currencyFilter} onChange={applyFilter(setCurrencyFilter)}>
            <option value="">{copy("All currencies", "រូបិយប័ណ្ណទាំងអស់")}</option><option>USD</option><option>KHR</option>
          </select></label>
          <label>{copy("Purpose", "គោលបំណង")}<select value={purposeFilter} onChange={applyFilter(setPurposeFilter)}>
            <option value="">{copy("All purposes", "គោលបំណងទាំងអស់")}</option>
            <option value="SUBSCRIPTION">{copy("Subscription", "ការជាវកញ្ចប់")}</option>
            <option value="TEMPLATE">{copy("Template", "គំរូធៀបអញ្ជើញ")}</option>
          </select></label>
          <label>{copy("Provider", "អ្នកផ្ដល់សេវា")}<select value={providerFilter} onChange={applyFilter(setProviderFilter)}>
            <option value="">{copy("All providers", "អ្នកផ្ដល់សេវាទាំងអស់")}</option>
            {providers.map((provider) => <option key={provider}>{provider}</option>)}
          </select></label>
          <label>{copy("Created from (UTC)", "បង្កើតចាប់ពី (UTC)")}<input type="date" value={createdFrom} max={createdThrough || undefined} onChange={applyFilter(setCreatedFrom)} /></label>
          <label>{copy("Created through (UTC)", "បង្កើតរហូតដល់ (UTC)")}<input type="date" value={createdThrough} min={createdFrom || undefined} onChange={applyFilter(setCreatedThrough)} /></label>
        </div>

        <p className="payment-date-hint">{copy("Date filters use UTC. A UTC day starts at 07:00 in Cambodia.", "តម្រងប្រើកាលបរិច្ឆេទ UTC។ ថ្ងៃ UTC ចាប់ផ្ដើមនៅម៉ោង ០៧:០០ នៅកម្ពុជា។")}</p>

        {loading ? (
          <Loading layout="payments" />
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
                {displayedPayments.map((payment) => {
                  const settleable = isSettleable(payment.status);
                  return (
                    <tr key={payment.orderCode}>
                      <td data-label={t("payments.colOrder", "Order")} data-card-primary="true">
                        <button
                          type="button"
                          onClick={() => openReconciliationDrawer(payment)}
                          className="font-mono font-bold text-[var(--ka-accent)] hover:underline cursor-pointer text-left"
                        >
                          {payment.orderCode || "—"}
                        </button>
                      </td>
                      <td data-label={t("payments.colItem", "Item")}>{payment.templateName || payment.packageName || "—"}</td>
                      <td data-label={t("payments.colType", "Type")}>
                        <span className="font-mono text-xs text-[var(--ui-theme-muted)]">
                          {payment.itemType || (payment.orderCode?.startsWith("SUB") ? "SUBSCRIPTION" : "TEMPLATE")}
                        </span>
                      </td>
                      <td data-label={t("payments.colAmount", "Amount")} className="font-mono font-semibold whitespace-nowrap">
                        {money(payment.amount, payment.currency)}
                      </td>
                      <td data-label={t("payments.colStatus", "Status")}>
                        <span className={`badge ${statusBadgeClass(payment.status)}`}>{payment.status || "—"}</span>
                      </td>
                      <td data-label={t("payments.colMethod", "Provider")} className="text-xs text-[var(--ui-theme-muted)] max-w-[140px] truncate" title={payment.provider || ""}>
                        {payment.provider || "—"}
                      </td>
                      <td data-label={copy("Payer / Reference", "អ្នកបង់ / លេខកូដ")}>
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
                      <td data-label={copy("Created", "បង្កើត")} className="whitespace-nowrap text-xs">{formatDate(payment.createdAt, lang)}</td>
                      <td data-label={copy("Paid", "ទូទាត់")} className="whitespace-nowrap text-xs">{formatDate(payment.paidAt, lang)}</td>
                      <td data-label={t("payments.colActions", "Action")} data-card-actions="true">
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
        {totalPages > 1 && <nav className="payment-pages" aria-label={copy("Payment order pages", "ទំព័របញ្ជាទិញ")}>
          <button type="button" className="btn btn-ghost" disabled={shownPage === 0} onClick={() => setPage(shownPage - 1)}>{copy("Previous", "មុន")}</button>
          <span aria-live="polite">{copy("Page", "ទំព័រ")} {shownPage + 1} / {totalPages}</span>
          <button type="button" className="btn btn-ghost" disabled={shownPage === totalPages - 1} onClick={() => setPage(shownPage + 1)}>{copy("Next", "បន្ទាប់")}</button>
        </nav>}
      </section>

      {/* Side-by-side Payment Reconciliation & Evidence Drawer */}
      <DetailDrawer
        open={Boolean(inspectingOrder)}
        onClose={() => { evidenceGeneration.current += 1; setInspectingOrder(null); }}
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
                className="rounded-[var(--ka-radius-md)] border border-[color-mix(in_srgb,var(--ui-theme-warning)_35%,transparent)] bg-[var(--ui-theme-warning-soft)] p-3.5 text-xs text-[var(--ui-theme-warning)] flex items-start gap-2.5"
              >
                <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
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
              <div className="rounded-[var(--ka-radius-md)] border border-[color-mix(in_srgb,var(--ui-theme-danger)_35%,transparent)] bg-[var(--ui-theme-danger-soft)] p-3 text-xs text-[var(--ui-theme-danger)]">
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
                    <div className="rounded-lg bg-[var(--ui-theme-raised)] p-3 border border-[var(--ka-border-subtle)] space-y-1">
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

                    <div className="rounded-lg bg-[var(--ui-theme-raised)] p-3 border border-[var(--ka-border-subtle)] space-y-1">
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
                    <div className="rounded-[var(--ka-radius-md)] border border-[color-mix(in_srgb,var(--ui-theme-success)_30%,transparent)] bg-[var(--ui-theme-success-soft)] p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-[var(--ui-theme-success)]">
                          {copy("Linked payment_evidence Record", "កំណត់ត្រាភស្តុតាងទូទាត់ដែលភ្ជាប់")}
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
                        "មិនទាន់មានសារភស្តុតាងទូទាត់សម្រាប់ទឹកប្រាក់នេះនៅឡើយទេ។"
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
                              {copy("Use Tx ID", "ប្រើលេខប្រតិបត្តិការនេះ")}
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
      <AdminModal
        open={Boolean(verifyingPayment)}
        onClose={() => !isSubmitting && setVerifyingPayment(null)}
        title={lang === "en" ? "Manual Payment Verification" : "ផ្ទៀងផ្ទាត់ការទូទាត់ដោយដៃ"}
        subtitle={
          lang === "en"
            ? "Verify bank evidence before settling this order manually."
            : "សូមពិនិត្យមើលភស្តុតាងធនាគារមុននឹងបញ្ជាក់ការទូទាត់ដោយដៃ។"
        }
        icon={ShieldAlert}
        badge={
          <span className="rounded-[var(--ka-radius-xs)] border border-[color-mix(in_srgb,var(--ui-theme-warning)_32%,transparent)] bg-[var(--ui-theme-warning-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ui-theme-warning)]">
            {lang === "en" ? "Privileged" : "សិទ្ធិពិសេស"}
          </span>
        }
        size="standard"
        busy={isSubmitting}
        footer={
          <>
            <ActionButton
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => setVerifyingPayment(null)}
            >
              {t("common.cancel", "Cancel")}
            </ActionButton>
            <button
              type="submit"
              form="manual-payment-verify-form"
              className="btn btn-primary"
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
          </>
        }
      >
        {verifyingPayment && (
          <div className="space-y-4">
            {modalError && (
              <div
                role="alert"
                className="rounded-[var(--ka-radius-md)] border border-[color-mix(in_srgb,var(--ui-theme-danger)_38%,transparent)] bg-[var(--ui-theme-danger-soft)] p-3 text-xs font-semibold text-[var(--ui-theme-danger)]"
              >
                {modalError}
              </div>
            )}

            <dl className="rounded-[var(--ka-radius-md)] bg-[var(--ka-surface-2)] p-3.5 border border-[var(--ka-border-subtle)] space-y-2 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--ka-text-muted)]">Order Code</dt>
                <dd className="font-mono font-semibold text-[var(--ka-text)]">{verifyingPayment.orderCode}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--ka-text-muted)]">Item / Package</dt>
                <dd className="font-medium text-right text-[var(--ka-text)]">
                  {verifyingPayment.templateName || verifyingPayment.packageName || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--ka-text-muted)]">Order Type</dt>
                <dd className="font-mono text-[var(--ka-text)]">
                  {verifyingPayment.itemType ||
                    (verifyingPayment.orderCode?.startsWith("SUB") ? "SUBSCRIPTION" : "TEMPLATE")}
                </dd>
              </div>
              <div className="flex justify-between items-baseline border-t border-[var(--ka-border-subtle)] pt-2">
                <dt className="text-[var(--ka-text-muted)] font-semibold">Authoritative Amount</dt>
                <dd className="text-sm font-bold text-[var(--ui-theme-gold)] font-mono tabular-nums">
                  {money(verifyingPayment.amount, verifyingPayment.currency)}
                </dd>
              </div>
            </dl>

            <form id="manual-payment-verify-form" onSubmit={handleManualVerifySubmit} className="space-y-4">
              <div>
                <label htmlFor="tx-ref" className="block text-xs font-semibold mb-1.5 text-[var(--ka-text)]">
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
                <span className="text-[11px] text-[var(--ka-text-muted)] mt-1 block">
                  {copy(
                    "Enter the ID from the official ABA Merchant Portal or Merchant App.",
                    "បញ្ចូលលេខកូដពី ABA Merchant Portal ឬ ABA Merchant App ផ្លូវការ។"
                  )}
                </span>
              </div>

              <fieldset disabled={isSubmitting} className="space-y-3">
                <legend className="text-xs font-semibold text-[var(--ka-text)]">
                  {copy("Official merchant record", "កំណត់ត្រាផ្លូវការរបស់ពាណិជ្ជករ")}
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="text-xs font-medium text-[var(--ka-text)]">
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
                  <label className="text-xs font-medium text-[var(--ka-text)]">
                    {copy("Bank record currency", "រូបិយប័ណ្ណក្នុងកំណត់ត្រាធនាគារ")}
                    <select
                      className="select w-full mt-1"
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
                <label className="block text-xs font-medium text-[var(--ka-text)]">
                  {copy("Merchant name on bank record", "ឈ្មោះពាណិជ្ជករក្នុងកំណត់ត្រាធនាគារ")}
                  <input
                    className="text-input w-full mt-1"
                    required
                    maxLength={120}
                    value={bankRecord.merchant}
                    onChange={(event) => updateBankRecord("merchant", event.target.value)}
                  />
                </label>
                <label className="block text-xs font-medium text-[var(--ka-text)]">
                  {copy(
                    "How did you match this transaction to the order?",
                    "តើអ្នកបានផ្គូផ្គងប្រតិបត្តិការនេះនឹងការបញ្ជាទិញដោយរបៀបណា?"
                  )}
                  <textarea
                    className="text-input w-full mt-1 py-2 min-h-[76px]"
                    rows={3}
                    required
                    maxLength={280}
                    value={bankRecord.notes}
                    onChange={(event) => updateBankRecord("notes", event.target.value)}
                  />
                </label>
                <label className="flex items-start gap-2.5 text-xs text-[var(--ka-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    required
                    checked={bankRecord.successfulAndUnreversed}
                    onChange={(event) => updateBankRecord("successfulAndUnreversed", event.target.checked)}
                  />
                  <span>
                    {copy(
                      "I verified that the official bank record shows a successful payment with no reversal.",
                      "ខ្ញុំបានផ្ទៀងផ្ទាត់ថាកំណត់ត្រាផ្លូវការរបស់ធនាគារបង្ហាញការទូទាត់ជោគជ័យ និងគ្មានការលុបចោល។"
                    )}
                  </span>
                </label>
              </fieldset>

              <div className="rounded-[var(--ka-radius-md)] bg-[var(--ui-theme-warning-soft)] border border-[color-mix(in_srgb,var(--ui-theme-warning)_30%,transparent)] p-3 text-[11px] text-[var(--ui-theme-warning)] leading-relaxed">
                <strong>{lang === "en" ? "Audit Invariant:" : "គោលការណ៍សវនកម្ម៖"}</strong>{" "}
                {lang === "en"
                  ? "Manual verification activates access entitlements immediately. The action is audited with your admin ID."
                  : "ការផ្ទៀងផ្ទាត់ដោយដៃនឹងបើកសិទ្ធិប្រើប្រាស់ភ្លាមៗ។ សកម្មភាពនេះត្រូវបានកត់ត្រាក្នុងប្រព័ន្ធសវនកម្ម។"}
              </div>
            </form>
          </div>
        )}
      </AdminModal>

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
