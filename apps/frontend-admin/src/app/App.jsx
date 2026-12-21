import AdminRouteSkeleton from '../shared/ui/AdminRouteSkeleton';
import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, QueryProvider, AdminLanguageProvider, useAdminLanguage } from "./providers";
import RequireAdmin from "./guards/RequireAdmin";
import AdminLayout from "../layouts/AdminLayout";
import AdminPwaStatusHost from "../shared/pwa/AdminPwaStatusHost";
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const NotFoundPage = lazy(() => import("../pages/notFound/AdminNotFoundPage"));
const TelegramPage = lazy(() => import('../features/telegram/TelegramPage'));
const ENABLE_DEV_GALLERY = import.meta.env.DEV && import.meta.env.MODE !== "test";
const DesignGalleryPage = ENABLE_DEV_GALLERY
  ? lazy(() => import("../pages/dev/DesignGalleryPage"))
  : null;

// Admin Pages from pages/...
const DashboardPage = lazy(() => import("../pages/dashboard/AdminDashboardPage"));
const UsersPage = lazy(() => import("../pages/users/AdminUsersPage"));
const UserDetailPage = lazy(() => import("../pages/users/AdminUserDetailPage"));
const InvitationsPage = lazy(() => import("../pages/invitations/AdminInvitationsPage"));
const TemplatesPage = lazy(() => import("../pages/templates/AdminTemplatesPage"));
const TemplateEditPage = lazy(() => import("../pages/templates/AdminTemplateEditPage"));
const PaymentsPage = lazy(() => import("../pages/payments/AdminPaymentsPage"));
const PackagesPage = lazy(() => import("../pages/payments/AdminPackagesPage"));
const NotificationsPage = lazy(() => import("../pages/notifications/AdminNotificationsPage"));
const SystemLogsPage = lazy(() => import("../pages/system-logs/AdminSystemLogsPage"));
const ReportsPage = lazy(() => import("../pages/reports/AdminReportsPage"));
const OperationsPage = lazy(() => import("../pages/operations/AdminOperationsPage"));
const SupportPage = lazy(() => import("../pages/support/AdminSupportPage"));
const ApiMonitorPage = lazy(() => import("../pages/dev/ApiMonitorPage"));

import { ADMIN_ROUTE_PATHS } from "./routes";

import "../styles/App.css";

function AdminTitleAndFocus() {
  const { pathname } = useLocation();
  const { lang } = useAdminLanguage();
  const isEn = lang === "en";

  useEffect(() => {
    let title = isEn ? "Admin Dashboard | Koupreng" : "ផ្ទាំងគ្រប់គ្រង | រដ្ឋបាលគូព្រេង";
    if (pathname.includes("/users/")) title = isEn ? "User Detail | Koupreng Admin" : "ព័ត៌មានលម្អិតអតិថិជន | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/users")) title = isEn ? "Users Management | Koupreng Admin" : "គ្រប់គ្រងអតិថិជន | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/invitations")) title = isEn ? "Events & Invitations | Koupreng Admin" : "កម្មវិធី និងធៀបអញ្ជើញ | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/templates")) title = isEn ? "Template Studio | Koupreng Admin" : "គ្រប់គ្រងគំរូធៀប | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/payments")) title = isEn ? "Payments & Orders | Koupreng Admin" : "ការទូទាត់ និងការបញ្ជាទិញ | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/packages")) title = isEn ? "Subscription Packages | Koupreng Admin" : "កញ្ចប់សេវាកម្ម | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/notifications")) title = isEn ? "Notifications | Koupreng Admin" : "ការជូនដំណឹង | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/system-logs")) title = isEn ? "System Audit Logs | Koupreng Admin" : "កំណត់ហេតុប្រព័ន្ធ | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/reports")) title = isEn ? "Platform Reports | Koupreng Admin" : "របាយការណ៍ប្រព័ន្ធ | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/operations")) title = isEn ? "Platform Operations | Koupreng Admin" : "ប្រតិបត្តិការប្រព័ន្ធ | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/support")) title = isEn ? "Support Queue | Koupreng Admin" : "មជ្ឈមណ្ឌលគាំទ្រ | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/dev/api-monitor")) title = isEn ? "API Monitor | Koupreng Admin" : "ត្រួតពិនិត្យ API | រដ្ឋបាលគូព្រេង";
    else if (pathname.startsWith("/login")) title = isEn ? "Admin Login | Koupreng" : "ចូលគណនីអ្នកគ្រប់គ្រង | គូព្រេង";

    document.title = title;
  }, [pathname, lang, isEn]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <QueryProvider>
        <AdminLanguageProvider>
          <BrowserRouter>
            <AdminTitleAndFocus />
            <Suspense fallback={<AdminRouteSkeleton outer />}>
            <Routes>
              <Route path="/telegram/admin" element={<TelegramPage />} />
              {ENABLE_DEV_GALLERY && DesignGalleryPage && (
                <Route path="/dev/design-gallery" element={<DesignGalleryPage />} />
              )}
              <Route path={ADMIN_ROUTE_PATHS.login} element={<><LoginPage /><AdminPwaStatusHost login /></>} />
              {/* Standalone Fullscreen Template Visual Studio */}
              <Route
                path={ADMIN_ROUTE_PATHS.templateNew}
                element={
                  <RequireAdmin>
                    <TemplateEditPage />
                  </RequireAdmin>
                }
              />
              <Route
                path={ADMIN_ROUTE_PATHS.templateEdit}
                element={
                  <RequireAdmin>
                    <TemplateEditPage />
                  </RequireAdmin>
                }
              />

              <Route
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path={ADMIN_ROUTE_PATHS.dashboard} element={<DashboardPage />} />
                <Route path={ADMIN_ROUTE_PATHS.users} element={<UsersPage />} />
                <Route path={ADMIN_ROUTE_PATHS.userDetail} element={<UserDetailPage />} />
                <Route path={ADMIN_ROUTE_PATHS.invitations} element={<InvitationsPage />} />
                <Route path={ADMIN_ROUTE_PATHS.templates} element={<TemplatesPage />} />
                <Route path={ADMIN_ROUTE_PATHS.payments} element={<PaymentsPage />} />
                <Route path={ADMIN_ROUTE_PATHS.packages} element={<PackagesPage />} />
                <Route path={ADMIN_ROUTE_PATHS.notifications} element={<NotificationsPage />} />
                <Route path={ADMIN_ROUTE_PATHS.systemLogs} element={<SystemLogsPage />} />
                <Route path={ADMIN_ROUTE_PATHS.reports} element={<ReportsPage />} />
                <Route path={ADMIN_ROUTE_PATHS.operations} element={<OperationsPage />} />
                <Route path={ADMIN_ROUTE_PATHS.support} element={<SupportPage />} />
                <Route path={ADMIN_ROUTE_PATHS.apiMonitor} element={<ApiMonitorPage />} />

                {/* Legacy /admin Route Aliases */}
                <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
                <Route path="/admin/dashboard" element={<Navigate to="/dashboard" replace />} />
                <Route path="/admin/users" element={<Navigate to="/users" replace />} />
                <Route path="/admin/invitations" element={<Navigate to="/invitations" replace />} />
                <Route path="/admin/templates" element={<Navigate to="/templates" replace />} />
                <Route path="/admin/payments" element={<Navigate to="/payments" replace />} />
                <Route path="/admin/packages" element={<Navigate to="/packages" replace />} />
                <Route path="/admin/notifications" element={<Navigate to="/notifications" replace />} />
                <Route path="/admin/reports" element={<Navigate to="/reports" replace />} />
                <Route path="/admin/system-logs" element={<Navigate to="/system-logs" replace />} />
                <Route path="/admin/operations" element={<Navigate to="/operations" replace />} />
                <Route path="/admin/support" element={<Navigate to="/support" replace />} />
              </Route>
              {/* Catch-all for unknown admin URLs renders 404 (A-06) */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </AdminLanguageProvider>
      </QueryProvider>
    </AuthProvider>
  );
}
