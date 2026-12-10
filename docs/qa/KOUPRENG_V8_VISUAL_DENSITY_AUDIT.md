# Koupreng V8 — Complete Visual Density, Theme & Iconography Audit

**Baseline:** `127ba0a4` (V7 Responsive Baseline) -> **V8.0 Dual Iconic PWAs**  
*(Supersedes interim `KOUPRENG_V8_PART_A_VISUAL_DENSITY_AUDIT.md` with complete Part A + Part B implementation and post-final-edit test measurements.)*

---

## 1. Visual Scale & Density Transformation

### Before (V7 Baseline) vs After (V8.0)

| Dimension | V7 Baseline Issues Observed | V8 Token / Implementation Standard | Measured Outcome (`390px` Mobile & `1440px` Desktop) |
|---|---|---|---|
| **Page Title (`h1`)** | `28–38 px` (`clamp`), crowding 360–390px mobile headers | `--ui-text-page-title: clamp(1.3125rem, 1.18rem + 0.65vw, 1.75rem)` (`21px` min) | Verified `h1 <= 28px` on `390px` mobile User & Admin dashboards |
| **Section / Card Titles** | `18–24 px` section titles consuming excess vertical fold | `--ui-text-section-title: 16–19px`, `--ui-text-card-title: 14–16px` | Balanced `2x2` mobile KPI tiles without multi-line spillover |
| **Labels & Meta Text** | Oversized `14–15px` labels & pills wrapping onto 2 lines | `--ui-text-label: 0.8125rem`, `--ui-text-meta: 0.75rem`, `--ui-text-micro: 0.6875rem` | Clean single-line badges and concise Khmer labels |
| **Form Controls & Buttons** | Tall `46–52px` visual heights with bulky vertical gaps | `--ui-input-height: 40px`, `--ui-button-height: 38px`, `--ui-button-height-sm: 34px` + coarse pointer `::after` 44px hit targets | Sleek visual proportions while maintaining comfortable mobile tapping |
| **Navigation Chrome** | Tall `64–68px` top bar + `60px` context header consuming viewport height | User `HostNav` compacted (`50px + safe-top`), sticky context `< 42px`, Admin context bar `48px + safe-top` | `headerHeight <= 56px`, `ctxHeight <= 46px`, `dockHeight <= 62px` asserted in E2E |
| **Mobile Navigation Docks** | Admin lacked cohesive mobile dock; docks risked colliding with drawers/keyboards | Admin 5-action dock (`Dashboard | Users | Payments | Events | More`), bottom gold active indicator, auto-hidden under focused inputs (`data-keyboard-open` / `:has(:focus)`) | Verified `dockHeight <= 62px` and drawer layering above header |
| **Overlay & Z-Index Stack** | Inverted `--z-header: 3000 > --z-modal: 2000` in User stylesheet | Normalized stack (`sticky: 20 < dock: 40 < floating: 80 < header: 100 < dropdown: 160 < drawer: 220 < modal: 300 < modal-nested: 340 < toast: 400 < tooltip: 500`) | Asserted `drawerZ > headerZ` in Chromium E2E |
| **Viewport Gutter Continuity** | `2.6vw` fluid padding on `.event-workspace-main` caused `10.6px` jump across `1023px -> 1024px` guest ledger transitions | Deterministic responsive gutter (`14px` mobile `<768px`, `20px` tablet/small desktop `768–1279px`, `28px` `>=1280px`, `40px` `>=1536px`) | Resolved `.guest-list-panel` alignment failure at `1024px`; `12/12` `guest-workspace.spec.js` pass |

---

## 2. Route Coverage, Khmer Typography & Dark-Mode Audit

### User PWA (`apps/frontend-user`)
- **Theme Tokenization:** Replaced remaining hardcoded light controls/surfaces in `DatePicker.css`, `TimePicker.css`, `ExpensesPage.css`, `GuestWorkspace.css`, `SeatingPage.css`, `ChatBot.css`, and `SeatingFloorPlan.css` with `--ui-theme-*` tokens so Dark Mode remains consistent across forms, popovers, status pills, and modals.
- **Standalone & Studio Polishing:** Enforced `min-height: 100dvh` + standalone `overscroll-behavior-y: contain` in `index.css`; updated `Modal.css` with bottom-sheet presentation on mobile viewports (`max-height: calc(100dvh - safe-areas)`).
- **Khmer Typography:** Verified legible line-heights (`1.45–1.65`) on mixed Khmer/English strings (e.g., `ពិធីមង្គលការ តារា & សុខា`, guest lists, KHQR summaries) with zero clipped glyphs or unintended wrapping across `320px`–`1920px`.

### Admin PWA (`apps/frontend-admin` — SILK OS)
- **Operational Shell:** Added sticky `.admin-context-bar` (`Menu | Active Title | Theme | Quick Search`) and 5-action `.admin-mobile-dock` inside `AdminLayout.jsx` / `AdminLayout.css`, plus responsive card transformation for wide admin tables on small viewports.
- **Dark-Mode Consistency:** Audited dark contrast on KPI cards, KHQR currency separation blocks (`USD $29.00` / `KHR 0 ៛`), navigation drawer, and modals (`admin-dashboard-390-km-dark.png`, `admin-payments-390-km-dark.png`).

---

## 3. Manual Screenshot Inspection Summary

Reviewed generated artifacts under `output/playwright/v8/`:
- `user-dashboard-390-km-light.png`: Crisp hierarchy, compact Khmer publication switcher and action buttons, 2x2 summary grid fits cleanly above the 5-tab dock.
- `admin-dashboard-390-km-light.png` & `admin-dashboard-390-km-dark.png`: Uniform single-row KPI action controls (`អតិថិជន`, `មើលរបាយការណ៍`, `ផ្ទុកឡើងវិញ`), clear emerald/obsidian dark contrast, crisp mobile dock.
- `admin-payments-390-km-dark.png`: USD/KHR settlement separation block and order-count cards render crisply with high-contrast green borders and readable Khmer headings.
- `user-studio-1440-km-dark.png`: Dark Studio split canvas preserves compact inspector inputs, cohesive emerald/gold Save/Preview actions, and live mobile frame preview without dark-mode bleeding into the invitation stage.

---

## 4. Accessibility & Regression Verification

- **WCAG 2.2 AA (`@axe-core/playwright`):** `0` critical or serious violations reported across `user-dashboard-390`, `user-templates-1440`, `user-studio-1440`, `user-checkin-390`, `user-public-390`, and `admin-dashboard-1440-dark`.
- **V6.1 & Security Preservation:** `batch12-core-hardening.spec.js`, `v61-studio-welcome-qr.spec.js`, and `guest-workspace.spec.js` all passed (`19/19` tests across those specs, `27/27` combined E2E total).

---

## 5. Known Remaining Minor Observations & Limitations

1. **Ultra-narrow `320px` Studio Toolbar Label Truncation:** At `320px`, the `"Saved to server"` status pill inside `.studio-toolbar` gracefully truncates with `text-overflow: ellipsis` against the EN/KM toggle so zero horizontal overflow (`scrollWidth <= 320`) occurs.
2. **Physical Mobile Hardware:** Visual & touch verification reflects Chromium headless viewport emulation; native iOS Safari keyboard resize and Android WebAPK splash/status bar appearance remain untested without physical mobile devices.
3. **E2E API Fixtures:** Vite preview E2E suites mock backend endpoints using Playwright route fixtures because the local Spring Boot API server (`127.0.0.1:8080`) is not started during frontend-only CI runs.
