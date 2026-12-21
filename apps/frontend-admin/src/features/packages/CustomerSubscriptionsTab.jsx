import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, ExternalLink, RefreshCw, Users } from "lucide-react";
import { Empty, ErrorState, Loading, SearchInput } from "../../shared/ui";
import { useResource } from "../../shared/hooks";
import { formatDate } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";

const NOOP_LIST = () => Promise.resolve([]);
const isComplimentary = (item) => item.grantSource === "ADMIN_GRANT";

function formatSubPrice(amount, currency) {
  if (amount === null || amount === undefined || Number(amount) === 0) return "Free";
  const code = String(currency || "USD").toUpperCase();
  const num = Number(amount);
  if (code === "KHR") return `KHR ${Math.round(num).toLocaleString("en-US")}`;
  return `${code} ${num.toFixed(2)}`;
}

export default function CustomerSubscriptionsTab() {
  const { lang } = useAdminLanguage();
  const copy = (en, km) => (lang === "en" ? en : km);
  const fetcher = adminManagementService.subscriptions || NOOP_LIST;
  const { data, loading, error, reload } = useResource(fetcher);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [source, setSource] = useState("ALL");

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data || []).filter((item) => {
      if (source !== "ALL" && (source === "ADMIN_GRANT") !== isComplimentary(item)) return false;
      if (statusFilter === "ACTIVE" && !item.active) return false;
      if (statusFilter === "PENDING" && !String(item.paymentStatus || "").includes("PENDING")) return false;
      if (statusFilter === "EXPIRED" && item.status !== "EXPIRED" && item.paymentStatus !== "EXPIRED") return false;
      if (statusFilter === "SCHEDULED" && item.status !== "SCHEDULED") return false;
      if (statusFilter === "REVOKED" && item.status !== "REVOKED") return false;
      if (!q) return true;
      return [
        item.userName,
        item.userEmail,
        item.packageName,
        item.packageCode,
        item.orderCode,
        item.source,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [data, search, statusFilter, source]);

  const grantCount = (data || []).filter(isComplimentary).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={copy("Subscription source", "ប្រភពការជាវ")}>
          {[
            ["ALL", copy("All subscriptions", "ការជាវទាំងអស់"), data?.length],
            ["ADMIN_GRANT", copy("Complimentary grants", "សិទ្ធិឥតគិតថ្លៃ"), data && grantCount],
            ["PAID_ORDER", copy("Subscription orders", "ការបញ្ជាទិញកញ្ចប់"), data && data.length - grantCount],
          ].map(([value, label, count]) => (
            <button key={value} type="button" aria-pressed={source === value} onClick={() => setSource(value)}
              className={`btn btn-sm ${source === value ? "btn-primary" : "btn-ghost"}`}>
              {label} <strong className="tabular-nums">{count ?? "—"}</strong>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
          <RefreshCw size={13} />
          <span>{copy("Refresh Subscriptions", "ផ្ទុកឡើងវិញ")}</span>
        </button>
      </div>

      <section className="card space-y-4">
        <div className="toolbar flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={copy("Filter subscriptions", "ចម្រោះការជាវ")}>
            {[
              ["ALL", copy("All", "ទាំងអស់")],
              ["ACTIVE", copy("Active", "សកម្ម")],
              ["PENDING", copy("Pending", "កំពុងរង់ចាំ")],
              ["EXPIRED", copy("Expired", "ផុតកំណត់")],
              ["SCHEDULED", copy("Scheduled", "បានកំណត់ពេល")],
              ["REVOKED", copy("Revoked", "បានដកសិទ្ធិ")],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                aria-pressed={statusFilter === val}
                onClick={() => setStatusFilter(val)}
                className={`btn btn-sm ${statusFilter === val ? "btn-primary" : "btn-ghost"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-72">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(typeof val === "string" ? val : "")}
              onClear={() => setSearch("")}
              placeholder={copy("Search customer, plan, or order code...", "ស្វែងរកអតិថិជន កញ្ចប់ ឬលេខកូដ...")}
            />
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : error && !data ? (
          <ErrorState onRetry={reload} />
        ) : rows.length === 0 ? (
          <Empty label={copy("No customer subscriptions found", "រកមិនឃើញការជាវរបស់អតិថិជនទេ")} />
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label={copy("Customer Subscriptions", "ការជាវរបស់អតិថិជន")}>
            <table className="data">
              <thead>
                <tr>
                  <th>{copy("Customer", "អតិថិជន")}</th>
                  <th>{copy("Plan Snapshot", "កញ្ចប់")}</th>
                  <th>{copy("Order Code", "លេខកូដ")}</th>
                  <th>{copy("Amount", "តម្លៃ")}</th>
                  <th>{copy("Status", "ស្ថានភាព")}</th>
                  <th>{copy("Source", "ប្រភព")}</th>
                  <th>{copy("Validity", "សុពលភាព")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((sub) => (
                  <tr key={sub.id}>
                    <td data-label={copy("Customer", "អតិថិជន")} data-card-primary="true">
                      {sub.userId ? (
                        <Link to={`/users/${sub.userId}`} className="font-semibold text-[var(--ui-theme-primary)] hover:underline inline-flex items-center gap-1">
                          <Users size={12} />
                          <span>{sub.userName || sub.userEmail || `User #${sub.userId}`}</span>
                        </Link>
                      ) : (
                        <span>{sub.userName || "—"}</span>
                      )}
                      {sub.userEmail && (
                        <div className="text-xs text-[var(--ui-theme-muted)]">{sub.userEmail}</div>
                      )}
                    </td>
                    <td data-label={copy("Plan Snapshot", "កញ្ចប់")}>
                      <div className="font-semibold">{sub.packageName || "—"}</div>
                      {sub.packageCode && (
                        <span className="font-mono text-[11px] text-[var(--ui-theme-muted)]">{sub.packageCode}</span>
                      )}
                    </td>
                    <td data-label={copy("Order Code", "លេខកូដ")}>
                      {sub.grantSource === "ADMIN_GRANT" ? (
                        <span className="font-mono text-xs">{sub.orderCode || "—"}</span>
                      ) : sub.orderCode ? (
                        <Link
                          to={`/payments?search=${encodeURIComponent(sub.orderCode)}`}
                          className="font-mono text-xs text-[var(--ui-theme-primary)] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{sub.orderCode}</span>
                          <ExternalLink size={11} />
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td data-label={copy("Amount", "តម្លៃ")} className="font-mono font-semibold whitespace-nowrap">
                      {sub.grantSource === "ADMIN_GRANT" ? "—" : formatSubPrice(sub.amount, sub.currency)}
                    </td>
                    <td data-label={copy("Status", "ស្ថានភាព")}>
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`badge ${sub.active ? "badge-green" : sub.status === "EXPIRED" ? "badge-gray" : "badge-amber"}`}>
                          {sub.status || (sub.active ? "ACTIVE" : "INACTIVE")}
                        </span>
                        <span className="text-[11px] font-mono text-[var(--ui-theme-muted)]">
                          {sub.paymentStatus || "—"}
                        </span>
                      </div>
                    </td>
                    <td data-label={copy("Source", "ប្រភព")}>
                      <span className="text-xs font-mono text-[var(--ui-theme-muted)]">
                        {sub.grantSource === "ADMIN_GRANT" ? copy("Complimentary grant", "សិទ្ធិឥតគិតថ្លៃ") : sub.source || "SUBSCRIPTION_ORDER"}
                      </span>
                    </td>
                    <td data-label={copy("Validity", "សុពលភាព")} className="text-xs whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 text-[var(--ui-theme-muted)]">
                        <Calendar size={11} />
                        <span>{formatDate(sub.startDate, lang)}</span>
                        <span>→</span>
                        <span>{formatDate(sub.endDate, lang)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
