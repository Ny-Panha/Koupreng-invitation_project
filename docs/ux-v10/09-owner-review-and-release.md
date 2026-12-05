# Owner review

## V10.1 review checkpoint · 5 December 2026 ICT

**Owner visual acceptance is pending.** The V10.1 review branch is `codex/koupreng-v10-silk-os`, based on `1e1a39d9133add435a43501fa30ae0f86d1f29fd`. Work and tests ran in the isolated `D:/Koupreng-silk-os-v101` worktree. The local production preview serves the [Admin sign-in](http://127.0.0.1:5184/login). Normal sign-in requires the local backend. A separate local Chromium review window opens on Dashboard with fictional data. Its API fixtures stay in that browser session.

### Review materials

- [Pass A baseline captures](evidence/v10.1/a-baseline), [Pass B interaction captures](evidence/v10.1/b-interaction) and [Pass C owner-review captures](evidence/v10.1/c-owner-review).
- [Dashboard](evidence/v10.1/c-owner-review/dashboard-en-light.png), [mobile customer directory](evidence/v10.1/c-owner-review/customers-km-dark.png), [Create customer](evidence/v10.1/c-owner-review/create-customer-en-light.png), [Manage plan](evidence/v10.1/c-owner-review/manage-plan-en-light.png) [Report Center](evidence/v10.1/c-owner-review/reports-en-light.png) and the [command palette](evidence/v10.1/c-owner-review/command-palette-en-light.png).
- [Creative Studio](evidence/v10.1/c-owner-review/studio-en-light.png), [opening timeline](evidence/v10.1/c-owner-review/studio-opening-interaction.png) and [Studio interaction clip](evidence/v10.1/c-owner-review/studio-interactions.webm), [full cover-to-content journey](evidence/v10.1/c-owner-review/studio-full-journey.webm) and [revealed invitation content](evidence/v10.1/c-owner-review/studio-journey-content-en-light.png).

The pages ran in a local browser against fictional API fixtures. The Studio frame loaded the shipped Frontend User renderer and the Royal Botanical Heritage invitation document. The clips contain no customer credential handoff. The temporary-password lifecycle was verified through local MySQL and servlet tests.

### Three design passes

| Pass | Before | After | What to inspect |
| --- | --- | --- | --- |
| A · Composition | Desktop rail, repeating count cards and four-column Studio chrome competed with the work. | The workspace dock gives the page back its width. Dashboard leads with actions, Payments exposes queue states, and Reports separates receipts from operational activity. | Desktop captures under A and C. |
| B · Interaction | Customer settings had a dropdown disconnected from access details. Studio’s left tool rail occupied a separate column and the opening track could only be inspected through a small scrub input. | Customer 360 shows access history, current and scheduled plans, and direct plan choices. Studio combines library tools and layers in one pane, adds keyboard/pointer splitters and supports direct seeking on the opening track. | Manage Plan, Studio opening clip, audit actions and restore focus. |
| C · Consistency and responsiveness | Mobile customer state was hidden horizontally, long toolbar rows reduced the mobile canvas and package quota values had 1.65:1 contrast. | Account rows reflow as a paired details grid, tools use fewer rows and form values use the theme foreground. The API Monitor and command palette use the shared native dialog. Admin navigation hit targets retain 44px at narrow widths. | Khmer dark customer capture and desktop/mobile keyboard checks. |

The design applied proximity and visual grouping to the dock, account details and receipt rows. Status feedback stays beside the affected control, and Studio controls track pointer movement directly. [Laws of UX](https://lawsofux.com/) · [Nielsen’s usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [60fps motion references](https://60fps.design/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

Frontend Design and Koupreng Premium UX guided the first pass. Emil Design Engineering guided interaction. The release pass used WCAG Audit Patterns, Playwright and Koupreng QA & Release in focused phases. The UI/UX Pro Max search informed keyboard focus and responsive checks. The visual critique uses rendered evidence and the local design rubric. GStack’s separate interactive approval and shipping workflows were outside this owner-review checkpoint. Oil UI and Taste Skill were considered during routing. The established SILK OS direction and real-page comparison covered their relevant art-direction tasks. Stageshow and Dimensional Drawing were outside scope because the deliverables are recordings of the working app and full-size browser captures. Existing Koupreng branding and invitation artwork provided the visual identity. The Awwwards companion and MCP were considered for reference research. The retained application direction and the owner’s review supplied the comparison for this round.

### Classification of the 24 failures recorded in the V10 browser log

| Cases | Classification | Verified cause or tracked disposition |
| --- | --- | --- |
| 1 | Obsolete assertion | Expected an arbitrary second-level heading and removed data-notes disclosure. The revised check requires the real report heading, snapshot ID, ledger row and date preset. |
| 2 | Obsolete assertion | Expected an inline composer and removed broadcast copy. The revised check opens the centered composer and verifies the actual one-write broadcast confirmation contract. |
| 3 | Obsolete assertion | Used a generic heading and a row index. The revised check locates the payment audit event by action, checks redaction before and after opening it, and closes it by keyboard. |
| 4 | Obsolete assertion and application defect | Expected the previous monitor heading. Rerunning the current route exposed a visible-name mismatch on the palette button. The accessible name now matches the control text in both languages. |
| 5 | Obsolete assertion and fixture problem | Expected the retired creation title and old template endpoint. The fixture now serves the authoritative Studio contract and draft. |
| 6 | Obsolete assertion | Expected the deleted action URL field and an inline composer. The revised check verifies pending status, absence of an action URL in the request, and bilingual modal reflow. |
| 7 | Obsolete assertion | Expected the retired custom-font dialog. The replacement covers keyboard selection in the invitation font library on a short viewport. |
| 8 | Obsolete assertion and fixture problem | Expected the legacy description-JSON authoring endpoint and one-button publish control. The replacement verifies revisioned draft writes, unchanged catalog identity, reload persistence and authored document fields. |
| 9 | Obsolete assertion | Expected the retired settings tab and browser navigation prompt. The current Studio uses an accessible in-app confirmation before leaving dirty edits. |
| 10 | Obsolete assertion and fixture problem | Fault injection targeted a retired route. It now fails the authoritative draft endpoint and checks that save and publish stay unavailable until recovery. |
| 11 | Genuine application defect | Product input color resolved to a light border token. The quota values use the application’s foreground token, with the focused and bilingual axe checks retained. |
| 12 | Fixture problem | Browse requested the current paginated catalog endpoint while the fixture only provided the list endpoint. The fixture now provides the browse response and catalog version. |
| 13 | Historical fixture problem | Template edit smoke previously returned a legacy template payload instead of the Creative Studio bundle. V10 updated the route fixture. |
| 14, 15, 22, 23 | Historical obsolete assertions | Dashboard canonical routes and legacy aliases expected the previous dashboard composition. The retained V10 route tests verify the real dashboard at the canonical destination. |
| 16, 24 | Historical obsolete assertions | Events and the administrative alias expected a prior route title. The current suite checks the events workspace and the resolved route. |
| 17–21 | Historical obsolete assertions and fixtures | Templates, Notifications, Reports, Operations and Support were checked against prior labels, missing packaged DTOs or retired inline controls. The retained route suite checks current content. |

### Verification completed for V10.1

| Check | Observed result |
| --- | --- |
| Frontend builds and lint | Vite production builds succeeded for Admin and User. Admin ESLint completed successfully. |
| Frontend unit suites | Admin Vitest ran serially with a 10-second per-test timeout and passed 200 tests, including after the command palette update. The final User Vitest run passed 2,183 tests, using two thread workers and a 10-second test timeout. A prior fork-worker run could not start HostNav during concurrent browser testing. Its six tests passed independently and in the final full run. |
| Backend with MySQL and Flyway | Maven completed 815 cases with 781 passed, 34 opt-in skips and no failures. The earlier run exposed a MockMvc CSV header race in the stream test. The repeat covers the same streamed body and async response headers. |
| Customer access | All four disposable MySQL tests passed. Coverage includes concurrent retry with the same grant key, concurrent overlapping schedules, expired temporary credentials and paid-plan priority. The live Chromium journey also passed customer creation, generated password handoff, activation and Basic entitlement checks. Complimentary grants created no payment records. |
| Telegram and contracts | Telegram pytest passed 112 tests, with one existing httpx deprecation warning. Creative contract synchronization and 15 OpenAPI integration cases passed. |
| Product browsers | 13 focused Admin and shared Playwright cases passed on production builds, including bilingual keyboard and accessibility checks. 64 desktop and mobile route-contract cases passed, including catalog browse. Another 18 browser cases passed for Studio accessibility, pane reflow, control labels and contrast. Eight navigation and password-reset cases passed on both Chromium profiles. A further 16 regression cases passed for rapid pane switching, viewport fit, keyboard navigation, resize, guest-renderer handoff and draft autosave. Eight Admin shell cases passed after the target-size and focus changes. Four loading/retry cases and six seating route cases passed their focused desktop and mobile reruns. All seven failures from broad batch 1 passed in a separate 10-case rerun after obsolete assertions and fixtures were repaired. |
| Rendered responsive matrix | 18 route/state entries inspected in English light and Khmer dark at seven widths from 320 to 1,440px. Across 252 viewport measurements the document fit horizontally and emitted no page errors in the fixture matrix. Eight focused WCAG axe scans had zero reported violations. See [English measurements](evidence/v10.1/c-owner-review/checks-en.json) and [Khmer measurements](evidence/v10.1/c-owner-review/checks-km.json). |
| Studio motion | Chromium, Firefox and WebKit passed the pointer and keyboard resize, opening playback, pause, end scrub and Journey readiness checks. The 26.2-second Chromium recording shows the normal-motion reveal through the User renderer and return to Studio. The recording is 25 fps. A 2.5-second headless Chromium Studio sample at 1,440px measured 150 frame callbacks with a 16.8ms p95 interval. Physical-device frame pacing remains unmeasured. [Frame sample](evidence/v10.1/c-owner-review/studio-frame-sample.json). [Resize controls](evidence/v10.1/c-owner-review/studio-resize-controls-en-light.png) |
| Report chart | Keyboard focus revealed the dated count. The chart fit at 310px high at 1,440px, with the date axis visible. [Keyboard chart capture](evidence/v10.1/c-owner-review/report-chart-keyboard.png) |

The GitHub handoff reran 56 critical route checks, 92 Studio and guest cases with two skips, and four mobile purchase cases. The three-engine release suite passed 197 cases on its first run. WebKit reserved seven pixels for the vertical scrollbar in the remaining font-library case. The corrected width assertion checks for horizontal overflow against the usable page width. The focused rerun passed on all three engines.

The report browser harness verified 160 visits across 16 English and Khmer light and dark viewport combinations, with 55 axe scans and five complete report workflows. Independent inspection reopened the browser-downloaded workbooks and CSV and verified three A4 PDFs with embedded Khmer fonts and selectable Khmer text.

### Broader Playwright verification

The suite collected 2,410 cases in 160 files. Each of the 12 batches uses production builds and two workers. All 12 batches finished with 1,878 passes, 388 failures and 144 skips. The [individual regression ledger](evidence/v10.1/browser-regression-ledger.md) records every failed case and its current disposition. It distinguishes verified fixes from still-open comparisons. The broad batches retained the initial production builds for comparison. Focused reruns against the final build use the updated local preview.

- Batch 1 finished with 192 passes, six skips and seven failures. The seven failures came from obsolete titles, current-account and billing selectors, served account fixtures and the responsive clock condition. All passed in the focused rerun.
- Batch 2 finished with 160 passes, eight skips and 31 failures. The Admin foundations cases exposed obsolete preview and footer selectors, a missing single-pointer resize option and an existing renderer crash on creative covers with opening motion disabled. The resize option and initialization order are fixed. The focused desktop/mobile rerun passed. Both legacy password-protection assertions now check focus, inline validation and zero writes until the customer enters a password. Their focused browser rerun passed. Remaining guest-facing failures include legacy Floral layouts, opening and music, invitation styles and address fixtures. Their full dispositions remain open.
- Batch 3 finished with 167 passes, three skips and 31 failures. Studio bilingual cases and the 320px account-navigation case had obsolete selectors and passed in focused reruns. The reset URL timing failure did not reproduce across six targeted browser cases. The Studio short-landscape, three-stage, catalog preview and draft autosave cases passed in the additional 16-case focused run. A shared public loading state contrast defect was fixed. A held-route browser check verified zero color-contrast violations in English and Khmer. The repeated Khmer event wizard check now returns to the first step before the next viewport, and both Chromium profiles passed. Other failures cover catalog assertions, selected invitation rendering and older bilingual fixtures.

- Batch 4 finished with 150 passes and 49 failures. The open failures span older Frontend User creation, Studio, invitation template, guest operations, seating, budget and navigation scenarios. That batch ran before the final shared renderer correction.
- Batch 5 finished with 150 passes, 19 skips and 35 failures. The current 44px, focus containment and small drawer checks passed after fixing the Admin shell and updating obsolete navigation labels. Other open outcomes cover legacy guided Studio routes, authentication and owner workspaces.

The cross-cutting WCAG rerun passed on desktop and mobile after the mobile event shortcuts included their visible labels in their accessible names. The focused navigation component suite passed nine tests.

The editable shared renderer and browser footage cover the Royal Botanical cover, opening and revealed content. The independent Phase 7 HTTP publish, guest RSVP, check-in and Admin report identity test passed on real MySQL. The live Chromium variant passed against disposable MySQL. It covered real owner login, event creation and cover upload, edit persistence after reload, public-access confirmation, personalized guest RSVP, QR check-in and the matching Admin report row. The same run verified that an administrator can create a normal customer with a Basic complimentary grant, that the first sign-in requires a password change, and that a fresh sign-in receives Basic entitlements. The receipt starts masked and neither browser persisted the temporary password. The test disables screenshots, traces and video to keep credentials and guest links private.

### Disposition of the 34 baseline backend skips

| Gate | Cases | Result of opt-in investigation |
| --- | ---: | --- |
| Phase 7 collaboration and entitlements | 22 | All ordinary integration cases ran in the owned disposable MySQL schema. 19 passed initially. The package-policy report case passed on rerun after the test created its configured report directory. The reviewed package configuration case requires the owner policy fixture. The real desktop Chromium case also passed against the disposable backend. |
| Phase 9 media | 5 | Disposable MySQL media and publication cases passed. |
| Phase 15 publishing and access | 1 | Disposable MySQL HTTP publish, password protection and access case passed. |
| Phase 6 demo | 3 | Two local cases passed, covering immutable grant benefits, free signup, calendar storage and stale save. The third provisions named demo accounts and requires its dedicated private Windows MySQL instance. |
| RSVP summary benchmark | 1 | Passed on local MySQL with up to 100,000 guests. At 100,000 guests, p50 improved in all three rounds and statements per call dropped from seven to four. One p95 round regressed from 4.23s to 5.86s. |
| Telegram live delivery and private rich preview | 2 | Local Telegram behavior is covered. These cases require live provider fixtures and test recipient identities. |

### Owner review rubric

| Dimension | Internal rating / 5 | Evidence and open limits |
| --- | ---: | --- |
| Hierarchy | 4 | Dashboard action queue, customer account state and receipts lead their workspaces. |
| Typography | 4 | Geist Sans and Geist Mono are used for operations. Khmer and Studio invitation fonts remain available. |
| Layout | 4 | Individual workspaces use different compositions. Studio gives the invitation the central column. |
| Interaction | 4 | Plan choices, centered dialogs, save feedback, three Stage controls and Studio scrubbing are exercised. |
| Motion | 4 | The full reveal is recorded and the opening transport passed across three engines. Physical-device frame pacing remains open. |
| Consistency | 4 | Shared navigation, status treatments and dialogs carry across the revisited workflows. |
| Data clarity | 4 | USD and KHR receipts, paid plan access and complimentary grants remain distinct in the reports. |
| Accessibility | 3 | Keyboard, focus, modal reflow and scoped axe are verified. A complete manual assistive-technology pass remains open. |
| Responsive quality | 4 | The fixture matrix includes seven widths and English and Khmer. |
| Distinctive identity | 4 | The shell, action queue, ledger surfaces and invitation canvas establish the updated Koupreng direction. |

## Historical V10 checkpoint

**Owner visual acceptance pending.** The local base is `4d985541326c1b4ddf80c2a3d14f83d7ada6f6a6`. The implementation checkpoints on `codex/koupreng-v10-silk-os` are `b964841a6fd9892d7a642a5bec147cefe5904520` for activation and entitlements, and `5396496586f92ccab3a4f8578fc56a6cd79990a6` for the Admin workspaces and Studio. The branch is local.

Start with the [before and after contact sheet](evidence/review-contact-sheet.jpg), then review [English and Khmer capture files and clips](evidence/after/final) and the [test matrix](08-test-and-regression-matrix.md).

The first pass identified missing-data counts and overlong receipt empty states. The second exposed accessible-name mismatches and a compressed Studio stage label. The final capture verifies the corrected labels, populated fixture ledgers, centered account modal and actual invitation renderer.

| Dimension | Internal rating 0–5 | Observation |
| --- | --- | --- |
| Hierarchy | 4 | Receipt and queue layout establishes the primary actions in Payments and Dashboard. |
| Typography | 4 | Geist renders in operational chrome, with Khmer faces and invitation art fonts preserved. |
| Layout | 4 | Reports and Support have dedicated navigation. Studio controls sit above the canvas. |
| Interaction | 4 | Direct navigation to receipts, account activation and grant lifecycle are wired to their normal entry points. |
| Motion | 3 | Timeline and journey were exercised with fixture content. Hardware performance and all state combinations remain open. |
| Consistency | 3 | Shared shell and controls are in use. Several route-specific workflows retain their prior composition. |
| Data clarity | 4 | Receipts and complimentary access are distinct. USD and KHR are separate. |
| Accessibility | 3 | Scoped axe and modal geometry captured. Full keyboard and assistive technology matrix remains open. |
| Responsive quality | 3 | Core desktop and mobile layouts are captured. The complete six-viewport matrix remains open. |
| Distinctive identity | 3 | Payments, Support and Studio have clear visual focal points. The remaining operational routes still need individual art direction. |

The internal scores are design-review observations. The mission's release gate requires at least 4 in every dimension, complete route refinement, verified regression coverage and explicit owner approval.
