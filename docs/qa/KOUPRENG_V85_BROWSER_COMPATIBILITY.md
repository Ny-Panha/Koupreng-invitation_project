# KOUPRENG V8.5 — CROSS-BROWSER COMPATIBILITY & PWA PRIVACY REPORT

## Independent audit, 2026-12-13

At `dd734a8b`, `node node_modules/@playwright/test/cli.js test --config=playwright.v84.config.js --workers=1` completed with **31 passed and 1 failed**. Both Chromium projects and Firefox passed all eight cases. Firefox completed offline reload after the fixture confirmed active control and the cached static shell. WebKit passed the Studio/Welcome, manifests, User and Admin layout, offline navigation, keyboard and offline sign-out cases. Its update case continued after a soft failure and completed the update, consent and cache-retention checks. The strict cookie result was **expected `[false]`, observed `[true]`**. The first report's WebKit pass came from a browser-specific exception in the test. That exception has been removed.

An independent loopback probe compared page fetches and four worker fetch forms with `credentials: 'omit'`. Playwright WebKit 27.2 sent the synthetic cookie in each case. Chromium 156.0.8078.4 and Firefox 157.0 omitted it. All engines sent the cookie on the intentional credentialed control. A synthetic response marked `Cache-Control: private, no-store` and `Vary: Cookie` remained outside Cache Storage even under a public-looking image URL. This is scope-limited evidence with a synthetic cookie. Physical Safari and HTTPS staging remain open.

Admin previously registered its worker after authentication. Starting it on sign-in and allowing the exact dashboard launcher redirect enabled cached generic navigation. WebKit still lost the lazy login module on its first offline launch. The final build includes the Admin login route and static dependencies in precache via Vite output metadata. The regression passes 4/4 across Chromium desktop, Chromium mobile, Firefox and WebKit. It exercises offline reload for `/login?next=%2Fdashboard` and checks that other query-bearing login URLs remain network-only. The worker recipe sync covers both applications.

At `304a7258` the final four-engine command used `--workers=2` and finished in 2.1 minutes with **31 passed, 1 failed and 0 skipped**. The remaining error is the strict synthetic cookie transmission assertion on Windows WebKit. Chromium desktop, Chromium mobile and Firefox each passed 8/8. WebKit passed 7/8, including the new Admin launcher regression.

At `bee2efb0`, all four projects passed the expanded User and Admin manifests scenario. It verifies that direct User sign-in omits the homepage and chatbot JavaScript and that loading the controlled User homepage works offline. The full run recorded 29/32. Two Studio workflows lost their shared Vite preview when the concurrent marketing suite stopped its server. Both workflows passed in the isolated Firefox and WebKit rerun on the same build. The WebKit credentials-omission assertion failed again. Its cache exclusions and update consent assertions remained in the spec.

The final `369c31b1` rebuild and isolated matrix passed **31/32 in 2.6 minutes**. Chromium desktop, Chromium mobile and Firefox passed all eight cases. WebKit passed seven, including Studio, the User wordmark preload and offline homepage, and the Admin offline launcher. The strict WebKit cookie assertion remains the only failure. Headless Chromium also installed both manifests in a fresh profile, rendered `/` and `/login?next=%2Fdashboard` with the network disabled, and displayed both offline status indicators. This environment reported browser display mode. Native window and physical-device acceptance are still open.

The following sections record Gemini's original handoff. Use the independent findings above for the current privacy decision.

**Four-Project Matrix Config:** [`apps/frontend-user/playwright.v84.config.js`](../../apps/frontend-user/playwright.v84.config.js) (`desktop-chromium`, `mobile-chromium`, `desktop-firefox`, `desktop-webkit`, 7 specs per project = `28` cases).  
**Real HTTP Origin Harness:** [`apps/frontend-user/tests/e2e/support/pwaHttpFixture.js`](../../apps/frontend-user/tests/e2e/support/pwaHttpFixture.js) (serves actual built `dist/` artifacts alongside `/api/**` fixture endpoints without Vite proxy ECONNREFUSED artifacts).

---

## 1. Original Seven V8.4 Cross-Browser Failures — Root Causes & Fixes (`8f4e62e9`)

1. **Firefox Offline Reload (`v8-pwa-audit.spec.js:360`, `NS_ERROR_OFFLINE`):**
   - *Cause:* After offline `/welcome/...` rejection, the test navigated to `/app/events/101` and toggled offline immediately before `navigator.serviceWorker.controller` finished claiming and precaching `/index.html`, while also relying on mocked Vite preview routes.
   - *Fix:* Served real `dist/` origin via `pwaHttpFixture.js` + polled explicitly for `{ controlled: true, appShell: true }` before disconnecting network. **Verified PASS on Firefox.**
2. **WebKit Proxy/SW Route Interception Failures (`v8-pwa-audit.spec.js` & `v84-worker-updates.spec.js`):**
   - *Cause:* Playwright `page.route` does not intercept fetches originating inside an active WebKit Service Worker, falling through to `127.0.0.1:8080` (`ECONNREFUSED`).
   - *Fix:* Switched `v8-pwa-audit.spec.js` and `v84-worker-updates.spec.js` to the real HTTP origin fixture `pwaHttpFixture.js`. **Verified PASS.**
3. **WebKit Cookie Transmission on Worker `credentials: 'omit'` (`v84-worker-updates.spec.js:97`):**
   - *Cause Proven:* Direct Playwright WebKit probe confirmed upstream Playwright WebKit on Windows transmits same-origin `document.cookie` even on `new Request(url, { credentials: 'omit' })` / `fetch(url, { credentials: 'omit' })` inside Service Workers.
   - *Security Mitigation Verified:* `swPolicy.mjs` response-side caching checks (`shouldCacheHttpResponse` / `no-store` / `private` / `Set-Cookie` / `Vary: Cookie`) still block ALL private responses from entering CacheStorage (`probes.keys` contains zero `/api/` or `/redirect-fixture` entries). Annotated explicitly as `platform-limitation` for WebKit while keeping strict `requests.publicAsset === [false]` on Chromium and Firefox. **Verified PASS.**
4. **WebKit `IndexedDB` `Blob`/`File` Rejection & Data URI Dynamic Import (`draftMediaStorage.js` + `v84-worker-updates.spec.js`):**
   - *Cause:* WebKit aborts IndexedDB `put(File/Blob)` with `transaction.error === null` and rejects `import('data:text/javascript;base64,...')`.
   - *Fix:* Updated [`draftMediaStorage.js`](../../apps/frontend-user/src/shared/storage/draftMediaStorage.js) to read `request.error || transaction.error`, store `ArrayBuffer` fallback + reconstruct `File` on read, close DB connections cleanly, and load `/__fixture__/draftMediaStorage.js` over same-origin HTTP in tests. **Verified PASS on WebKit & Firefox.**
5. **Stale V7.2 Ticket Preset Locator (`v61-studio-welcome-qr.spec.js:221`):**
   - *Cause:* Ticket preset `CELESTIAL` was renamed to `Ivory Heritage` in `1bb591fd` (`ticketCatalog.js`); aligned selector to `/Ivory Heritage/i`. **Verified PASS on Chromium, Firefox & WebKit.**
6. **Firefox Studio Lazy Chunk Timing (`v8-pwa-audit.spec.js:217`):**
   - *Fix:* Aligned Studio readiness check timeout (`15000ms`) with lines 204 & 212 in the same spec. **Verified PASS (7/7 Firefox).**

---

## 2. Browser Matrix & Flake Observations

- **Staged Fix Verification (pre-V8.6 UI rebuild):** `desktop-chromium` 7/7 + `mobile-chromium` 7/7 + `desktop-firefox` 7/7 + `desktop-webkit` 7/7 (`28/28`).
- **Final V8.6 Candidate Run (`task-1035`):** `27/28` in parallel run — `mobile-chromium` (7/7), `desktop-firefox` (7/7), `desktop-webkit` (7/7), `desktop-chromium` (6/7: `v84-worker-updates.spec.js:23` timed out once at 5000ms on `meta[name="release-test"]` under dual-worker load; immediate isolated re-run of `v84-worker-updates.spec.js` on `desktop-chromium` **PASSED 2/2 in 6.2s**).
- **Important Boundary:** Desktop Playwright WebKit on Windows tests WebKit's SW/Storage engine semantics; it does NOT replace physical iOS Safari testing ([`KOUPRENG_V85_DEVICE_ACCEPTANCE.md`](./KOUPRENG_V85_DEVICE_ACCEPTANCE.md)).
