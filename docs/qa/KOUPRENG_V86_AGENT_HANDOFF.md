# KOUPRENG V8.6 — ENGINEERING HANDOFF FOR CODEX REVIEW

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
