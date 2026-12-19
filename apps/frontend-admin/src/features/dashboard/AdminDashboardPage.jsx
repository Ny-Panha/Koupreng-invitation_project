import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarRange, Clock, RefreshCw, Sparkles, Users } from "lucide-react";
import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { StatusBadge, LoadingState, ErrorStateView } from "../../shared/ui/AdminUI";
import { useResource } from "../../shared/hooks";
import { formatMoney, formatDateTime } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import dashboardService from "./dashboardService";
import CoreMetricsBox from "./components/CoreMetricsBox";
import AnimatedTrendChart from "./components/AnimatedTrendChart";
import ConversionHealthBox from "./components/ConversionHealthBox";
import RecentInvitationsCard from "./components/RecentInvitationsCard";
import ActionCenterPanel from "./components/ActionCenterPanel";
import EventBreakdownPanel from "./components/EventBreakdownPanel";
import "./AdminDashboardPage.css";

const reports = {
  overview: dashboardService.analyticsOverview,
  revenue: dashboardService.analyticsRevenue,
  templates: dashboardService.analyticsTemplates,
  delivery: dashboardService.analyticsDelivery,
  rsvp: dashboardService.analyticsRsvp,
  checkIn: dashboardService.analyticsCheckIn,
  health: dashboardService.systemHealth,
  alerts: dashboardService.alerts,
};

async function loadSummary() {
  const data = await dashboardService.summary();
  return data ? { data, receivedAt: new Date() } : null;
}

export default function AdminDashboardPage() {
  const { lang, t } = useAdminLanguage();
  const en = lang === "en";
  const { data: summary, loading, refreshing, error, reload } = useResource(loadSummary);
  const [analytics, setAnalytics] = useState({});
  const [platformReport, setPlatformReport] = useState(null);
  const [analyticsRefresh, setAnalyticsRefresh] = useState(0);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const refresh = () => {
    setAnalyticsLoading(true);
    setAnalyticsRefresh((value) => value + 1);
    return reload();
  };

  useEffect(() => {
    let active = true;
    const keys = Object.entries(reports);
    let remaining = keys.length;
    keys.forEach(([key, fetcher]) => {
      fetcher()
        .then((value) => {
          if (active) setAnalytics((current) => ({ ...current, [key]: value }));
        })
        .catch(() => {
          if (active) setAnalytics((current) => ({ ...current, [key]: null }));
        })
        .finally(() => {
          remaining -= 1;
          if (active && remaining === 0) setAnalyticsLoading(false);
        });
    });

    if (typeof dashboardService.platformReport === "function") {
      dashboardService
        .platformReport()
        .then((value) => {
          if (active) setPlatformReport(value);
        })
        .catch(() => {
          if (active) setPlatformReport(null);
        });
    }

    return () => {
      active = false;
    };
  }, [analyticsRefresh]);

  if (loading) return <LoadingState layout="dashboard" label={t("dashboard.loading")} />;
  if (!summary) return <ErrorStateView message={t("dashboard.error")} onRetry={refresh} />;

  const { data, receivedAt } = summary;
  const busy = refreshing || analyticsLoading;
  const alertStatus = analytics.health?.summary?.status;

  return (
    <div className="admin-dashboard">
      <header className="dashboard-heading">
        <div>
          <h1>{t("dashboard.title")}</h1>
          <div className="dashboard-meta-strip">
            {alertStatus && <Link className="dashboard-alert-status" to="/operations">
              {en ? 'Operational alerts' : 'ការជូនដំណឹងប្រតិបត្តិការ'} <StatusBadge status={alertStatus} tone={alertStatus === 'WARN' ? 'amber' : undefined} />
            </Link>}
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ui-theme-muted)] tabular-nums">
              <Clock size={13} aria-hidden="true" />
              <span>{en ? "Summary received" : "បានទទួលសេចក្ដីសង្ខេប"} <time dateTime={receivedAt.toISOString()}>{formatDateTime(receivedAt, lang)} (ICT)</time></span>
            </span>
            <div className="dashboard-range-links" aria-label={en ? "Report time ranges" : "ចន្លោះពេលរបាយការណ៍"}>
              <CalendarRange size={13} aria-hidden="true" />
              <Link to="/reports?preset=last7">{en ? "7d" : "៧ថ្ងៃ"}</Link>
              <Link to="/reports?preset=last30">{en ? "30d" : "៣០ថ្ងៃ"}</Link>
              <Link to="/reports?preset=last90">{en ? "90d" : "៩០ថ្ងៃ"}</Link>
            </div>
          </div>
        </div>

        <div className="dashboard-heading-actions">
          <Link className="dashboard-button dashboard-button--primary" to="/payments?status=REVIEW">
            <Users size={15} aria-hidden="true" />
            {en ? "Review payment queue" : "ពិនិត្យបញ្ជីទូទាត់"}
          </Link>
          <Link className="dashboard-button" to="/reports">
            {en ? "View reports" : "មើលរបាយការណ៍"}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <button className="dashboard-button" type="button" onClick={refresh} disabled={busy}>
            <RefreshCw size={15} aria-hidden="true" />
            {en ? "Refresh" : "ផ្ទុកឡើងវិញ"}
          </button>
        </div>
      </header>

      <RefreshStatus active={busy} error={Boolean(error)} onRetry={refresh} />
      <div className="dashboard-priority">
            <ActionCenterPanel alertsReport={analytics.alerts} recentPayments={data.recentPayments}
              lang={lang} loading={analyticsLoading} />
            <Link to="/templates/new" className="dashboard-studio-link">
              <Sparkles size={18} aria-hidden="true" />
              <span>{en ? "Open Creative Studio" : "បើក Creative Studio"}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
      </div>
      <CoreMetricsBox data={data} lang={lang} t={t} />
      <div className="dashboard-operating-grid">
        <div className="dashboard-operating-column">
          <AnimatedTrendChart
            lang={lang}
            report={analytics.revenue}
            loading={analytics.revenue === undefined}
            data={data}
          />
          <EventBreakdownPanel platformReport={platformReport} lang={lang} />
        </div>
        <div className="dashboard-operating-column">
          <ConversionHealthBox analytics={analytics} lang={lang} loading={analyticsLoading} />
        </div>
      </div>

      <div className="dashboard-grid dashboard-grid--recent">
        <RecentInvitationsCard lang={lang} invitations={data.recentInvitations} />
        <section className="dashboard-panel" aria-labelledby="dashboard-users-title">
          <div className="dashboard-panel-header">
            <div>
              <h2 id="dashboard-users-title">{t("dashboard.recentUsers")}</h2>
              <p>{t("dashboard.recentUsersSub")}</p>
            </div>
            <Link
              to="/users"
              className="dashboard-text-link"
              aria-label={en ? "View all users" : "មើលអ្នកប្រើប្រាស់ទាំងអស់"}
            >
              {en ? "View all users" : "មើលអ្នកប្រើប្រាស់ទាំងអស់"}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {data.recentUsers?.length ? (
            <ul className="dashboard-user-list">
              {data.recentUsers.map((user) => (
                <li key={user.id || user.email}>
                  <span className="dashboard-avatar" aria-hidden="true">
                    {Array.from(user.fullName || user.email || "?")[0]}
                  </span>
                  <div className="dashboard-user-identity">
                    {user.id ? (
                      <Link to={`/users/${user.id}`} className="font-semibold hover:underline text-[var(--ui-theme-ink)]">
                        {user.fullName || "—"}
                      </Link>
                    ) : (
                      <strong>{user.fullName || "—"}</strong>
                    )}
                    <span>{user.email || "—"}</span>
                  </div>
                  <div className="dashboard-user-state">
                    <StatusBadge status={user.status} />
                    <span>{user.role || "—"}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dashboard-empty">{t("dashboard.noUsersData")}</p>
          )}
        </section>
      </div>
      <section className="dashboard-panel" aria-labelledby="dashboard-payments-title">
        <div className="dashboard-panel-header">
          <div>
            <h2 id="dashboard-payments-title">{t("dashboard.recentPayments")}</h2>
            <p>{t("dashboard.recentPaymentsSub")}</p>
          </div>
          <Link
            to="/payments"
            className="dashboard-text-link"
            aria-label={en ? "View all payments" : "មើលការទូទាត់ទាំងអស់"}
          >
            {en ? "View all payments" : "មើលការទូទាត់ទាំងអស់"}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {data.recentPayments?.length ? (
          <table className="dashboard-payments" role="table">
            <caption className="sr-only">{t("dashboard.recentPayments")}</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col">{t("dashboard.colOrderCode")}</th>
                <th scope="col">{t("dashboard.colStatus")}</th>
                <th scope="col" className="dashboard-amount">{t("dashboard.colAmount")}</th>
                <th scope="col">{en ? "Paid at" : "បានទូទាត់នៅ"}</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {data.recentPayments.map((payment) => (
                <tr key={payment.orderCode || payment.id} role="row">
                  <th scope="row" role="rowheader">{payment.orderCode || "—"}</th>
                  <td role="cell"><StatusBadge status={payment.status} /></td>
                  <td role="cell" className="dashboard-amount">
                    {formatMoney(payment.paidAmount ?? payment.amount, payment.currency)}
                  </td>
                  <td role="cell" className="dashboard-payment-date">
                    {formatDateTime(payment.paidAt, lang)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="dashboard-empty">{t("dashboard.noPaymentsData")}</p>
        )}
      </section>
    </div>
  );
}
