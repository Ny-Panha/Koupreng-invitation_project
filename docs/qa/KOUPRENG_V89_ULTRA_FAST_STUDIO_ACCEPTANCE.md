# Koupreng V8.9 Ultra-Fast Studio acceptance

**Production is NO-GO.** Studio missed its cold-start and preview targets. Windows WebKit's strict privacy assertion remains open. Physical installation, Apple Safari compatibility, and OS push receipt need device evidence.

## Baseline and delivery

The working tree was clean on local `main`. After `git fetch origin`, both `HEAD` and `origin/main` were `ff83eef90f2265887eea1ce8cb2f103eeeb2b6e8`. GitHub already contained the complete V8.8 change. The reported older remote `811b4bf3` is its parent. `git merge-base HEAD origin/main` confirmed the exact baseline.

GitHub's active ruleset `29176985` restricts updates to `main` and requires a pull request with one approval and code-owner review. This assignment authorizes a direct push only when GitHub permits the normal operation. Delivery is a local `main` commit while the direct push remains blocked by that rule. [GitHub active branch rules](https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch)

## Implementation

- **Studio editor.** The direct route starts the normal host, workspace, and static editor graph while the router verifies access. The opening designer, style controls, video editor, and menu load within their own tool boundaries, so the core fields stay editable. Sections use their actual layout, preserving the scroll target when the editor navigates to it. The floral date sample uses 38,054 bytes in the editor, and invitation rendering retains the original 233,724-byte image. The mobile dock uses a solid theme surface to reduce compositing behind the preview.
- **Preview.** An explicitly opted-in same-origin Studio frame loads a smaller bootstrap with the existing router path, theme, motion configuration, and WeddingSite renderer. The frame keeps the same trusted origin, source, message validation, and preview session checks. Public and legacy preview routes still use the normal app path. On the measured Khmer Celestial route, the build can start its selected renderer from the frame document head.
- **Preview updates.** The parent sends the latest draft when the authenticated message channel is ready and coalesces subsequent edits to one send per animation frame. A remounted iframe starts a new readiness cycle. Follow-edit messages accept a bounded field identifier. The focused browser scenario held the frame response, edited twice, rejected a message from the wrong window, and showed the current draft.
- **Both PWAs.** User and SILK OS recover from a failed native install prompt without losing its feedback or reusing the event. Browser fullscreen no longer masquerades as an installed app. Studio explains its offline save and publish boundaries. The User offline launcher includes the new public app entry. The manifest identity, per-tab update consent, sign-out cleanup, cache namespaces, and notification contracts stay in their existing flows.

## Review

The main changes live in `vite.config.js`, `main.jsx`, `app/mountApp.jsx`, `mountStudioPreview.jsx`, `InvitationForm.jsx`, `InvitationEditFeature.jsx`, `LivePhoneSimulator.jsx`, `InvitationStudio.css`, and `shared/preview/previewMessaging.js`. The app status hosts and canonical PWA runtime and worker builder carry the install and offline changes. The helper synchronization check covers the mirrors. The browser and protocol regressions are in `studio-geometry.spec.js`, `v8-pwa-audit.spec.js`, and `previewMessaging.test.js`.

The React performance and Emil animation-performance skills guided the critical path and rendering changes. Koupreng Premium UX and WCAG patterns guided bilingual feedback and shell review. Koupreng QA and Playwright guided verification. All design collections were considered. Alternate art directions, a brand kit, an animated product demo, dimensional drawings, and external visual assets were outside this focused upgrade to existing surfaces.

## Verification

| Check | Command and result |
|---|---|
| User unit and component tests | `npm test -- --maxWorkers=2` from `apps/frontend-user` passed 2,293 in 293 files. |
| SILK OS unit and component tests | `npm test -- --maxWorkers=1` from `apps/frontend-admin` passed 207 in 43 files. |
| Frontend production builds | `npm run build` passed in both app directories. The User build still reports two separately loaded chunks over 500 kB. |
| Frontend lint | `npm run lint` passed in both app directories. |
| Shared worker helpers | `node scripts/sync-pwa-assets.cjs --check` matched all 12 mirrored files. |
| Studio scroll retest | `npm run test:e2e -- --config=playwright.v84.config.js --grep 'Studio continuous scroll' --workers=1` from User passed 4/4 after the layout fix. |
| Studio geometry and lifecycle | `npm run test:e2e -- studio-geometry.spec.js --workers=1` passed 12/12 on desktop and mobile Chromium. It covered one active frame, wrong-window rejection, current edits after a delayed load, offline retry, Escape, focus, and scroll restoration. |
| Full four-project PWA matrix | `npm run test:e2e -- --config=playwright.v84.config.js --workers=1` passed 38/40. Windows WebKit reproduced the known strict privacy failure. Desktop Chromium lost its preview server during Welcome Hub navigation when a separate run released the shared port. The isolated Studio/Welcome Hub retest above passed. |
| Build used in the isolated lab | `npm run test:e2e -- --config=playwright.v84.config.js --grep 'Studio continuous scroll\|User and Admin preserve\|waiting worker\|Service Workers register separately' --workers=1` passed 15/16 across the four projects. The only failure was the strict Windows WebKit case. The User HTML build hash matched the isolated lab artifact. |
| Final preview key change | User lint and a production build passed. `npm test -- --maxWorkers=2 src/features/invitations/InvitationForm.test.jsx src/shared/preview/previewMessaging.test.js src/shared/pwa` passed 53/53 in five files. The delayed-preview and offline-preview regressions passed 4/4 on this build using desktop and mobile Chromium. |
| Template renderer boundary | `phase25-template-studio-boundary.spec.js` passed 2/2 on desktop Chromium against the final build, including the legacy alias, Silk Heritage rendering, scoped accessibility check, and unavailable-template state. |

The first browser run passed 37/40 and exposed Chromium scroll failures on desktop and mobile while section sizes were estimated. The first User component run failed four existing venue assertions when the optional map's loading boundary also hid the address fields. Keeping those fields and the map available while independent tools load restored the unit results.

Across five routes, 11 widths, and Khmer Light and English Dark, the responsive review recorded 110 candidate layouts. The offline notices never crossed the fixed dock and their smallest measured button edge was 44 CSS px. Four scoped axe scans reported no violations. Keyboard focus restoration and browser-emulated keyboard insets were exercised in the browser tests. Physical keyboard behavior, screen-reader workflow, and production WCAG conformance remain unverified. [Responsive and accessibility samples](evidence/v89/responsive-and-accessibility.json)

The fixture preview demonstrates the original full-size Khmer Celestial art in the new frame. Capture time can affect when animated artwork and fonts finish. [Baseline Khmer Studio preview](evidence/v89/baseline-studio-preview-km.jpg) · [V8.9 Khmer Studio preview](evidence/v89/optimized-studio-preview-km.jpg) · [English Dark User offline](evidence/v89/after-user-320x700-en-dark.jpg) · [Khmer Light User offline](evidence/v89/after-user-320x700-km-light.jpg) · [English Dark Admin offline](evidence/v89/after-silk-os-320x700-en-dark.jpg) · [Khmer Light Admin offline](evidence/v89/after-silk-os-320x700-km-light.jpg)

The [compatibility matrix](KOUPRENG_V89_PWA_COMPATIBILITY_MATRIX.md) covers offline features, the browser privacy investigation, static-origin requirements, and physical devices. The [performance report](KOUPRENG_V89_PERFORMANCE_REPORT.md) covers lab samples and remaining targets.
