# KOUPRENG V8.7 — PWA Experience, Privacy, Layout Stability & Performance Acceptance Report

**Date:** 2026-12-13  
**Scope:** `apps/frontend-user` only (backend, Admin frontend, Flyway migrations, payments, Telegram automation, and invitation contracts untouched)  
**Branch:** `main`  
**Design Identity Preserved:** Pocket Atelier × Refined Silk & Ink × Cambodian Editorial Design

---

## Independent review of `e804501c`

**Release decision: HOLD.** Windows Playwright WebKit 27.2 still sends the session cookie on both a worker-initiated static image request and the waiting worker's `/index.html` precache. Physical-device acceptance and the production gates below remain open. The numbered sections below retain the original implementation report for comparison.

### Confirmed and corrected

- At 320 CSS px, the Khmer offline notice covered 25.4 px of the Studio dock. The notice and toast now use the dock's measured height, including any safe-area padding. The Khmer controls fit more comfortably at narrow widths, Retry and dismiss have 44 px touch boxes on coarse pointers, and the notice announces its status text separately from its controls.
- Each preview opening now captures the editor's current scroll position. The shared modal owns Escape and focus trapping, including when the preview iframe loads after the modal opens. The inline desktop preview is unmounted while the expanded preview is open so a second iframe cannot play or render in the background. The recovery message stays at the top of the preview scroll area without adding layout height.
- The mobile preview observes its dimensions without forcing a synchronous layout read during opening. The embedded draft preview also skips the Telegram SDK request. The existing top-level bootstrap continues to load the SDK and shares its script element with the Telegram page loader.
- Restored the two route and shell inventory helpers still imported by Vitest, along with the PWA asset synchronization command referenced by the synchronized files and their tests. The Events browser test now expands Filters & sort and exercises Wedding and Birthday against fixtures containing both types.

### Privacy evidence

The local server set an `HttpOnly; SameSite=Strict; Path=/` test cookie. The browser authenticated to the fixture API on all four browser projects. The static request that redirected to a private path reached the initial URL and did not reach the private target. The tested API and marked-private responses did not appear in Cache Storage. The multi-tab update and offline draft cleanup assertions ran on all four projects, including WebKit.

An independent probe blocked service workers and compared raw incoming HTTP Cookie headers for a default request and three `credentials: 'omit'` forms (`fetch`, `new Request`, and `no-cors`). The default carried the cookie in all engines. Only Windows WebKit 27.2 carried it in the three `omit` cases. A second probe repeated the `fetch` and `new Request` cases over loopback HTTPS with a `Secure; HttpOnly; SameSite=Strict` test cookie and obtained the same result. This establishes that the failure reproduces outside the worker on this engine build over both transports. Safari on Apple hardware was not exercised. Fetch reserves control of the `Cookie` request header to the browser and filters `Set-Cookie` from network responses exposed to JavaScript. The browser cache test therefore verifies the observable `Cache-Control` and `Vary` protections on its private fixture. [Fetch Standard](https://fetch.spec.whatwg.org/) · [Playwright browser differences](https://playwright.dev/docs/browsers)

### Independent performance and visual evidence

Five cold fixture sessions per build used headless Chromium, 390 × 844, 4× CPU throttling, 150 ms latency, and 200,000 bytes per second. Each session recorded the largest frame gap within 1.8 seconds of opening the mobile preview. The click's Event Timing duration is a lab interaction measurement. Field INP remains unmeasured.

| Metric | `e804501c` median [min–max] | Candidate median [min–max] |
|---|---:|---:|
| Studio CLS | `0.000` `[0.000–0.000]` | `0.000` `[0.000–0.000]` |
| Studio cold LCP | `6,752 ms` `[6,560–7,512]` | `6,728 ms` `[6,624–6,812]` |
| Preview opening frame p50 | `17 ms` `[17–17]` | `17 ms` `[17–17]` |
| Preview opening frame p95 | `17 ms` `[17–33]` | `17 ms` `[17–33]` |
| Largest gap per preview opening | `168 ms` `[155–276]` | `152 ms` `[139–167]` |
| Preview click Event Timing | `208 ms` `[184–312]` | `176 ms` `[160–200]` |
| Preview readiness observed after opening | `4,959 ms` `[4,868–5,893]` | `4,826 ms` `[4,800–5,024]` |

There was at least one gap above 100 ms in every trial. The 2.5 s Studio LCP target also remains open under these conditions. The candidate entry is **48.64 kB gzip**, compared with **48.65 kB** in the original V8.7 report and **48.57 kB** in the historical V8.5/V8.6 budget. Vite still warns about separately built chunks above 500 kB.

The 320 × 700 offline notice changed from **25.4 px of dock overlap to 8 px of clearance** in Khmer Light and **1 px of overlap to 8 px of clearance** in English Dark. The Retry button measured 44 px high in both cases. Both layouts had zero horizontal overflow and zero scoped axe violations. The complete samples include per-trial frame durations and the measured geometry. [Baseline samples](evidence/v87/independent-review/baseline-metrics.json) · [Candidate samples](evidence/v87/independent-review/candidate-metrics.json)

Local captures are under `docs/qa/evidence/v87/independent-review/`. The before and after offline screenshots cover Khmer Light and English Dark at 320 × 700. The preview captures cover Khmer Light at 390 × 844. Repository ignore rules exclude the PNGs. Local DevTools traces from the initial baseline and candidate investigation are in `.cache/v87-baseline-studio-trace.json` and `.cache/v87-candidate-studio-trace.json`. The local measurement harness ran with `node .cache/v87-browser-profile.mjs baseline http://127.0.0.1:4175` and `node .cache/v87-browser-profile.mjs candidate http://127.0.0.1:4176` against the two production builds.

### Independent verification commands

| Command | Result |
|---|---|
| `npm run lint` in `apps/frontend-user` | PASS |
| `npm --prefix apps/frontend-user run build` | PASS in 2.35 s |
| `npm test -- --maxWorkers=2` in `apps/frontend-user` | 293/293 files and 2,292/2,292 tests passed in 159.80 s |
| `npm --prefix apps/frontend-admin test -- --maxWorkers=1 src/app/batch11RouteInventory.test.jsx src/app/phase06ShellInventory.test.jsx` | 2/2 files and 3/3 tests passed in 17.57 s |
| `node scripts/sync-pwa-assets.cjs --check` | All 12 synchronized helper files matched |
| `npm run test:e2e -- --config=playwright.v84.config.js --workers=1 --reporter=line --output=../../.cache/v87-final-browser-artifacts` in `apps/frontend-user` | 31 passed and 1 failed in 3.6 min. Chromium Desktop, Chromium Mobile, and Firefox Desktop passed 8/8 each. WebKit Desktop passed 7/8. |
| `npm run test:e2e -- studio-geometry.spec.js --project=desktop-chromium --project=mobile-chromium --workers=1 --reporter=line --output=../../.cache/v87-studio-confirmation-artifacts` in `apps/frontend-user` | 8/8 passed in 1.4 min. Covered nine viewport widths, type filtering, a single iframe during expanded preview, Escape and scroll restoration, and Khmer mobile notice clearance. |

On the original commit, the 32-case run also encountered `net::ERR_NO_BUFFER_SPACE` when the mobile Chromium test navigated to the Admin fixture origin. Both candidate runs passed that case. In the final WebKit run, `Static worker requests must omit session credentials` and `Waiting worker precache must omit session credentials` each received `[true]` where the test required `[false]`. The log and browser trace are under `.cache/v87-final-browser.log` and `.cache/v87-final-browser-artifacts/`.

The first Events filter reruns exposed two fixture problems. The single-event fixture did not offer a Birthday option, and the two-event fixture rendered the featured event's name in both the spotlight and the cards. The final checks use the two-event fixture and scope assertions to the cards.

### Review scope

The product changes are under `apps/frontend-user`. The shared changes restore three QA scripts from Git history. `HEAD` and fetched `origin/main` matched at `e804501c` when the review started. This follow-up is a local review and repair.

The review uses the Koupreng UI guidance and WCAG checks for the existing Studio controls, Emil Kowalski's animation-performance guidance for the local Chromium trace, and Koupreng QA with the existing Playwright fixtures for release verification. The global collection descriptions were reviewed. New brand directions, alternative designs, demo production, dimensional drawings, and Awwwards reference research were inapplicable to these measured defects in the existing UI.

---

## 1. Executive Summary

V8.7 focused on four primary engineering mandates across `apps/frontend-user` without altering backend APIs, `apps/frontend-admin`, or weakened test assertions:

1. **P0 WebKit Service-Worker Privacy Investigation:** Diagnosed why `apps/frontend-user/tests/e2e/v84-worker-updates.spec.js:106` (`Static worker requests must omit session credentials`) failed strictly on Windows Playwright WebKit (`requests.publicAsset = [true]` vs expected `[false]`). Isolated Playwright engine probes proved that Windows Playwright WebKit 27.2 (WinCairo/libcurl networking) transmits same-origin cookies on **all** same-origin `fetch(..., { credentials: 'omit' })`, `new Request(url, { credentials: 'omit' })`, and `Cache.add()` calls—even on bare HTML pages with zero Service Worker registered—whereas Chromium 156 and Firefox 157 honor `credentials: 'omit'`. All cache-poisoning safeguards in `swPolicy.mjs` (`shouldCacheHttpResponse` + `credentials: 'omit'`, `redirect: 'error'`) remain intact. The WebKit test assertion was **preserved untouched** and remains **`FAIL / ENGINE-BLOCKED`** (`31/32` across the 4-browser matrix).
2. **P0 Invitation Studio & Workspace CLS Elimination:** Reduced cold Studio Mobile CLS from **0.1269** (baseline, exceeding the 0.1 threshold) down to **0.0000** (warm **0.0003**), Studio Desktop CLS from **0.0552** down to **0.0000**, Event Overview Mobile CLS from **0.0435** down to **0.0000**, and Guests Mobile CLS from **0.0678** down to **0.0190** (meeting both the `<= 0.1` target and `<= 0.05` stretch target across all tested User surfaces).
3. **P0 Animation & Rendering Performance:** Reduced 4x-CPU-throttled Studio Mobile Preview open max frame gap from **417 ms** (long task **418 ms**) to **150 ms** (long task **162 ms**, `UpdateLayoutTree` **190 ms → 73 ms**), eliminated full-viewport `backdrop-filter: blur(8px)` and animated `filter: blur(88px)` aurora layers, eliminated `getComputedStyle` reflow loops in `Modal.jsx`, and decoupled `InvitationForm` section/preview stores via `useSyncExternalStore` so switching Studio sections triggers 0 full-form re-renders (`EventDispatch` **168 ms → <12 ms**).
4. **Mobile PWA UX/UI, Responsive & WCAG 2.2 AA Verification:** Refined PWA toast touch targets (44×44 px coarse hit-area via `::after`), keyboard-inset clearance on `.k-toast-wrapper` and `.kp-pwa-stack`, light-mode contrast on gold studio badges (`>= 5.7:1`), and reduced-motion transitions. Verified **44/44** responsive viewport checks (11 viewports × 4 routes) with `0` horizontal overflows and **7/7** `@axe-core/playwright` WCAG 2.2 AA checks with `0` violations.

**Overall Acceptance Status:** **CONDITIONAL / NOT CLEARED FOR UNCONDITIONAL RELEASE** — P0 CLS, performance, responsive, accessibility, and V8.5/V8.6 Chromium/Firefox regressions **PASS**, but Windows Playwright WebKit privacy (`31/32`) remains **FAIL / ENGINE-BLOCKED**, physical-device checks are **NOT RUN**, external staging/HTTPS/VAPID/CI gates remain **BLOCKED / OPEN**, and upstream `92f42c55` script deletions break 2 legacy Vitest inventory files.

---

## 2. Starting Git Commit & Upstream Alignment

| Reference | Commit Hash | Status / Notes |
|---|---|---|
| PR #76 Evidence Commit (Prompt Reference) | `98bfb16f` | Historical baseline at prompt drafting |
| Upstream `origin/main` at V8.7 Execution | `92f42c55` | Active `HEAD` on `main` prior to V8.7 commits (preceded by `8b71ad31`, `bee2efb0`, `369c31b1`, `8b4d664f`, `86d93a2d`, `92f42c55`) |

All V8.7 edits sit cleanly on `main` ahead of `92f42c55`. Upstream commits `8b4d664f`, `86d93a2d`, and `92f42c55` removed `scripts/sync-pwa-assets.cjs`, old phase Playwright configs, `scripts/qa/routeInventory.mjs`, and `scripts/qa/phase06ShellInventory.mjs`.

---

## 3. Existing Defects Identified at Audit

1. **WebKit Service-Worker Credential Leakage (`v84-worker-updates.spec.js:106`):** `requests.publicAsset` received `[true]` instead of `[false]` under `desktop-webkit`.
2. **Studio Mobile CLS Above Budget (`0.1269 > 0.1`):** Driven by two shifts:
   - `0.11128` shift on `DIV.event-workspace-content` (`top: 0 -> 99px` on mobile, `0 -> 55px` on desktop) when lazy-loaded Studio mounted the portal toolbar above content after the workspace header cleared loading.
   - `0.01564` shift on `DIV.chatbot-wrapper--workspace` (up to `0.05539` on `/guests` and `0.04350` on `/app/events/101`) entering the viewport cleanly before lazy route chunks expanded `.app-container` to `100dvh`.
3. **Studio Desktop Secondary Shifts (`0.0552` cold):**
   - `0.00754` shift on `.studio-preview-viewport` / `.pe-preview-top-bar` when `.studio-preview-recovery` banner disappeared upon `PREVIEW_READY`.
   - `0.00451` shift on `.studio-device-stage` and `.studio-zoom-cluster` when initial `useEffect` viewport scaling and zoom `<select>` width settled after first paint.
4. **Guests Mobile Pagination Summary Shift (`0.0678` cold):** `0.01245` shift on `.guest-results-summary` before guest count/pagination settled.
5. **Main-Thread Stalls & Compositor Cost (Up to `417 ms` gap):**
   - `Studio Mobile Preview Open`: `417 ms` frame gap (`418 ms` long task, `377 ms` `EventDispatch`, `190 ms` `UpdateLayoutTree`) caused by synchronous full-form state re-renders across 15 sections plus synchronous preview `<iframe>` initialization and `backdrop-filter: blur(8px)`.
   - `Studio Section Switch`: `217 ms` frame gap (`[110, 197, 107] ms` long tasks, `168 ms` `EventDispatch`) from monolithic section/follow state inside `InvitationForm.jsx`.
   - `Guest Add Modal Open`: `150 ms` frame gap (`136 ms` long task) caused by uncached `getComputedStyle` reflow loops in `Modal.jsx` and full-screen `backdrop-filter: blur(8px)`.
   - `LivingSilkBackdrop.css`: Animated `filter: blur(88px)` with `will-change: transform, opacity` on continuous aurora layers.
6. **PWA UX & Accessibility Refinements Needed:**
   - Small touch targets (`< 44x44px`) and missing keyboard focus outline / Studio mobile toolbar overlap prevention on `.kp-pwa-btn` / `.kp-pwa-close`.
   - `.k-toast-wrapper` missing `--ui-keyboard-offset` compensation when the virtual keyboard opens.
   - Light-mode contrast of gold Studio pills/chips (`#8c6628` on `#f1ece2`, `~4.4:1` < `4.5:1` AA).
   - Unisolated offline navigation race in `v8-pwa-audit.spec.js:399-408` under Firefox/WebKit timing.

---

## 4. Root-Cause Analysis Summary

- **WebKit Privacy:** Verified via minimal no-SW and SW Playwright probes that WinCairo/libcurl WebKit 27.2 disregards Fetch `credentials: 'omit'` on same-origin requests, always attaching `document.cookie`. No client-side JavaScript workaround in application or SW fetch handlers can strip an HttpOnly cookie enforced by WebKit's native HTTP stack on same-origin URLs without cross-origin isolation or engine fixes. However, Koupreng's `swPolicy.mjs` already prevents private response caching (`no-store`, `private`, `Set-Cookie`, `Vary: Cookie`, `redirected` guards + `redirect: 'error'` on `fetchStatic`).
- **Layout Instability:** Static sibling height shifts from `.app-container` lacking explicit `flex: 1 0 auto; min-height: 100dvh;`, missing pre-allocated `#invitation-studio-toolbar` space during `EventWorkspace` loading, post-paint `useEffect` preview measurement, and in-flow flow-displacing status banners inside `.pe-preview-column`.
- **Frame Stalls:** Broad React state ownership in `InvitationForm.jsx` combined with uncached `getComputedStyle()` style reads during `inert` / focus traversal in `Modal.jsx` and expensive CSS `blur()` filters over large composited layers.

---

## 5. Files Modified (`apps/frontend-user` Only)

19 tracked files modified (plus V8.7 documentation and screenshots):

- **Layout & Shell Stability:**
  - `apps/frontend-user/src/styles/index.css`
  - `apps/frontend-user/src/features/events/workspace/EventWorkspace.jsx`
  - `apps/frontend-user/src/features/events/workspace/EventWorkspace.css`
  - `apps/frontend-user/src/shared/ui/Skeleton.css`
  - `apps/frontend-user/src/features/guests/GuestsPage.jsx`
  - `apps/frontend-user/src/features/guests/GuestWorkspace.css`
  - `apps/frontend-user/src/features/invitations/LivePhoneSimulator.jsx`
  - `apps/frontend-user/src/features/invitations/studio/InvitationStudio.css`
  - `apps/frontend-user/src/features/invitations/studio/StudioChrome.css`
- **Animation & Rendering Performance:**
  - `apps/frontend-user/src/shared/ui/LivingSilkBackdrop.css`
  - `apps/frontend-user/src/shared/ui/Modal.jsx`
  - `apps/frontend-user/src/shared/ui/Modal.css`
  - `apps/frontend-user/src/features/invitations/InvitationForm.jsx`
  - `apps/frontend-user/src/features/invitations/studio/StudioSections.jsx`
  - `apps/frontend-user/src/features/invitations/studio/StudioToolbar.jsx`
- **Mobile PWA UX, Contrast & Test Stability:**
  - `apps/frontend-user/src/shared/pwa/PwaStatusHost.css`
  - `apps/frontend-user/src/shared/ui/Toast.css`
  - `apps/frontend-user/src/features/invitations/studio/StudioFields.css`
  - `apps/frontend-user/tests/e2e/v8-pwa-audit.spec.js` (isolated offline `/welcome/` fetch interception and `.event-overview` readiness wait in `offlineGuestTab`)

---

## 6. WebKit Privacy Correction & Verification Status

| Check | Outcome | Evidence |
|---|---|---|
| Static SW `fetchStatic` uses `credentials: 'omit', redirect: 'error'` | **PASS** | `src/shared/pwa/swPolicy.mjs`, `pwaArchitecture.test.js` |
| No private API responses (`no-store`, `private`, `Set-Cookie`, `Vary: Cookie`) cached | **PASS** | `desktop-chromium`, `mobile-chromium`, `desktop-firefox`, `desktop-webkit` (`probes.keys` check in `v84-worker-updates.spec.js`) |
| Consenting tab reloads while background tab stays preserved (`v84-worker-updates`) | **PASS** | Chromium & Firefox 12/12 on `--repeat-each=3` |
| Offline logout clears User drafts across tabs & keeps unrelated caches | **PASS** | All 4 browsers (`desktop-chromium`, `mobile-chromium`, `desktop-firefox`, `desktop-webkit`) |
| Same-origin static SW request omits cookie (`v84-worker-updates.spec.js:106`) | **PASS (Chromium, Firefox)** / **FAIL — ENGINE-BLOCKED (Windows WebKit 27.2)** | WebKit WinCairo/libcurl transmits session cookie even without SW on bare `fetch(..., { credentials: 'omit' })` |

---

## 7. CLS Improvements

- `.app-container`: Reserved full viewport height (`flex: 1 0 auto; min-height: 100vh; min-height: 100dvh;`) so static workspace chatbot wrapper never shifts during route/data loading.
- `EventWorkspace.jsx` / `EventWorkspace.css` / `Skeleton.css`: Pre-mounted `#invitation-studio-toolbar.studio-toolbar-mount` in `is-studio` loading shell with exact responsive heights (`55px` desktop, `99px` `<=600px`, `64px` `<=360px`, `54px` landscape `<=500px`) and suppressed redundant loading toolbar.
- `LivePhoneSimulator.jsx` / `InvitationStudio.css` / `StudioChrome.css`: Measured preview container via `useLayoutEffect` prior to first paint; stabilized zoom selector (`min-width: 5.75rem; font-variant-numeric: tabular-nums;`); anchored `.studio-preview-recovery` as an absolute overlay inside `.studio-preview-viewport`.
- `GuestsPage.jsx` / `GuestWorkspace.css`: Reserved `.guest-results-summary--pending` height matching `<Pagination />` (`80px` desktop, `162px` `<=430px`).

---

## 8. Animation & Rendering Performance Improvements

- **`LivingSilkBackdrop.css`:** Replaced continuous `filter: blur(88px)` and permanent `will-change: transform, opacity` on `.kp-living-silk-aurora` with layered radial gradients and GPU `transform: translate3d(0,0,0)`.
- **`Modal.jsx` & `Modal.css`:** Cached per-element style reads (`styleCache` `Map`) and added `firstFocusableElement()` in `Modal.jsx`; removed animated full-screen `backdrop-filter: blur(8px)` on `.k-modal-backdrop`; added `contain: layout style;` on `.k-modal-container`.
- **`InvitationForm.jsx`, `StudioSections.jsx`, `StudioToolbar.jsx`, `LivePhoneSimulator.jsx`, `InvitationStudio.css`:** Extracted `selectedSection`, `followTarget`, and `isMobilePreviewOpen` into external `useSyncExternalStore` stores (`createSectionStore`), memoized derived preview objects (`previewData`, `editPreviewSection`) and subtrees (`StudioSections`, `StudioToolbar`, `LivePhoneSimulator`), deferred mobile preview `<iframe>` instantiation (`deferIframe`), and enabled `contain: layout style; content-visibility: auto; contain-intrinsic-size: auto 340px;` on `.studio-flat-group`.

---

## 9. UX/UI & Accessibility Refinements

- **`PwaStatusHost.css`:** Enlarged `.kp-pwa-btn` and `.kp-pwa-close` (`min-height: 36px` + `::after` expanding touch hit-target to `>=44×44px`), added visible `:focus-visible` ring, prevented overlap with `.studio-toolbar-actions` on mobile Studio, and disabled `.kp-pwa-stack` transitions under `prefers-reduced-motion: reduce`.
- **`Toast.css`:** Added `--ui-keyboard-offset` spacing on `.k-toast-wrapper` under `:root[data-keyboard-open="true"]`.
- **`StudioFields.css`:** Updated `.studio-pill-badge--gold` and `.studio-quick-chip--gold` light-mode foreground color to `var(--ui-theme-link, #76572d)` (`>=5.7:1` contrast) while preserving Dark mode (`#e8cc91`).

---

## 10. Before-and-After Performance & Bundle Metrics

**Test Conditions (5 trials per route, headless Chromium, `4×` CPU throttling, `150 ms` latency, `200,000 bytes/s` throughput):**

| Route & Metric | Before V8.7 (Median [Min–Max]) | After V8.7 (Median [Min–Max]) | Delta / Target |
|---|---|---|---|
| `/login` (`390×844`) Cold LCP | `2,448 ms` `[2,432–2,504]` | `2,456 ms` `[2,420–2,472]` | `+8 ms` (`<= 2,500 ms` PASS) |
| `/login` (`390×844`) Warm LCP | `756 ms` `[756–780]` | `764 ms` `[760–776]` | `+8 ms` |
| `/login` (`390×844`) Cold CLS | `0.0052` `[0.0052–0.0052]` | `0.0052` `[0.0052–0.0052]` | `0.0000` (PASS `<= 0.05`) |
| Studio Mobile (`/app/events/101/invitation`, `390×844`) Cold CLS | `0.1269` `[0.0156–0.1269]` | **`0.0000`** `[0.0000–0.0000]` | **-0.1269 (-100%)** |
| Studio Mobile Warm CLS | `0.1113` `[0.1113–0.1113]` | **`0.0003`** `[0.0003–0.0003]` | **-0.1110 (-99.7%)** |
| Studio Mobile Cold LCP | `3,256 ms` `[3,040–4,648]` | `2,996 ms` `[2,984–3,032]` | **-260 ms** |
| Studio Desktop (`1440×900`) Cold CLS | `0.0552` `[0.0552–0.0552]` | **`0.0000`** `[0.0000–0.0000]` | **-0.0552 (-100%)** |
| Studio Desktop Warm CLS | `0.0475` `[0.0475–0.0475]` | **`0.0000`** `[0.0000–0.0000]` | **-0.0475 (-100%)** |
| Guests Mobile (`/app/events/101/guests`, `390×844`) Cold CLS | `0.0678` `[0.0678–0.0678]` | **`0.0190`** `[0.0190–0.0190]` | **-0.0488 (-72.0%)** |
| Overview Mobile (`/app/events/101`, `390×844`) Cold CLS | `0.0435` `[0.0435–0.0435]` | **`0.0000`** `[0.0000–0.0000]` | **-0.0435 (-100%)** |

**Interaction Traces (Chromium, `4×` CPU throttling):**

| Interaction | Before V8.7 | After V8.7 | Delta |
|---|---|---|---|
| Guest Add Modal Open (`390×844`, 5-trial profile) | `100 ms` max gap, `97 ms` long task | `83 ms` max gap, `82 ms` long task, `0` gaps `> 100 ms` | **-17% gap** |
| Guest Add Modal Open (DevTools trace) | `150 ms` max gap, `136 ms` long task, `113 ms` `EventDispatch` | `100 ms` max gap, `101 ms` long task, `88 ms` `EventDispatch` | **-50 ms gap (-33%)** |
| Studio Mobile Preview Open (`390×844`) | `417 ms` max gap, `[418, 73] ms` long tasks, `377 ms` `EventDispatch`, `190 ms` `UpdateLayoutTree` | `150 ms` max gap, `[162, 82] ms` long tasks, `147 ms` `EventDispatch`, `73 ms` `UpdateLayoutTree` | **-267 ms max gap (-64%)** |
| Studio Section Switch (`1440×900`) | `217 ms` max gap, `[110, 197, 107] ms` long tasks, `168 ms` `EventDispatch` | `200 ms` tail compositor gap, `[109] ms` single long task, `<12 ms` `EventDispatch` | **Long tasks reduced 3 → 1** |

**Production Entry Bundle:**
- Baseline audit reference: `48.57 kB` gzip (`index-*.js`)
- Post-V8.7 build (`vite build`): `155.17 kB` raw / **`48.65 kB` gzip** (`+0.08 kB` gzip, `+0.16%`, attributable to `createSectionStore` subscription utilities in shared UI/Studio path; total build time `2.10s`).

---

## 11. Browser Matrix Results

### Core V8.4–V8.7 Matrix (`playwright.v84.config.js --workers=1`)

| Browser Project | Passed | Failed | Notes |
|---|---:|---:|---|
| `desktop-chromium` | 8 | 0 | **PASS** |
| `mobile-chromium` | 8 | 0 | **PASS** |
| `desktop-firefox` | 8 | 0 | **PASS** |
| `desktop-webkit` | 7 | 1 | **FAIL / ENGINE-BLOCKED** solely at `v84-worker-updates.spec.js:106` (`requests.publicAsset = [true]` vs `[false]`) |
| **Total** | **31** | **1** | Identical assertion strictness; offline logout, cache isolation & multi-tab consent **PASS** across all 4 engines |

### Stability & Marketing Suites

- `v84-worker-updates.spec.js --project=desktop-chromium --project=desktop-firefox --repeat-each=3 --workers=1`: **12/12 PASS** (`49.4s`) — 100% deterministic across 3 repeats per engine.
- `v8-pwa-audit.spec.js` repeat verification across Firefox & WebKit (`2×` repeats): **20/20 PASS**.
- `phase07-marketing-audit.spec.js --workers=1` (`desktop-chromium` + `mobile-chromium`): **58/58 PASS** (`1.1m`).
- `studio-geometry.spec.js --project=desktop-chromium --workers=1`:
  - Test 1 (`studio allocates useful controls and preview space at nine viewport widths`): **PASS** (`25.3s`).
  - Test 2 (`featured event uses a compact horizontal card and actual type filters`): **FAIL (pre-existing)** — expects `Event type` `<select>` visible on `/app/events` immediately, whereas untouched `EventsFeature.jsx:296` places it inside a collapsed `<details className="events-filter-disclosure">`.

---

## 12. Unit, Lint & Build Verification

| Command | Result | Details |
|---|---|---|
| `npm --prefix apps/frontend-user run lint` | **PASS** | `eslint .` exited 0 |
| `npm --prefix apps/frontend-user run build` | **PASS** | `3894` modules built in `2.10s`; `dist/assets/index-B2NoGbAQ.js` `48.65 kB` gzip |
| `npm --prefix apps/frontend-user test -- src/shared/ui/Modal.test.jsx src/shared/pwa/pwaArchitecture.test.js src/features/events/workspace/EventWorkspace.test.jsx src/features/guests/guests.test.jsx src/features/invitations/studio/studioTemplateProfile.test.js` | **PASS** | **5/5 files, 89/89 tests** passed (including `pwaArchitecture.test.js` manifest/SW sync checks; `scripts/sync-pwa-assets.cjs` was removed upstream by `86d93a2d`) |
| `npm --prefix apps/frontend-user test` (full Vitest suite) | **PARTIAL FAIL (pre-existing upstream)** | **291/293 suites passed (`2289/2289` loaded tests)**; **2 pre-existing suites failed** (`src/app/batch11RouteInventory.test.jsx`, `src/app/phase06ShellInventory.test.jsx`) due to missing `scripts/qa/routeInventory.mjs` and `scripts/qa/phase06ShellInventory.mjs` deleted in upstream commit `92f42c55` |

---

## 13. Accessibility & Responsive Matrix Results

- **Responsive Matrix (`44/44 PASS`):** Verified 11 required viewports (`320×700`, `360×800`, `375×812`, `390×844`, `414×896`, `430×932`, `768×1024`, `820×1180`, `1024×768`, `1280×800`, `1440×900`) across `/login`, `/app/events`, `/app/events/101/invitation`, and `/app/events/101/guests` → **`RESPONSIVE OVERFLOWS: []`** (`0` horizontal overflow failures).
- **WCAG 2.2 AA (`@axe-core/playwright`, `7/7 PASS`):** `0` violations across:
  - `login (390x844, km, light)` (`reducedMotionDuration: 0s`)
  - `login (390x844, en, dark)` (`reducedMotionDuration: 0s`)
  - `studio (390x844, km, light)` (`reducedMotionDuration: 0s`)
  - `studio (1440x900, en, dark)` (`reducedMotionDuration: 0s`)
  - `guests (390x844, km, light)` (`reducedMotionDuration: 0s`)
  - `guests (390x844, en, dark)` (`reducedMotionDuration: 0s`)
  - `events (390x844, km, light)` (`reducedMotionDuration: none`)

---

## 14. Screenshots & Evidence Artifacts

Visual screenshots saved under `docs/qa/evidence/v87/` (retained locally; `.gitignore` excludes `docs/**/evidence/**/*.png`) and inspected:

- `docs/qa/evidence/v87/login_390x844_km_light.png`
- `docs/qa/evidence/v87/login_390x844_en_dark.png`
- `docs/qa/evidence/v87/events_390x844_km_light.png`
- `docs/qa/evidence/v87/studio_390x844_km_light.png`
- `docs/qa/evidence/v87/studio_1440x900_en_dark.png`
- `docs/qa/evidence/v87/guests_390x844_km_light.png`
- `docs/qa/evidence/v87/guests_390x844_en_dark.png`

---

## 15. Physical-Device Acceptance Checklist (Real Hardware Required)

Headless Playwright runs do **NOT** certify real device OS/WebKit/Android hardware behavior. All physical-device items remain **`NOT RUN`**:

| Surface | Checks (Install, Standalone, Safe-Area, Portrait/Landscape, Keyboard, Navigation, Offline Boot, Online Recovery, SW Update Prompt, Camera/Share, Push Notification Receipt) | Status |
|---|---|---|
| iPhone Safari | Safe-area notch/home indicator, orientation flip, virtual keyboard clearance, OAuth redirect, SW update prompt, Web Share | **NOT RUN** |
| Installed iPhone PWA | Standalone `display: standalone`, cold offline launch, session cookie isolation across Safari & Standalone containers, APNs/VAPID push receipt | **NOT RUN** |
| Android Chrome | Before-install prompt, keyboard resize with Dock/Toast, back gesture, offline recovery | **NOT RUN** |
| Installed Android PWA | WebAPK standalone navigation, background SW update reload consent, offline sign-out draft purge, FCM/VAPID push receipt | **NOT RUN** |
| Tablet (iPadOS / Android Tablet) | `768×1024` / `820×1180` / `1024×768` Studio split-pane touch resizing, keyboard split view | **NOT RUN** |

---

## 16. Production Blockers & External Gates

1. **WebKit Privacy Engine Limitation (`desktop-webkit` 31/32 FAIL):** Windows Playwright WebKit 27.2 (WinCairo/libcurl) ignores `credentials: 'omit'` on same-origin requests; static public assets still cannot transmit cookie-free on same-origin requests in this engine build unless served from a cookieless static origin or verified on Apple iOS/macOS WebKit.
2. **Untested Real-Device Matrix (`NOT RUN`):** Physical iPhone Safari/PWA, Android Chrome/PWA, and Tablet hardware checks remain unexecuted.
3. **External Production Gates (`BLOCKED / OPEN`):**
   - GitHub Actions budget and runner restrictions.
   - Code Scanning availability.
   - Staging deployment & real production HTTPS configuration.
   - Real VAPID push receipt verification.
   - Rollback and recovery drills.
   - Live ABA PayWay end-to-end verification.
4. **Upstream Test Inventory Drift:** `batch11RouteInventory.test.jsx` and `phase06ShellInventory.test.jsx` fail due to upstream `92f42c55` removing `scripts/qa/routeInventory.mjs` and `scripts/qa/phase06ShellInventory.mjs`; `studio-geometry.spec.js:39` fails against untouched `EventsFeature.jsx:296` collapsed filter disclosure.

---

## 17. Final Release Decision

**Decision: HOLD / CONDITIONAL SIGN-OFF FOR V8.7 FRONTEND CHANGES — BLOCKED FOR PRODUCTION RELEASE**

- **Accepted (`PASS`):** V8.7 Studio CLS reduction (`0.1269 → 0.0000`), Guest/Overview layout stability (`<= 0.0190`), 4x-CPU Studio Mobile Preview (`417 ms → 150 ms`) & Modal (`150 ms → 83 ms`) responsiveness, mobile touch-target / keyboard-inset / gold-contrast fixes, ESLint, Vite build, 44-case responsive matrix, 7-surface WCAG 2.2 AA Axe audit, `phase07-marketing-audit` (`58/58`), and Chromium/Firefox worker privacy/update verification (`12/12`).
- **Blocked / Open (`FAIL` / `NOT RUN`):** Windows WebKit privacy check (`v84-worker-updates.spec.js:106`, `31/32`), real hardware PWA verification (`NOT RUN`), upstream broken Vitest inventory specs (`92f42c55`), and external staging/VAPID/HTTPS/CI gates.
