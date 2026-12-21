# Named plan filter in admin reports

User request: filter reports by plan type, including Free, Basic and Pro. Scope `AR-PLAN-01` covers the three report definitions that already support server-side `packageId`: Subscriptions, Finance Ledger, and Reconciliation. System & Audit and other definitions do not accept this filter; the UI follows the server definition rather than offering a control that cannot be applied. This is a scoped feature within master-scope phases 22/24, not completion of those phases.

## Implementation and states

- A visible **Plan type** select replaces the advanced numeric Package ID input. Choices come from `/api/v1/admin/packages`, including Free, Basic, Pro, Premium, custom and inactive historical plans when present in the actual catalog. No entitlement/tier inferred from price or invented in the client.
- Selection writes the existing `packageId` URL parameter, resets pagination, preserves date and other report scope, and sends the same filter to the server for report data and per-report exports. The existing all-report workbook remains explicitly period-only.
- Active chips display the plan name and can clear it; All plans removes the filter. Existing saved-view URL storage retains plan scope. Selecting a period or switching Khmer/English preserves the selection.
- Catalog loading disables the select and announces progress. Failure shows a local error and retry without resetting report scope. Empty catalogs do not fabricate choices. A previously selected missing plan remains identifiable as `Plan #ID` and can be cleared.
- Existing shared resource loading guards stale responses and clears protected catalog data on authorization loss. No backend application, schema, migration, price, currency, payment verification, role, entitlement or draft changes. One isolated SQL regression test was added to prove the existing server filter's behavior.

Changed runtime files: `ReportFilters.jsx`, `reportWorkspace.js`, `reports.css`. Existing unrelated login, homepage, report navigation, and accent-line work retained.

## Evidence

Baseline: the previous report screenshot shows the same toolbar without a plan dropdown ([prior report capture](evidence/admin-card-top-edges/after-report-payments-1440.png)); source inspection confirmed `packageId` was an advanced numeric input before this feature. Source revision `e04e1499` plus retained working-tree edits.

[After desktop subscriptions](evidence/admin-report-plan-filter/en-subscriptions-1440.png), [after Khmer phone](evidence/admin-report-plan-filter/km-payments-320.png), [after tablet](evidence/admin-report-plan-filter/en-payments-768.png), [browser results](evidence/admin-report-plan-filter/results.json). Screenshots inspected directly. Browser figures and catalog choices are isolated fixtures, not real customer/financial data. Actual SQL behavior is independently verified through production report code against H2 in MySQL mode.

The browser fixture uses the real supported filter keys for each of the three reports, with minimal report columns. It exercises five named catalog records, including an inactive legacy plan; real records vary with the catalog.

## Commands actually run

| Command | Result |
| --- | --- |
| `npm --prefix apps/frontend-admin test -- src/features/reports/AdminReportOverview.test.jsx` | PASS twice; final 22 tests in one file, 5.33s. Tests cover all three report families, Free/Pro selection, pagination reset, URL restore, dates/language, exports, retry, missing/empty catalog and unsupported System scope. Existing Happy DOM `about:blank` iframe-loading-disabled warning remains in the print-preview test. |
| `mvn -f apps/backend/pom.xml '-Dtest=AdminReportingTests' test` | PASS: 20 tests, 0 failures/errors/skipped, 9.567s test time, 22.431s Maven total. H2 fixtures only. New regression proves package-scoped payment/reconciliation rows and USD/KHR totals, subscription rows, generated CSV content/count, and no-match behavior. Existing Mockito dynamic-agent/JDK warnings remain. |
| `node scripts/qa/capture-admin-report-plan-filter.mjs` | PASS: 24 combinations (EN/KM × 320/390/768/1440 × payments/reconciliation/subscriptions). Free, Basic and Pro each select the expected server fixture row; URL/reload/date scope preserved; no horizontal page overflow. Scoped Axe checks pass at desktop; actual CSV download request retains packageId. Catalog failure/retry retains the selected plan. |
| `npx eslint src/features/reports/components/ReportFilters.jsx src/features/reports/reportWorkspace.js src/features/reports/AdminReportOverview.test.jsx` (cwd `apps/frontend-admin`) | PASS, exit 0, including final rerun. |
| `npm --prefix apps/frontend-admin run build` | PASS twice; final build 1.43s. Final Reports JS 70.85kB / 21.06kB gzip; CSS 26.61kB / 5.30kB gzip. |
| `node --check scripts/qa/capture-admin-report-plan-filter.mjs` | PASS. |
| `git diff --check` | PASS. |
| `python .agents/skills/ui-ux-pro-max/scripts/search.py 'filter select loading error' --domain ux` | Relevant error announcement/placement and loading feedback guidance returned and applied. |

Final logs: `output/admin-report-plan-filter-{vitest,backend,browser,build}.log`. An earlier browser harness run failed at `capture-admin-report-plan-filter.mjs:71` because exact `getByText` included the error's nested retry button and did not match the text-only expected string. The rendered alert and disabled selected control were present in the failure snapshot. The harness now asserts the alert's contents; subsequent runs pass. Original failure retained in `output/admin-report-plan-filter-browser-first-failure.log`. No application change was needed for that assertion error.

## Review and limitations

Frontend phase: Frontend Design primary, UI/UX Pro Max support. Verification: Koupreng QA Release, with backend standards for the added Java regression. Actual Java 25/Spring Boot 4.1.1 source manifest takes precedence over stale skill version examples. All collections in DESIGN.md reconsidered: the previous [collection review](admin-report-navigation-2026-12-19.md) still applies. Frontend Design/UI/UX Pro Max are available and applied; GStack, Impeccable and Taste originals are unavailable, so direct source/browser/Axe review is recorded. Motion, demo production, dimensional drawings, alternate art direction, brand exploration, and Awwwards inspiration workflows do not apply to this existing native filter control. No original Awwwards MCP research tools are exposed; no external design research or assets were required.

No new runtime dependencies or media; existing hook and semantic tokens reused. Compared with the prior navigation task's Reports JS (69.01kB / 20.50kB gzip), the new bundle is approximately 1.84kB / 0.56kB gzip larger; this is a lab build comparison, not field performance certification. No new scene or motion. Physical-device, screen-reader, Firefox/WebKit, dark-mode and full-site zoom/performance certification were not performed for this scoped filter. Existing monetary logic and permission boundaries remain server-owned. MySQL/live-provider behavior is not certified by H2 or intercepted browser fixtures. No commits, pushes, deployment, or live financial actions.

## Follow-up: stable layout when selecting a filter

Scope `AR-PLAN-02`: the user's screenshots showed the filter controls wrapping to a second row and pushing the report downward after selecting Basic. Cause: conditional insertion of Clear filters into the flex toolbar, followed by a newly mounted chip row; the plan select also relied on intrinsic width. Baseline browser measurements showed 36.61–87.50px extra toolbar height, depending on viewport/language.

Changed only `ReportFilters.jsx` and `reports.css`: moved Clear filters into a dedicated summary row, reserved one row for chips on filterable reports, fixed the plan select's responsive width, and reserved the More filters badge slot. Chips still wrap naturally when several long filters need extra space. No changes to URL/filter/data/export semantics or backend code.

Commands: `node scripts/qa/capture-admin-report-filter-layout.mjs before` PASS (baseline); `node scripts/qa/capture-admin-report-filter-layout.mjs after` PASS twice, final screenshots wait for the new settled snapshot rather than only the loading flag. EN/KM at 390, 768, 1280, 1440, 1536, 1600 and 1920: **0px toolbar-height change** selecting Basic; controls/plan-selector geometry unchanged within 1px; clearing restores the same geometry; no page overflow. [Before measurements](evidence/admin-report-filter-layout/before-results.json), [after measurements](evidence/admin-report-filter-layout/after-results.json), [All plans](evidence/admin-report-filter-layout/after-en-1536-all.png), [Basic selected](evidence/admin-report-filter-layout/after-en-1536-basic.png), [phone](evidence/admin-report-filter-layout/after-km-390-basic.png).

`npm --prefix apps/frontend-admin test -- src/features/reports/AdminReportOverview.test.jsx`: PASS, 22 tests, 5.13s; existing iframe-loading-disabled warning remains. `npx eslint src/features/reports/components/ReportFilters.jsx` from `apps/frontend-admin`: PASS. `npm --prefix apps/frontend-admin run build`: PASS, 808ms. `node --check scripts/qa/capture-admin-report-filter-layout.mjs` and `git diff --check`: PASS. Logs: `output/admin-report-filter-layout-{before,after,vitest,build}.log`. No failing validation runs. Initial after screenshots caught a transient loading state; the harness now waits for the response-specific snapshot before measuring/capturing.

Frontend Design/UI/UX Pro Max and QA Release remain the selected focused workflows. The collection review above remains applicable. Targeted UX search `python .agents/skills/ui-ux-pro-max/scripts/search.py 'filter toolbar layout shift' --domain ux` returned relevant chip reflow and content-jumping guidance, applied through reserved space rather than clipping. This is measured fixture-based toolbar geometry, not field CLS or full-device certification. No new assets/dependencies/animation, unrelated changes, commits, pushes or deployment.
