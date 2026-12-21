# Koupreng Skeleton Loading Audit & Verification Report

## Independent Codex review of `46091375`

The sections below retain Gemini’s original evidence. See [combined acceptance](KOUPRENG_DARK_MODE_SKELETON_ACCEPTANCE.md) for current results.

| Surface | Prior behavior | Current behavior |
| --- | --- | --- |
| Event direct links | Dashboard cards appeared while every tool loaded. | A decorative rail and breadcrumb reserve desktop geometry. Content uses the active tool’s skeleton. |
| Static marketing and auth chunks | Dark mode briefly showed the ceremonial ivory fallback. | A localized status uses the current canvas. Public invitation loading retains ivory. |
| Template catalog | Four zeroes appeared while counts were unknown. Background refresh replaced the grid. | KPI placeholders reserve the numbers’ space until the query succeeds. Verified cards remain visible while the same query refreshes. Error and retry stay explicit. |
| Admin Creative Studio | Dashboard shell followed by a bare loading line. | The standalone route and lazy editor reuse a toolbar, canvas, and rail skeleton adapted to desktop and mobile. |
| Loading feedback | Live status sat inside a busy placeholder and shimmer ran indefinitely. | Localized status sits outside any busy region. Decorative shapes remain hidden from assistive tools. Shimmer starts after 240 ms and ends after two passes, with static shapes in reduced motion. Busy semantics stay on actual refreshing content. |

The current suite exercises held requests, release into populated and empty states, retaining verified rows during refresh, and explicit error and retry. Its catalog hold now targets `/api/v1/templates/browse`. The guest search is scoped to its list and the media test accepts the gallery label with its asset count.

Local Visual QA includes [Creative Studio desktop](evidence/ui-upgrade/admin-studio-loading-dark-1440.jpg), [Creative Studio mobile](evidence/ui-upgrade/admin-studio-loading-dark-390.jpg), and the [Guest list pending on a direct link](evidence/ui-upgrade/workspace-guests-loading-light-1280.jpg).

**Date:** 2026-12-14  
**Scope:** `apps/frontend-user` (*Pocket Atelier*) & `apps/frontend-admin` (*SILK OS*)  
**Baseline comparison:** [V9.0 Performance Report](KOUPRENG_V90_PERFORMANCE_REPORT.md) · [UX Acceptance](KOUPRENG_V90_UX_ACCEPTANCE.md)

---

## 1. Critical Defects Resolved

1. **White Skeleton Leak Outside `.dash-wrapper` (`Skeleton.css`):**  
   Previously `.k-skeleton` dark rules only matched inside `:is(.dash-wrapper, .kp-marketing-shell, ...)`, causing top-level `<Suspense>`, `RequireAuth`, and direct routes to flash `#eae9f8` light lavender in Dark Mode. Root `--ui-skeleton-*` tokens and `:root[data-color-mode="dark"]` selectors now cover all non-public skeletons (`rgb(28, 28, 28)` measured) while keeping `[data-loading-layout="public"]` warm cream (`#ebe5d9`).
2. **Dark-Band Shimmer Inversion (`AdminSkeleton.css`):**  
   Admin shimmer previously used `var(--card)` (`#14171A`) over `var(--muted)` (`#1F2429`), making the highlight darker than the bone. Switched both light and dark shimmers to `--ui-skeleton-base` / `--ui-skeleton-highlight` (`rgb(31, 36, 41)` base with subtle emerald sheen `rgb(119 212 177 / 9%)`).
3. **Dual Alert + Skeleton & Collapsed 224px Width on Admin Reports (`AdminReportOverview.jsx` + `reports.css`):**  
   `AdminReportOverview.jsx:466` previously rendered `<div role="alert">Report definitions unavailable</div>` alongside `<AdminSkeleton />`, and `.kr-workbench` dropped `.kr-workbench-body` into column 1 (`224px` wide) when `.kr-nav` wasn't mounted. Added `!loading && definitions.length > 0` guard in [AdminReportOverview.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/reports/AdminReportOverview.jsx#L466-L476) and `.kr-workbench > .kr-workbench-body:only-child { grid-column: 1 / -1; }` in [reports.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/reports/reports.css#L128-L138), expanding the live skeleton from `224px` to **`1128px`** with **`0` alerts** while loading.
4. **Cream Body Backdrop Behind Mobile Skeletons (`app-experience.css`):**  
   Added `:root[data-color-mode="dark"] body:has(.dash-wrapper, ..., .k-loading-region:not([data-loading-layout="public"]))` dark canvas override in [app-experience.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/styles/app-experience.css#L36-L40), removing `#fbf6ee` bleed around `Pricing` cards at `375px`.
5. **Oversized Mobile Pricing Skeleton:**  
   Compacted `.k-loading-grid--pricing .k-skeleton-card` below `767px` from `36rem` (`1728px+`) down to `15.5rem` (`874px` total region height at `320px` and `375px`), and converted `.k-skeleton-table` and `.admin-skeleton-table` into overflow-free 2-column stacked rows on mobile.

---

## 2. Contextual Variant & Route Inventory

### A. Pocket Atelier (`frontend-user`)
Files: [Skeleton.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/Skeleton.css), [Skeleton.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/Skeleton.jsx), [LoadingState.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/LoadingState.jsx), [RouteLoadingSkeleton.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/RouteLoadingSkeleton.jsx)
- **Verified in `LoadingState.test.jsx` (23 layouts + 12 route checks):** `shell` (`ShellSkeleton`), `studio`, `dashboard`, `overview`, `public`, `preview`, `table`, `guests`, `rsvp`, `seating`, `budget`, `notifications`, `profile`, `analytics`, `wizard`, `form`, `list`, `chart`, `ticket`, `event`, `template`, `gallery`, `pricing`.
- **Wired into features:** [RequireAuth.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/app/guards/RequireAuth.jsx) (`shell`), [ProfileFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/auth/ProfileFeature.jsx) (`profile`), [NotificationsPage.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/notifications/NotificationsPage.jsx) (`notifications`), [RsvpDashboardPage.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/rsvp/RsvpDashboardPage.jsx) (`rsvp`), [GiftsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/gifts/GiftsFeature.jsx) (`budget`), [ExpensesList.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/expenses/ExpensesList.jsx) (`budget`), [AttendanceAnalytics.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/events/workspace/AttendanceAnalytics.jsx) (`analytics`), [InvitationSeatingPage.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/seating/InvitationSeatingPage.jsx) (`seating`).

### B. SILK OS (`frontend-admin`)
Files: [AdminSkeleton.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/AdminSkeleton.css), [AdminSkeleton.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/AdminSkeleton.jsx), [AdminRouteSkeleton.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/AdminRouteSkeleton.jsx)
- **Verified in `AdminSkeleton.test.jsx` (12 layouts + 10 route checks):** `shell`, `dashboard`, `reports`, `user-detail`, `payments`, `system-logs`, `notifications`, `operations`, `pricing`, `template`, `chart`, `table`.
- **Wired into shells & features:** [App.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/app/App.jsx) (`AdminRouteSkeleton outer`), [AdminLayout.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/layouts/AdminLayout.jsx) (`AdminRouteSkeleton`), [AdminUserDetailFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/users/AdminUserDetailFeature.jsx) (`user-detail`), [AdminPaymentsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/payments/AdminPaymentsFeature.jsx) (`payments`), [AdminSystemLogsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/system-logs/AdminSystemLogsFeature.jsx) (`system-logs`), [AdminNotificationsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/notifications/AdminNotificationsFeature.jsx) (`notifications`), [AdminOperationsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/operations/AdminOperationsFeature.jsx) & [AdminSupportFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/support/AdminSupportFeature.jsx) (`operations`), [AdminReportOverview.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/reports/AdminReportOverview.jsx) (`reports`).

---

## 3. 12-Viewport Responsive Matrix Results

Tested live in Chromium Dark Mode across `320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920` px:

| Surface | Viewports Tested | Overflow (`scrollWidth > innerWidth + 1`) | Key Dimensions |
| --- | --- | --- | --- |
| User Studio Skeleton (`dark`) | All 12 (`320`..`1920`) | **0 / 12** (`PASS`) | `<1024px`: single-col mobile bar; `>=1024px`: 3-pane split + phone frame |
| User Pricing Skeleton (`dark`) | All 12 (`320`..`1920`) | **0 / 12** (`PASS`) | `320–375px`: `874px` height; `1280–1920px`: `601px` height |
| Admin Users Table Skeleton (`dark`) | All 12 (`320`..`1920`) | **0 / 12** (`PASS`) | `<768px`: 2-column stacked rows; `>=768px`: 4-col header + rows |

---

## 4. Accessibility, Reduced Motion & Performance Results

- **Screen Reader & ARIA Rules:** All skeleton regions expose exactly one `role="status"` text node + `[aria-busy="true"]`, wrap decorative bones in `aria-hidden="true"`, contain zero interactive controls, and contain zero fake prices or statuses (`$`, `PAID`, `PUBLISHED`, `199`).
- **Reduced Motion:** Emulating `prefers-reduced-motion: reduce` returned `getComputedStyle(el, '::after').animationName === 'none'` on both User (`.k-skeleton`) and Admin (`.admin-skeleton-shape`).
- **Studio Skeleton Transition CLS & Runtime:** Live Chromium PerformanceObserver check measured **`CLS = 0`** across skeleton -> loaded Invitation Studio transition (`833ms`). Shimmer uses GPU-friendly `transform` + `opacity` with a `180ms` anti-flicker animation delay and adds zero runtime JS animation dependencies.
- **Production Bundle Comparison vs. V9.0 Baseline:**

| Bundle Metric | V9.0 Baseline (gzip) | After Redesign (gzip) | Delta |
| --- | ---: | ---: | ---: |
| User entry JS (`index-*.js`) | `4.84 kB` | `4.84 kB` | `0.00 kB` |
| User stylesheet (`index-*.css`) | — | `17.42 kB` (`95.25 kB` raw) | No new JS deps |
| Admin entry JS (`index-*.js`) | `105.40 kB` | `105.95 kB` | `+0.55 kB` |
| Admin stylesheet (`index-*.css`) | — | `27.49 kB` (`156.24 kB` raw) | No new JS deps |

---

## 5. Automated Test & Evidence Summary

- **Linters:** `npm --prefix apps/frontend-user run lint` (`0` errors) and `npm --prefix apps/frontend-admin run lint` (`0` errors).
- **Vitest Suites:**
  - `frontend-user`: `293` test files, `2,304` passed (`0` failed), run across full suite (`task-528`), plus final post-edit re-verification of `LoadingState.test.jsx` and `DisplayPreferences.test.jsx`.
  - `frontend-admin`: `44` test files, `221` passed (`0` failed), including new [AdminSkeleton.test.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/AdminSkeleton.test.jsx), [AdminLayout.test.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/layouts/AdminLayout.test.jsx), and [DateTimePicker.test.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/DateTimePicker.test.jsx).
- **Playwright E2E (`v90-workspace.spec.js` & `skeleton-loading.spec.js`):**
  - `v90-workspace.spec.js`: All desktop & Pixel 7 Chromium tests passed (`4/4`).
  - `skeleton-loading.spec.js`: Studio responsive & reduced-motion & Axe & CLS checks (with updated Studio skeleton snapshots), Admin dark dashboard & `/users` table checks, Events, Dashboard metric shape, Pricing, Public 403/404, Payment status, and QR checks passed.
  - **Pre-existing V9.0 E2E selector drift observed in `skeleton-loading.spec.js` (NOT altered):** `guests retain visible records...` (`input[type="search"]` strict-mode collision with V9.0 header `'Find an event tool'` searchbox), `catalog delayed cards` (`/templates/browse` mock vs summary cards), and `media image error` (`Gallery` button label replaced in V9.0 Media Atelier). Documented below for Codex triage.
- **Visual Skeleton Evidence:**
  - [User Studio Skeleton 390px Dark](evidence/dark-mode-skeleton/user-studio-skeleton-dark-390.png) · [User Studio Skeleton 1440px Dark](evidence/dark-mode-skeleton/user-studio-skeleton-dark-1440.png)
  - [User Pricing Skeleton 375px Dark](evidence/dark-mode-skeleton/user-pricing-skeleton-dark-375.png)
  - [Admin Reports Skeleton 1440px Dark](evidence/dark-mode-skeleton/admin-reports-skeleton-1440.png)

---

## 6. Codex Independent Review Handoff
1. **Verify dark/light parity manually on interactive modals:** Plan Essential template selector modal, Seating add-table modal, Admin `DatePicker`/`TimePicker` popovers in Light and Dark mode, and Admin System Logs JSON detail drawer.
2. **Pre-existing `skeleton-loading.spec.js` selectors:** Inspect lines `95`, `113`, and `153` of [skeleton-loading.spec.js](file:///d:/Koupreng-invitation_project/apps/frontend-user/tests/e2e/skeleton-loading.spec.js) (`BrowseTemplatesFeature` loading guard, scoped `.guest-list-panel input[type="search"]`, and updated Media Atelier photo tab selector) in a dedicated test-maintenance change.
3. **GitHub branch protection:** Main branch pushes directly from non-bypass tokens may be gated by GitHub ruleset `29176985` (`main-owner-only`).
