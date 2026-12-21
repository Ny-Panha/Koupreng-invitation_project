# Koupreng V8 — Part A Visual Density, Overlay & Dual-PWA Transformation Audit

**Baseline commit:** `127ba0a4238980986850d0cc93baf2f9b2d1dac7` (`main`)
**Scope:** Part A (`apps/frontend-user` and `apps/frontend-admin` visual scale, navigation shells, form & typography tokens, overlay layering, dark-mode parity, standalone PWA layout contracts, and 11-viewport verification). Service Worker / offline caching / push notifications belong to Part B.

## 1. Key Fixes Implemented

### A. Compact Application Typography, Spacing & Hit Targets
- Updated canonical management tokens in `apps/frontend-user/src/shared/styles/semantic-tokens.css` (and synced `apps/frontend-admin/src/styles/application-tokens.css` via `scripts/sync-design-tokens.cjs`):
  - `--ui-text-page-title`: `clamp(1.3125rem, 1.18rem + 0.65vw, 1.75rem)` (`21px` compact mobile baseline -> `28px` desktop)
  - `--ui-text-section-title`: `clamp(1rem, 0.96rem + 0.25vw, 1.1875rem)`
  - `--ui-text-card-title`: `clamp(0.875rem, 0.85rem + 0.16vw, 1rem)`
  - `--ui-text-body`: `clamp(0.84375rem, 0.82rem + 0.12vw, 0.9375rem)`
  - `--ui-text-label`: `0.8125rem`, `--ui-text-meta`: `0.75rem`, `--ui-text-micro`: `0.6875rem`
  - Visual control sizes `--ui-input-height: 40px`, `--ui-button-height: 38px`, `--ui-button-height-sm: 34px`, while expanding touch hit targets via `@media (pointer: coarse)` pseudo-element hit zones on buttons/close controls so visual density stays sleek without reducing tap reliability.
- Applied compact vertical pacing and typography across `workspace-ui.css`, `FormField.css`, `Modal.css`, `Toast.css`, `OwnerExperience.css`, `EventsFeature.css`, `GuestWorkspace.css`, `SeatingPage.css`, `RsvpExperience.css`, `ExpensesPage.css`, `GiftsFeature.css`, `BudgetPages.css`, `ProfileFeature.css`, `NotificationCenter.css`, `AuthPage.css`, `PackageCheckout.css`, `OrganizationExperience.css`, `QrPage.css`, `AiAssistantPage.css`, `tickets.css`, `InvitationStudio.css`, `StudioChrome.css`, and `LandingHero.css`.

### B. Unified Overlay & Z-Index Layering Architecture
- Eliminated the z-index inversion in `apps/frontend-user/src/styles/index.css` where `--z-header: 3000` sat above `--z-modal: 2000`, and normalized high hardcoded portal/popover z-indexes:
  - User hierarchy: `--ui-z-sticky: 20` < `--ui-z-dock: 40` < `--ui-z-floating: 80` (`ChatBot`, inactive support) < `--ui-z-header: 100` (`HostNav`, Studio toolbar) < `--ui-z-dropdown: 160` (`DatePicker`, `TimePicker`) < `--ui-z-drawer: 220` (`EventWorkspace` navigation drawer) < `--ui-z-modal: 300` (`Modal`) < `--ui-z-modal-nested: 340` (`ProfilePhotoEditorModal`, `GuestQrModal`, Check-In modal, `SeatingFloorPlan` dialog) < `--ui-z-toast: 400` < `--ui-z-tooltip: 500`.
- Aligned Admin (`atelier-tokens.css`) hierarchy: `.admin-context-bar` uses `var(--ka-z-header, 30)` and `.admin-mobile-dock` uses `z-index: 35`, strictly below `--ka-z-popover: 45`, `--ka-z-drawer: 60`, `--ka-z-dialog: 75`, and `--ka-z-toast: 100`.
- Added mobile bottom-sheet presentation for standard dialogs in `Modal.css` with `100dvh` safe-area constraints (`env(safe-area-inset-*)`) and virtual-keyboard hiding on mobile docks using `@supports selector(:has(*))` and `data-keyboard-open`.

### C. Separate User & Admin PWA Shells and Standalone Parity
- **User PWA:** Compacted `HostNav` mobile bar (`50px + env(safe-area-inset-top)`), tightened `EventWorkspace` sticky breadcrumb bar to `36px` mobile (`42px` tablet), refined mobile bottom dock (`44px` items with top gold indicator bar and translucent glass), and set `#root` to `100dvh` with `overscroll-behavior-y: contain` under `@media (display-mode: standalone)`.
- **Admin PWA:** Added dedicated `apps/frontend-admin/public/manifest.webmanifest` (`Koupreng Admin · SILK OS`, `start_url: /dashboard`, `theme_color: #166553`, `display: standalone`), updated `apps/frontend-admin/index.html` (`viewport-fit=cover`, `interactive-widget=resizes-content`, dark/light `theme-color`, Apple web-app tags, guarded storage init), enhanced `.admin-context-bar` with active route title, theme switch, and quick search trigger (`<= 48px + safe-area-top`), and added a 5-action Mobile Operational Dock (`Dashboard | Users | Payments | Events | More`).

### D. Complete Dark-Mode Parity
- Converted hardcoded light surfaces/borders/text in `DatePicker.css`, `TimePicker.css`, `ExpensesPage.css` (payment status pills, progress bar, warning notice), `GuestWorkspace.css` (form input borders), `SeatingPage.css`, `ChatBot.css`, and `SeatingFloorPlan.css` dialogs to semantic `--ui-theme-*` tokens so both Light and Obsidian Dark themes stay high contrast.

## 2. Verification Results

- `node scripts/sync-design-tokens.cjs --check`: Verified 2 application token exports (exit code 0).
- `npm --prefix apps/frontend-admin run lint`: Passed (exit code 0).
- `npm --prefix apps/frontend-user run lint`: Passed (exit code 0).
- `npm --prefix apps/frontend-admin test -- --maxWorkers=2`: **43 test files passed, 204 tests passed**.
- `npm --prefix apps/frontend-user test -- --maxWorkers=2`: **289 test files passed, 2270 tests passed**.
  *(Note: Both Vitest suites ran against the completed CSS/JSX state prior to a final single-property `StudioChrome.css` ellipsis adjustment for `320px` save-status pill wrapping; ESLint, production build, and all Playwright checks ran after the final edit.)*
- `npm --prefix apps/frontend-admin run build`: Built cleanly (exit code 0).
- `npm --prefix apps/frontend-user run build`: Built cleanly after final edit (exit code 0).
- `npm --prefix apps/frontend-user run test:e2e -- tests/e2e/v8-pwa-audit.spec.js tests/e2e/v7-responsive-audit.spec.js --project=desktop-chromium`: **7 / 7 passed (26.4s)** covering:
  - Separate User & Admin manifests and `viewport-fit=cover` / `interactive-widget=resizes-content` meta.
  - 11-viewport (`320` to `1920`) zero-overflow checks across User and Admin routes.
  - Mobile computed scale metrics (`headerHeight <= 56`, `ctxHeight <= 46`, `dockHeight <= 62`, `h1Size <= 28`) and `drawerZ > headerZ`.
  - Admin 5-action mobile dock navigation and tablet hiding.
  - WCAG 2.2 AA `@axe-core/playwright` scans on core User and dark Admin routes (`0` critical/serious violations).
- Visual screenshot inspection (`output/playwright/v8/*` and `output/playwright/v7/*`):
  - Caught and fixed uneven button wrapping on `390px` Admin dashboard KPI action bar (`មើលរបាយការណ៍` now single-line uniform height), `.event-route-context` 51px link inheritance height on `390px` User dashboard (reduced to ~36px), and guest filter pill edge clipping on `390px` dark Guests view.
  - Known minor note: at `320px` ultra-narrow small mobile inside Studio toolbar (`user-studio-320.png`), the `"Saved to server"` pill text still clips with ellipsis (`Saved to s...`) against the right-side EN toggle without overflowing horizontally.
