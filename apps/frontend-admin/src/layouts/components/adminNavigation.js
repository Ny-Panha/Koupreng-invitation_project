import {
  LayoutDashboard,
  Users,
  CalendarHeart,
  Palette,
  Layers,
  CreditCard,
  LineChart,
  Bell,
  Activity,
  Radio,
  ServerCog,
  LifeBuoy,
  Sparkles,
} from "lucide-react";
import { ADMIN_ROUTE_PATHS as paths } from "../../app/routes";

export const REPORT_SIDEBAR_SUBLINKS = [
  { code: "executive", labelEn: "Executive", labelKm: "ទិដ្ឋភាពប្រតិបត្តិ" },
  { code: "payments", labelEn: "Finance Ledger", labelKm: "ហិរញ្ញវត្ថុ" },
  { code: "reconciliation", labelEn: "Reconciliation", labelKm: "ផ្ទៀងផ្ទាត់ធនាគារ" },
  { code: "invitations", labelEn: "Invitations & Events", labelKm: "កម្មវិធី និងធៀបអញ្ជើញ" },
  { code: "users", labelEn: "User Accounts", labelKm: "គណនីអ្នកប្រើប្រាស់" },
  { code: "subscriptions", labelEn: "Subscriptions", labelKm: "ការជាវ និងសិទ្ធិ" },
  { code: "engagement", labelEn: "Engagement & RSVP", labelKm: "ការចូលរួម RSVP" },
  { code: "templates", labelEn: "Templates", labelKm: "គំរូធៀប" },
  { code: "system", labelEn: "System & Audit", labelKm: "ប្រព័ន្ធ និងកំណត់ហេតុ" },
  { code: "dictionary", labelEn: "KPI Dictionary", labelKm: "វចនានុក្រមសូចនាករ" },
];

export function adminNavigationGroups(lang) {
  const en = lang === "en";
  return [
    {
      id: "overview",
      label: en ? "Overview" : "ទិដ្ឋភាពទូទៅ",
      items: [
        { to: paths.dashboard, icon: LayoutDashboard, label: en ? "Dashboard" : "ផ្ទាំងគ្រប់គ្រង", exact: true },
      ],
    },
    {
      id: "business",
      label: en ? "Business" : "អាជីវកម្ម",
      items: [
        { to: paths.users, icon: Users, label: en ? "Customers" : "អតិថិជន" },
        { to: paths.invitations, icon: CalendarHeart, label: en ? "Events & Invitations" : "កម្មវិធី និងធៀបអញ្ជើញ", shortLabel: en ? "Events" : "កម្មវិធី" },
        { to: paths.payments, icon: CreditCard, label: en ? "Payments" : "ការទូទាត់ KHQR" },
        { to: paths.packages, icon: Layers, label: en ? "Subscriptions & Plans" : "គម្រោង និងសមាជិកភាព", shortLabel: en ? "Plans" : "គម្រោង" },
        { to: paths.reports, icon: LineChart, label: en ? "Reports & Analytics" : "របាយការណ៍ និងការវិភាគ", shortLabel: en ? "Reports" : "របាយការណ៍", hasReportSublinks: true },
      ],
    },
    {
      id: "creative",
      label: en ? "Creative" : "ស្ទូឌីយ៉ូរចនា",
      items: [
  { to: paths.templates, icon: Palette, label: en ? "Template Catalog" : "បញ្ជីគំរូធៀប", shortLabel: en ? "Catalog" : "បញ្ជីគំរូ", exact: true },
  { to: paths.templateNew, icon: Sparkles, label: en ? "Creative Studio" : "ស្ទូឌីយោរចនា", exact: true },
      ],
    },
    {
      id: "platform",
      label: en ? "Platform" : "ប្រព័ន្ធ និងសុវត្ថិភាព",
      items: [
        { to: paths.notifications, icon: Bell, label: en ? "Notifications" : "ការជូនដំណឹង" },
        { to: paths.operations, icon: ServerCog, label: en ? "Operations" : "ប្រតិបត្តិការប្រព័ន្ធ" },
        { to: paths.support, icon: LifeBuoy, label: en ? "Support" : "ជំនួយ និងដោះស្រាយ" },
        { to: paths.systemLogs, icon: Activity, label: en ? "Security & Audit Logs" : "កំណត់ហេតុសុវត្ថិភាព", shortLabel: en ? "Audit Logs" : "កំណត់ហេតុ" },
        ...(import.meta.env.DEV
          ? [{ to: paths.apiMonitor, icon: Radio, label: en ? "API Monitor" : "ត្រួតពិនិត្យ API" }]
          : []),
      ],
    },
  ];
}

export function adminNavigation(lang) {
  return adminNavigationGroups(lang).flatMap((group) => group.items);
}

export function filterAdminNavigation(items, query) {
  const normalized = query.trim().toLocaleLowerCase();
  return items.filter((item) =>
    `${item.label} ${item.to}`.toLocaleLowerCase().includes(normalized)
  );
}
