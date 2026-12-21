# V4.3 Studio excellence

Status: implementation and local verification complete; `OWNER_VISUAL_ACCEPTANCE_PENDING`.
Baseline: clean `main`, `8454e464`, 30 November 2026. Frontend User only; no production deployment.

## Requirement, implementation and verification matrix

| Requirement | Source boundary | Verification |
|---|---|---|
| Dashboard-only lazy ECharts | shared/charts, dashboard/RsvpComposition; operational summaries | Import-boundary test; production browser resource requests for every operational route |
| Five-step event wizard | events/onboarding/EventCreatePage, EventFields, eventCreation | Conditional fields; step validation; back/next; refresh; partial draft; retry and duplicate submission |
| Studio library | invitations/studio/TemplateChooser | Search/reset, category/style/price, supported ordering, local favorites, selection/preview, keyboard |
| Contextual Studio workspace | InvitationForm, StudioSections, contextual panel | Save/cancel, desktop/mobile, preview device/zoom/locale/theme, upload and section contracts |
| Reliable persistence | studio/useStudioPersistence and recovery | Backend acknowledgment, debounce, failed retry, undo, authority switch; preserve existing tests |
| Shared interactions | shared/ui, existing CRUD/feedback and navigation | Search/combobox keyboard; modal focus/dirty state; repeated entry; navigation regression |
| Financial semantics | reports/model/financialReport, ReportsPage and CSV | Integer minor-unit arithmetic, pending exclusions, USD/KHR separation, one filtered dataset, A4 |
| Template protection | 415 tracked template/registry/asset/font files | SHA-256 baseline in output/modernization-v43; final diff and hash equality |
| Responsive/a11y/performance | production preview + excellence E2E | Nine widths, EN/KM, light/dark, reduced motion, reflow; scoped Axe and separate manual checks |
| Final evidence | evidence/v43 | Actual Chromium before/after captures, metadata, commands and limitations |

## Initial findings and preservation

V4.2 already supplies a focus-trapped mobile event menu, persistent sidebar rail,
search/combobox primitives, protected preview protocol, autosave acknowledgments,
undo/redo, media editing, section visibility/order, A4 report and integer sums.
Retain and test these instead of rebuilding their contracts. Existing chart scope
is too broad. Event creation currently exposes four long sections with unrestricted
step jumps. The report must distinguish a planned remainder from a payable balance.

No `source UI.zip` was found in the repository or available attachment tree. Exact
interaction-reference matching cannot be verified. No replacement reference assets
will be invented.

## Skill routing

Planning considered every DESIGN.md collection's installed descriptions. Build:
Koupreng Premium UX (primary), original Frontend Design and Emil design engineering
(support). Verification/review uses focused phases documented in the final handoff.
Stageshow and Dimensional Drawing produce demonstrations/specification artifacts,
not this live application. Brand Identity retains the existing identity. Awwwards
research was attempted: current index has zero sites and live search returned
HTTP 403. No reference analysis or access bypass is claimed.

The complete original-skill paths, verified pins, actual uses and conflicts are
in [the Skill Usage Matrix](V43_SKILL_USAGE_MATRIX.md). Original skills and
their configuration were not modified or upgraded.

## Delivered behavior and architecture

- **Operational information:** ordinary HTML summaries replace visualizations
  outside the event dashboard. Only the dashboard imports the lazy ECharts
  wrapper; operational totals, filters, records and currency boundaries remain.
- **Create Event:** five gated steps, one mounted field group, one footer,
  first-error focus, back/refresh recovery and an acknowledged creation handoff.
  Existing partial-draft identity, cover retry and entitlement checks are reused.
- **Studio:** searchable/filterable template library, supported recommendation
  order and per-account favorites. Mobile filters disclose on demand and real
  selection actions remain visible beside shipped template thumbnails.
- **Contextual editing:** existing section renderers are reused in a desktop
  dialog or full-screen mobile editor. Save awaits server acknowledgment; Cancel
  restores the transaction and invalidates late image-processing results.
  Short-window actions remain reachable. Preview protocols and renderer inputs
  retain their existing contracts.
- **Recovery:** bounded session-only checkpoints supplement the backend writer.
  Recovery is isolated by account/event, expires after seven days and checks the
  persisted server base. Passwords and inline/blob media are excluded. Conflicting
  recovery is downloadable instead of overwriting a changed server version.
- **Reports:** one filtered ledger drives totals, tables, CSV and A4. USD/KHR
  remain separate; pending/unverified records are excluded. Recorded expense
  payments and cash-basis results are explicit. Unsupported outstanding payable
  is unavailable rather than inferred from the budget. See
  [financial semantics](V43_FINANCIAL_SEMANTICS.md).
- **Shared controls/navigation:** existing popup CRUD forms, dirty-close guards,
  Save & Add Another, keyboard comboboxes, toasts and V4.2 navigation are retained
  after rendered review and regression checks. Search result counts, ordinary
  summary headings and contextual actions were refined where needed.

No API schema, backend, Admin, bot, dependency manifest, Flyway migration,
protected template, public template asset or font was changed. Local favorites
and recovery do not grant authorization or alter server-owned prices.

## Actual local verification

Commands run from `apps/frontend-user` unless a root path is shown. Durable
summaries are in [verification.json](evidence/v43/verification.json); detailed
machine logs remain under the ignored `output/modernization-v43` and `output`.

| Command / check | Result |
|---|---|
| `npx vitest run --maxWorkers=2 --reporter=json --outputFile=../../output/modernization-v43/vitest-complete.json` | 2,018 passed, 268 files, zero failures. Includes wizard, financial, Studio authority/roundtrip, recovery and import-boundary regressions. |
| Root: `node scripts/qa/lint-user-source.mjs` | All 873 source files passed in 13 bounded-memory batches. |
| `node node_modules/eslint/bin/eslint.js tests/e2e/excellence.spec.js tests/e2e/signature.spec.js tests/e2e/premium-user-redesign.spec.js` | Passed. |
| Root: `node --check scripts/qa/lint-user-source.mjs` | Passed. |
| `npm run analyze:deps` | Passed. |
| `npm run build` | Passed. Existing lazy chart chunk warning remains: 546.41 kB minified / 186.99 kB gzip. No warning threshold changed. |
| `SIGNATURE_SPEC=excellence.spec.js,modernization.spec.js,studio-tickets.spec.js,premium-user-redesign.spec.js,signature.spec.js` with `npx playwright test --config playwright.signature.config.js --reporter=list,json` | 36 passed, one optional historical performance comparison skipped because no `SIGNATURE_BASELINE_URL` was configured. |
| Final `SIGNATURE_SPEC=excellence.spec.js` run against rebuilt copy | 10 passed, zero failures, including refreshed captures, PWA boundaries and 1440px review capture. A final focused wizard capture rerun also passed. |
| Original Impeccable `detect --json --changed` | No findings (`[]`). |
| Protected-file SHA-256 comparison | 415 files unchanged. |
| Root: `git -c core.safecrlf=false diff --check` | Passed. |

Intermediate failures were corrected and rechecked: heading hierarchy, stale
historical popup selectors, recovery base comparison and clipped Save at a
360x225 window. A source/test recovery mismatch during an earlier concurrent
unit run was resolved before the complete 2,018-test pass. A shell invocation
without the frontend ESLint config failed lookup; the correctly scoped lint and
root script syntax check passed. These are not hidden pre-existing failures.

## Rendered review, accessibility and performance

[Open the navigable before/after gallery](evidence/v43/index.html). It contains
actual production-preview Chromium captures with synthetic intercepted HTTP
fixtures, dimensions and hashes. The baseline is `8454e464`; before comparisons
are representative English/light views, not an invented complete bilingual
historical matrix. [Independent review findings and corrections](V43_INDEPENDENT_REVIEW.md)
include a separate real-browser mobile event-creation walkthrough.

The responsive matrix covers 216 route/viewport combinations across 320, 375,
390, 430, 667 landscape, 768, 1024, 1440 and 1920 CSS pixels, EN/KM and light/dark:
zero horizontal overflows. Twenty-eight scoped WCAG-tagged Axe scans have zero
violations; broader historical Axe checks also pass. Browser assertions cover
keyboard interactions, restored focus, reduced motion, popup containment and
200%/400% CSS reflow equivalents. Manual image inspection informed the mobile
library, report hierarchy, wizard footer and contextual editor corrections.

[Performance observations](evidence/v43/performance.json) record three current
cache-disabled readiness samples, layout shifts and long tasks per representative
route. Non-dashboard samples load no chart engine. The
final median readiness observations were dashboard 1,701ms, budget 1,000ms,
Studio 2,449ms and protected template preview 1,448ms. Maximum observed layout
shift was 0.054; Studio/template long tasks reached 191/214ms. These observations
do not establish 60fps or an input-latency pass. The
[before/after observations](evidence/v43/before-after-performance.json) are single
samples under varying local load: desktop Studio and dashboard were slower in
those samples, so no universal speedup is claimed. The three-sample current run
is diagnostic, not a controlled baseline comparison or field LCP/INP measurement.

## Limits and publication

- Owner approval remains **`OWNER_VISUAL_ACCEPTANCE_PENDING`**. The independent
  visual reviewer gave 8/10 before corrections; no new score is invented.
- No production deployment, CI polling, live bank/provider verification or real
  customer event creation was performed. Browser API responses were fixtures.
- Physical devices, assistive-technology users, physical install behavior,
  browser-native zoom and measured device FPS remain unverified. The PWA test
  checks standalone manifest identity/icons and no private service-worker cache
  in a clean browser context; this is not an installation certification.
- Exact `source UI.zip` comparison is unavailable. Awwwards research is blocked
  by HTTP 403. Original artwork was used; no replacement reference was fabricated.
- Payable/accrual profit, unsupported template popularity and operator identities
  cannot be inferred from existing APIs. These limitations are visible or omitted
  appropriately, and financial details are documented separately.
- Authorized publication is a normal commit and push directly to `origin/main`.
  The final response records the actual commit and remote equality; this document
  belongs to that commit (`git log -1 --format=%H -- <this-file>`).

The scoped changed-file inventory is [files-changed.json](evidence/v43/files-changed.json).
It includes Frontend User source/tests, the bounded lint helper and this V4.3
handoff/evidence. Generated legacy ticket-export captures are excluded.
