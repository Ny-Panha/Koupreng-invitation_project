import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { NotificationItem } from "./NotificationItem";
import { EmptyState } from "@/shared/ui";
import { Bell } from 'lucide-react';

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

  return (
    <section className="notif-list" aria-label={uiCopy("បញ្ជីការជូនដំណឹង", "Notifications list")}>
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          busy={busyId === notification.id || busyId === "all"}
          onRead={onRead}
        />
      ))}
    </section>
  );
}

export default NotificationList;
