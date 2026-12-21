# Koupreng V8.8 PWA excellence

**Baseline** `811b4bf3e8e25b0452a9512978c46ff1084536c8`. Local `main` and fetched `origin/main` matched. Work covers the Pocket Atelier User workspace and the SILK OS Admin workspace.

## Implementation

- **Shared app lifecycle.** Guest, photographer, Telegram, and embedded preview routes suppress the User app notice. Tabs that navigate into a supported surface can initialize the existing worker controller. Installation is offered in the signed-in workspace, with native prompts or Safari guidance as appropriate. Each native prompt is consumed once. The existing notification preferences provide a place to revisit installation guidance after dismissing the notice. Installed display modes and the native installation event suppress repeat prompts. [Browser installation guidance](https://web.dev/learn/pwa/installation-prompt)
- **Offline and reconnection.** Both shells report offline capability and offer a connection check without reloading an open editor or Admin workspace. Recovery is announced briefly when the browser regains connectivity. Saves, payments, check-in, approvals, and live Admin operations still require the network. Updates keep explicit per-tab consent and yield to the offline notice.
- **SILK OS data freshness.** The dashboard summary time advances when a summary request succeeds. A failed refresh keeps the last confirmed time and verified values. Independently loaded reports cannot make the dashboard summary look newer.
- **Worker caching.** The two manifests, worker registrations, push scopes, and cache prefixes remain independent. Runtime public assets are evicted after a definitive removal or a successful response that is ineligible for the public cache. Network errors retain the previously validated public copy. Guest and authenticated data remain network-only.
- **Route loading.** The production User HTML starts the matching Studio, embedded preview, sign-in, or registration route entries before React finishes booting. The router still evaluates the modules and owns authorization and data access. Speculative preview module evaluation was removed from the initial editor load. Two downscaled editor thumbnails use the existing Celestial artwork and preserve the full-resolution invitation resources and persisted references. [Vite HTML transform API](https://vite.dev/guide/api-plugin.html#transformindexhtml) · [Module preload behavior](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/modulepreload)
- **Shell polish and motion.** The dock and Admin mobile header use opaque theme surfaces, replacing repeated backdrop sampling as workspaces scroll. The Admin header and PWA notices provide 44 CSS px touch controls on coarse pointers. Connection messages use dedicated live regions, with the controls outside those regions. Dock transitions use the existing motion tokens and reduced-motion preferences. The narrow Admin dock has a shorter visible Overview label in both languages. [Fitts’s Law](https://lawsofux.com/fittss-law/) · [WCAG target-size criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **Push preferences.** Both apps explain how to recover from a browser-level permission denial. Test delivery has its own error feedback and distinguishes service acceptance from device receipt. Permission still requires a deliberate enable action. Backend subscription storage, audience, and routes stay in place.

## Evidence and release recommendation

See the [compatibility matrix](KOUPRENG_V88_PWA_COMPATIBILITY_MATRIX.md) for offline coverage, the separate static-origin investigation, the browser privacy limitation, and physical-device acceptance. See the [performance report](KOUPRENG_V88_PERFORMANCE_REPORT.md) for the paired lab conditions, bundle measurements, and results.

| Check | Command and result |
|---|---|
| User build and lint | `npm --prefix apps/frontend-user run build` and `npm --prefix apps/frontend-user run lint` passed. |
| SILK OS build and lint | `npm --prefix apps/frontend-admin run build` and `npm --prefix apps/frontend-admin run lint` passed. |
| User Vitest | `npm --prefix apps/frontend-user test -- --maxWorkers=2` passed 2,292 tests in 293 files. |
| Admin Vitest | `npm --prefix apps/frontend-admin test -- --maxWorkers=1` passed 207 tests in 43 files, including the failed-refresh timestamp regression. |
| PWA assets | `node scripts/sync-pwa-assets.cjs --check` verified all 12 mirrored helper files. |
| User focused final check | `npm --prefix apps/frontend-user test -- --maxWorkers=2 src/shared/pwa src/features/events/workspace/EventWorkspace.test.jsx src/shared/ui/Modal.test.jsx` passed 21 tests in five files. |
| PWA browser matrix | `npm run test:e2e -- --config=playwright.v84.config.js --workers=1 --reporter=line --output=../../.cache/v88-matrix-artifacts` from `apps/frontend-user` passed 39/40 cases in 4.7 minutes. Windows WebKit still failed the strict runtime and waiting-worker cookie checks. This run preceded the final auth-only preload hints. |
| Final build browser retest | `npm run test:e2e -- --config=playwright.v84.config.js --grep 'distinct PWA manifests\|waiting worker\|offline sign out' --workers=1 --reporter=line --output=../../.cache/v88-final-entry-artifacts` from `apps/frontend-user` passed 11/12 cases in 1.2 minutes. Windows WebKit reproduced the same privacy failure. |
| Studio geometry | `npm run test:e2e -- studio-geometry.spec.js --project=desktop-chromium --project=mobile-chromium --workers=1 --reporter=line --output=../../.cache/v88-studio-artifacts` from `apps/frontend-user` passed 8/8 cases in 1.3 minutes. |

The [responsive samples](evidence/v88/responsive-and-accessibility.json) cover 110 candidate layouts across five routes, 11 viewport sizes, and Khmer Light and English Dark profiles. They recorded zero horizontal overflow and no overlap between a connection notice and fixed navigation. The smallest measured notice action height was 44 CSS px. The SILK OS notice action had measured 32–33 px before this change. The four scoped axe scans of the candidate connection notices reported zero violations. These scans supplement the existing browser accessibility checks and do not establish whole-product conformance.

An earlier focused browser run exposed an Admin case where an available update hid the connection-restored message. Giving the temporary recovery message priority made the final offline and reconnect scenario pass in all four projects. The strict cookie assertions were retained.

The paired fixture captures use the same viewport, profile, and route. The browser run also captured its route and state checks under `.cache/v88-matrix-screens`.

| Surface and profile | V8.7 | V8.8 |
|---|---|---|
| SILK OS English Dark, 320 × 700 | [Before](evidence/v88/before-silk-os-320x700-en-dark.jpg) | [After](evidence/v88/after-silk-os-320x700-en-dark.jpg) |
| SILK OS Khmer Light, 320 × 700 | [Before](evidence/v88/before-silk-os-320x700-km-light.jpg) | [After](evidence/v88/after-silk-os-320x700-km-light.jpg) |
| Studio offline, English Dark, 320 × 700 | [Before](evidence/v88/before-studio-offline-320x700-en-dark.jpg) | [After](evidence/v88/after-studio-offline-320x700-en-dark.jpg) |
| Studio offline, Khmer Light, 320 × 700 | [Before](evidence/v88/before-studio-offline-320x700-km-light.jpg) | [After](evidence/v88/after-studio-offline-320x700-km-light.jpg) |
| Studio preview, Khmer Light, 390 × 844 | [Before](evidence/v88/before-studio-preview-390x844-km-light.jpg) | [After](evidence/v88/after-studio-preview-390x844-km-light.jpg) |

**Production release remains on hold.** The same-origin Windows WebKit privacy assertion is an open engine limitation. Physical installation, Apple Safari behavior, production static delivery, and actual push receipt require independent acceptance. GitHub ruleset `29176985` protects `main` with update restrictions and a required pull request with one approving review, including code-owner review. The V8.8 brief prohibits both a protection bypass and an alternative pull request workflow. [Active branch rules API](https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch)

## Design workflow

Koupreng Premium UX and WCAG audit patterns guided the apps’ localized controls and responsive shell. The React performance and Emil Kowalski animation-performance skills guided request prioritization and the overlay changes. Playwright and Koupreng QA guided live testing. The collection descriptions were reviewed. This task worked from the existing app identity and measured interaction problems, so alternate art directions, brand development, a dimensional diagram, and an animated demo did not apply. The browser evidence uses shipped UI and fixture data.
