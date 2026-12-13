# KOUPRENG V8.6 — COMPLETE ROUTE VISUAL & SHELL MIGRATION MATRIX

## Independent route review

The source-backed Batch 12 inventory contains 115 User entries and 31 Admin entries, including aliases and a not-found route in each app. It covers 146 route contracts at each of 390 × 844 and 1440 × 900. The first sweep passed 290/292 route cases and all 10 Batch 8 journey cases. Both route failures were the mobile Admin directory and its alias. A locator selected the hidden counterpart of the account name while the right account and detail link were plainly visible. The revised assertion identifies the visible table row and checks its account name, address and exact detail URL. The follow-up passed 14/14 across both viewports, including both directory URLs and the five auth routes.

These were routes rendered against synthetic API contracts, with screenshots captured after route readiness assertions and font settlement. Representative Khmer dark captures independently confirmed that Guest status filters fit a single scrollable row and that the SILK OS reconciliation sheet presents the authoritative amount and evidence. The final keyboard checks exercised Escape, focus containment, focus restoration, reduced motion, and one mobile action dock during event creation. The accessibility review found a label-in-name violation on the Khmer Admin sign-in link. The corrected link includes the visible wordmark and passes its focused axe rerun.

The run covers route contracts and representative loaded views. It leaves per-route empty and error states, 200% browser zoom, physical keyboard and assistive-technology behavior, Khmer editorial review and owner visual sign-off open. Neither product's visual acceptance is certified by this run.

**Method:** Route inventory extracted directly from [`apps/frontend-user/src/app/router.jsx`](../../apps/frontend-user/src/app/router.jsx), [`authRoutes.jsx`](../../apps/frontend-user/src/app/routes/authRoutes.jsx), [`builderRoutes.jsx`](../../apps/frontend-user/src/app/routes/builderRoutes.jsx), [`hostRoutes.jsx`](../../apps/frontend-user/src/app/routes/hostRoutes.jsx), [`marketingRoutes.jsx`](../../apps/frontend-user/src/app/routes/marketingRoutes.jsx), and [`apps/frontend-admin/src/app/routes.js`](../../apps/frontend-admin/src/app/routes.js) (`31` declared Admin route entries + dev-only gated `/dev/design-gallery`).

---

## 1. User PWA (`apps/frontend-user`) — Route & Redesign Inventory

| Route Pattern | Surface Family | V8.6 Disposition | Key Changes Applied | Loaded Evidence (`v86-before` / `v86-after` / `batch12`) |
|---|---|---|---|---|
| `/`, `/templates`, `/pricing`, `/contact`, `/venues`, `/venues/:id` | Public Marketing | Shared-component migrated (`semantic-tokens`, `app-experience`, `LoadingButton`, dark mode parity) | Preserves marketing chrome & individual template demos | `batch12-route-content`, `v8-pwa-audit` |
| `/templates/:id`, `/templates/:id/demo`, `/templates/:id/preview`, `/templates/la-vie-en-rose/preview` | Template Showcase / Embed | Unchanged artwork by design (isolated from management chrome) | Preserves all 14+ templates & palettes | `batch12-route-content` |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Authentication | **Redesigned** (`AuthPage.css` + semantic focus/inputs + `12px` editorial CTAs) | Eliminated pill-button bloat & dark-mode focus white flash | `user-login-390.png`, `user-login-1440.png` (Before & After), Axe 0 violations |
| `/app/events` | Events Hub | **Redesigned** (`HostShell` + `HostNav` + **new** `HostMobileDock`, `OwnerExperience.css`, `EventsFeature.css`) | Native 5-tab mobile dock + soft gold avatar + `10px` CTAs | `user-events-390.png`, `user-events-1440.png` (After), 200% zoom pass |
| `/app/events/new`, `/app/events/:eventId/settings`, `/app/events/:eventId/team` | Onboarding / Settings / Team | Shared-shell migrated (`HostMobileDock` outside workspace, hairline cards, `Modal` bottom sheet) | 16px mobile inputs, focus rings | `batch12-route-content`, `v7-responsive-audit` |
| `/app/events/:eventId` (index) | Event Overview Dashboard | **Redesigned** (`EventOverview.css` hardened to semantic tokens, `86px` dock clearance) | Fixed `#fff`/`#203e30` specificity clash & dark parity | `user-dashboard-390.png`, `user-dashboard-390-dark.png`, `user-dashboard-1440.png` (Before & After), Axe 0 violations |
| `/app/events/:eventId/invitation`, `/dashboard/invitations/design`, `/edit` | Invitation Studio | Shared-shell & icon migrated (`SpotifyMusicPicker`, toolbar tokens, `86px` dock) | Unified Lucide iconography; isolated iframe palette preserved | `user-studio-390.png`, `user-studio-1440.png`, `v61-studio-welcome-qr` |
| `/app/events/:eventId/guests` | Guest CRM & Filters | **Redesigned** (`GuestWorkspace.css` single-row mobile filter scroll, compact header spacing) | Fixed 4-row stacked mobile pills on `390px` | `user-guests-390.png`, `user-guests-1440.png` (Before & After) |
| `/app/events/:eventId/{rsvp,delivery,seating,check-in,analytics}` | Event Operations | Shared-shell + **icon migrated** (`SeatingFloorPlan`, `SeatingFloorPlanModal`, `EventWorkspace.css`) | Lucide uniform 1.75px strokes, `86px` mobile dock clearance | `batch8`, `batch12-route-content` |
| `/app/events/:eventId/{gifts,budget,reports}` | Gifts & Financial Ledger | Shared-shell + **icon migrated** (`GiftsFeature`, `GiftStatsCards`, `GiftTable`, `giftMethodDisplay`, `Expenses*`) | Preserved strict USD/KHR & print A4 exclusion | `batch12-route-content` |
| `/app/events/:eventId/{qr,tickets/design,media,wishes,assistant,preview}` | Media, Tickets & AI Copilot | Shared-shell + **icon migrated** (`AiAssistant*`, preserved 44 menu icons & 7 ticket presets) | `v61-studio-welcome-qr` updated `Ivory Heritage` label match | `v61-studio-welcome-qr` (Firefox + WebKit + Chromium) |
| `/app/{profile,change-password,notifications,packages,payments,payments/:orderCode,organizations,organizations/:id,templates/paid}`, `/templates/browse` | Account, Commerce & Teams | Shared-shell (`HostMobileDock`) + **icon migrated** (`PaidTemplatesPage`, `PaymentQrCard`, `PaymentStatusPage`, `TemplateCheckoutPage`, `Organization*`) | All payment safety & server-owned checkout guards preserved | `batch12-route-content`, `v8-pwa-audit` |
| `/i/:slug`, `/w/:slug`, `/welcome/:slug`, `/photographer/:slug`, `/telegram` | Public Guest / Welcome / TG | Icon & error recovery migrated (`PublicInvitationFeature`); artwork & TG SW exclusion intact | Private seat finder & approved-only memories intact | `v61-studio-welcome-qr`, `batch12-route-content`, `--mode telegram` |
| Legacy aliases (`/dashboard/*`, `/events`, `/create/wedding/*`, `/event/*`) | Redirect / Legacy Shims | Preserved intact | Zero broken deep links | `batch11-legacy-redirects` |
| `/dev/design-gallery` | Dev-only Gallery | New (`import.meta.env.DEV && MODE !== "test"` only) | Excluded from production `dist/` & route count tests | `v86-gallery/*.png` |

---

## 2. Admin PWA (`apps/frontend-admin`) — Route & Redesign Inventory

| Route Pattern (`routes.js`) | Surface Family | V8.6 Disposition | Key Changes Applied | Loaded Evidence |
|---|---|---|---|---|
| `/login` | SILK OS Auth | **Redesigned** (`LoginPage.css` mobile vertical alignment fix) | Eliminated empty mobile top gap; `16px` mobile inputs | `admin-login-390.png`, `admin-login-1440.png` (Before & After) |
| `/dashboard` | Executive Workbench | **Redesigned** (`AdminDashboardPage.css` stripe removal, hairline KPI cards, dark parity) | Removed thick 3px green/bronze stripes; tabular metrics | `admin-dashboard-390.png`, `admin-dashboard-390-dark.png`, `admin-dashboard-1440.png` (Before & After), Axe 0 |
| `/users`, `/users/:userId` | Customer CRM | **Redesigned** (`customer-access.css` hairline cards + `DetailDrawer` bottom sheet) | Clean mobile cards + bottom sheet inspector | `admin-users-390.png`, `admin-users-1440.png`, `v8-pwa-audit` |
| `/payments`, `/packages` | Treasury & Subscriptions | **Redesigned** (`payments-workspace.css` stripe removal + `DetailDrawer` bottom sheet) | Clear USD/KHR separation; verified `PAID_PENDING_REVIEW` badges | `admin-payments-390.png`, `admin-payments-1440.png`, `AdminReconciliation.test` |
| `/invitations`, `/templates`, `/templates/new`, `/templates/:templateId`, `/operations`, `/reports`, `/system-logs`, `/notifications`, `/support`, `/dev/api-monitor`, `/telegram/admin` | Catalog, Studio, Logs, Reports & TG | Shared-shell + CSS console polish (`catalog-workbench.css`, `operations-console.css`, `reports.css`, `AdminLayout.css`) | Uniform hairline panels, `AdminIcon` registry, `--mode telegram` without SW | `batch11`, `batch9`, `v8-pwa-audit` (11 viewports) |
| Legacy `/admin/*` aliases | Redirects | Preserved intact | Verified against `batch11RouteInventory.test.jsx` (`31` declared routes) | `batch11RouteInventory.test.jsx` (206/206 Vitest) |
