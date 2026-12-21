import { matchPath, useLocation } from 'react-router-dom';
import { AdminSkeleton } from './AdminSkeleton';
import { ADMIN_ROUTE_PATHS as paths } from '../../app/routes';

const ROUTE_LAYOUTS = [
  ['/', 'dashboard'], [paths.dashboard, 'dashboard'], [paths.userDetail, 'user-detail'],
  [paths.payments, 'payments'], [paths.systemLogs, 'system-logs'], [paths.packages, 'pricing'],
  [paths.templates, 'template'], [paths.notifications, 'notifications'], [paths.reports, 'reports'],
  [paths.operations, 'operations'], [paths.support, 'operations'],
];

export default function AdminRouteSkeleton({ outer = false }) {
  const { pathname } = useLocation();
  if (outer) {
    if (matchPath(paths.login, pathname)) {
      return <AdminSkeleton layout="table" rows={3} />;
    }
    if (matchPath(paths.templateEdit, pathname)) return <AdminSkeleton layout="studio" />;
    return <AdminSkeleton layout="shell" />;
  }

  const layout = ROUTE_LAYOUTS.find(([path]) => matchPath(path, pathname))?.[1] ?? 'table';
  return <AdminSkeleton layout={layout} />;
}
