import { useMemo, useState } from "react";
import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useNotifications } from "./hooks/useNotifications";
import { NotificationList } from "./components/NotificationList";
import { NotificationStatsGrid } from "./components/NotificationStatsGrid";
import { ErrorState, LoadingButton } from "@/shared/ui";
import TelegramNotificationSettings from "./components/TelegramNotificationSettings";
import { BellRing, Send } from 'lucide-react';
import "./NotificationPages.css";
import './NotificationCenter.css';

export default function NotificationsPage() {
  const uiCopy = useUiCopy();
  const [filter, setFilter] = useState("all");
  const {
    notifications,
    summary,
    loading,
    error,
    actionError,
    busyId,
    loadData,
    markRead,
    markAllRead,
  } = useNotifications();

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter((item) => !item.readAt);
    }
    if (filter === "failed") {
      return notifications.filter((item) => String(item.status || "").toUpperCase() === "FAILED" || Boolean(item.errorMessage));
    }
    return notifications;
  }, [filter, notifications]);

  return (
    <main className="dash-main notif-page">
      <header className="dash-page-header notif-header">
        <div>
          <h1>{uiCopy("ការជូនដំណឹង", "Notifications")}</h1>
          <p className="notif-intro">{uiCopy('ការឆ្លើយតបភ្ញៀវ ការផ្ញើសំបុត្រ និងព័ត៌មានកម្មវិធីនៅកន្លែងតែមួយ។', 'Guest replies, invitation delivery and event updates in one place.')}</p>
        </div>
        <div className="notif-header-actions">
          <button
            type="button"
            className="dash-btn notif-refresh-btn"
            disabled={loading}
            onClick={loadData}
          >
            {uiCopy("ផ្ទុកឡើងវិញ", "Refresh")}
          </button>
          <LoadingButton
            type="button"
            className="dash-btn dash-btn-primary"
            disabled={!summary?.unread}
            isLoading={busyId === "all"}
            onClick={markAllRead}
          >
            {uiCopy("សម្គាល់ទាំងអស់ថាបានអាន", "Mark all read")}
          </LoadingButton>
        </div>
      </header>

      {loading && summary && <LoadingRegion />}
      <div className="notification-center-layout"><div className="notification-center-feed">

      {actionError && (
        <div className="notif-alert" role="alert">
          {actionError}
        </div>
      )}

      {!error && summary && (
        <div className="notif-filters" role="group" aria-label={uiCopy("ត្រងការជូនដំណឹង", "Filter notifications")}>
          {[
            { id: "all", label: uiCopy("ទាំងអស់", "All notifications") },
            { id: "unread", label: uiCopy("មិនទាន់អាន", "Unread only") },
            { id: "failed", label: uiCopy("បរាជ័យ", "Failed delivery") },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`notif-filter-btn${filter === tab.id ? " is-active" : ""}`}
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : loading && !summary ? (
        <PageSkeleton layout="list" />
      ) : (
        <NotificationList notifications={filteredNotifications} onRead={markRead} busyId={busyId} filter={filter} onResetFilter={() => setFilter('all')} />
      )}
      </div><aside className="notification-center-sidebar">
        {summary && <section className="notification-delivery-overview"><h2><Send size={18} aria-hidden="true" />{uiCopy('ស្ថានភាពការផ្ញើ', 'Delivery overview')}</h2><NotificationStatsGrid summary={summary} /></section>}
        <TelegramNotificationSettings />
        <section className="notification-center-guide"><BellRing size={24} strokeWidth={1.5} aria-hidden="true" /><h2>{uiCopy('តាមដានកម្មវិធីរបស់អ្នក', 'Stay close to your events')}</h2><p>{uiCopy('មើលការឆ្លើយតបភ្ញៀវ និងការផ្ញើនៅទីនេះ។ បើការផ្ញើបរាជ័យ បើកការជូនដំណឹងដើម្បីពិនិត្យព័ត៌មានលម្អិត។', 'Review guest activity and delivery updates here. If delivery fails, open the notification to check the details.')}</p></section>
      </aside></div>
    </main>
  );
}
