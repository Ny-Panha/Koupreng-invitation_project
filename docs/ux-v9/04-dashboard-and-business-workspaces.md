# Koupreng V9.0 — Dashboard & Business Workspaces

## Executive Dashboard (`/dashboard`)
- Preserves truthful live KPI cards (`Total Users`, `Total Invitations`, `Total Guests`, `Templates`), server-verified `Action Center`, currency-separated `Recorded receipts`, and `Operations` summary (`RSVP records`, `Attending RSVPs`, `Active check-ins`, `Marked as sent`, `Recorded opens`).
- Masthead matches `.page-head` typography and action hierarchy (`Creative Studio`, `View reports`, `Refresh`).

## Business & Platform Surfaces
- **Template Catalog (`AdminTemplatesFeature.jsx`)**: Simplified template cards to one top-right `StatusBadge`, an optional top-left `Featured` indicator, one compact metadata line (`CATEGORY · Tier · vN · #id`), primary `Edit in Studio` action button, and compact secondary utilities (`Feature`, `Preview`, `Clone`, `Activate/Deactivate`, `Delete`), eliminating badge crowding (`07-templates-light.png`).
- **Payments (`AdminPaymentsFeature.jsx`)**: Fixed redundant `KHR KHR 0` display next to the `KHR` badge by rendering `0 ៛` cleanly alongside `[KHR]` and separating `[USD]` vs `[KHR]` settled revenue (`05-payments-light.png`).
- **Notifications (`AdminNotificationsFeature.jsx`)**: Simplified submission feedback while accurately reporting backend-returned status (`Notification saved. Server status: <status>`), verified by `AdminNotificationsFeature.test.jsx` (`5/5` tests passing).
- **Operations (`AdminOperationsFeature.jsx`)**: Collapsed static server policy notes (`RBAC`, `Reconciliation`, `Currencies`) into a compact expandable `Server Policy Controls` `<details>` block to keep live health KPIs, operational alerts, and Telegram runtime status dominant.
- **API Monitor (`/dev/api-monitor`)**: Adopted Atelier `.page-head` serif title, semantic status badges, theme-aware Recharts tooltip/axis styling (`RequestMetricsChart.jsx`), high-contrast `SlowRequestsPanel.jsx`, accessible `Command Palette (Ctrl+K)` label, and token-aligned view tabs & clear confirmation modal.
