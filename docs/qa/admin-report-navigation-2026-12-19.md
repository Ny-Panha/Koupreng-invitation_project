# Admin report navigation consolidation

User request: remove the secondary Overview/report navigation panel and make Reports & Analytics a dropdown in the main sidebar. Scoped feature fix within master-scope phase 24's admin navigation family; this does not complete that phase. Baseline revision: `e04e1499` with existing uncommitted login/homepage work retained.

## Result and coverage

| Scope ID | Route/state | Outcome |
| --- | --- | --- |
| AR-NAV-01 | `/reports?report=…` | Removed the in-page report navigation panel and its reserved 224px desktop column. Report content fills the available workspace width. |
| AR-NAV-02 | Expanded sidebar | Reports & Analytics is a native disclosure button with a chevron, expanded state, controlled list, existing visible focus, and keyboard operation. Initially open on report routes; can open from other pages. |
| AR-NAV-03 | Report selection | All ten existing reports accessible: executive, payments, reconciliation, invitations, users, subscriptions, engagement, templates, system, dictionary. Exactly one selected link exposes `aria-current="page"`. |
| AR-NAV-04 | Query/filters | Switching reports retains from/to/preset and drops report-specific filters; selecting the current report retains its full query. Existing report fetch, cancellation, reset, date controls, export and print logic remain. |
| AR-NAV-05 | Compact sidebar | Selecting the report icon expands the sidebar and reveals its list. No unreachable report-only icons after removing the inner picker. |
| AR-NAV-06 | Mobile drawer | The same disclosure and all ten links work inside the existing navigation dialog; selection closes the drawer. |
| AR-NAV-07 | Error/loading/denied/empty | Existing report handling retained. Functional report tests still cover server results, filter/sort/page, late-response discard, unavailable/empty, export/preview and recovery behavior. |

The main sidebar's existing Dashboard/Overview group remains; the duplicate report panel shown in the request is removed. No report itself was removed. The old standalone ReportNavigation component is retained as unused source; it is no longer imported by the report page. Navigation is centralized in the shell rather than duplicated on mobile.

## Evidence and validation

[Before desktop](evidence/admin-report-navigation/before-1440.png), [after dropdown expanded](evidence/admin-report-navigation/after-en-1440-expanded.png), [after dropdown closed](evidence/admin-report-navigation/after-en-1440-collapsed.png), [Khmer phone](evidence/admin-report-navigation/after-km-390-expanded.png), [results](evidence/admin-report-navigation/results.json).

Browser evidence uses an isolated client fixture session and intercepted read-only report responses on the local dev app. It is not evidence of production financial totals or live backend authorization. No real admin credentials were read or used. Non-GET report requests in the harness abort.

Commands actually run:

| Command | Result |
| --- | --- |
| `npm --prefix apps/frontend-admin test -- src/layouts/AdminLayout.test.jsx src/features/reports/AdminReportOverview.test.jsx` | PASS: 25 tests in 2 files, 12.94 seconds. Existing Happy DOM warning: iframe page loading is disabled for `about:blank` in the print-preview test. |
| `npx eslint src/layouts/components/AdminSidebar.jsx src/layouts/components/adminNavigation.js src/layouts/AdminLayout.test.jsx src/features/reports/AdminReportOverview.jsx src/features/reports/AdminReportOverview.test.jsx` (cwd `apps/frontend-admin`) | PASS, exit 0. |
| `npm --prefix apps/frontend-admin run build` | PASS, 6.09 seconds. Reports JS: 69.01 kB / 20.50 kB gzip. No comparable baseline bundle measurement taken; no performance improvement claim. |
| `node scripts/qa/capture-admin-report-navigation.mjs` | PASS: EN/KM at 320, 390, 768, 1024, 1440. All ten report links exercised in each combination; dates preserved, no duplicate panel, no horizontal overflow, keyboard disclosure works. Mobile selection closes the drawer. Desktop compact-sidebar expansion works. Scoped Axe checks cover the new disclosure/list. |
| `node --check scripts/qa/capture-admin-report-navigation.mjs` and `node --check scripts/qa/admin-reporting-harness.mjs` | PASS. Existing report E2E chooser updated to use shell navigation. Its full financial-export suite was not rerun; its generated backend fixtures are absent in `output/admin-reporting`. |
| `git diff --check` | PASS. |
| `python .agents/skills/ui-ux-pro-max/scripts/search.py 'disclosure navigation expanded keyboard' --domain ux` | Relevant keyboard-navigation and focus guidance returned; native button/list semantics used. |

The baseline used a short inline Playwright script before edits. Final reproducible browser script is `scripts/qa/capture-admin-report-navigation.mjs`. Logs: `output/admin-report-navigation-{vitest,build,browser}.log`.

An initial browser harness attempt failed at `capture-admin-report-navigation.mjs:38` with `locator.click: Timeout 30000ms exceeded`, waiting for nonexistent `.admin-mobile-menu-button`. The harness now uses the actual accessible Open navigation button. The subsequent browser run passed; no application fix was required for that harness selector failure.

## Preservation and review

No backend, authentication, authorization, report totals, USD/KHR values, prices, entitlement, templates, migration or unknown JSON changes. No new runtime dependency, media, or animation added. Existing unrelated login and homepage changes preserved. No commits, pushes, or deployment. Roll back only this navigation change to reverse it; retain earlier unrelated edits.

Skills: frontend-design primary, ui-ux-pro-max support; koupreng-qa-release for verification. Collections reconsidered at final review: Frontend Design/UI/UX Pro Max available and applied. GStack, Impeccable, and Taste originals unavailable; direct source/visual/browser/Axe review used. Emil Kowalski, Stageshow, Dimensional Drawing, Oil UI, Brand Identity, and Awwwards companion workflows are inapplicable to this narrow existing-shell disclosure change (no new motion, demo, drawing, alternate theme, identity, or reference study). Their original user-level collections are not exposed except the available local Awwwards companion. Awwwards MCP research tools are not exposed and external inspiration is unnecessary to consolidate duplicate navigation.

Screenshots inspected directly. Desktop light/reduced-motion and dark/normal-motion disclosure/list Axe checks passed with zero scoped violations in both languages. Screen-reader/physical-device/Firefox/WebKit/zoom certification and full-site accessibility/performance audits remain outside this scoped verification. Report datasets in screenshots are fixtures; existing financial security contracts remain server-owned.

## Follow-up: remove card accent edges

Scope `AR-CARD-01`: removed the 3px colored start-edge decoration from report receipt/activity cards and matching dashboard, payments, operations, customer directory/profile/secret, catalog-action, and Creative Studio inspector cards. Their existing neutral outlines remain uniform. Removed the operations warning-only edge-color override as part of the same decoration. Existing status text, actions, navigation selection, editor status banners/font specimens, and invitation artwork are preserved.

Seven CSS files changed; no new dependency, behavior, report data, permission, or price changes. Frontend Design remains the primary skill for this narrow existing-style edit; QA Release used for checks. The collection applicability/availability review above remains applicable; no further design/motion/research workflows are warranted by removing decoration.

Before browser measurement: both report cards had 3px start borders. After: 1px neutral borders match the other edges. [Before](evidence/admin-card-borders/before.png), [after desktop](evidence/admin-card-borders/after-desktop.png), [after phone](evidence/admin-card-borders/after-mobile.png), [computed border results](evidence/admin-card-borders/results.json). A short inline Playwright/installed-Chrome check exercised seven fixture-backed admin routes (`admin-reports`, `admin-dashboard`, `admin-payments`, `admin-users`, `admin-user-detail`, `admin-operations`, `admin-templates`): start/top border widths and colors match on every inspected card. Report cards also checked at 390px and in dark mode. The inspector rule was source-reviewed/build-checked, not exercised through a full authoring session. No physical-device or full accessibility/performance certification implied.

Commands: `npm --prefix apps/frontend-admin run build` PASS (777ms); `npm --prefix apps/frontend-admin test -- src/features/dashboard/components/DashboardFacts.test.jsx src/features/reports/AdminReportOverview.test.jsx` PASS (19 tests, 2 files, 2.90s); `git diff --check` PASS. Existing Happy DOM iframe-loading-disabled warning remains in the print-preview test. No failing checks in this follow-up. Logs: `output/admin-card-borders-{browser,build,vitest}.log`. Existing unrelated work retained; no commits, pushes or deployment.

## Follow-up: report and subscription top accents

Scope `AR-CARD-02`: removed emerald/amber/rose top-border overrides from the shared report KPI card and removed the decorative 3px stripe element from every subscription plan card (Basic, Pro, Premium). Report KPI cards now use their existing uniform 1px neutral border; plan cards retain their ordinary neutral outlines. Changes are limited to `features/reports/reports.css` and `features/packages/AdminPackagesFeature.jsx`. Prices, tier icons, labels, status indicators, permissions, actions, USD/KHR and subscription behavior retained.

Frontend Design primary/QA Release verification and the collection review above remain applicable. No new design direction, assets, runtime dependencies, or motion. Before/after evidence uses intercepted fixture APIs, not real account or financial records: [before plans](evidence/admin-card-top-edges/before-packages-1440.png), [after plans](evidence/admin-card-top-edges/after-packages-1440.png), [after report](evidence/admin-card-top-edges/after-report-payments-1440.png), [after phone](evidence/admin-card-top-edges/after-packages-390.png), [computed results](evidence/admin-card-top-edges/after-results.json).

Commands/results: `node scripts/qa/capture-admin-card-top-edges.mjs before` PASS; `node scripts/qa/capture-admin-card-top-edges.mjs after` PASS at 390/1440 (all three plan stripes absent; payment and subscription report KPI top/side borders have matching width and color). `npm --prefix apps/frontend-admin test -- src/features/reports/AdminReportOverview.test.jsx` PASS (15 tests, 4.24s; existing Happy DOM iframe-loading-disabled warning). `npm --prefix apps/frontend-admin run build` PASS (1.30s). `npx eslint src/features/packages/AdminPackagesFeature.jsx` from `apps/frontend-admin` PASS. `node --check scripts/qa/capture-admin-card-top-edges.mjs` and `git diff --check` PASS. Logs: `output/admin-card-top-edges-{before,after,vitest,build}.log`.

Initial source search named a nonexistent `features/subscriptions` directory; actual subscription plan UI is in `features/packages`. No failed verification runs. No added tests for this decorative deletion. Physical-device, screen-reader, field performance, and a fresh dark-mode audit not performed in this follow-up. Previous edits preserved; no commits, pushes, or deployment.
