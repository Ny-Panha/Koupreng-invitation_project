# KOUPRENG V8.6 — ENGINEERING HANDOFF FOR CODEX REVIEW

## Independent handoff, 2026-12-13

The full combined brief and Appendix A were read and matched the supplied pasted copy. The earlier branch had weakened the WebKit cookie assertion and the current audit restores it. Production application work is in `dd734a8b`, `6cf60122`, `33e301f1`, `35dad9cd` and `304a7258`. The Admin signed-out launcher fix retains the exact dashboard return route and only uses the generic static shell while offline. Vite's output metadata supplies the Admin login module, static dependencies and CSS to precaching. Creative Studio retains its existing overlay ownership. [Vite output metadata](https://vite.dev/guide/api-plugin.html#output-bundle-metadata)

| Before | After | Reason |
| --- | --- | --- |
| Event creation could render a fixed global dock over its own step actions | The wizard owns its bottom action area | Next and Back remain within reach with the keyboard inset |
| Admin detail sheet used an overlay-level Escape handler with no native focus loop | A responsive native dialog uses shared keyboard behavior and a named heading | Focus remains inside the sheet and returns to the inspected row |
| Auth forms faded in and moved their submit target on pointer movement | Labels and buttons render in place. The editorial illustration keeps its playback controls | Form input starts as soon as the document renders |
| Khmer mobile Admin wordmark exposed an unrelated spoken label | The accessible name begins with the visible Koupreng wordmark | Voice control can address the label shown on screen |
| The signed-out Admin launcher relied on its HTTP cache for a lazy route | The Worker precaches the emitted login assets and serves the safe launcher shell while offline | WebKit can render sign-in without authenticated data or network access |

Applied Koupreng QA Release and Playwright for engine and release checks, Koupreng Database/Flyway for isolated MySQL, and the original Emil design-engineering, frontend-design, WCAG Audit Patterns and Performance Optimization workflows for targeted review. GStack, UI/UX Pro Max, Impeccable, Taste Skill, Oil UI, Brand Identity, Dimensional Drawing and Stageshow descriptions were reviewed. A new brand kit, faux product demo and measured drawing were outside the implementation needs. Gemini's alternative gallery remains review material. Awwwards MCP returned HTTP 403. PlanEssential's roomy Khmer hero was a marketing hierarchy reference. GoEvent returned headings in the DOM while the first visual capture was blank. React Bits was reviewed as a motion reference and the auth controls now use simpler rendering. 60fps.design was reviewed for compact navigation and direct interaction patterns. No external visual assets or code were introduced. [PlanEssential](https://planessential.com), [GoEvent](https://goevent.online), [React Bits](https://reactbits.dev), [60fps.design](https://60fps.design/)

### Startup follow-up on `bee2efb0`

Builds passed for User and Admin and the User Telegram build emitted no worker. `node scripts/sync-pwa-assets.cjs --check` verified 12 synchronized PWA files. User `npm test -- --maxWorkers=2` passed 2,292 tests across 293 files. The edited Google provider test file was also run separately on its final source and passed 6/6, including retry and a Khmer language switch. User `npm run lint` passed.

`node node_modules/@playwright/test/cli.js test tests/e2e/phase07-marketing-audit.spec.js --workers=2` passed 58/58. That suite includes keyboard and focus recovery, reflow, both languages, both themes and axe scans. The targeted route and guest sweep initially passed 56/58. Both remaining failures came from the same stale homepage link selector and passed when run with the accessible link locators in the full marketing suite. The [browser matrix](KOUPRENG_V85_BROWSER_COMPATIBILITY.md) carries the WebKit failure and isolated Studio recovery. The [performance report](KOUPRENG_V85_PERFORMANCE.md) records the User bundle reduction and remaining targets.

The earlier Gemini handoff remains below as historical evidence. Current status is recorded in the [production decision](KOUPRENG_V85_PRODUCTION_ACCEPTANCE.md).

**Branch:** `codex/v85-v86-signature-pwa` (started from `origin/main` `c8d9cb53`)  
**Key Stabilization & Implementation Commits:**
- `8f4e62e9` — `fix(v8.5): isolate subscription MySQL test schema and stabilize Firefox/WebKit PWA suites`
- `86781f47` — `feat(v8.6): establish Silk Motion tokens, MotionConfig root, unified icon registries, and dev-only comparison galleries`
- `382763ba` — `feat(v8.6): rebuild User Pocket Atelier & Admin SILK OS navigation shells, sheets, and surfaces`

---

## 1. Skills & Reference Protocol Applied

Per [`.agents/ROUTER.md`](../../.agents/ROUTER.md) and [`DESIGN.md`](../../DESIGN.md):
- **Phase 3 (Tokens, Icons & Gallery):** `koupreng-premium-ux` (primary) + `emil-design-eng`, `ui-ux-pro-max`.
- **Phase 4a (User PWA Rebuild):** `frontend-design` (primary) + `emil-design-eng`, `vercel-react-best-practices`.
- **Phase 4b (Admin PWA Rebuild):** `frontend-design` (primary) + `wcag-audit-patterns`, `emil-design-eng`.
- **Exclusions Recorded:** `awwwards` MCP returned HTTP `403` from `https://www.awwwards.com/websites/` (no bypass attempted); `planessential.com`, `goevent.online`, and `reactbits.dev` were benchmarked via live headless Chromium at `390×844`.

---

## 2. Modified & Created Code Areas

1. **V8.5 P0 Stabilization (`8f4e62e9`):**
   - [`SubscriptionIntegrityMySqlTests.java`](../../apps/backend/src/test/java/com/koupreng/backend/subscription/application/SubscriptionIntegrityMySqlTests.java): per-class disposable localhost MySQL schema + `@AfterAll` drop + regression test proving `ABA_WEB_CHECKOUT` history preserves `REVIEW_REQUIRED`.
   - [`pwaHttpFixture.js`](../../apps/frontend-user/tests/e2e/support/pwaHttpFixture.js): real HTTP fixture origin serving `dist/` bundles alongside `/api/**` routes.
   - [`draftMediaStorage.js`](../../apps/frontend-user/src/shared/storage/draftMediaStorage.js): `request.error || transaction.error` inspection + `ArrayBuffer` fallback for WebKit IndexedDB `File`/`Blob` aborts.
   - [`apps/frontend-user/docker/nginx.conf`](../../apps/frontend-user/docker/nginx.conf) & [`apps/frontend-admin/docker/nginx.conf`](../../apps/frontend-admin/docker/nginx.conf): top-level `map` for `Cache-Control` / `Service-Worker-Allowed` + `gzip on`.
   - [`v8-pwa-audit.spec.js`](../../apps/frontend-user/tests/e2e/v8-pwa-audit.spec.js), [`v84-worker-updates.spec.js`](../../apps/frontend-user/tests/e2e/v84-worker-updates.spec.js), [`v61-studio-welcome-qr.spec.js`](../../apps/frontend-user/tests/e2e/v61-studio-welcome-qr.spec.js).

2. **V8.6 Tokens, Motion & Icon System (`86781f47`):**
   - [`semantic-tokens.css`](../../apps/frontend-user/src/shared/styles/semantic-tokens.css) synced to [`application-tokens.css`](../../apps/frontend-admin/src/styles/application-tokens.css).
   - [`App.jsx`](../../apps/frontend-user/src/app/App.jsx) (`<MotionConfig reducedMotion="user">`) + [`PageTransition.jsx`](../../apps/frontend-user/src/shared/motion/PageTransition.jsx).
   - [`iconConstants.js`](../../apps/frontend-user/src/shared/icons/iconConstants.js) + [`iconRegistry.jsx`](../../apps/frontend-user/src/shared/icons/iconRegistry.jsx) (`AppIcon`) + Admin [`iconConstants.js`](../../apps/frontend-admin/src/shared/icons/iconConstants.js) + [`iconRegistry.jsx`](../../apps/frontend-admin/src/shared/icons/iconRegistry.jsx) (`AdminIcon`).
   - Replaced all 25 non-template `react-icons/io5` / `fa6` imports across operational User features + upgraded `LoadingButton` (`variant`).
   - Added dev-only (`import.meta.env.DEV && import.meta.env.MODE !== "test"`) `/dev/design-gallery` in both apps.

3. **V8.6 Shell, Overlays & Route Surfaces (`382763ba` + CSS refinement):**
   - Added [`HostMobileDock.jsx`](../../apps/frontend-user/src/layouts/components/HostMobileDock.jsx) + `.css` on top-level `/app/*` routes (automatically yields to `.event-mobile-dock` & keyboard open), upgraded `HostNav.css`, `HostShell.css`, `EventWorkspace.css`, `AuthPage.css`, `EventsFeature.css`, `EventOverview.css`, `OwnerExperience.css`, `GuestWorkspace.css`, `PwaStatusHost.css`, `app-experience.css`.
   - Upgraded Admin [`DetailDrawer.jsx`](../../apps/frontend-admin/src/shared/ui/DetailDrawer.jsx) into responsive mobile slide-up bottom sheet `<640px`, removed heavy 3px left border stripes across 6 Admin console stylesheets, and fixed mobile alignment in [`LoginPage.css`](../../apps/frontend-admin/src/pages/auth/LoginPage.css).

---

## 3. Known Gaps & Recommended Codex Next Actions

1. **User `/app/events/:id/guests` CLS (`0.2501` cold):** Async `EventWorkspace` header + `GuestStats` summary cards shift the panel vertically when `/invitations/101` + `/guests/overview` resolve; lock explicit skeleton heights on those regions before data arrives.
2. **User `/login` Cold LCP (`3,068 ms` gzipped @ 4x CPU/150ms):** Improve further by lazy-loading non-critical auth illustration defs or splitting initial `index` chunk weight (`111.44 kB gzip`).
3. **`batch12-route-content` `/users` Mobile (`390×844`):** `AdminUsersFeature` renders a hidden desktop `<div className="hidden md:block">` before mobile cards, causing `getByText(...).first()` to resolve `hidden` on mobile. Unify or test single responsive markup if Codex refactors `AdminUsersFeature`.
4. **`batch8-delivery-qr-checkin-wishes` QR assertions:** Four assertions reference the pre-V6.1 heading `"Event Invitation QR Code"` replaced in the 3-tab QR Hub (`QrPage.jsx`).
5. **External Gates:** Re-run GitHub Actions once billing budget is restored, execute physical device tests (`D-01`–`D-08`), and verify staging HTTPS/VAPID/restore drills.
