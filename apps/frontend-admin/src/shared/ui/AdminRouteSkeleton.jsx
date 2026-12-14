import { useLocation } from 'react-router-dom';
import { AdminSkeleton } from './AdminSkeleton';

export default function AdminRouteSkeleton({ outer = false }) {
  const { pathname } = useLocation();
  if (outer) {
    if (pathname === '/login' || pathname.startsWith('/login/')) {
      return <AdminSkeleton layout="table" rows={3} />;
    }
    return <AdminSkeleton layout="shell" />;
  }

  const layout = pathname === '/' || pathname.startsWith('/dashboard') ? 'dashboard'
    : /^\/users\/\d+/.test(pathname) ? 'user-detail'
    : pathname.startsWith('/payments') ? 'payments'
    : pathname.startsWith('/system-logs') ? 'system-logs'
    : pathname.startsWith('/packages') ? 'pricing'
    : pathname.startsWith('/templates') ? 'template'
    : pathname.startsWith('/notifications') ? 'notifications'
    : pathname.startsWith('/reports') ? 'reports'
    : pathname.startsWith('/operations') || pathname.startsWith('/support') ? 'operations'
    : 'table';

  return <AdminSkeleton layout={layout} />;
}
