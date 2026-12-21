import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import { useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useNotifications } from "./hooks/useNotifications";
import { NotificationList } from "./components/NotificationList";
import { NotificationStatsGrid } from "./components/NotificationStatsGrid";
import { ErrorState, LoadingButton, Pagination, SearchInput } from "@/shared/ui";
import TelegramNotificationSettings from "./components/TelegramNotificationSettings";
import DevicePreferencesCard from "@/shared/pwa/DevicePreferencesCard";
import { BellRing, Send } from 'lucide-react';
import "./NotificationPages.css";
import './NotificationCenter.css';

export default function NotificationsPage() {
  const uiCopy = useUiCopy();
  const [params, setParams] = useSearchParams();
  const settings = params.get('view') === 'settings';
  const changeView = value => setParams(current => {
    const next = new URLSearchParams(current);
    if (value) next.set('view', 'settings'); else next.delete('view');
    return next;
  });
  const [search, setSearch] = useState('');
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
    const matches = notifications.filter(item => !search.trim() || `${item.title || ''} ${item.message || item.body || ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
    if (filter === "unread") {
      return matches.filter((item) => !item.readAt);
    }
    if (filter === "failed") {
      return matches.filter((item) => String(item.status || "").toUpperCase() === "FAILED" || Boolean(item.errorMessage));
    }
    if (filter === "guest") return matches.filter(item => /^RSVP(?:_|$)|^TEAM_/.test(item.type || ""));
    if (filter === "delivery") return matches.filter(item => ['INVITATION_SENT', 'REMINDER'].includes(item.type) || ['EMAIL', 'TELEGRAM', 'SMS', 'LINK'].includes(item.channel));
    if (filter === "billing") return matches.filter(item => /^PAYMENT_|^SUBSCRIPTION_|^TEMPLATE_|^ADMIN_NOTICE$|^SYSTEM_ALERT$/.test(item.type || ""));
    return matches;
  }, [filter, notifications, search]);

  const { visible, pagination } = useCollectionPage(filteredNotifications, `${filter}:${search}`);
  return (
    <main className="dash-main notif-page">
      <header className="dash-page-header notif-header">
        <div>
          <h1>{uiCopy("ការជូនដំណឹង", "Notifications")}</h1>
          <p className="notif-intro">{uiCopy('ការឆ្លើយតបភ្ញៀវ ការផ្ញើធៀបអញ្ជើញ និងព័ត៌មានកម្មវិធីនៅកន្លែងតែមួយ។', 'Guest replies, invitation delivery and event updates in one place.')}</p>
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
      <div className="notif-filters notification-center-views" role="group" aria-label={uiCopy('ផ្នែកការជូនដំណឹង', 'Notification views')}>
        <button type="button" className="notif-filter-btn" aria-pressed={!settings} onClick={() => changeView(false)}>{uiCopy('សកម្មភាព', 'Activity')}{summary?.unread > 0 && ' (' + summary.unread + ')'}</button>
        <button type="button" className="notif-filter-btn" aria-pressed={settings} onClick={() => changeView(true)}>{uiCopy('បណ្ដាញ និងឧបករណ៍', 'Channels and device')}</button>
      </div>
      <div className="notification-center-layout" data-view={settings ? 'settings' : 'feed'}><div className="notification-center-feed">

      {actionError && (
        <div className="notif-alert" role="alert">
          {actionError}
        </div>
      )}

      {!error && summary && <SearchInput value={search} onChange={e => setSearch(e.target.value)} onClear={() => setSearch('')} ariaLabel={uiCopy('ស្វែងរកការជូនដំណឹង', 'Search notifications')} resultCount={filteredNotifications.length} />}
      {!error && summary && (
        <div className="notif-filters" role="group" aria-label={uiCopy("ត្រងការជូនដំណឹង", "Filter notifications")}>
          {[
            { id: "all", label: uiCopy("ទាំងអស់", "All notifications") },
            { id: "unread", label: uiCopy("មិនទាន់អាន", "Unread only") },
            { id: "guest", label: uiCopy('ភ្ញៀវ និងក្រុម', 'Guests and team') },
            { id: "delivery", label: uiCopy('ការផ្ញើ និងរំលឹក', 'Delivery and reminders') },
            { id: "billing", label: uiCopy('ការទូទាត់ និងប្រព័ន្ធ', 'Billing and system') },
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
        <PageSkeleton layout="notifications" />
      ) : (
        <NotificationList notifications={visible} onRead={markRead} busyId={busyId} filter={filter} onResetFilter={() => setFilter('all')} />
      )}
      {!error && summary && <Pagination {...pagination} loading={loading} />}
      </div><aside className="notification-center-sidebar">
        {summary && <section className="notification-delivery-overview"><h2><Send size={18} aria-hidden="true" />{uiCopy('ស្ថានភាពការផ្ញើ', 'Delivery overview')}</h2><NotificationStatsGrid summary={summary} /></section>}
        <TelegramNotificationSettings />
        <DevicePreferencesCard />
        <section className="notification-delivery-overview" aria-label={uiCopy('កាលវិភាគរំលឹកកម្មវិធី', 'Automated reminder schedule')}>
          <h2><BellRing size={18} aria-hidden="true" />{uiCopy('កាលវិភាគរំលឹកស្វ័យប្រវត្តិ', 'Automated reminder rules')}</h2>
          <ul className="notif-schedule-list">
            <li>
              <strong>{uiCopy('ម៉ោងប្រចាំថ្ងៃ (ICT)', 'Daily digest (Asia/Phnom_Penh)')}</strong>
              <span>{uiCopy('08:00 ព្រឹក · ម៉ោងនៅកម្ពុជា', '08:00 AM · Cambodia time')}</span>
            </li>
            <li>
              <strong>{uiCopy('រំលឹកមុនថ្ងៃកម្មវិធី', 'Event countdown reminders')}</strong>
              <span>{uiCopy('7 ថ្ងៃ · 3 ថ្ងៃ · 1 ថ្ងៃ មុនកម្មវិធី', '7 days · 3 days · 1 day before event')}</span>
            </li>
            <li>
              <strong>{uiCopy('ការការពារសារស្ទួន', 'Duplicate protection & opt-out')}</strong>
              <span>{uiCopy('ផ្ញើតែម្ដងតាមកាលវិភាគ · អាចផ្ដាច់គ្រប់ពេល', 'Idempotent delivery · Disconnect anytime')}</span>
            </li>
          </ul>
        </section>
        <section className="notification-center-guide"><BellRing size={24} strokeWidth={1.5} aria-hidden="true" /><h2>{uiCopy('តាមដានកម្មវិធីរបស់អ្នក', 'Stay close to your events')}</h2><p>{uiCopy('មើលការឆ្លើយតបភ្ញៀវ និងការផ្ញើនៅទីនេះ។ បើការផ្ញើបរាជ័យ បើកការជូនដំណឹងដើម្បីពិនិត្យព័ត៌មានលម្អិត។', 'Review guest activity and delivery updates here. If delivery fails, open the notification to check the details.')}</p></section>
      </aside></div>
    </main>
  );
}
