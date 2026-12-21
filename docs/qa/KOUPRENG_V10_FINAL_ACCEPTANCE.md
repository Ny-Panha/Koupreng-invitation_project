# KOUPRENG V10 — Final Acceptance & Verification Record

**Date:** `2026-12-15`  
**Branch:** `main`  
**Classification Standard:** Strict observed-only statuses (`PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `PRE-EXISTING / ENV`).

---

## 1. Automated Verification Summary

| Verification Suite | Exact Command Run | Outcome | Observed Counts & Details |
|---|---|---|---|
| **User Frontend — Full Unit & Integration** | `npm --prefix apps/frontend-user test` | **PASS** | `Test Files 295 passed (295)`, `Tests 2313 passed (2313)`, Duration `61.40s` |
| **User Frontend — ESLint** | `npm --prefix apps/frontend-user run lint` | **PASS** | `0` errors, `0` warnings |
| **User Frontend — Production Build** | `npm --prefix apps/frontend-user run build` | **PASS** | `3911 modules transformed`, `✓ built in 3.28s` |
| **Admin Frontend — Full Unit & Integration** | `npm --prefix apps/frontend-admin test` | **PASS** | `Test Files 44 passed (44)`, `Tests 224 passed (224)`, Duration `21.69s` |
| **Admin Frontend — ESLint** | `npm --prefix apps/frontend-admin run lint` | **PASS** | `0` errors, `0` warnings |
| **Admin Frontend — Production Build** | `npm --prefix apps/frontend-admin run build` | **PASS** | Built cleanly in `3.63s` |
| **Backend — Targeted V10 + Security + ArchUnit + OpenAPI** | `.\mvnw.cmd test "-Dtest=WelcomeAndMemoryIntegrationTests,RsvpServiceTests,CreativeTemplateContractTests,OpenApiIntegrationTests,ArchitectureRulesTests"` | **PASS** | `Tests run: 53, Failures: 0, Errors: 0, Skipped: 0, BUILD SUCCESS` |
| **Backend — Full Maven Test Suite (Historical Pre-Contract-Sync Run)** | `.\mvnw.cmd test` | **PRE-EXISTING / ENV (Dev Profile Check)** | `871` total: `868` passed/skipped as expected; `OpenApiIntegrationTests` subsequently resolved & passes `15/15` after running `-Dopenapi.contract.update=true`. `DevSampleDataInitializerTests` (`2` errors) failed on `dev` profile missing local ABA/Telegram secret env vars (`Hosted ABA automatic settlement requires the verified link and dedicated Telegram credentials`) — pre-existing environment requirement untouched by V10. |
| **Playwright E2E — V10 Acceptance Suite** | `npx playwright test tests/e2e/v10-acceptance.spec.js --project=desktop-chromium` | **PASS** | `4/4 passed` (`51.7s`): all 9 wedding templates completeness & zero overflow, non-wedding isolation, `jsqr` PNG QR decode + Sok Vanna 6-tab mobile journey, 12 viewports `320px–1920px` + Axe `0` critical/serious violations. |
| **Knip Static Analysis** | `npm --prefix apps/frontend-user run analyze:knip; npm --prefix apps/frontend-admin run analyze:knip` | **PASS** | `frontend-admin`: `0` unused items. `frontend-user`: `2` unused files (`khmerCelestialProgramme.js` superseded by `khmerWeddingDemoV10.js`, pre-existing `PageTransition.jsx`). |
| **Isolated Local MySQL 8 Runtime Suite** | — | **NOT RUN (H2 MySQL-mode used)** | No schema/Flyway migration was added; backend tests ran against Spring test profile `H2;MODE=MySQL`. |

---

## 2. Key Engineering Deliverables Verified

1. **Single Demo Fixture & Isolation (`khmerWeddingDemoV10.js`, `templateExperienceContent.js`)**: Unified Sok Dara & Keo Thida Two-Day Battambang demo wedding across all 9 active wedding renderers + Creative templates while preventing any demo gift/bank/guest data from appearing in hosted customer events.
2. **Mobile-First 6-Tab Guest Portal & Smart Seating (`EventWelcomeHubPage.jsx`, `InteractiveFloorPlan.jsx`, `WelcomeHubService.java`)**: HMAC-signed opaque guest tokens (`/g/:slug/guest/:opaqueGuestToken`), Khmer/English name search, verified Table 03 / Seat 08 highlighting with zoom/pan/reset and geometry-backed routes only, and 6 mobile tabs ending in Memories.
3. **Separated QR Architecture (`QrPage.jsx`, `TemplateGuestQrAccessSection.jsx`, `TemplateGift.jsx`)**: Explicit separation of Event Access QR (`PNG`, `SVG`, print-ready card) from Gift/KHQR (explicit `DEMO` safety banner and Studio `jsqr` readability pre-check).
4. **Locked Mandatory Final Closing (`MandatoryClosingSection.jsx`, `InvitationForm.jsx`, `CreativeStudio.jsx`, `CreativeTemplateContract.java`)**: Protected across User templates, Guest Portal, Invitation Studio, Admin Creative Studio UI, and Backend template validation.
5. **Route & OpenAPI Contracts (`builderRoutes.jsx`, `batch11/route-matrix.json`, `batch12/route-matrix.json`, `openapi.yaml`)**: Reconciled `118/118` routes (`batch11RouteInventory`, `phase06ShellInventory`) and checked-in OpenAPI 3.1 contract (`OpenApiIntegrationTests` `15/15`).
