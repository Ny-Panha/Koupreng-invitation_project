# Koupreng V8.4 implementation and release gate

## Decision

Production acceptance is open. The starting commit on local and remote `main` was `ace0caad449cb67ad4f5c7abba61b8c50812fe9b`. V8's verified ancestor is `e04e1499dbb004787ee6f0d45a883055fe3a22e3`. The implementation audited the Gemini Part A commit and the six intervening payment commits. The protected `main-owner-only` ruleset requires a pull request and code-owner review.

| Requirement | Evidence and remaining work |
| --- | --- |
| V8.1 design and interaction | Representative production routes, 11 viewport checks, selected bilingual dark/light Axe checks and manual screenshots. All route/state combinations and native Khmer editorial sign-off remain open. |
| Push preferences and delivery | Existing notification feed integrated with V74 persistence and VAPID delivery. Live provider acceptance and device receipt are open. |
| Badging and camera/share | Feature detection, unread counts, native share and controlled fallback paths. Installed OS badges, real camera, Bluetooth/USB hardware, and device shares need physical verification. |
| Offline, conflict and updates | Revision-checked active draft recovery, safe update consent, static cache retention and worker scope verified in the targeted Chromium suite. Real installed iOS and uninterrupted lazy asset deployment remain open. |
| Privacy | No private API interception, tokenized navigation fallback or cross-app cache removal by policy. Cookie/redirect regression and two-window evidence in Chromium. Firefox/WebKit differences and complete real-account multi-origin storage audit remain open. |
| Production and performance | Lazy QR decoder and a bundle split that removes Three.js from the initial User shell. A production HTTPS/Nginx deployment, CDN headers, real traffic metrics and rollback rehearsal remain open. |

## GitHub and dependency evidence

GitHub Alert #5 was open for `happy-dom ^20.11.8` in the archived localization baseline. The advisory is `GHSA-834v-8h66-3h79` and GitHub identifies `21.0.4` as a patched release. The snapshot has no tracked lockfile or active CI install. Its manifest was renamed to `package.json.snapshot` with identical content and preserved history. Both active frontend npm audits reported zero vulnerabilities. The remote rescan is pending publication to protected main. [Dependabot Alert #5](https://github.com/KoeurngVireakk/Koupreng-invitation_project/security/dependabot/5)

The last audited main workflow reached test and build steps. Artifact uploads hit the repository storage quota, Java Dependency-Check failed when updating NVD data with an empty API key, and dependent browser CI was skipped. GitHub returned HTTP 403 for Code Scanning analyses because Code Scanning is disabled. [Main CI run](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/48938493103)

## Verification record

Local tests used Windows, Node 26.12.1, Java 25.0.1, Spring Boot 4.1.1, and MySQL 8.0.39 on loopback. Browser tests ran against production builds over local secure-context HTTP. API fixtures do not represent live ABA, Cloudinary, or push-provider traffic.

| Command or suite | Result |
| --- | --- |
| `node scripts/sync-design-tokens.cjs --check` and `node scripts/sync-pwa-assets.cjs --check` | 2 token exports and 12 PWA files verified |
| User `npm test -- --maxWorkers=2` | 2,280 passed in 292 files. Final focused auth, PWA, Studio and ticket tests passed 42/42. |
| Admin `npm test -- --maxWorkers=2` | 205 passed in 43 files. Final focused auth and notifications tests passed 20/20. |
| Both frontend lint and production builds, User Vite Telegram mode | Passed. The Telegram output has no service worker. |
| Backend Maven `test` | 862 discovered, 141 skipped and two initial OpenAPI failures. Updated request examples and regenerated the contract, then all 15 OpenAPI tests passed. Architecture tests passed 5/5. |
| Fresh Flyway, Web Push and endpoint policy | 16/16 passed. The fresh fixture applied 71 migrations through V74. |
| MySQL role, publishing and media suites | 26 passed and 2 skipped across Phase 7, 9 and 15. |
| MySQL Welcome and Memories and Telegram experience | 7/7 and 44/44 passed in their test-owned schemas. |
| MySQL payment and subscription | Hosted payment passed 9/9. The standalone subscription class passed 20/20 on both the starting revision and the candidate, each in its own fresh schema. The combined run still returned `REVIEW_REQUIRED` for three subscription expectations after hosted-payment fixtures ran in the same schema. Settlement logic requires its normal release gate. |
| Backend `compile spotbugs:check pmd:check dependency:analyze` | Build success. Dependency analysis still reports dependency usage warnings. |
| Frontend `npm audit`, staged Gitleaks scan, Telegram pytest | Both npm audits reported zero vulnerabilities, Gitleaks found zero leaks, and 114 Telegram tests passed. The NVD feed freshness check required a live API refresh. |
| Chromium V8/V7/V6.1 and Guest/Batch 12 | Final broad 29/29 run in 1.2 minutes, including the two-tab update and offline sign-out tests. |
| `playwright test --config=playwright.v84.config.js --workers=2` | 21 passed, 7 failed. Both desktop and Pixel-emulated Chromium projects passed. Firefox passed the update, offline logout and Admin Payments geometry checks, with an `NS_ERROR_OFFLINE` on workspace reload. WebKit passed manifest checks and failed six journeys involving fixture loading or the worker privacy probe. |

The WebKit worker fixture observed an HTTP cookie at the static probe rather than the expected credential-free worker fetch. Its workspace fixture requests also reached the local Vite API proxy without a running fixture backend. This needs staging verification with the intended WebKit deployment topology. The test assertions remain active.

## Performance and render evidence

At 390 × 844 in Chromium 156.0.8078.4, a local sign-in lab used 4× CPU throttling, 150 ms latency and approximately 1.6 Mbps downstream. API replies were fixtures and external provider requests were blocked for this measurement. The User mobile alignment fix reduced measured cold CLS from 0.2430 to 0.0169 and warm CLS from 0.2428 to 0.0000. User cold/warm LCP changed from 4,964/2,188 ms to 3,640/1,284 ms. Admin measured 4,320/3,040 ms cold/warm LCP and 0.0142 CLS. These single observations are sensitive to local contention. Cold LCP exceeds the target, field percentiles and INP are open, and other routes require their own budgets. [Core Web Vitals measurement](https://web.dev/articles/vitals)

The User shell no longer preloads the 885.43 kB Three.js bundle (236.95 kB gzip). The 3D implementation is bundled with the lazy Golden Residence route. The QR software decoder is its own 129.98 kB chunk (47.51 kB gzip), requested when needed. The User and Admin render evidence sits under `output/playwright/v8` and `output/playwright/v84`, including loaded 390 px sign-in screens and the two lab JSON files. Generated evidence stays outside the release commit.

## Physical-device acceptance record

Record the candidate commit, authorized staging origins, OS and browser versions, install mode, locale, theme, and outcome for each result. Use disposable accounts and redact notifications, endpoints, payment identifiers, guest identities and URLs from evidence.

| Device | Reproducible journey and expected result |
| --- | --- |
| iPhone and iPad Safari, browser and Home Screen | Install each app. Verify safe areas, rotation and split view, text resize, physical and software keyboard, and reduced motion. Enable Web Push explicitly, send the test, lock the device, confirm generic text, tap through to the correct app, then sign out offline and check the old association. |
| Android Chrome and Samsung Internet | Install each app, relaunch and test system Back, keyboard, hardware camera, manual scan fallback, native share and re-connect. Verify a second open editor survives an update from the other tab. |
| Desktop Chrome, Edge and Safari where available | Install and resize both apps, check manifest shortcuts, deep-link and notification click behavior. Use a physical HID scanner and printer. |

Capture the loaded screen and the action result for each check. Playwright WebKit on Windows and Pixel emulation are browser-engine tests. Provider acceptance, installed mode and physical hardware are recorded separately.
