import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import RouteLoadingSkeleton from '@/shared/ui/RouteLoadingSkeleton';
import AuthLayout from './AuthLayout';

// Keep the artwork mounted while only the login/register form route changes.
export default function AuthEntryLayout() {
  const { pathname } = useLocation();

  return (
    <AuthLayout variant={pathname === '/register' ? 'register' : 'login'} persistent>
      <Suspense fallback={<RouteLoadingSkeleton />}>
        <Outlet />
      </Suspense>
    </AuthLayout>
  );
}
