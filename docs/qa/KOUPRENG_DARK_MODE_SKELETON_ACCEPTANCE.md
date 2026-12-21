# Koupreng UI upgrade acceptance

The review started from `46091375baf8e294485dd4edc94b072fbc013ed2` on both `main` and the freshly fetched `origin/main`. The implementation builds on Gemini’s commit and reports.

**Partial acceptance.** The revised surfaces passed targeted local coverage. The Studio performance gate and strict Windows WebKit worker credential assertions remain open. Physical-device and production verification are pending.

## Delivered

| Surface | Implementation and evidence |
| --- | --- |
| User event workspace | A three-column header centers verified event identity at tablet and desktop widths. The existing breadcrumb carries identity on phones. All five utility controls fit down to 320 px. The sidebar and mobile dock remain the event navigation. [Header acceptance](KOUPRENG_EVENT_WORKSPACE_HEADER_ACCEPTANCE.md) |
| User homepage | Coordinated forest charcoal canvas, radial illumination, and tonal elevation across the chrome, hero, and lower sections. The renderer and artwork keep their own theme. [Homepage acceptance](KOUPRENG_HOMEPAGE_DARK_MODE_ACCEPTANCE.md) |
| User and Admin themes | The existing providers and bootstraps apply Light, Dark, and System to app chrome and browser metadata. User and SILK OS keep separate preference storage and semantic palettes. [Dark Mode audit](KOUPRENG_DARK_MODE_AUDIT.md) |
| User and Admin loading | Contextual event and Creative Studio placeholders, catalog values reserved until verified, bounded shimmer, reduced motion, and localized status. [Skeleton audit](KOUPRENG_SKELETON_LOADING_AUDIT.md) |

Screenshots are local QA evidence under `docs/qa/evidence/ui-upgrade/`. The repository ignores generated image artifacts. `ui-upgrade.spec.js` regenerates the current key views against production builds with deterministic API fixtures. The dark SILK OS dashboard and delayed Creative Studio are captured at 390 and 1440 px. These captures contain synthetic account and event records and shipped artwork.

## Browser and accessibility coverage

- Chromium measured reflow at 320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, and 1920 px on the event header, homepage, and Admin dashboard. The event title is within 1.5 px of the viewport center when displayed, and the utility cluster stays clear of the logo and title.
- The workspace suite cycles through every declared event module with event data held, verifies two event identities, checks direct nested entry, backward and forward navigation, refresh, and the global catalog of event tools. The browser PWA suite verifies the mobile dock and drawer layering in four projects.
- The User marketing suite exercises Khmer and English Home, Templates, Pricing, and Contact. The Admin browser evidence covers dashboard, user tables, payment filters, and the appearance dialog. The retained Gemini audit lists additional routes and overlays. A full four-way language and theme matrix for every populated Admin and User route was not completed. Public demo with an actual browser renderer is visible in the screenshots, and the theme test verifies its template identity and canvas.
- Targeted Axe scans cover the event header, homepage header and hero copy, SILK OS appearance dialog, Studio loading, event data loading, and Admin receipts. Native focus and keyboard operation were exercised by existing browser tests. Manual screen-reader verification and full WCAG 2.2 AA conformance are pending. [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- Representative solid-color pairs measured from the tokens were 16.89:1 for homepage ink on the forest canvas, 6.99:1 for muted copy on that canvas, 9.68:1 for the gold action’s label, 10.47:1 for the gold focus ring against the raised forest surface, 4.50:1 for the User control border against its elevated surface, 6.31:1 for muted SILK OS text on its inset surface, and 6.22:1 for the ceremonial loading status on ivory. Gradient and artwork states were also visually reviewed.
- Source and interaction review used existing Koupreng art direction, UI/UX Pro Max, Frontend Design, and the GStack visual QA pass. Animation and loading review used Vercel React, Emil Kowalski, and WCAG Audit Patterns. Playwright and Koupreng QA exercised the two production builds. Stageshow, Dimensional Drawing, Oil UI, Brand Identity, Taste, Impeccable, and the Awwwards companion/MCP were considered. The work used current product screens and existing brand direction, with no commissioned showreel, anatomy sheet, alternative identity, or third-party design assets. [60fps Design](https://60fps.design/) · [Law of Common Region](https://lawsofux.com/law-of-common-region/)

## PWA and privacy

User and Admin retain their separate service workers and cache namespaces. The browser suite exercised offline shell, reconnect, standalone media emulation, one-time installation prompts, update consent and logout cleanup. The strict WebKit checks still received cookies on public asset and waiting worker precache requests. The current result matches the failure class reported in the earlier [V8.9 acceptance](KOUPRENG_V89_ULTRA_FAST_STUDIO_ACCEPTANCE.md). A physical installed PWA and its native status bar are not represented by browser emulation.

## Executed checks

| Check | Result |
| --- | --- |
| `npm run lint` and `npm run build` from each application | **PASS.** User build retained Vite’s existing large-chunk advisory. |
| Admin `npm run test -- --maxWorkers=2` | **PASS.** 223 tests in 44 files. Some happy-dom fixture asset requests logged connection warnings. |
| User `npm run test -- --maxWorkers=2` | **PASS.** Final run passed 2,306 tests in 293 files. An earlier run failed one intermittent Khmer Welcome Hub assertion. It passed the targeted rerun and the final full run. |
| `npm run test:e2e -- ui-upgrade.spec.js skeleton-loading.spec.js v90-workspace.spec.js marketing-pages.spec.js phase3-navigation.spec.js --workers=2` | 87 passed, 3 skipped by project, and 16 failed in this run. Two pending-Guests checks used their previous dashboard expectation when collected. The targeted rerun verified the new Guests placeholder in both projects. The other 14 are the same seven legacy navigation/marketing cases repeated in desktop and mobile projects. The seven failed again on an archived production build of `46091375`, including 256/72 px sidebar assertions against the existing 264/80 px layout, sidebar state and drawer geometry, overview tool count, and a stale homepage sample selector. |
| Targeted Chromium rerun across the same specs | **PASS.** 16 passed and two intentional duplicate skips. The final homepage footer change was then rechecked separately, 2/2. |
| `batch12-route-content.spec.js` against production previews, selected template and invitation routes, User `/app/*`, and canonical Admin routes | 57 passed and one dashboard chart assertion reproduced on `46091375`. The test was checking inside a closed Analytics disclosure. It now opens Analytics and keeps the chart and link assertions. That case passed in both Chromium projects. |
| `npm run test:e2e -- ui-upgrade.spec.js --workers=1` | **PASS.** Nine passed, with one intentional duplicate skip. Both Chromium projects verified the dark pending Creative Studio editor, Axe, overflow, and the source-shaped editor after the chunk was released. |
| `npm run test:e2e -- --config=playwright.v84.config.js v8-pwa-audit.spec.js v84-worker-updates.spec.js --workers=1` | 31 passed. Four compact-header assertions from the earlier build passed when rerun with the corrected header and direct theme-control selector. **PRE-EXISTING FAILURE.** Windows WebKit returned `[true]` instead of `[false]` for the public asset and waiting worker precache cookie checks. |
| `git diff --check` | **PASS.** Windows reported line-ending normalization for some existing files. |

The User readiness test recorded zero CLS during one forced loading transition and 1,779 ms from release to Studio visibility. This test covers the transition. The separate lab below measures cold startup and preview.

## Studio performance

Five cold trials per build used Chromium 156.0.8078.4, 390 × 844, 4× CPU throttling, and 150 ms / 200 kB/s network emulation under the existing `measure-studio.mjs` fixture. Times are medians with ranges in milliseconds.

| Metric | `46091375` | UI upgrade | Candidate rerun |
| --- | ---: | ---: | ---: |
| Cold LCP | 6,352 [6,196–7,068] | 6,668 [6,088–7,788] | 6,624 [6,048–6,908] |
| Cold preview readiness | 4,657 [4,489–4,727] | 4,806 [4,641–9,813] | 4,939 [4,535–10,136] |
| Cold preview interaction | 312 [280–392] | 360 [248–792] | 336 [272–800] |
| Maximum cold preview frame gap | 271 [255–354] | 322 [221–729] | 299 [203–728] |
| Cold CLS | 0.0003 [0–0.0003] | 0.0000 [0–0.0003] | 0.0000 [0–0.0003] |
| Bytes before preview | 1,019,957 | 1,021,159 | 1,021,222 |

Both runs include their cold preview outliers. **FAIL.** CLS remained low, while the preview and interaction targets were missed and several candidate medians remained slower on repeat. The repeat predates the final public template fallback adjustment. Raw lab samples are kept locally under `output/ui-upgrade-studio-lab/`.

## Publication

GitHub ruleset `29176985` (`main-owner-only`) applies an update restriction and requires an approved pull request to `main`. The brief requires work directly on `main` and forbids using a feature branch or bypassing branch protection. `gh ruleset view 29176985` and `gh api repos/KoeurngVireakk/Koupreng-invitation_project/rules/branches/main` confirmed these rules. Publication requires a permitted PR branch and review.
