# Homepage invitation categories

Scoped request: replace the wedding-only discovery section with categories for all existing invitation types. This is a feature fix, not completion of master-scope phases 07 or 09. Baseline revision: `e04e1499`, with existing unrelated login edits preserved.

## Coverage and behavior

| Scope ID | Route/state | Result |
| --- | --- | --- |
| INV-CAT-01 | `/`, all events | Includes the entire public catalog, including templates without the featured flag. The first four cards represent different supported event types where available. |
| INV-CAT-02 | `/`, event categories | Visible Khmer/English buttons: All Events, Wedding, Housewarming, Engagement, Birthday, Anniversary, Corporate, Other. Buttons expose their pressed state and work with keyboard input. |
| INV-CAT-03 | `/`, pagination | Show more reveals four additional designs at a time; changing categories resets the visible count. |
| INV-CAT-04 | `/templates?eventType=…` | Explore the collection preserves the selected event type. Existing marketplace search, sort, price, style, and language controls remain. |
| INV-CAT-05 | Loading/error/empty | Existing skeleton, demo-only fallback, retry, empty category and clear-filter recovery retained. Demo fallback now includes all local designs. |
| INV-CAT-06 | Known/unknown metadata | Uses declared supported event types; legacy local templates use their verified local identity. Unknown designs appear under All Events without being guessed compatible with every event. |
| INV-CAT-07 | Engagement preview | Allows existing local `/invitations/…` poster paths through the same fallback URL validation as other local asset folders. No renderer, asset, or identity was replaced. |

The local public API currently returns nine active records. `engagement-elegance` is dedicated to Engagement; `event-essential` declares Birthday, Anniversary, Corporate, Engagement, Other, and Wedding support. No dedicated Birthday template was created, and no catalog records were edited. Homepage category selection is local UI state and resets to All Events on reload; the marketplace handoff uses its existing URL state.

## Evidence

- [Before, desktop](evidence/invitation-categories/before-en-1440.png): same fixture catalog produced four wedding cards and a wedding-specific heading.
- [After, desktop](evidence/invitation-categories/after-en-1440.png), [Khmer phone](evidence/invitation-categories/after-km-390.png), [Khmer tablet](evidence/invitation-categories/after-km-768.png): mixed categories, pagination and localized controls.
- [Live local catalog, desktop](evidence/invitation-categories/live-en-1440.png), [Khmer phone](evidence/invitation-categories/live-km-390.png): real local API data, without fixture catalog substitution.
- [Fixture results](evidence/invitation-categories/after-results.json) and [local API flow results](evidence/invitation-categories/live-results.json).

The fixture Birthday record is intentionally test-only. Screenshots with `after-` use fixture data; those with `live-` use the running local API. Header/skip-link visibility is suppressed only during screenshots to avoid fixed header overlays in tall element captures. Application styles are unaffected by this capture setting.

## Commands and results

Run from the repository root unless a working directory is specified.

| Command | Actual result |
| --- | --- |
| `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4173 --strictPort` (cwd `apps/frontend-user`) | Temporary QA dev server started; stopped after verification. Existing port 5173 server left running. |
| `node scripts/qa/capture-home-invitation-categories.mjs before` | PASS, baseline screenshot and JSON. |
| `npm --prefix apps/frontend-user test -- src/features/marketing/HomeFeature.test.jsx src/features/templates/Phase09Templates.test.jsx src/features/templates/components/TemplateMarketplaceModernization.test.jsx src/features/templates/UnifiedTemplateEcosystem.test.jsx src/features/templates/model/templateFirstPagePreviews.test.js` | PASS: 5 files, 29 tests; 6.67 seconds. Happy DOM logs iframe-loading-disabled warnings; browser checks cover the affected actual UI. |
| `npx eslint src/features/templates/components/TemplateGrid.jsx src/features/templates/components/TemplateFirstPageStage.jsx src/features/marketing/HomeFeature.test.jsx src/features/templates/UnifiedTemplateEcosystem.test.jsx` (cwd `apps/frontend-user`) | PASS, exit 0. |
| `node scripts/qa/capture-home-invitation-categories.mjs after` | PASS: EN/KM at 320, 390, 768, 1440; no collection overflow; zero scoped Axe violations in all eight combinations. Dark-mode category controls also have zero violations in both languages. Keyboard Enter selects Engagement; pagination and reload tested. Reduced-motion layout and normal-motion dark control state exercised. |
| `node scripts/qa/capture-home-invitation-categories.mjs live` | PASS in EN/KM: Birthday displays Event Essential; category link opens the filtered marketplace; Engagement poster visible. Screenshots at 390/1440. Read-only local catalog flow. |
| `Invoke-RestMethod -Uri http://127.0.0.1:5173/api/v1/templates -TimeoutSec 15` | PASS; inspected only public codes/status/supported event types. |
| `npm --prefix apps/frontend-user run build` | PASS twice; final build 15.84 seconds. Existing >500 kB chunk warning remains (`vendor-three`: 885.43 kB, 236.95 kB gzip); build also reports plugin timing diagnostics. |
| `node --check scripts/qa/capture-home-invitation-categories.mjs` | PASS. |
| `git diff --check` | PASS. |

Final logs are in `output/home-invitation-categories-{vitest,build,browser,live}.log`.

Earlier failures, resolved:

- Initial four-file test run: 24 passed, 1 failed. `UnifiedTemplateEcosystem.test.jsx:78` expected `Standard Catalog Design` to be absent. That old featured-only assertion was updated for the requested all-catalog behavior; final 29-test run passed.
- Initial inline browser capture could not launch the absent managed browser: `Executable doesn't exist at …/chromium_headless_shell-1248/…/chrome-headless-shell.exe`. Captures use installed Chrome through Playwright's `channel: 'chrome'`; no browser download required.
- First Axe capture failed with `Error: Please use browser.newContext()` at `AxeBuilder.analyze`. The harness now creates an explicit context; subsequent checks passed.
- Added dark check found `color-contrast`: white active-button text on `#d8b875`, ratio 1.9:1. The new control now uses the matching semantic action/on-action token pair. Final dark checks passed.
- Some initial `rg` commands using shell-expanded wildcard paths failed on Windows (error 123); searches were repeated using explicit files/directories. A lookup for a nonexistent `Header.css` was unnecessary; theme values were verified from the live token and marketing CSS sources.

## Preservation, performance and limits

No auth, entitlement, checkout, price, currency, template IDs, JSON serialization, preview messaging protocol, database, migration, or existing template artwork changes. No new dependencies. Initial homepage card count remains four; additional cards mount only on request. Existing lazy poster behavior remains. Final templates bundle: JS 20.33 kB / 7.05 kB gzip; CSS 13.50 kB / 2.95 kB gzip. No comparable baseline bundle or field Core Web Vitals measurements were taken, so this is not a performance certification.

Automated accessibility checks are scoped to the collection and new dark category controls. Physical devices, screen readers, Firefox/WebKit, all zoom modes, and full-site dark accessibility are not certified by these checks. No production deployment, commits, or pushes were performed. Revert the five changed frontend files plus this task's harness/evidence to undo this feature; preserve the unrelated login changes.

## Design collection review

Implementation phase: primary `koupreng-premium-ux`, supporting `frontend-design` and `ui-ux-pro-max`. Verification phase: primary `koupreng-qa-release`. Local UX search: `python .agents/skills/ui-ux-pro-max/scripts/search.py 'category filter selected state keyboard' --domain ux`; relevant results covered native button semantics, pressed state, focus, and wrapping chips. Existing semantic palette, type, art, and card layouts retained.

| Collection from DESIGN.md | Applicability/availability |
| --- | --- |
| GStack | Planning/review/browser QA applicable; original collection unavailable in exposed skills. Source review and repository Playwright/Axe verification used. |
| Emil Kowalski | No new motion/choreography introduced; original collection unavailable. Existing reduced-motion behavior preserved. |
| UI/UX Pro Max | Available and applied: accessible wrapping category controls and keyboard interaction. |
| Frontend Design | Available and applied: preserve existing art direction, change discovery vocabulary and controls only. |
| Stageshow | Product demo production outside scope; original collection unavailable. |
| Impeccable | Targeted critique applicable; original collection unavailable. Screenshots inspected directly. |
| Dimensional Drawing | A separate measured drawing is unnecessary for these existing-style controls; original collection unavailable. Controls use 44px minimum height and wrapping layout. |
| Oil UI | Alternative visual directions outside this focused functionality change; original collection unavailable. |
| Taste Skill | Browser quality review relevant; original collection unavailable. Direct visual inspection completed. |
| Brand Identity | No brand/logo/type exploration requested; original collection unavailable. Existing brand retained. |
| Awwwards companion | Local companion available, but new visual inspiration/cinematic design not required for this catalog fix. |
| Awwwards MCP | No configured research tool exposed. External reference research would not resolve the catalog selection defect. |

Collections reconsidered at final review; no third-party UI component or artwork adopted.

## Follow-up: balanced card rows

User request: align the uneven card details/buttons shown in the follow-up screenshot. Scope `INV-BAL-01`: homepage collection cards only. The existing skill/collection review above still applies: premium UX primary and frontend design support, then QA release verification; no new visual identity, motion, research, or external assets required.

Added a scoped CSS rule at 640px and wider: cards fill their existing reveal wrappers, titles reserve two text lines without clipping longer titles, access labels take the remaining vertical space, and the full-demo link has a consistent separate row. Mobile cards keep their existing stacked layout. No JSX, data, actions, categories, permissions, prices, or template renderers changed in this follow-up.

At 1920px/Khmer, the before measurement showed a 32.30px difference between action-row positions. After: all four cards are 955.69px tall and the action rows share the same Y coordinate (0px spread). [Before](evidence/invitation-balance/before-km-1920.png), [after](evidence/invitation-balance/after-km-1920.png), [phone](evidence/invitation-balance/after-km-390.png), [tablet](evidence/invitation-balance/after-en-768.png), [measurements](evidence/invitation-balance/balance-results.json).

Commands actually run for this follow-up:

- `node scripts/qa/capture-home-invitation-categories.mjs balance`: PASS against the local API on port 5173, EN/KM at 320, 390, 600, 639, 640, 768, 1024, 1199, 1200, 1440, and 1920. All 22 combinations have no card overflow and less than 1px difference in card height/action position within each visual row. Zero scoped Axe violations at 1440 in both languages. Screenshots at phone/tablet/desktop widths; reduced motion enabled.
- `npm --prefix apps/frontend-user test -- src/features/marketing/HomeFeature.test.jsx src/features/templates/components/PublicTemplateCard.test.jsx`: PASS, 11 tests in 2 files, 17.79 seconds. Existing Happy DOM iframe-loading-disabled warnings remain.
- `npm --prefix apps/frontend-user run build`: PASS, 3.57 seconds; existing >500kB chunk warning remains.
- `node --check scripts/qa/capture-home-invitation-categories.mjs` and `git diff --check`: PASS.

The before capture/measurement used an inline Playwright script before the CSS edit; retained in `evidence/invitation-balance/before.json`. Follow-up logs: `output/home-invitation-balance-{browser,vitest,build}.log`. No failed validation runs in this follow-up. No new media/JS/dependency runtime cost; no field performance claims. Physical devices, screen readers, and dark-mode rendering were not rerun for this layout-only follow-up. Existing unrelated edits and the preceding category work were retained. No commits, pushes, or deployment.
