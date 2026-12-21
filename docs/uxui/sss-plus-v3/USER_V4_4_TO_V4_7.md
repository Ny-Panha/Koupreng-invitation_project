# Frontend User V4.4–V4.7

**Owner review** `OWNER_VISUAL_ACCEPTANCE_PENDING`

The working tree started clean on `main`. Local HEAD, the tracking ref and GitHub main all resolved to `74ee9d597b120d52a2ea591fb71468f8a10cd042`. V4.3 supplies the existing wizard, Studio persistence and preview, financial ledger, operational navigation and dashboard chart boundary. During the host pause, `main` advanced to `7690390d76a39a3c443929a082688d876676cb46` through a README-only change. The checkpoint is its parent. The local and remote refs agree and the intervening commit contains zero Frontend User changes, so both production-preview builds remain valid for this verification.

## Source-based gap matrix

| Requirement | Existing implementation | Evidence | Gap | Risk | Proposed change | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| V4.3 dashboard | Lazy RSVP composition in the event dashboard | Dashboard feature and chart boundary test | Current local resource and visual evidence needed | Chart code on operational routes | Retain design and remeasure | Import boundary and Chromium resource requests |
| V4.4 design selection | Catalog search, filters, favorites, renderer checks and entitlement confirmation | TemplateChooser and InvitationForm | Pending selection can outlive a closed library. Collapsed filters hide active constraints and retry feedback can fall outside the dialog | Surprising template changes or apparently missing designs | Keep confirmation in its dialog, surface active filters and inline errors, scope favorites to the signed-in account | Component and browser selection, dismissal and filter regressions |
| V4.5 recoverable steps | Five steps backed by a session checkpoint | EventCreatePage and wizardSteps | Review can reopen after refresh while its required local cover file is gone. Enter in text fields lacks an associated submit control | Late validation and an unclear recovery path | Show the cover requirement on the restored step with a direct action to its picker. Associate the primary action with the form | Refresh, retained values, Enter, existing duplicate and cover retry tests |
| V4.6 shared interaction | One stacked portal dialog and common search | Modal and SearchInput | Dialog Escape can consume keyboard events already handled by an inner control | Dismissal or lost input while operating a nested widget | Honor composed keyboard intent and verify focus | Modal and browser keyboard tests |
| V4.7 attendance | Server-backed scan and action outcomes | useCheckInDesk and InvitationCheckInPage | Empty server response can fall back to a local attendance object. Gift failure can replace the confirmed scan with an invalid-ticket result | False attendance or duplicate attempts at the desk | Require server acknowledgment and retain confirmed attendance after gift failure | Empty response, distinct failures and partial success regressions |
| V4.7 RSVP and financial reports | Server RSVP statuses and filtered ledger | RSVP hook, financialReport and V4.3 financial semantics | RSVP can present absent status and party size as pending and zero | Misstated guest counts | Surface unknown values in the RSVP views and export. Verify the existing financial ledger and exports | Missing and zero-value RSVP counts, report totals, currency and export regressions |

## Delivered changes

### V4.4 Invitation Studio

The template library shows how many refinements are active on the collapsed filter control. Clearing filters returns keyboard focus to search. A single result presents the real template artwork alongside its actions on desktop. The selection request keeps the library open, blocks duplicate confirmation and reports recoverable failures beside the primary action. Favorites and the provisional selection follow the account’s library lifetime. Speculative preview requests can be cancelled without raising an unhandled error in Studio. The existing renderer, catalog identity/access checks and Studio writer remain the authority for the selected design and its save.

### V4.5 Event wizard

The primary footer button submits the existing form so Enter follows the same validation as a click. A draft restored past Essentials can stay on its saved step and offers an explicit jump to the cover picker. The cover remains memory-only. The requirement is visible above the form fields and the picker labels use existing light and dark tokens. Validated step transitions land below the fixed header so review starts at its heading.

### V4.6 Shared interactions

The shared modal honors Escape already handled by an inner control, includes a closed disclosure’s summary in its Tab order, skips collapsed content and answers all dismissal methods consistently while a request is in flight. The shared record summary aligns its numeric heading with the values and underlines selectable rows. These are consumer-level uses of existing semantic tokens. The token definitions, host navigation, notification entry points and route boundaries retain their established implementations.

### V4.7 Event operations

The check-in desk requires an acknowledged server record for a server invitation. It distinguishes unrecognized tickets, tickets for a different event, loss of connection, duplicate check-ins and a response that fails to confirm the write. When attendance succeeds and an optional gift fails, the receipt remains confirmed and the gift amount stays in the confirmation dialog for review and retry. Closing a filled gift entry asks before discarding it. The desk displays unassigned tables explicitly and uses the intended two-column metrics at phone widths.

RSVP table, wishes and ledger share the status interpretation. Missing counts stay absent in the table and CSV. Explicit zero is preserved. A confirmed-attendee total uses the server aggregate or a complete set of known confirmed party sizes. The dashboard retains its chart and the financial ledger continues to use the V4.3 integer arithmetic and filtered export dataset.

## Operational review

| Surface | Current authority and behavior reviewed |
| --- | --- |
| Guests and RSVP | Invitation guest lists and dashboard queries own counts and filters. RSVP permissions still govern editing and deletion. |
| Seating | Invitation-scoped table and assignment services remain responsible for uniqueness, capacity and conflicting changes. |
| Check-in, attendance, tickets and QR | Scan results and attendance lists remain invitation-scoped. Ticket export and QR decoding are covered by the existing ticket suite. |
| Gifts, budget and reports | Planning API records drive gift and expense entry. The active-event report uses the existing cash-basis model, currency-specific totals, CSV and A4. |
| Payments and subscriptions | Payment history, provider status and subscription presentation still use the trusted verification and entitlement contracts. |
| Delivery, notifications and wishes | Existing delivery and notification status data power the filters and actions. RSVP wishes now show the same status and Cambodia timezone as the replies table. |
| Profile and assistant | The account route uses the existing profile and password contracts. The event assistant route retains its existing capability and scope. |

## Design and review

The implementation used Koupreng Premium UX with the original Anthropic Frontend Design and Emil design engineering skills. UI/UX Pro Max informed the progress, validation and retained-input checks. Koupreng QA Release, Playwright and WCAG audit guidance drove verification. Impeccable’s incumbent refinement guidance and the GStack Operate review criteria were applied to the existing system. The independent reviews used Oil UI's visual and UX protocols with isolated reviewers.

| Collection | Locally verified revision | Application |
| --- | --- | --- |
| Anthropic Frontend Design | `e4bb5d960d87126ff3b3a8af1a104b7db67560ba` | Template artwork hierarchy, task copy and visible confirmation actions |
| Emil | `64eb3deb9a5fbfa041faf783e0bc3fd635872e9c` | Focus-first step transitions and reduced-motion-safe interactions |
| UI/UX Pro Max | `11ca2b3bdd555649f278ee348c32a9302b24dcf1` | Multi-step validation, recovery and task visibility |
| Oil UI | `82464b1ef8ff41808497642dba5342852ced70ae` | Independent screenshot review and real mobile Chromium walkthrough |
| Impeccable | `2fc5e1459efbbf06d92c7306517c286bf12490cf` | Incumbent token use, contrast and visual hierarchy |
| GStack | `306ff23b9d2bd7951b7f6c408c7376f3237520c9` | Final Operate review with Playwright fixture previews. Full GStack commit/fix runner omitted to retain owner publication scope and fixture isolation. |
| Brand Identity | `af7ba40fe067b8b4aaeb2af90ed6c8996d014791` | Installed description reviewed. Existing identity remains the design authority. |
| Taste Skill | `952435f63acece7d2fcb4b4d3c1786c1c43603e0` | Installed description reviewed. Marketing-scale treatments do not fit the authenticated workflows. |
| Stageshow and Dimensional Drawing | `299140fafd08df55a9c234e610c3f64af3f45531`, `5c457437c8c83524308aad3b7443e81adcc13153` | Installed descriptions reviewed. Real browser evidence serves the requested operational product review. |
| Awwwards companion and MCP | `d32273727c6d882b639ec46b669d1e04343ffcf1`, `c1f85fb7d33c2330ae9c16c3362bceca408be01f` | Offline index reported zero entries and an upstream HTTP 403. Product references came from the shipped frontend. |

Progress and the primary action reflect the actual current step. Focus must remain visible around sticky headers and footers. The motion review favored immediate step navigation and explicit action feedback. [Laws of UX](https://lawsofux.com/goal-gradient-effect/) · [W3C Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) · [60fps.design](https://60fps.design/)

### Independent review and corrections

| Route, state and evidence | Impact | Correction |
| --- | --- | --- |
| Template library, one result, 1440 px. The independent reviewer saw Preview and Select under the sticky confirmation footer in both themes and languages. | Moderate | The single result now uses a horizontal card with shorter artwork on desktop. |
| Wizard Essentials and Review, 390 × 844. The independent walkthrough measured the Review heading at y = −145 with either motion setting and observed the fixed header clipping Essentials. | Moderate | Normal step transitions align the section under the header. The cover picker and field errors keep explicit focus destinations. |
| Wizard cover picker, phone, both dark locales. Axe flagged fixed dark text on the dark surface, and the screenshot reviewer measured low contrast on the active step badge. | Moderate | Both now consume existing semantic foreground/action tokens. |
| Check-in, 390 and 1440 px. The reviewer found cramped mobile metrics and placeholder overlap on desktop. | Moderate | The two-column phone metrics now win the CSS cascade. The search uses its shared spacing, and the manual check-in action uses existing action tokens. |
| RSVP ledger, numeric totals and actions. The visual reviewer found the count header offset from its values and status action labels hard to distinguish. | Low | Right-align numeric headings and underline selectable status rows. |

The separate Oil UI agents `visual_review` and `ux_review` inspected current Chromium evidence. The UX reviewer operated the Birthday wizard at 390 × 844 with synthetic HTTP fixtures, selected the free Event Essential design and reached Studio after one acknowledged create. Returning to My Events showed the new private draft. The final keyboard test checks both Essentials and Review land below the fixed header. [Intermediate review position](evidence/v47/independent-wizard-review-390.png) · [Acknowledged fixture creation](evidence/v47/independent-wizard-created-390.png)

## Verification and evidence

The [gallery](evidence/v47/index.html) compares production Chromium captures from V4.3 and this working tree. The [manifest](evidence/v47/capture-manifest.json) lists each route, viewport, language, theme, fixture, timestamp and SHA-256. The [verification results](evidence/v47/verification.json) and [responsive and accessibility matrices](evidence/v47/responsive-accessibility.json) record the results. [Performance evidence](evidence/v47/performance.json) includes the local preview measurements and their conditions.

The preflight ran `git status --short --branch`, `git branch --show-current`, `git rev-parse HEAD origin/main`, `git remote -v`, `git log -8 --oneline --decorate`, `git ls-remote origin refs/heads/main` and `git rev-parse '74ee9d59^{commit}'` from the repository root. The final patch was inspected with `git -c core.safecrlf=false diff --check`. The initial and final SHA-256 lists used `Get-FileHash -Algorithm SHA256` on all 659 tracked Frontend User files in the protected scope, including the full template tree and public directory. All hashes match. [Changed-file inventory](evidence/v47/files-changed.json)

Baseline and final unit suites used `npx vitest run --maxWorkers=2 --reporter=json --outputFile=../../output/modernization-v47/baseline-unit.json` and `npx vitest run --maxWorkers=2 --reporter=json --outputFile=../../output/modernization-v47/vitest-release.json` in `apps/frontend-user`. The repository source lint ran with `node scripts/qa/lint-user-source.mjs`. Browser test files were linted with `node node_modules/eslint/bin/eslint.js tests/e2e/excellence.spec.js tests/e2e/signature.spec.js tests/e2e/v47-workflows.spec.js`. A final focused lint covered the Studio prefetch helper as well. `npm run analyze:deps` and `npm run build` ran in Frontend User. The app has no standalone TypeScript check script.

The baseline uses the existing V4.3 suite and a dedicated baseline build with `npm run build -- --outDir ../../output/modernization-v47/baseline-dist`. The paired baseline capture used `SIGNATURE_URL=http://127.0.0.1:4181`, `SIGNATURE_SPEC=v47-workflows.spec.js`, `V47_BASELINE=1` and `V47_CAPTURE_PATH=../../output/modernization-v47/workflows-before-final` with `npx playwright test --config playwright.signature.config.js --output=../../output/modernization-v47/results-baseline-final --grep 'captures changed'`.

The initial final Chromium run used these PowerShell environment settings and command from `apps/frontend-user`:

```powershell
$env:SIGNATURE_URL = 'http://127.0.0.1:4184'
$env:SIGNATURE_BASELINE_URL = 'http://127.0.0.1:4181'
$env:SIGNATURE_BASELINE_DASHBOARD_CHART = '1'
$env:SIGNATURE_SPEC = 'excellence.spec.js,modernization.spec.js,studio-tickets.spec.js,premium-user-redesign.spec.js,signature.spec.js,v47-workflows.spec.js'
$env:EXCELLENCE_OUTPUT = '../../output/modernization-v47/release'
$env:V47_CAPTURE_PATH = '../../output/modernization-v47/workflows-release'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = '../../output/modernization-v47/playwright-release.json'
npx playwright test --config playwright.signature.config.js --workers=2 --output=../../output/modernization-v47/results-release --reporter=list,json
```

The host pause interrupted that run after 27 scenarios passed. On resume, both previews used the same build files and ports. The unfinished scenarios were run in separate invocations with isolated results directories:

```powershell
# Same preview and paired-baseline settings as above.
$env:SIGNATURE_SPEC = 'signature.spec.js'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = '../../output/modernization-v47/playwright-resumed-signature.json'
npx playwright test --config playwright.signature.config.js --output=../../output/modernization-v47/results-resumed-signature --grep 'responsive navigation, charts|bounded production-preview|zoom-equivalent reflow|collection status summary' --reporter=list,json

$env:SIGNATURE_SPEC = 'studio-tickets.spec.js,v47-workflows.spec.js'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = '../../output/modernization-v47/playwright-resumed-workflows.json'
npx playwright test --config playwright.signature.config.js --workers=2 --output=../../output/modernization-v47/results-resumed-workflows --reporter=list,json
```

The browser suite includes the existing V4.3 persistence and preview assertions, exact currency and filtered A4/CSV regressions, QR decode tests, 200%/400% CSS reflow equivalents, keyboard focus and a broader check that operational and account routes request zero ECharts assets. The changed workflows cover 320, 375, 390, 430, 667 landscape, 768, 1024, 1440 and 1920 CSS pixels in Khmer and English, light and dark, with reduced motion represented.

Final results were 2,028 unit tests in 268 files and 43 Chromium scenarios across the original and resumed runs. The two responsive matrices cover 360 cases with zero horizontal overflows and 44 scoped Axe scans with zero violations. Source lint, E2E lint, dependency analysis, production build and diff whitespace checks passed. The 18 operational and account route visits made no requests for the dashboard chart engine.

Earlier verification found an outdated capture path and a scan-input locator targeting a numeric field. The V4.3 gallery was restored to its original bytes and current captures use a version-specific output directory. Early parallel Playwright processes also collided in the default trace directory, and one reflow test assumed port 4177. Its context now uses the configured preview URL, and subsequent parallel invocations used distinct trace paths. A later run exposed a real unhandled speculative CSS import during Studio navigation. The prefetch helper now settles cancelled requests and a browser regression exercises that path. Impeccable identified two side-border advisories in wizard CSS. Both are present in the V4.3 checkpoint.

The production build retains the existing lazy ECharts chunk warning at 546.41 kB minified and 186.99 kB gzip. The chart engine is isolated to the event dashboard. In the paired local benchmark, median readiness was 1,269 → 1,410 ms on the dashboard, 958 → 1,242 ms on budget and 2,515 → 2,417 ms in Studio. Each route used three cache-disabled fixture samples per build. The results varied by route and reflect the local test setup. Physical devices, live QR hardware, native browser zoom, assistive-technology user testing and live providers remain outside this verification. Browser fixture coverage does not certify field performance, physical-device frame rate or complete WCAG compliance.

The verified upgrade covers Frontend User, its tests, and this handoff. Local verification finished on `main` at `7690390d`, before the owner authorized publication to GitHub `main`. The verification JSON and inventory record that local checkpoint. Production deployment remains outside this publication.
