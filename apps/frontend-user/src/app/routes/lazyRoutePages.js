import { lazy } from "react";

export const PaidTemplatesPage = lazy(() => import("../../features/payments/PaidTemplatesPage"));
export const BrowseTemplatesPage = lazy(() => import("../../pages/host/templates/BrowseTemplatesPage"));
export const BudgetPage = lazy(() => import("../../pages/host/BudgetPage"));
export const ChangePasswordPage = lazy(() => import("../../pages/host/ChangePasswordPage"));
export const DashboardPage = lazy(() => import("../../pages/host/DashboardPage"));
export const EventsPage = lazy(() => import("../../pages/host/EventsPage"));
export const ExpensesPage = lazy(() => import("../../pages/host/ExpensesPage"));
export const GuestsPage = lazy(() => import("../../pages/host/GuestsPage"));
export const HostTemplateDemoPage = lazy(() => import("../../pages/host/templates/HostTemplateDemoPage"));
export const InvitationCheckInPage = lazy(() => import("../../pages/host/invitations/InvitationCheckInPage"));
export const InvitationCreatePage = lazy(() => import("../../pages/host/invitations/InvitationCreatePage"));
export const InvitationEditPage = lazy(() => import("../../pages/host/invitations/InvitationEditPage"));
export const InvitationMediaPage = lazy(() => import("../../pages/host/invitations/InvitationMediaPage"));
export const InvitationPreviewPage = lazy(() => import("../../pages/host/invitations/InvitationPreviewPage"));
export const InvitationDeliveryPage = lazy(() => import("../../pages/host/invitations/InvitationDeliveryPage"));
export const NotificationsPage = lazy(() => import("../../pages/host/NotificationsPage"));
export const PaymentHistoryPage = lazy(() => import("../../pages/payments/PaymentHistoryPage"));
export const PaymentReceiptPage = lazy(() => import("../../pages/payments/PaymentReceiptPage"));
export const ProfilePage = lazy(() => import("../../pages/host/ProfilePage"));
export const SeatingPage = lazy(() => import("../../pages/host/SeatingPage"));
export const SubscriptionPackagesPage = lazy(() => import("../../pages/host/SubscriptionPackagesPage"));
export const WeddingGiftPage = lazy(() => import("../../pages/host/WeddingGiftPage"));
export const OrganizationPage = lazy(() => import("../../features/organizations/OrganizationPage"));
export const OrganizationDetailPage = lazy(() => import("../../features/organizations/OrganizationDetailPage"));
export const AiAssistantPage = lazy(() => import("../../features/ai-assistant/AiAssistantPage"));
export const RsvpDashboardPage = lazy(() => import("../../features/rsvp/RsvpDashboardPage"));
export const FinancialReport = lazy(() => import("../../features/reports/FinancialReport"));
export const QrPage = lazy(() => import("../../features/qr/QrPage"));
export const WishesPage = lazy(() => import("../../features/wishes/WishesPage"));
export const TemplateCheckoutPage = lazy(() => import("../../features/payments/TemplateCheckoutPage"));
const loadHomePage = () => import("../../pages/marketing/HomePage");
export const HomePage = lazy(loadHomePage);
export const PricingPage = lazy(() => import("../../pages/marketing/PricingPage"));
export const ContactPage = lazy(() => import("../../pages/marketing/ContactPage"));
export const TemplateDemoPage = lazy(() => import("../../pages/marketing/TemplateDemoPage"));
export const TemplatesPage = lazy(() => import("../../pages/marketing/TemplatesPage"));
export const VenuesPage = lazy(() => import("../../pages/marketing/VenuesPage"));
export const ForgotPasswordPage = lazy(() => import("../../pages/auth/ForgotPasswordPage"));
const loadAuthEntryLayout = () => import("../../features/auth/components/AuthEntryLayout");
const loadLoginPage = () => import("../../pages/auth/LoginPage");
const loadRegisterPage = () => import("../../pages/auth/RegisterPage");
export const AuthEntryLayout = lazy(loadAuthEntryLayout);
export const LoginPage = lazy(loadLoginPage);
export const RegisterPage = lazy(loadRegisterPage);
export const ResetPasswordPage = lazy(() => import("../../pages/auth/ResetPasswordPage"));
export const PaymentCancelPage = lazy(() => import("../../features/payments/PaymentCancelPage"));
export const PaymentStatusPage = lazy(() => import("../../features/payments/PaymentStatusPage"));
export const PaymentSuccessPage = lazy(() => import("../../features/payments/PaymentSuccessPage"));
export const WeddingSite = lazy(() => import("../../features/wedding-site/WeddingSite"));
export const PublicInvitationPage = lazy(() => import("../../pages/public/PublicInvitationPage"));
export const EventWelcomeHubPage = lazy(() => import("../../features/welcome/EventWelcomeHubPage"));
export const PhotographerPortalPage = lazy(() => import("../../features/welcome/PhotographerPortalPage"));
export const WeddingPreviewPage = lazy(() => import("../../pages/public/WeddingPreviewPage"));
export const LaVieBirthdayPage = lazy(() => import("../../features/templates/birthday/la-vie/LaVieLayout"));

export function preloadDirectEntry(pathname) {
  const path = pathname.toLowerCase().replace(/\/$/, "");
  if (!path) {
    void loadHomePage().catch(() => {});
    return;
  }
  if (path !== "/login" && path !== "/register") return;
  const loadForm = path === "/login" ? loadLoginPage : loadRegisterPage;
  // Start both route chunks together. React's route boundary handles load errors.
  void Promise.all([loadAuthEntryLayout(), loadForm()]).catch(() => {});
}
