import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { NotificationItem } from "./NotificationItem";
import { EmptyState } from "@/shared/ui";
import { Bell } from 'lucide-react';

const phnomPenhDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh', dateStyle: 'short' });

export function NotificationList({ notifications = [], onRead, busyId, filter = 'all', onResetFilter }) {
  const uiCopy = useUiCopy();
  if (!notifications.length) {
    return (
      <EmptyState
        icon={Bell}
        title={filter === 'failed' ? uiCopy('គ្មានការផ្ញើបរាជ័យ', 'No failed deliveries') : filter === 'unread' ? uiCopy('បានអានការជូនដំណឹងទាំងអស់', 'All caught up') : uiCopy("មិនមានការជូនដំណឹង", "No notifications")}
        description={filter === 'all' ? uiCopy('ការឆ្លើយតបភ្ញៀវ និងព័ត៌មានការផ្ញើនឹងបង្ហាញនៅទីនេះ។', 'Guest replies and delivery updates will appear here.') : uiCopy('គ្មានការជូនដំណឹងត្រូវនឹងការចម្រោះនេះទេ។', 'There are no notifications in this view.')}
        actionLabel={filter === 'all' ? undefined : uiCopy('មើលការជូនដំណឹងទាំងអស់', 'View all notifications')}
        onAction={onResetFilter}
      />
    );
  }

  const now = Date.now();
  const today = phnomPenhDay.format(now);
  const yesterday = phnomPenhDay.format(now - 86_400_000);
  const groups = [[], [], []];
  for (const notification of notifications) {
    const time = Date.parse(notification.createdAt);
    const day = Number.isFinite(time) ? phnomPenhDay.format(time) : null;
    groups[day === today ? 0 : day === yesterday ? 1 : 2].push(notification);
  }
  const labels = [uiCopy('ថ្ងៃនេះ', 'Today'), uiCopy('ម្សិលមិញ', 'Yesterday'), uiCopy('មុននេះ', 'Earlier')];

  return <div className="notif-timeline">
    {groups.map((items, index) => items.length > 0 && <section key={index} className="notif-list" aria-label={labels[index]}>
      <h2>{labels[index]}</h2>
      {items.map(notification => <NotificationItem key={notification.id} notification={notification}
        busy={busyId === notification.id || busyId === 'all'} onRead={onRead} />)}
    </section>)}
  </div>;
}

export default NotificationList;
