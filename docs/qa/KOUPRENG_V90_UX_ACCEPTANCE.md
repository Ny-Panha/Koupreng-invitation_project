# Koupreng V9.0 UX acceptance

**Date** 2026-12-13 to 2026-12-14, Cambodia time  
**Branch** local `main`  
**Implementation** Seven frontend upgrades are represented in this checkpoint.  
**Production decision** NO-GO. Studio cold timing and the Windows WebKit privacy gate remain open.

## Baseline and Git

| Ref | Verified starting commit |
| --- | --- |
| Local `HEAD` | `7dd9a7345ecdd63f4ee951ac634dbf37a4dd7989` |
| `origin/main` after fetch and `ls-remote` | `ff83eef90f2265887eea1ce8cb2f103eeeb2b6e8` |

The working tree initially held the untracked Gemini design handoff. The local branch already contained V8.9. GitHub's active ruleset `29176985`, `main-owner-only`, restricts updates and requires a pull request with one approving review, code-owner review, last-push approval, and resolution of review threads. This checkpoint is delivered on local `main`. Direct publication is BLOCKED by the reviewed-PR requirement. The review did not create a branch or PR. [Gemini design handoff](../design/KOUPRENG_V90_UX_DESIGN_DIRECTION.md) · [GitHub repository rules](https://github.com/KoeurngVireakk/Koupreng-invitation_project/rules/29176985)

## What changed

| Upgrade | Shipped in the candidate | Release notes |
| --- | --- | --- |
| Adaptive Home & Command Center | The spotlight prioritizes upcoming work, unfinished events, and completed-event wishes and reports. The event overview places priority tasks before metrics, offers a per-account resume link, and groups analytics and activity in disclosures. SILK OS places the Action Center before metrics and links directly to the payment-review queue. | The collection DTO has no guest counts, delivery counts, or full publishing checklist. Home uses its available event fields and leaves those metrics to the event workspace. |
| Intelligent Navigation 2.0 | Pocket Atelier has keyboard and pointer command search, scoped recent event modules, compact headers, keyboard-aware dock clearance, and SPA navigation for account settings. SILK OS has a mobile report-family strip based on server definitions. | Command search offers module shortcuts for owned events and an overview link for shared events. Existing workspace and server access checks govern each destination. The focused Studio keeps its existing tools menu. |
| Smart Forms & Interaction System | Event and guest fields use shared required markers and error descriptions. The wizard keeps the first invalid field focus, gives restored drafts a direct cover selection action, and shows real upload progress while waiting for server acknowledgement. Admin payments explain the UTC day boundary. | Event creation retains native date and time inputs and shows Cambodia time explicitly. Existing upload retry, duplicate submission guards, and persistence acknowledgements govern these forms. A wholesale swap of date controls and a cross-application upload rebuild remain outside this checkpoint. |
| Invitation Studio UX 2.0 | The rail shows counts derived from required publishing fields. The mobile header keeps the title and save state together and moves display controls into More. The preview labels the current follow target and keeps existing pause and resume behavior. | The flat editor, preview protocol, autosave, renderer and existing iframe lifecycle continue to serve templates. The V8.9 scroll regression informed retaining current section mounting. |
| Unified Notification & Activity Center | User notifications group by Cambodia date, offer type filters, retain unread and failed states, and link internally through React Router. Channels and device settings are one tap away. SILK OS gives its own device readiness a separate disclosure. | The activity feed reflects the current authorized notification API. Security audit logs retain their own source and route. |
| SILK OS Admin UX 2.0 | Triage leads the dashboard. Customers, payments, moderation and logs save filter selections per admin and device. Customer page selection exports the chosen rows through the existing CSV formatter and PII mask. Customer 360 shows active plan and a copy-account-ID action. | Customer sorting is scoped to the visible page. Bulk state changes would need verified contracts and partial-failure handling. Customer 360 still uses the existing payment and audit list APIs. |
| Personalization & Accessibility 2.0 | Both apps expose System theme, language, motion, spacing and workspace text size. The User app exposes these in Profile. SILK OS exposes them in its settings dialog and command palette. | The native operating system preference still controls motion in System mode. User sign-out clears recent event-module history. Public invitations and embedded preview documents retain their own rendering contexts. Native Khmer editorial sign-off remains open. |

The candidate changes frontend application sources, tests and documentation. The existing backend authorization, payment reconciliation, invitation renderers, template configurations, applied migrations, and service-worker scopes and caches remain the release baseline. The local MySQL browser run uses a disposable schema and fictional fixtures. The acceptance evidence contains no merchant payment submissions, external notifications, or deployment activity.

## Verification

| Gate | Result |
| --- | --- |
| User `npm test -- --maxWorkers=2` | PASS, 2,293 tests in 293 files. The final focused wizard, Studio and sign-out retest passed 136 tests in 17 files. |
| Admin `npm test -- --maxWorkers=1` | PASS, 207 tests in 43 files. The customer-directory retest after preserving the original page export passed all six tests. |
| `npm run lint` and `npm run build` in both applications | PASS. User build retains the Vite warning for large lazy chunks. |
| `node scripts/sync-pwa-assets.cjs --check` | PASS, 12 matching PWA build helpers. |
| User and Admin command search and preferences | PASS, four desktop and mobile Chromium cases in `v90-workspace.spec.js`. |
| Studio geometry and preview regression checks | PASS across the complete case set after focused retest. The final combined Chromium run passed 14/16. Its two featured-event tests still clicked the default-open desktop filter disclosure, closing it. Both passed after asserting the desktop filters were visible before selecting a type. |
| Responsive and accessibility | PASS for scoped Chromium layout and automated checks. Manual physical-device, screen-reader and native-editor acceptance remain open. |
| Real User and Admin workflows | 22 of 23 checkpoints passed with the disposable MySQL schema. The seeded development-only template preview reproduces on V8.9. |
| PWA and cross-browser workflows | The four-project matrix passed 38/40. The mobile Studio and Welcome Hub case passed after its theme-control selector fix. The strict Windows WebKit privacy case remains a PRE-EXISTING FAILURE. |
| Performance | FAIL for Studio cold LCP, preview readiness and cold interaction timing. PASS for CLS at 0.0000 across five final trials. |

[Responsive and accessibility](KOUPRENG_V90_RESPONSIVE_ACCESSIBILITY_MATRIX.md) · [Performance](KOUPRENG_V90_PERFORMANCE_REPORT.md) · [Local workflow results](evidence/v90/local-workflows.json)

## Browser commands

Run these from `apps/frontend-user` with both production preview servers available.

```powershell
npm run test:e2e -- v90-workspace.spec.js studio-geometry.spec.js --workers=2
npm run test:e2e -- studio-geometry.spec.js --grep 'featured event uses' --workers=1
npm run test:e2e -- --config=playwright.v84.config.js --workers=2
npm run test:e2e -- --config=playwright.v84.config.js --grep 'Studio continuous scroll' --workers=1
```

The combined Chromium run keeps its original 14/16 result. The featured-event selector retest passed 2/2. The full PWA matrix keeps its original 38/40 result. The focused Studio and Welcome Hub retest passed 4/4 across desktop Chromium, mobile Chromium, Firefox and Windows WebKit after reaching the relocated theme toggles. Windows WebKit still sent the fixture cookie on the static worker and waiting worker requests. Both privacy assertions expected `[false]` and received `[true]`. The same behavior was recorded in V8.9. The independent fixture sweep checks responsive layout and axe findings on the checked routes. [Responsive and accessibility matrix](KOUPRENG_V90_RESPONSIVE_ACCESSIBILITY_MATRIX.md) · [V8.9 Windows WebKit evidence](KOUPRENG_V89_PWA_COMPATIBILITY_MATRIX.md#windows-webkit-and-the-public-asset-origin)

## Local browser workflows

The disposable server applied 71 Flyway migrations and booted with the development fixtures on loopback. The browser started with the real sign-in form for each application. The existing User confirmed the server’s event limit through the wizard, added a guest through the browser, and received a 403 from the Admin user endpoint. A newly registered User created an Event Essential birthday event and saved and reloaded an edited venue. SILK OS signed in, inspected the seeded customer, opened the payments, packages, reports and audit routes, and changed workspace preferences.

The fictional `koupreng-demo-wedding` template preview timed out on both the V8.9 and V9.0 builds. Classify that specific result as PRE-EXISTING FAILURE. The baseline replay also records missing V9 navigation controls, which are outside the baseline's feature set. The current Khmer Celestial fixture passes the iframe and bridge regression suite. Device delivery, production database and merchant flows were NOT RUN. [V8.9 real-stack replay](evidence/v90/baseline-local-workflows.json) · [V9.0 real-stack checks](evidence/v90/local-workflows.json)

## Design review

The implementation used Koupreng Premium UX and the installed Frontend Design guidance for the existing dual brand system, Emil Kowalski's interaction guidance for immediate keyboard search and restrained motion, and Koupreng QA, Playwright, WCAG Audit Patterns and Performance Optimization for verification. GStack Design Review, UI/UX Pro Max, Impeccable, Oil UI and Taste Skill were consulted for assessment. The repository Playwright runner provided the browser and evidence workflow. The brand stays within Koupreng's existing system, which made Brand Identity exploration and alternative Oil UI concepts unnecessary. Stageshow and Dimensional Drawing were outside the application and QA deliverables. The completed design handoff already specified the interaction reference direction. No new Awwwards asset or reference capture was needed.

| Before | After | Why |
| --- | --- | --- |
| Search and quick actions competed for room at desktop and mobile breakpoints | Reserved action space on desktop and three compact primary controls on narrow phones | Pointer and keyboard users can reach search without overlap. |
| The Studio title sat below the first toolbar row | The title and save state share the compact header | More editor content is visible at 320 px. |
| Admin metrics preceded operational queues | The operational queue follows the page header | Pending work is visible without passing analytics. |

The design references informed hierarchy, target placement and motion restraint. [60fps.design](https://60fps.design/) · [Laws of UX](https://lawsofux.com/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
