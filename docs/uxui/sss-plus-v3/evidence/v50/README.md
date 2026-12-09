# Koupreng V5.0 Frontend User redesign

The worktree is based on `d65add966b2ff889edb2827489229da44b8b144e`, which was also the remote `main` during this check. The brief’s `f6b58604` is its ancestor. This baseline already included the Studio Iconic Edition. The redesigned code and evidence are local worktree changes.

**Owner visual acceptance remains `OWNER_VISUAL_ACCEPTANCE_PENDING`.**

## Before and after

[Open the focused comparison gallery](index.html) · [Browse 37 route comparisons](routes.html)

These are production-preview Chromium captures with isolated API fixtures, reduced motion and the shipped fonts and invitation artwork. The table pairs the same viewport, language, theme and fixture. See [route observations](after-route-smoke.json) and the [changed frontend files](changed-frontend-files.tsv).

| Surface | Before | After |
| --- | --- | --- |
| Floral Gold • Khmer dark • 390 px | [Editor](screens/before-floral-km-dark-390.webp) | [Editor](screens/after-floral-km-dark-390.webp) · [Validation](screens/after-floral-error-km-dark-390.webp) · [Live preview](screens/after-floral-corrected-km-dark-390.webp) |
| Floral Gold • English light • 1440 px | [Editor](screens/before-floral-en-light-1440.webp) | [Editor](screens/after-floral-en-light-1440.webp) · [Validation](screens/after-floral-error-en-light-1440.webp) · [Corrected preview](screens/after-floral-corrected-en-light-1440.webp) |
| Event Essential • English light • 1440 px |  | [Unsaved title in live preview](screens/after-essential-en-light-1440.webp) |
| Event overview • English light • 1440 px | [Overview](screens/before-overview-1440.webp) | [Overview](screens/after-overview-1440.webp) |
| Event overview • English light • 390 px | [Overview](screens/before-overview-390.webp) | [Overview](screens/after-overview-390.webp) |
| Guest ledger • English light • 1440 px | [Guests](screens/before-guests-1440.webp) | [Guests](screens/after-guests-1440.webp) |
| RSVP • English light • 1440 px | [Responses](screens/before-rsvp-1440.webp) | [Responses](screens/after-rsvp-1440.webp) |
| Check-in • English light • 1440 px | [Desk](screens/before-check-in-1440.webp) | [Desk](screens/after-check-in-1440.webp) |
| Budget • English light • 1440 px | [Ledger](screens/before-budget-1440.webp) | [Ledger](screens/after-budget-1440.webp) |
| Financial report • English light • 1440 px | [Report](screens/before-reports-1440.webp) | [Report](screens/after-reports-1440.webp) |

[Desktop wizard before](screens/before-wizard-1440.webp) · [Desktop wizard after](screens/after-wizard-1440.webp)

### Five-step wizard at 390 px

| Step or state | Before | After |
| --- | --- | --- |
| Event type | [Type](screens/before-wizard-1-390.webp) | [Type](screens/after-wizard-1-390.webp) |
| Event essentials | [Clean form](screens/before-wizard-2-390.webp) | [Clean form](screens/after-wizard-2-390.webp) |
| Attempted progress | [Validation](screens/before-wizard-2-error-390.webp) | [Validation](screens/after-wizard-2-error-390.webp) |
| Corrected essentials | [Photo and details](screens/before-wizard-2-corrected-390.webp) | [Photo and details](screens/after-wizard-2-corrected-390.webp) |
| Date and venue | [Schedule](screens/before-wizard-3-390.webp) | [Schedule](screens/after-wizard-3-390.webp) |
| Attempted progress | [Validation](screens/before-wizard-3-error-390.webp) | [Validation](screens/after-wizard-3-error-390.webp) |
| Invitation design | [Design](screens/before-wizard-4-390.webp) | [Design](screens/after-wizard-4-390.webp) |
| Final review | [Review](screens/before-wizard-5-390.webp) | [Review](screens/after-wizard-5-390.webp) |

## Implementation and coverage

| Wave | Status | Delivered | Remaining evidence or work |
| --- | --- | --- | --- |
| A · Product copy | PARTIAL | Removed permanent requirement tags, redundant language and field hints, wizard steps’ explanatory copy and operational captions. Put RSVP, attendance and translation definitions in disclosures. | The copy comparisons cover six loaded operational views in English and paired Studio and wizard captures. A complete copy inventory across every route, error and both locales is pending. |
| B · App architecture | PARTIAL | Added a permission-filtered mobile event dock with reachable tools, safe-area spacing, modal focus return and keyboard handling. Reduced repeated breadcrumb/sidebar chrome. | Shared primitives outside these routes carry over from the baseline. Physical keyboard and assistive-technology testing is pending. |
| C · Studio | PARTIAL | Guided mode removed from both editor entry points. Legacy query context survives normalization. The wedding editor keeps its resizable canvas. Event Essential gains its real desktop canvas and mobile preview. Publication errors appear on action. Sharing and access controls have a dedicated dialog. | The broader device, translation and conflict-state gallery and the owner’s screenshot comparison remain pending. |
| D · Create event | COMPLETED | Five segmented steps, a dedicated review, concise form controls and a compact desktop specimen. Preserved Enter, draft creation, real cover requirements, and single creation with retry. Pending upload shows progress until its result is known. | Fixture-backed. Physical devices and provider services remain outside this evidence. |
| E · Dashboard | COMPLETED | Event artwork and a primary next action lead the page. Metrics, response analysis and the checklist are distinct regions. Chart or legend selections open RSVP with the relevant filter. | Diagnostic performance only. The existing large async ECharts chunk still emits a build warning. |
| F · Remaining routes | PARTIAL | Reworked the guest ledger summary and prioritized the scanner and lookup in check-in. Updated RSVP, Budget and Reports, rebuilt Attendance date filtering for phones, and reworked the public landing. Rendered owner/account route smoke and operational chart isolation. | Captured 37 canonical routes at phone and desktop widths. The remaining public and account route states need individual review and interaction evidence. |

### Studio behavior

- Verified capability lookup remains in the UI profile. Its Vitest suite covers the registered layouts, aliases and an unknown template. The [Chromium template matrix](template-matrix/en-light.json) covers 12 registered templates at 390 px and 1440 px in [English dark](template-matrix/en-dark.json), [Khmer light](template-matrix/km-light.json) and [Khmer dark](template-matrix/km-dark.json) as well. Template switching preserves hidden drafts through a server-write simulation and restores them when switching back.
- Draft saves stay available with blank publish-only fields. Publication validates the event fields and focuses the first affected control. Password errors appear after confirmation and remain associated with the input. Server review and entitlement checks stay authoritative.
- Public and password-protected invitations retain link, QR, Telegram, WhatsApp and native sharing controls. Private invitations direct hosts to personal guest links. Publish and unpublish still use the existing scoped APIs.
- Downloaded recovery data preserves unknown values and strips passwords and transient image URLs. Scoped regression tests cover both nested serialized JSON and normal fields.

### Copy observations

These rough block counts include visible paragraphs and muted-copy elements inside the event module. Actual data and required warnings appear in the counts. Unchanged counts can therefore coexist with visible hierarchy improvements. The [before](before-rendered-copy.json) and [after](after-rendered-copy.json) files include the measured strings.

| View | Blocks before → after | Characters before → after |
| --- | ---: | ---: |
| Event overview | 5 → 4 | 201 → 77 |
| Guests | 1 → 1 | 26 → 26 |
| RSVP | 5 → 1 | 327 → 24 |
| Check-in | 4 → 2 | 239 → 105 |
| Budget | 3 → 1 | 159 → 24 |
| Reports | 4 → 4 | 407 → 357 |

The RSVP comparison preserves unknown versus zero and the distinction between people and response records. The budget and report changes retain recorded payments, planned amounts, cash basis and currency separation. Cover recovery and interrupted writes continue to expose explicit next actions.

### Routes

[Route coverage and remaining states](route-coverage.md)

The [Chromium route observations](after-route-smoke.json) cover the event list, wizard and every event child registered by the host router, plus the account, billing, organizations, public landing, catalog, pricing, contact and venues routes in those fixtures. Protected guest invitation and template preview have separate renderer checks in the existing browser suites. Login, registration, password reset, billing return callbacks and route aliases were inventoried in the router. Live authentication and settlement are outside this design verification, and the Telegram application stays protected.

## Verification

- The baseline and redesigned Frontend User each passed 2,080 Vitest tests in 269 files. All four attendance unit tests passed again after its form update. The final production build, lint and dependency analysis passed.
- The final fixture accessibility run exercised 216 responsive combinations. It returned zero violations in 28 scoped Axe scans and completed keyboard focus and dialog checks. [Responsive and Axe results](final-excellence/responsive-accessibility.json)
- The 18-route operational and account network check and the dedicated dashboard assertion verified chart-engine isolation. ECharts remains a lazy dashboard dependency.
- The core serial Playwright run passed 34 tests and three matching-build language/theme cases passed separately. The expanded regression suite passed 42 tests and the final build passed the new attendance scenario, for 80 distinct passing Chromium tests. The baseline suite passed 25 tests and skipped its optional performance comparison. The [workflow matrix](workflow-matrix.json) separately records 144 responsive combinations and 16 scoped Axe scans with zero violations. The [attendance responsiveness checks](attendance-responsive.json) cover 16 combinations and four scoped Axe scans. At 320 px the dates use full-width fields in [English light](screens/attendance-en-light-320.webp) and [Khmer dark](screens/attendance-kh-dark-320.webp). Exact commands and log extracts are in [verification results](verification.json). Earlier runs exposed outdated test selectors and browser load timeouts. The corrected regression suites passed. During baseline setup, a capture temporarily wrote to the historical default location. The affected screenshot was restored from the clean checkout before the baseline and current runs were redirected to their own output directories.

### Performance

The [before-and-after comparison](performance-comparison.json) predates the attendance-only layout follow-up. It uses three runs per route with cache disabled, fixed fixture dates and a 1440×1000 viewport. The [current layout-shift and long-task data](final-excellence/performance.json) covers the separately measured production preview. Readiness includes route-specific checks and varies with local load.

| Route | Median readiness before → after | Median JavaScript requests | Median JavaScript bytes before → after | Median long tasks before → after |
| --- | ---: | ---: | ---: | ---: |
| Dashboard | 1,271 → 1,336 ms | 41 → 41 | 498,732 → 498,403 | 1 → 0 |
| Budget | 1,342 → 1,326 ms | 39 → 39 | 319,426 → 319,151 | 0 → 0 |
| Studio | 2,481 → 2,180 ms | 84 → 85 | 539,048 → 537,398 | 4 → 5 |

Vite still reports the 546.41 kB minified chart chunk, 186.99 kB gzip. The separate InvitationEditFeature chunk moved from 239.14 to 223.68 kB minified. These observations describe a local fixture run.

## Review and tools

Koupreng Premium UX and Anthropic Frontend Design informed the composition and Khmer hierarchy. UI/UX Pro Max informed contextual validation and progress. The work retained existing motion tokens and reduced-motion behavior, using Emil’s guidance for immediate feedback and short state transitions. The independent Oil UI screenshot review and mobile walkthrough caught the faint dashboard actions, the dark Khmer error color, the overly large blank artwork fallback and the premature cover-upload failure message. Each received an implementation change and focused retesting. GStack’s design-review rubric informed the visual follow-up, with browser work run through the local Playwright suite. [Interface interaction references](https://60fps.design/) · [Familiar mental models](https://lawsofux.com/jakobs-law/) · [WCAG error identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html)

The existing logo, typography, colors and real preview made a new brand package, a mock product demo and engineering motion drawings inapplicable. Impeccable and Taste guidance was considered for density and hierarchy. The owner’s named ZIP and reference screenshot were unavailable at the supplied local locations, so the rendered baseline informed the comparisons. No external design assets or vendor skill updates were required. Awwwards was not used as design evidence.

## Protected source

The [SHA-256 inventory](protected-files.sha256) and [comparison results](protected-verification.json) cover 1,890 files, with zero mismatches against the verified baseline. The set includes template artwork, template engines and registry, preview protocol, fonts, branding, authentication, payments, Admin, backend, Telegram, infrastructure and contracts. The browser traffic check separately verifies dashboard-only chart-engine loading.

Publication, CI and deployment remain outside this local handoff. The checks use Chromium fixtures and do not establish production readiness, physical-device behavior or full WCAG conformance.
