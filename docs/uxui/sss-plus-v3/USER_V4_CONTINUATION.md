# Koupreng Frontend User V4 Continuation — Verification & Visual Proof

**Status:** `OWNER_VISUAL_ACCEPTANCE_PENDING`  
**Branch / Target:** `main` (`origin/main`)  
**Edited Application:** `apps/frontend-user` only (`apps/frontend-admin`, `apps/backend`, `apps/telegram-bot`, and protected invitation template renderers untouched)

Latest work: [V4.2 U37–U50 implementation candidate](#v42-u37u50-implementation-candidate-2026-11-30). Owner visual acceptance is still pending.

## Committed Checkpoints on `main`

| Wave | Commit | Scope |
|---|---|---|
| Wave U1 | `cb96534a` | Editorial marketing hierarchy, showcase anatomy, pricing featured tier, template catalog dark-mode radial specimen mat, and desktop split Heritage Editorial Atelier auth (`AuthLayout.jsx`) |
| Wave U2 | `6cc212d3` | `HostNav`/`HostShell` height consolidation, `EventWorkspace` sidebar clipping & mobile sticky bar alignment, and `EventCreatePage` Live Design Folio specimen card |
| Wave U3–U4 | `7677fe6b` | `InvitationStudio` consolidated toolbar chrome, 40px preview controls (`Cover / Full`, device switch, zoom), and `--ui-theme-*` surface bindings |
| Wave U5 | `08e6296c` | `TicketDesigner` defensive null/array guard, `InvitationCheckInPage` EN/KM localization & `44px` touch targets, `GuestTable`/`GiftTable` inline layout widths, `Seating` mobile view state sync, `ProfileFeature` non-overlapping avatar change trigger, and `SubscriptionPackagesPage` dark-mode status badges |
| Wave U6 | `af3e8aec` | Native `--ui-theme-*` bindings in `BudgetPages.css`, `EnterprisePages.css`, `OrganizationPage.css`, compact horizontal `AcceptTeamInvitation`, and `WishesPage` 44px search input |
| Wave U7 | `d7d5b2e5` | Restored `semantic-tokens.css` sync parity with `application-tokens.css` (moving `--ui-ease-out`, `--ui-ease-in-out`, `--ui-ease-drawer` into `src/styles/index.css`), conditional `<p role="status">` in `StudioGuide.jsx`, and full cross-viewport verification |
| Wave U8 | `816bc2d4` | Root-cause style consolidation: removed brittle `!important` overrides, legacy crimson/indigo accents, and redundant nested card layers across shared and feature styles |
| Wave U9 | `c8eb2d15` | Signature visual design across Home phone stage & horizontal dots, `PublicTemplateCard` frosted corner preview pill & accessible name preservation, Emerald featured `/pricing` spotlight card, crisp `/contact` & desktop 2-column grid symmetry, and `EventOverview` interactive disclosure |
| Wave U10 | `3a7134b5` | Domain-specific workspace redesigns: single-row scrollable `GuestWorkspace` status filters, hairline `Wishes` quote & subtle delete action, hairline `Organization` header & single-card balance, stacked USD/KHR currency lines in `GiftStatsCards`, gradient seating capacity bar, and connected 6-column `Reports` summary strip |
| Wave U11 | `f1864cb7` | Invitation Studio chrome & speed: parallelized invitation/media/catalog loading (`InvitationEditFeature`), `studioPreviewPrefetch` chunk warming (`18.84s` throttled readiness baseline -> `14.94s`; warm desktop `1.42s`), token-safe Champagne Gold Save button in dark mode, animated section disclosure chevrons, and mobile ellipsis pill wrapping |
| Wave U12 | `2ea4b15b` | Compositor-only interaction motion across `Modal`, `Toast`, `LoadingButton`, `AnimatedTabs` (`useReducedMotion`), `EventWorkspace` drawer (`--ui-ease-drawer`), `HostNav` mobile menu, `DatePicker`, and `EventPhotoUpload` dropzone |
| Wave U13 | `e2decfbd` | Responsive matrix verification (`320px`–`1920px` + `667x375` landscape) fixing 320px Khmer filter pill wrapping (`templates.css`) and mobile guest toolbar mid-word break (`GuestWorkspace.css`); PWA safety confirmed (`manifest.webmanifest`, `0` API/PII caching service workers) |
| Wave U14–U15 | *Historical checkpoint* | Fixed `PublicTemplateCard.jsx` accessible preview link label matching (`PublicTemplateCard.test.jsx` `3/3`), ran full Vitest + ESLint + Knip + Playwright/Axe WCAG 2.2 AA verification matrix |

## Final Observed Checks (Waves U8–U15)

- **Protected Templates Preservation:** `git diff --stat a9e15894 -- apps/frontend-user/src/features/templates/layouts apps/frontend-user/src/features/templates/experience apps/frontend-user/src/features/templates/shared apps/frontend-user/src/features/templates/blocks apps/frontend-user/src/features/templates/data apps/frontend-user/public/templates` returned **0 files changed**. Visual renders of `khmer-floral-gold`, `khmer-celestial`, and `silk-heritage` confirmed intact.
- **ESLint (`npx eslint src`):** Exited `0` (0 warnings/errors). Note: running unfiltered workspace `npm run lint` still scans untracked build artifacts such as `dist-telegram/` from concurrent external work outside our scope.
- **Knip Dependencies (`npm run analyze:deps`):** Exited `0`.
- **Vite Production Build (`npm run build`):** Exited `0`.
- **Vitest Suites (`apps/frontend-user`):**
  - Full sweep (`npx vitest run --maxWorkers=2`): `258 passed | 1 failed (259 files)`, `1991 passed | 1 failed (1992 tests)`, where the single failure was `PublicTemplateCard.test.jsx` (missing whitespace + `aria-hidden="true"` on the hovered `.kp-design-preview` overlay inside missing-image fallback cards).
  - Post-fix re-run (`npx vitest run src/features/templates/components/PublicTemplateCard.test.jsx`): **1 passed (1 file), 3 passed (3 tests)**, bringing effective suite coverage to `259/259` files (`1,992/1,992` tests).
- **Playwright + Axe WCAG 2.2 AA & Responsive Matrices (`vite preview`):**
  - **Studio U11 (`audit_u11.mjs`):** `3/3` renders passed (`0` overflow, `0` page errors; desktop light `previewReadyMs: 1422ms`, throttled 1.6 Mbps / 150 ms RTT dark `previewReadyMs: 14935ms` vs. `18840ms` baseline, `saveBg: rgb(216, 184, 117)`).
  - **Responsive U13 (`audit_u13.mjs`):** `9/9` viewports passed (`320px`, `375px`, `390px`, `667x375`, `768px`, `1024px`, `1920px`) with `overflow: false`, `swCount: 0`, `cacheCount: 0`, `errors: []`.
  - **Final U14–U15 (`audit_u14_u15.mjs`):** `14/14` targets passed (`overflow: false` `14/14`, `brokenImgs: []` `14/14`, `errors: []` `14/14`, and **Axe WCAG 2.0/2.1/2.2 AA `axeViolations: []`** across all `11/11` audited app views).

## Visual Proof Gallery (Scratch Captures Inspected)

- Wave U5 (`audit_u5`): `u5-guests-desktop.png`, `u5-seating-desktop.png`, `u5-seating-mobile.png`, `u5-checkin-desktop.png`, `u5-gifts-desktop.png`, `u5-gifts-dark.png`, `u5-tickets-desktop.png`, `u5-settings-desktop.png`, `u5-assistant-desktop.png`, `u5-profile-desktop.png`, `u5-packages-desktop.png`
- Wave U6 (`audit_u6`): `u6-rsvp-desktop.png`, `u6-delivery-desktop.png`, `u6-budget-desktop.png`, `u6-budget-dark.png`, `u6-reports-light.png`, `u6-reports-dark.png`, `u6-analytics-desktop.png`, `u6-wishes-desktop.png`, `u6-qr-desktop.png`, `u6-notifications-dark.png`, `u6-organizations-desktop.png`, `u6-payments-desktop.png`, `u6-payments-dark.png`, `u6-password-mobile.png`
- Waves U9–U11 (`audit_u9`, `audit_u10`, `audit_u11`): `u9-home-desktop-light.png`, `u9-templates-dark.png`, `u9-pricing-dark.png`, `u10-guests-desktop-light.png`, `u10-gifts-desktop-dark.png`, `u10-reports-desktop-light.png`, `u11-studio-desktop-en-light.png`, `u11-studio-desktop-en-dark.png`, `u11-studio-mobile-km-light.png`
- Waves U13–U15 (`audit_u13`, `audit_u14_u15`): `templates-320-km.png`, `guests-320-km.png`, `studio-landscape-667x375-km.png`, `u15-home-desktop-en-light.png`, `u15-home-mobile-km-dark.png`, `u15-pricing-desktop-en-dark.png`, `u15-templates-desktop-en-light.png`, `u15-login-desktop-en-light.png`, `u15-events-desktop-en-dark.png`, `u15-studio-desktop-en-dark.png`, `u15-guests-desktop-en-light.png`, `u15-gifts-desktop-en-dark.png`, `u15-reports-desktop-en-light.png`, `u15-profile-mobile-km-dark.png`, `tpl-khmer-floral-gold.png`, `tpl-khmer-celestial.png`, `tpl-silk-heritage.png` (under `C:/Users/ASER Nitro/.gemini/antigravity/brain/713b8f70-3d86-4d56-92b7-798f59f03269/scratch/`)

## V4.2 U37–U50 implementation candidate (2026-11-30)

Status: `OWNER_VISUAL_ACCEPTANCE_PENDING`. This checkpoint continues the authorized
`77ffd37fc9c8f45e1e0254d25d25d7f68ab819d0` baseline on `main`; U24–U36 were retained.
Earlier sections above are historical evidence, not current-head certification.

The owner confirmed the four original screenshots are unavailable. Their written
descriptions informed the work. Exact ticket-reference matching remains unverified.
The following captures are actual Chromium renders using explicitly synthetic HTTP
fixtures; they are not production customer data or fabricated interface mockups.

[Open the before/after gallery](evidence/v42/index.html).

### Implemented surfaces

| Waves | Result |
|---|---|
| U37–U38 | Attached workspace frame, redesigned Navbar/Sidebar, persistent expanded/rail preferences, localized tool search, real notifications destination, nested breadcrumbs and correct Dashboard selection. Mobile event navigation uses the existing focus-trapped Modal and restores its trigger. |
| U39 | New Budget workspace with selected-currency plan, recorded expense, remaining amount and uncapped utilization. Category bars filter the complete loaded ledger; dated expenses have a real calendar timeline. The target is explicitly the expense-item plan, not a separately allocated budget that this API does not provide. |
| U40–U42 | Stable labeled Guest/Expense/Gift controls; one Guest reset; mobile Guest filter dialog; supported local ledger ordering and complete filtered CSV; canonical pagination, popup forms and Save & Add Another retained. Guest server search/pagination stays server-owned. No unsupported sorting of a server page was added. |
| U43 | Existing Motion provides alert enter/exit, reduced-motion handling, persistent critical errors and pause while reading/focusing a toast. Save & Add Another refocuses after the enabled form commit. No SweetAlert2 or additional alert library. |
| U44 | Bilingual theme/viewport matrix and short-dialog checks, with zoom-equivalent reflow evidence. Existing PWA manifest and caching behavior retained; physical-device installation, Safari/Firefox and field accessibility are not certified. |
| U45–U47 | One lazy SVG chart engine across event overview, collection status, Budget, reports, gifts, RSVP and attendance. Check-in distribution is optional and uses only the existing authorized summary. Collapsed collection/check-in charts do not load the engine until opened. |
| U48 | Accessible HTML data equivalents and keyboard filter actions, report currency/date URL context, Cambodia calendar dates, exact per-currency totals, existing A4 financial document and ticket canvas/QR contracts retained. Ticket controls and localized description refined; reference-image fidelity is pending. |
| U49–U50 | Independent visual and UX reviews, fixes and current local verification. This is a reviewable implementation checkpoint; premium acceptance belongs to the owner. |

System enum labels are translated; event titles, category names and other authored
content remain verbatim. Analytics distinguish guest records, reserved seats,
confirmed people and linked response records. Missing aggregates stay unavailable;
incomplete RSVP totals do not produce a plausible-looking donut. Unknown response
statuses stay explicit and are not presented as pending. Zero budget has no invented
percentage; an overrun's text remains above 100% even when its visual track is bounded.

Financial charts use the existing financial model and integer minor-unit arithmetic.
USD/KHR never convert or combine. Pending/unrecognized gift states do not enter
recognized-income charts. Date-only records retain their calendar day; timestamps
use Asia/Phnom_Penh. Malformed or timezone-less timestamps are excluded from dated
views while their valid amounts remain in unfiltered totals. The report's selected
currency, period, chart data, rows and CSV use the same filtered financial source.
Chart count semantics and exclusions are described beside the visualization.

### Visualization architecture decision

| Candidate | Evaluation for this application |
|---|---|
| [D3.js](https://d3js.org/) | ISC; excellent low-level control, but would require more custom axes, interactions and responsive lifecycle code for these operational charts. No separate D3 package added. |
| [Apache ECharts](https://echarts.apache.org/handbook/en/basics/import/) | Selected: modular SVG renderer, bar/line/donut interaction, constrained imports and a shared instance lifecycle. Apache-2.0; installed exactly at 6.1.0. |
| [Recharts](https://recharts.github.io/en-US/) | MIT; good React composition. ECharts better fits one shared renderer for the requested operational interaction range, without maintaining parallel chart stacks. |
| [Vega-Lite](https://vega.github.io/vega-lite/) | BSD-3-Clause; strong declarative visualization, but an extra grammar/transform layer is unnecessary for already validated application aggregates. |
| [Nivo](https://nivo.rocks/) | MIT; capable React/D3 components. Adding it alongside the selected renderer would duplicate theming, lifecycle and interaction work. |
| [Apache Superset](https://superset.apache.org/) | Apache-2.0 BI application with its own service/access setup, rather than a drop-in frontend chart engine. Infrastructure and embedded BI authorization are outside this scope. |

`DataChart` accepts already authorized data and never fetches a roster. It lazy-loads
`ChartRenderer`; each visible plot retains one ECharts instance, coalesces resize
work, cleans observers/listeners on unmount and clears incompatible options when
switching chart type. Rich-text tooltips avoid authored HTML. Bar/category values
have direct labels; every plot has a native HTML data table, including keyboard
buttons for equivalent filter actions. Loading/failure leaves the data equivalent
available. Theme and reduced-motion changes update the existing chart instance.

The selective chart chunk is approximately 546 kB minified / 187 kB gzip. This is a
real first-chart cost, kept outside unrelated routes rather than hidden by raising
Vite's warning threshold. The build still reports its >500 kB chunk warning. See the
measured comparison below for route requests and readiness; gzip totals are not a
claim about field transfer or device frame rate. Upstream notices are retained in
`apps/frontend-user/public/legal/visualization-notices.txt`, including ECharts,
zrender, its internal D3 code and the actual tslib dependency license.

### Design evidence and review

The attached workspace direction was compared with a compact floating dock. The
attached frame was chosen for a stable event hierarchy, a clear current module and
one scrollable tool list. The existing Forest/Ivory/Gold and Obsidian/Gold identity,
logo and typography were retained. Source ownership was consolidated instead of
adding more global template-affecting overrides.

Research used [60fps.design](https://60fps.design/), its
[Menu](https://60fps.design/shots/filter/menu),
[Search](https://60fps.design/shots/filter/search),
[Graph](https://60fps.design/shots/filter/graph) catalogs and
[Storyboards](https://60fps.design/storyboards). Relevant published descriptions:
[Linear issue actions](https://60fps.design/shots/linear-issue-actions-popup-interaction),
[Family tray](https://60fps.design/shots/family-dynamic-tray-expand-contract-interaction),
and [stock graph interaction](https://60fps.design/shots/x-stock-graph-interaction).
These informed continuity, progressive disclosure and pointer/data equivalence.
The video clips were not played or measured, and no copied assets or physical
60fps certification is claimed.

| Independent finding / prior behavior | Correction | Reason |
|---|---|---|
| Budget's first expense fell below y1088 in a 1000px-tall desktop capture. | Compacted the summary/header and sized the plot to its real row count; first expense is now within the viewport. | Keep expense management available on arrival. |
| Dashboard lacked a selected Sidebar destination. | Normalized trailing-slash module paths and made current-page state explicit. | Deep links and event overview share the same navigation language. |
| Budget bar appeared disabled and had no direct amount/currency cue. | Selected-state handling, direct monetary labels and a ledger currency label. | Make the chart's value and filtering action understandable. |
| Seven shortcuts wrapped 6+1. | Four-column desktop / responsive smaller grids. | Avoid an isolated final tool. |
| Budget KHR linked to Report with a query that Report ignored. | Read validated currency/date URL parameters and retain unrelated query context. | Preserve the user's selected financial scope through navigation/reload. |
| Save & Add Another sometimes focused a still-disabled field. | Defer focus until the enabled form commit. | Preserve rapid repeated entry after failed-save recovery. |

Collections were considered from the installed original descriptions at planning
and review. Focused phases followed the router's one-primary/two-support maximum:
Frontend Design with Koupreng Premium UX/UI-UX Pro Max for implementation; Emil with
animation-performance for motion; Impeccable with Taste/Emil for refinement; Oil UI
for independent visual/UX review; Koupreng QA for local verification. Originals were
not modified. UI/UX Pro Max's broad romantic/marketing recommendation was rejected
for this operational surface; its useful density/accessibility guidance was retained.
Impeccable's context, craft-floor and polish guidance were applied; its single
changed-source detector reported two side-accent warnings, both resolved.

GStack's design-review guidance was consulted; no complete Aside-specific runtime
workflow is claimed. Awwwards companion guidance was consulted; the existing empty
index/403 limitation was not treated as usable reference evidence or repeatedly
retried. Brand Identity retained the existing kit. Stageshow's faux demos and
Dimensional Drawing/Motion's drawing sheets/films are inapplicable to this live
record-management task. No new identity, demo film or unrelated skill installation.

### Current verification and limits

| Local command / evidence | Observed result |
|---|---|
| `npx vitest run --maxWorkers=2 --reporter=json --outputFile='../../output/modernization-v42/vitest-verified.json'` | 2,012 passed, 0 failed; 265 files. |
| Final focused Dashboard/RSVP/Report/chart/CRUD run (`vitest-color-final.json`) | 51 passed, 0 failed; 14 files. |
| `npx eslint @files` for changed source/tests, followed by explicit final chart/dialog/config checks | Exit 0. The full-source attempt was stopped for memory pressure; no completed full-source lint is claimed. |
| `npm run analyze:deps` | Exit 0; only ECharts plus its required transitive packages were added. |
| `npm run build` | Exit 0; the 546 kB chart-chunk warning remains visible and the threshold is unchanged. |
| `npx playwright test --config playwright.signature.config.js` with `SIGNATURE_SPEC=signature.spec.js,modernization.spec.js,studio-tickets.spec.js` and the selected 14-scenario grep | 14 passed in 3.3 minutes. Includes repeated-entry failure recovery, dirty-dialog protection, short/landscape controls, financial filters/print, teams/seating/check-in, collection navigation, charts and ticket exports. |
| Final `--grep 'capture signature|chart data'` | 2 passed; first complete expense row is within the 1440×1000 viewport, and rendered donut/legend colors agree. |
| `SIGNATURE_BASELINE_URL=http://127.0.0.1:4178` with `--grep 'bounded production-preview'` | 1 passed; 18 native-timing samples, three per route/version. Every sample has actual JS requests; the chart engine is absent from all Studio samples. |
| Bilingual theme matrix | 182 viewport observations without document overflow: 7 routes × 2 language/theme conditions × 13 widths (320–1920px). Scoped Axe checks passed; they are not a full accessibility certification. |
| Zoom-equivalent reflow | 200% and 400% viewport/device-scale equivalents passed; short dialog footer actions remained available. This is not a browser-menu zoom or physical-device test. |
| Ticket PNG verification | Actual preview/download QR equality; all 4 layouts exported at 2× and 3×, with 8 personal-ticket exports decoded to the original synthetic payload. |
| A4 inspection | Actual browser-generated PDF has 4 A4 pages. First/final pages rendered with PyMuPDF and visually inspected; footer page counters and signature areas remain visible. |
| Protected source and preview evidence | Zero diff in excluded apps/workflows/template source/assets/fonts/shared template styles; 3 selected protected preview frames are pixel-identical at 1280×720. |
| `git diff --check` | Exit 0 after removing two whitespace defects. |

The main browser command's selected tests were: `capture signature`, `inspect
protected`, `stable search`, `chart data`, `responsive navigation`, `zoom-equivalent`,
`collection status`, `guest dialog`, `responsive dialogs`, `gift entry`, `CRUD actions`,
`filtered A4`, `teams, members`, and `exports exact`. `STUDIO_EVIDENCE_DIR` pointed to
the ignored local output directory, not a new publication/deployment destination.
The baseline was reconstructed read-only from `git archive 77ffd37f`, using the same
installed dependency versions and protected public assets, without a branch/worktree.

Final local production-preview readiness (milliseconds; medians with observed ranges):

| Route | Before | After |
|---|---|---|
| Event overview | 1,181 (796–4,395) | 1,224 (1,207–1,447) |
| Budget | 855 (765–954) | 1,319 (1,316–1,602) |
| Studio/template | 2,474 (2,310–2,487) | 1,758 (1,755–2,432) |

These include the requested chart or Studio preview and loaded fonts. The new first
chart has a measurable cost; the engine remains lazy and is never requested by
Studio in these samples. All-chunk gzip totals were 994,087 bytes before and
1,190,406 after, of which the new chart chunk is 186,999 bytes gzip. These totals are
not initial-route transfer sizes. Three local samples vary with machine load and
do not establish a causal speedup, field Core Web Vitals or device performance.
Sixty native RAF intervals following a currency change had median 16.7ms, p95 16.8ms
and maximum 33.4ms; this is a bounded lab observation, not 60fps certification.

Raw local failures and corrected runs remain under `output/modernization-v42`.
Earlier unit failures included stale broad heading/status selectors, the changed
default navigation-group state and fake-timer Motion behavior; the final full run
passes. The browser also exposed a real Save & Add Another focus race (`Expected:
focused; Received: inactive`); post-enabled-commit refocusing fixed it. Initial
selector mistakes and `net::ERR_CONNECTION_REFUSED` after a preview stopped were
test-environment failures, not claimed application fixes. The final runner owns its
User preview. An initial performance harness used a mocked clock that emptied
ResourceTiming; those measurements were discarded. The final harness freezes only
business dates, requires nonzero JS-request data and uses native performance/RAF.

The committed gallery contains selected full-resolution captures, actual PDF-page
renders and `verification.json` with image hashes, counts, raw readiness samples and
limits. Original local logs and remaining captures are intentionally kept out of Git.
Publication status: `REMOTE_CHECKS_NOT_AWAITED`.

No Admin, backend, Telegram, invitation-template source/assets/fonts, shared template
styling, security workflow, payment configuration or deployment configuration was
changed. No production deployment or remote CI/CodeQL dispatch, rerun, polling or
waiting was performed. A normal authorized push may run existing push workflows;
its remote check outcomes are not part of local verification.

`OWNER_VISUAL_ACCEPTANCE_PENDING` remains until the owner explicitly accepts the
rendered quality. The four absent original reference images, physical-device/PWA
checks and exact ticket-reference fidelity remain unverified. Local synthetic
browser tests and scoped Axe scans are not production integration, a full WCAG
certification, field Core Web Vitals or camera/provider verification.
