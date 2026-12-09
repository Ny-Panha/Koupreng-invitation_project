# Creative Studio Atelier 02 & Unified Admin-to-User Template Ecosystem — Verification Report

**Baseline HEAD:** `51641e67` (`Add unit tests for CreativeTemplateContract and LegacyTemplateMigrationService`, following `804f7e14` and `ab29bf85`)  
**Environment Scope:** Verified locally across backend unit/ArchUnit/Flyway/MySQL tests, Admin & User Vitest + Vite builds + Knip + ESLint, and a disposable MySQL live QA stack (`koupreng_atelier02_qa`, stopped and dropped after capture). **Staging and production environments have not been deployed or tested; owner approval is pending.**

---

## 1. Executive Summary

This delivery completes two integrated tracks:

1. **Outcome A — Creative Studio Iconic Redesign (Silk & Ink — Atelier 02):**  
   Redesigned `/admin/templates/new` (`CreativeCreation.jsx`) and `/admin/templates/:templateId` (`CreativeStudio.jsx`, `CreativeStudioCanvas.jsx`, `CreativeInspector.jsx`, `CreativeComponents.jsx`, `creative-studio.css`) as dedicated Silk & Ink creative tooling visually isolated from `.creative-invitation` (`data-template-renderer="creative"`) canvas styling, verified across Light/Dark themes, English/Khmer locales, Desktop/Tablet/Mobile viewports, keyboard navigation, and 3 visual refinement passes.

2. **Outcome B — Unified Admin-to-User Template Ecosystem:**  
   Connected Admin Studio creation, draft saves, contract validation, publication, and featured curation directly to the authoritative backend catalog and user discovery surfaces (`/`, `/templates`, `/templates/browse`, `/templates/:code`, `/app/events/new`) with strict draft isolation, v1/v2 version pinning, safe deactivation, `BOTH` language recommendation matching, and `Royal Botanical Heritage` asset alignment.

---

## 2. Database, API, Contract & Lifecycle Architecture

### Database Migration & Featured Curation
- Added [V61__template_featured_flag.sql](../../../apps/backend/src/main/resources/db/migration/V61__template_featured_flag.sql):
  - Adds `is_featured BOOLEAN NOT NULL DEFAULT FALSE` to `templates`.
  - Seeds `is_featured = TRUE` for `royal-garden-cinematic`, `silk-heritage`, `khmer-celestial`, `emerald-canva-luxe-wedding`, and `creative-botanical-heritage`.
  - Creates composite index `idx_templates_status_featured_sort (status, is_featured, sort_order, created_at)`.

### Authoritative Catalog, Browse, Cache & Admin APIs
- **Public Catalog (`TemplateCatalogController` / `TemplateCatalogService`):**
  - `GET /api/v1/templates` — active templates (`creative-*` unpublished drafts with `creativeActiveVersion == null` excluded).
  - `GET /api/v1/templates/browse` — server-side filtering and pagination with query params `q`, `category`, `tier`, `lang`, `featured`, `sort` (`curated` default), `page`, and `size`, returning `PublicTemplateBrowseResponse`.
  - `GET /api/v1/templates/version` — exposes monotonic catalog version and `updatedAt` timestamp backed by `CatalogCacheService` (`No-store` / revalidation cache headers via `withCatalogHeaders`).
  - `GET /api/v1/templates/{templateId}` and `GET /api/v1/templates/slug/{code}` — active public template detail lookup.
- **Recommendations (`TemplateRecommendationService`):**
  - Matches `"BOTH"` language templates against both `KH` and `EN` event language preferences while excluding unpublished creative drafts.
- **Admin Curation & Lifecycle (`AdminManagementController` / `AdminManagementService` / `CreativeTemplateService`):**
  - `PATCH /api/v1/admin/templates/{templateId}/featured` (`AdminTemplateFeaturedRequest`) toggles homepage featured visibility and bumps `CatalogCacheService`.
  - Admin catalog views (`AdminTemplatesFeature.jsx`) surface featured stars, active version tags (`v{N}`), single-row action buttons, and `"Draft ahead"` only when `hasUnpublishedDraft && activeVersionNumber != null`.
  - Contract starter alignment in [contract-v1.json](../../../apps/backend/src/main/resources/creative/contract-v1.json) and synced [contract-v1.json](../../../apps/frontend-user/src/features/templates/creative/contract-v1.json): includes `"starters"` with `Royal Botanical Heritage` thumbnail set to `/creative-assets/botanical-heritage-poster.webp` and Khmer name `រុក្ខជាតិមរតករាជវង្ស`.
- **Frontend User Live Sync (`templateCatalogApi.js` / `usePublicTemplateCatalog.js` / `TemplateGrid.jsx` / `BrowseTemplatesFeature.jsx` / `EventCreatePage.jsx`):**
  - `checkVersion`, `invalidate`, `subscribe`, and cross-tab `BroadcastChannel` synchronization keep public catalog views and homepage featured grids aligned with Admin updates.
  - `BrowseTemplatesFeature.jsx` wires server browse queries, search, category/tier/language (`BOTH`-compatible) filters, sort, pagination, eager first-row `priority={index < 3}`, and `TemplateQuickPreviewModal`.

---

## 3. Atelier 02 (Silk & Ink) & Visual Refinement Passes

Key styling and layout updates verified across 3 inspect-and-fix passes on live screenshots:

- **Chrome Isolation & Contrast Tokens (`creative-studio.css`):**
  - Scoped `.cs-workspace` variables (`--cs-brass: #72511e`, `--cs-rail-muted: #b8bcb2`, `--cs-muted: #4d5248` / `#b8b5ab`) and `.cs-workspace[data-dark="true"] .cs-state-badge` with `transition: none`.
  - Desktop full-viewport layout (`.cs-edit { height: 100dvh; grid-template-rows: auto auto minmax(0, 1fr) auto }`) ensures expanded Motion Timeline remains unclipped.
  - Widened `.cs-rail` to `80px` so labels such as `Components` do not truncate.
  - Applied `.cs-workspace { overflow-x: clip; max-width: 100%; }` and tablet `.cs-body { height: auto; min-height: 480px; }`.
  - Styled mobile Creation sticky dock and symmetrical inline `Art direction` filter bar (`padding-bottom: 12.5rem` clearance on mobile).
- **Browse Toolbar & Card Preview (`BrowseTemplates.css` / `TemplateFirstPageStage.jsx`):**
  - Refined 2-row browse toolbar and contained search pill without mobile overflow or clipped focus ring.
  - `.tb-card-first-page { width: 100%; height: 100%; }` paired with creative thumbnail fallback rendering in `TemplateFirstPageStage.jsx`.

### Visual Evidence Gallery

#### Admin Creation Gallery (English, Khmer & Mobile)
![Admin Creation English Light](./screenshots/admin-new-en-light.png)
![Admin Creation Khmer Light](./screenshots/admin-new-km-light.png)
![Admin Creation Mobile](./screenshots/admin-new-mobile.png)

#### Creative Studio Workbench (Light, Dark, Timeline, Fonts, Tablet & Mobile)
![Studio Desktop Light](./screenshots/studio-light-desktop.png)
![Studio Desktop Dark](./screenshots/studio-dark-desktop.png)
![Studio Timeline Light](./screenshots/studio-timeline-light.png)
![Studio Fonts Drawer Dark](./screenshots/studio-fonts-dark.png)
![Studio Tablet](./screenshots/studio-tablet.png)
![Studio Mobile](./screenshots/studio-mobile.png)

#### Save, Publish & Admin Catalog Management
![Studio Saved Draft](./screenshots/studio-saved.png)
![Studio Publish Dialog](./screenshots/studio-publish-dialog.png)
![Studio Published](./screenshots/studio-published.png)
![Admin Catalog Grid](./screenshots/admin-catalog-grid.png)
![Admin Catalog Table](./screenshots/admin-catalog-table.png)
![Admin Catalog Featured Toggle](./screenshots/admin-catalog-featured.png)

#### User Discovery, Quick View, Onboarding & Royal Botanical Heritage
![User Homepage Featured Desktop](./screenshots/user-homepage-featured.png)
![User Homepage Featured Mobile](./screenshots/user-homepage-mobile.png)
![User Templates Hub](./screenshots/user-templates-hub.png)
![User Browse Desktop](./screenshots/user-browse-desktop.png)
![User Browse Khmer](./screenshots/user-browse-khmer.png)
![User Browse Quick View](./screenshots/user-browse-quickview.png)
![User Browse Mobile](./screenshots/user-browse-mobile.png)
![User Template Detail](./screenshots/user-template-detail.png)
![User Event Create Step 1](./screenshots/user-event-create-step1.png)
![Royal Botanical Heritage Demo](./screenshots/user-royal-botanical-demo.png)

---

## 4. Accessibility, Live Stack QA & Verification Results

### Live QA Audit Summary (`koupreng_atelier02_qa`, Pass 3 Final Capture)
- **Viewport Horizontal Overflow Checks:** `15` viewports checked, `overflows: []` (`0` overflows).
- **Axe WCAG 2.2 AA Audit:** `axeViolations: []` (`0` violations).
- **Runtime Errors / Warnings:** `pageErrors: []`, `consoleErrors: []`, `echartsWarnings: []`.
- **End-to-End Template Created in Live QA:** `"Atelier Silk Ink b1adc4"` (`creative-atelier02-b1adc4`).
- **Playwright Live Stack Spec (`playwright.creative.config.js` against disposable `koupreng_atelier02_qa` stack):** `4` passed (`blank Free template`, `Premium starter`, `Royal Botanical Heritage`, `large private draft`), `0` failed. *(Note: running `playwright test --config playwright.creative.config.js` standalone without disposable stack env vars skips all `4` tests by design per line 18 guard in `creative-studio-live.spec.js`.)*

### Verification Commands Run After Final Source Edits

| Check | Command | Observed Result |
|---|---|---|
| Contract sync | `node scripts/ci/sync-creative-contract.mjs --check` | Exit `0` (in sync) |
| Frontend User Lint | `npm.cmd --prefix apps/frontend-user run lint -- --ignore-pattern dist-telegram/**` | Exit `0` (`0` errors) |
| Frontend User Unit/Component Tests | `npm.cmd --prefix apps/frontend-user test -- --maxWorkers=2` | **277 test files passed (277), 2117 tests passed (2117)** in `122.34s` |
| Frontend User Build | `npm.cmd --prefix apps/frontend-user run build` | Exit `0`, built in `2.90s` (`3760` modules transformed) |
| Frontend User Knip | `npm.cmd --prefix apps/frontend-user run analyze:knip` | Exit `0` (`0` unused files/deps) |
| Frontend Admin Lint | `npm.cmd --prefix apps/frontend-admin run lint` | Exit `0` (`0` errors) |
| Frontend Admin Unit/Component Tests | `npm.cmd --prefix apps/frontend-admin test -- --maxWorkers=2` | **44 test files passed (44), 206 tests passed (206)** in `15.83s` |
| Frontend Admin Build | `npm.cmd --prefix apps/frontend-admin run build` | Exit `0`, built in `550ms` (`2138` modules transformed) |
| Frontend Admin Knip | `npm.cmd --prefix apps/frontend-admin run analyze:knip` | Exit `0` (`0` unused files/deps) |
| Backend Maven, ArchUnit, Flyway & MySQL Tests | `.\apps\backend\mvnw.cmd -f apps/backend/pom.xml test "-Dtest=ArchitectureRulesTests,CreativeTemplateContractTests,TemplateCatalogServiceTests,TemplateRecommendationServiceTests,LegacyTemplateMigrationServiceTests,AdminManagementServiceTests,FlywayMigrationVersionTests,CreativeEcosystemMySqlTests,RoyalGardenCatalogMySqlTests"` (with `RUN_FLYWAY_INTEGRATION=true` & isolated MySQL test DB) | **Tests run: 36, Failures: 0, Errors: 0, Skipped: 0** (`BUILD SUCCESS` in `38.376s`) |
| Git Hygiene | `git diff --check` | Exit `0` (clean whitespace) |

---

## 5. Known Limitations, Environment Boundary & Next Owner Sign-Off

1. **Pre-Existing Java IDE Diagnostics:** Pre-existing Spring Framework 7 / Jackson 3 deprecation warnings (`JsonNode.fields()`, `HttpStatus.UNPROCESSABLE_ENTITY`) and unrelated test unused-import warnings exist in pre-existing files outside this scope and were left untouched per repository policy (`Preserve unrelated work`).
2. **Environments Not Yet Executed:** Staging and production deployments have **not** been executed; only local unit, MySQL integration, Vite production build, and disposable local QA stack checks (`koupreng_atelier02_qa`, dropped cleanly) have been run.
3. **Owner Sign-Off:** Final release review and production promotion remain pending owner approval.
