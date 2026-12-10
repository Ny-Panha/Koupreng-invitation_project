# KOUPRENG V7 — RESPONSIVE UX/UI & ENGINEERING AUDIT REPORT

**Date:** 2026-12-10  
**Branch:** `feat/koupreng-v7-iconic-responsive-ux`  
**Protected Baseline Commit:** `19fb6fb8244a1fc02e8cd081f4125ead5656374f` (`origin/main`)  
**Target:** Koupreng V7.0 — Iconic Responsive UX/UI & Product Experience  

---

## 1. Executive Summary

Koupreng V7 audited and upgraded the responsive design system, user application, admin application, Invitation Studio, preview-follow synchronization, accessibility (WCAG 2.2 AA), and security/dependency hygiene while strictly preserving the V6.1 security baseline, Khmer/English bilingual support, and distinct visual identities across all 14 bundled presentation templates and Creative Studio compositions.

All source changes remain cleanly staged on `feat/koupreng-v7-iconic-responsive-ux` without rewriting git history or touching `main`.

---

## 2. Git, CI, CodeQL & Dependabot Verification

### 2.1 Git Baseline & Branch Isolation
- Verified `origin/main` at baseline commit `19fb6fb8244a1fc02e8cd081f4125ead5656374f` (`fix(v6.1): harden studio and welcome guest workflows`).
- Branched cleanly to `feat/koupreng-v7-iconic-responsive-ux` before applying edits.
- Backend Java source and applied Flyway migrations (`V1`–`V70`) were preserved untouched.

### 2.2 CI & CodeQL Status on Baseline (`19fb6fb8`)
Inspected GitHub Actions via `gh`:
- **`CI Pipeline` run `48523179910`** failed at the GitHub Actions workflow artifact upload step due to account-level artifact storage quota exhaustion (`Failed to CreateArtifact: Artifact storage quota has been hit`), not application build/test regressions.
- **Latest PR recovery run `48527483875`** (`fix/ci-cd-recovery-68`) passed `Admin Frontend`, `User Frontend`, `Backend`, `Secret Scan`, `Real HTTP MySQL`, `Fresh MySQL`, and `Dependency Vulnerability Audit`; `Browser E2E & Route Smoke` failed on `guest-workspace.spec.js:302`, `next-studio-ux.spec.js:69`, and `phase12-matrix.spec.js:30`. Local V7 fixes directly resolved the `next-studio-ux.spec.js:69` recovery button regression (now passing `4/4`) and `guest-workspace.spec.js` passes `12/12`.
- **`CodeQL Advanced` run `48523179961`** completed database analysis across Python, Actions, JavaScript/TypeScript, and Java/Kotlin, failing only in the SARIF upload step because repository-level GitHub Code Scanning is disabled (`Code scanning is not enabled for this repository`).

### 2.3 Dependency Alert Investigation & Remediation
- **Alert #3 (LOW — `minimatch` `11.0.6 - 11.0.9`, dev dependency in `apps/frontend-admin/package-lock.json`):** Updated safely via `npm --prefix apps/frontend-admin update minimatch`. `npm audit` and `npm audit --omit=dev` both now report **`found 0 vulnerabilities`**.
- **Alert #4 (LOW — `minimatch` `11.0.6 - 11.0.9`, dev dependency in `apps/frontend-user/package-lock.json`):** Updated safely via `npm --prefix apps/frontend-user update minimatch`. `npm audit` and `npm audit --omit=dev` both now report **`found 0 vulnerabilities`**.
- **Alert #5 (HIGH — `happy-dom` in `output/localization-baseline/apps/frontend-user/package.json`):** Confirmed to originate inside a static historical baseline snapshot directory (`output/localization-baseline/`) with no runtime imports or execution in production code (`apps/frontend-user` itself already uses `happy-dom` `^21.0.4` in devDependencies). Historical archive snapshot was left untouched to preserve baseline provenance; recommend archiving or ignoring `output/localization-baseline/` in Dependabot configuration if desired by maintainers.

---

## 3. Original Problems & V7 Improvements Implemented

### 3.1 Phase 2 — Design Tokens (`apps/frontend-user`, `apps/frontend-admin`)
- **`apps/frontend-user/src/shared/styles/semantic-tokens.css` & `apps/frontend-admin/src/styles/application-tokens.css`:** Added shared responsive shell geometry and ergonomics tokens (`--ui-shell-gutter`, `--ui-touch-target`, `--ui-safe-top`, `--ui-safe-bottom`, `--ui-bottom-bar-offset`, `--ui-surface-glass`, `--ui-tablet-rail`). Verified synchronization using `node scripts/sync-design-tokens.cjs --check` and `semanticTokens.test.js` (`2/2` passing).
- **`apps/frontend-admin/src/styles/atelier-tokens.css`:** Added `@media (max-width: 767px), (pointer: coarse)` responsive token scaling (`--ui-control-min-height: 44px`, `--ui-row-pad-y: 12px`, `--ui-page-gutter: clamp(12px, 3.6vw, 20px)`).

### 3.2 Phase 3 — User Application Responsive Upgrades
- **Check-In Roster (`InvitationCheckInPage.jsx`, `InvitationPages.css`):** Added `data-label` metadata and `@media (max-width: 767px)` stacked mobile cards for `.checkin-roster-table`, un-stickying `:last-child` with full-width 44px touch check-in buttons.
- **Budget & Enterprise Tables (`BudgetPages.css`, `EnterprisePages.css`):** Converted `.budget-table` and `.enterprise-table` (`PaymentHistoryPage`, organization members) to crisp card rows under `@media (max-width: 767px)`.
- **Tablet Event Navigation (`EventWorkspace.css`):** Added `@media (min-width: 768px) and (max-width: 1023px)` balanced pill sizing and spacing for `.event-mobile-dock`.
- **Template Engine React Purity (`SilkHeritageLayout.jsx`):** Replaced `<Fragment key="rsvp">` with `<div key="rsvp" className="sh-rsvp-group">` and removed unused `Fragment` import, eliminating the React `Invalid prop data-section-key supplied to React.Fragment` runtime warning.

### 3.3 Phase 4 — Admin Application Responsive Upgrades
- **Shared Table Engine (`AdminUI.jsx`, `index.css`):** Updated shared `DataTable` to emit `data-label` from string column headers and introduced `@media (max-width: 767px)` `table.data:has(td[data-label])` responsive card rendering with `44px` touch buttons (`.btn-sm` under `@media (max-width: 767px), (pointer: coarse)`).
- **Admin Data Tables Coverage:** Added explicit `data-label` / card primary & action hints to `AdminNotificationsFeature.jsx`, `AdminSystemLogsFeature.jsx`, `AdminUsersFeature.jsx`, `AdminUserDetailFeature.jsx`, `AdminPackagesFeature.jsx`, `CustomerSubscriptionsTab.jsx`, `AdminPaymentsFeature.jsx`, and `AdminTemplatesFeature.jsx`.
- **Customer Directory Mobile Card Overlap Fix (`customer-access.css`):** Visual screenshot inspection at `390px` caught a 2-column sub-grid collision on `.customer-results .data tbody tr` where `"Role: Regular User"` overlapped `"Plan access"`. Refactored `@media (max-width: 630px)` to single-column row layout (`minmax(0, 1fr)`), verified clean visually in `admin-users-390.png`.
- **Payments & Creative Studio Mobile/Coarse Touch (`payments-workspace.css`, `creative-studio.css`):** Stacked `.payment-settlement dl` at `<= 460px` and enlarged primary canvas/toolbar controls inside Creative Studio to `44px` touch targets under `@media (max-width: 767px), (pointer: coarse)`.

### 3.4 Phase 5 — Invitation Studio, Recovery & Preview-Follow Sync
- **Studio Draft Recovery (`InvitationForm.jsx`):** Restored `recoveryDownloadValue` import and JSON download triggers (`Download unsaved draft` on `conflict` / `expired` / `denied` save phases and `Download recovery draft` on revoked access banner `!canEdit`), fixing `next-studio-ux.spec.js:69`.
- **Tablet & Mobile Studio Choreography (`InvitationStudio.css`, `StudioChrome.css`):**
  - Replaced the small-screen native `<select>` dropdown on **Tablets (`768px–1119px`)** with an adaptive horizontal scrollable section pill bar (`.studio-section-list`) while preserving the mobile `<select>` and fixed thumb action dock on **Mobile (`<= 767px`)**.
  - Compacted `.studio-save-status` border-radius/padding under `<= 600px` after visual inspection at `320px` showed multi-line circular pill wrapping (`user-studio-320.png` verified crisp pill styling with zero overflow).
- **Field-Level Preview Synchronization (`previewFollowRegistry.js`, `LivePhoneSimulator.jsx`, `usePreviewFocusListener.js`, `StudioEventFields.jsx`, `PreWeddingVideoEditor.jsx`, `TemplateExperience.jsx`):**
  - Extended `handleEditorActivity` and `PREVIEW_FIELD_MAP` to synchronize specific fields (`groomName`/`groomFather`/`groomMother`, `brideName`/`brideFather`/`brideMother`, `title`/`subtitle`, `eventDate`/`eventTime`/`eventTimezone`, `venueName`/`venueAddress`, `video`, `poster`) before falling back to section anchors.
  - Added a self-contained high-contrast `[data-preview-section="ticketsQr"]` preview anchor (`StudioPreviewQrAnchor`, `.kp-preview-qr-target`) inside embedded Studio preview mode across `TemplateExperience` and dedicated template renderers so `ticketsQr` navigates directly to a Ticket/QR preview card rather than falling back only to RSVP.

### 3.5 Phase 6 — Practical V6.1 Gap Closures & WCAG 2.2 AA Remediation
- **Physical USB/Bluetooth HID Barcode & QR Scanner (`InvitationCheckInPage.jsx`):** Added `Enter` key handling on `textarea.checkin-textarea` (`!e.shiftKey`) to call `form.requestSubmit()` immediately upon scanner termination (`Enter`), verified via live Playwright request interception in `v7-responsive-audit.spec.js`.
- **WCAG 2.2 AA Contrast & Form Labels (`InvitationPlanEssentialEditor.css`, `InvitationForm.jsx`):**
  - `@axe-core/playwright` (`v7-responsive-audit.spec.js`) caught contrast ratio `2.56:1` (`#94a3b8` on `#ffffff`) on `.pe-clean-dropzone-hint` and missing `aria-label` on Studio section/brand checkboxes (`showBrandMark`, `hideCoupleNameOnCover`, `showStory`, `showParty`, `showFaq`).
  - Remediated `.pe-clean-dropzone-hint` to `var(--ui-theme-muted, #55645c)` and added explicit bilingual `aria-label` attributes to every `<input type="checkbox">` toggle; re-running Axe reported **zero serious or critical WCAG 2.2 AA violations**.

---

## 4. Verification Summary

| Suite / Command | Scope | Result |
|---|---|---|
| `node scripts/sync-design-tokens.cjs --check` | Design token parity (user -> admin) | Passed (`Verified 2 application token exports`) |
| `npm --prefix apps/frontend-admin run lint` | Admin ESLint | Passed (`0 errors`) |
| `npm --prefix apps/frontend-admin test -- --maxWorkers=2` | Admin Vitest full suite | Passed (`43/43` files, `204/204` tests, `32.90s`) |
| `npm --prefix apps/frontend-admin run build` | Admin Vite production bundle | Passed (`6.29s`) |
| `npm --prefix apps/frontend-user run lint` | User ESLint | Passed (`0 errors`) |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | User Vitest full suite (incl. 113 template matrix tests & 2,270 total assertions) | Passed (`289/289` files, `2,270/2,270` tests, `165.39s`) |
| `npm --prefix apps/frontend-user run build` | User Vite production bundle | Passed (`2.93s` cached / `11.50s` cold) |
| `npx playwright test ...v7-responsive-audit.spec.js` | 11-viewport matrix (User + Admin), HID Enter scanner, dark mode, Khmer, Axe WCAG 2.2 AA | Passed (`4/4` tests, `40.8s`) |
| `npx playwright test ...next-studio-ux.spec.js guest-workspace.spec.js v61-studio-welcome-qr.spec.js studio-tickets.spec.js` | End-to-end V6.1 + Studio recovery + ticket canvas + Welcome Hub regression | Passed (`24/24` tests inside 28-test batch prior to final admin CSS refinement; `v7-responsive-audit.spec.js` re-verified `4/4` after final edit) |
| `npm audit` & `npm audit --omit=dev` (user + admin) | Runtime & dev dependency vulnerabilities | Passed (`found 0 vulnerabilities` in both active apps) |

---

## 5. Honest Remaining Limitations

1. **GitHub Actions & CodeQL Account Constraints:** Re-enabling GitHub Code Scanning in repository settings and freeing/expanding GitHub Actions artifact storage quota cannot be performed from local git commits.
2. **External Services & Physical Hardware:** Live Cloudinary upload/signed video transcoding, live ABA PayWay webhook settlement, Telegram bot webhooks, and a physical USB HID barcode gun on physical iOS Safari / Android Chrome hardware were not invoked in this offline local verification environment (E2E suites verified intercepted contracts and keyboard `Enter` scan submission in Chromium).
3. **Desktop Chromium Emulation vs Physical Devices:** All 11 viewports (`320px` through `1920px`) were verified via real Vite production builds in Playwright Desktop Chromium with explicit viewport sizes and `@axe-core/playwright`; physical mobile WebKit rendering was not executed on hardware here.
4. **Archival Snapshot (`output/localization-baseline/`):** Dependabot Alert #5 (`happy-dom` `< 21.x`) sits inside the historical snapshot folder `output/localization-baseline/apps/frontend-user/package.json` rather than either active application package.
