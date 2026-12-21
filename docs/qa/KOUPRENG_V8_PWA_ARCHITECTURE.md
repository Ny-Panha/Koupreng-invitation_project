# Koupreng V8 — Dual PWA Architecture & Security Specification

**Baseline commit:** `127ba0a4` (`feat(v7): iconic responsive UX, tablet/mobile Studio, preview-follow & WCAG 2.2 AA`)  
**Target release:** V8.0 — Dual Iconic PWAs (`apps/frontend-user` & `apps/frontend-admin`)

---

## 1. Deployment Topology & Origin Isolation

Inspecting `infra/nginx/docker/gateway.conf.template` and per-app Dockerfiles (`apps/frontend-user/Dockerfile`, `apps/frontend-admin/Dockerfile`) confirms strict container and origin separation:

- **User Origin (`${USER_SERVER_NAME}`):** Serves `apps/frontend-user/dist` via `apps/frontend-user/docker/nginx.conf`. Hosts `/` (marketing), `/app/*` and `/dashboard/*` (host workspace & Invitation Studio), plus `/i/*`, `/w/*`, `/welcome/*`, and `/telegram*` (guest & embedded surfaces).
- **Admin Origin (`${ADMIN_SERVER_NAME}`):** Serves `apps/frontend-admin/dist` via `apps/frontend-admin/docker/nginx.conf`. Hosts `/dashboard`, `/users`, `/payments`, `/invitations`, `/templates`, and administrative sub-routes.
- **Standalone Container Context Guard:** Both Dockerfiles execute `COPY . .` inside their own `apps/frontend-*` directories. Shared tokens and PWA helper logic are canonically maintained at repo root (`scripts/pwa/*`) and synced into each app (`apps/frontend-user/src/shared/pwa/*`, `apps/frontend-admin/src/shared/pwa/*`), enforced by `node scripts/sync-pwa-assets.cjs --check` and `pwaArchitecture.test.js`.

---

## 2. Manifest Architecture & App Identity

| Property | User PWA (`apps/frontend-user/public/manifest.webmanifest`) | Admin PWA (`apps/frontend-admin/public/manifest.webmanifest`) |
|---|---|---|
| `name` | `Koupreng — កម្មវិធីធៀបអញ្ជើញ` | `Koupreng Admin · SILK OS` |
| `short_name` | `Koupreng` | `KP Admin` |
| `id` | `/` | `/dashboard` |
| `start_url` | `/` | `/dashboard` |
| `scope` | `/` | `/` |
| `display` / `display_override` | `standalone` (`window-controls-overlay`, `standalone`) | `standalone` (`window-controls-overlay`, `standalone`) |
| `theme_color` | `#8f6d31` (Refined Gold / Cream `#f7f5f0` light) | `#166553` (SILK Emerald Teal / Obsidian `#0b0e11` dark) |
| Icons (`any` & `maskable`) | `/branding/pwa/user-icon-{192,512}[-maskable].png` | `/branding/pwa/admin-icon-{192,512}[-maskable].png` + `admin-apple-touch-icon.png` |
| App Shortcuts | Dashboard, Create Event | Dashboard, Payments, Invitations, Users |

Both HTML shells (`apps/frontend-user/index.html`, `apps/frontend-admin/index.html`) include:
- `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />`
- Dual light/dark `<meta name="theme-color" media="(prefers-color-scheme: ...)">`
- `<meta name="apple-mobile-web-app-capable" content="yes" />` & `<link rel="apple-touch-icon">`
- `<link rel="manifest" href="/manifest.webmanifest" />`

---

## 3. Service Worker Scopes, Build Generation & Cache Isolation

Service workers are generated deterministically at Vite `closeBundle()` via `scripts/pwa/viteServiceWorkerPlugin.mjs` without introducing unbundled external Workbox/CDN runtime dependencies inside Docker builds:

- **User SW:** `dist/sw.js` (`9,399` bytes verified), registered only when NOT in `?embed=`, `/telegram*`, or `/templates/creative-canvas/preview`, and disabled completely when Vite runs in `--mode telegram` (`apps/frontend-user/vite.config.js`). Scope: `/`.
- **Admin SW:** `dist/admin-sw.js` (`9,292` bytes verified), registered at scope `/` on the Admin origin via `AdminPwaStatusHost.jsx`.
- **Unique Cache Namespaces:**
  - User: `koupreng-user-static-v8-<buildId>` and `koupreng-user-public-v8-<buildId>`
  - Admin: `koupreng-admin-static-v8-<buildId>` and `koupreng-admin-public-v8-<buildId>`
- **Isolated Cleanup:** On `activate`, `isForeignOrActiveCache()` only deletes older caches matching the worker's own `APP_PREFIX` (`koupreng-user-` vs `koupreng-admin-`). One app can never evict the other's caches even if previewed on shared hosts in tests.

---

## 4. Request Routing & Privacy Matrix (`scripts/pwa/swPolicy.mjs`)

| Request Class | User SW Strategy | Admin SW Strategy | Rationale |
|---|---|---|---|
| Non-`GET` mutations (`POST`, `PUT`, `DELETE`) | `network-only` (native pass-through) | `network-only` | Prevent queued or spoofed offline writes |
| Requests with `Authorization` header | `network-only` | `network-only` | Never persist authenticated API payloads in Cache Storage |
| `?token=` or `?embed=` query params | `network-only` | `network-only` | Protect private guest RSVP proofs and embed previews |
| Sensitive API paths (`/api/v1/auth`, `admin`, `payments`, `orders`, `subscriptions`, `checkout`, `guests`, `rsvp`, `seating`, `tickets`, `ticket`, `qr`, `check-in`, `memories`, `wishes`, `expenses`, `gifts`, `budget`, `events`, `dashboard`, `invitations`, `notifications`, `users`, `organizations`, `ai`) | `network-only` | `network-only` | Strict privacy boundary and V6.1 security parity |
| All remaining `/api/*` paths (including `/templates`, `/i18n/messages`) | `network-only` | `network-only` | Preserves server authority on pricing/publication, browser HTTP cache headers, and E2E page interception |
| `text/event-stream` (`Accept`) | `network-only` | `network-only` | Preserve SSE streams without SW buffering |
| `/assets/*` (Vite hashed bundles) | `immutable-static` (Cache-First) | `immutable-static` (Cache-First) | Instant cold startup for immutable fingerprinted bundles |
| `/fonts/*`, `/branding/*` | `static-asset` (Cache-First) | `static-asset` (Cache-First) | Offline Khmer & Display typography and icons |
| `/templates/*`, `/images/*` | `public-swr` (bounded `MAX_PUBLIC_ENTRIES = 60`) | `network-only` | Public visual assets only; bounded eviction |
| Navigation (`request.mode === 'navigate'`) | Network-First -> `STATIC_CACHE` `/index.html` fallback | Network-First -> `STATIC_CACHE` `/index.html` fallback | App shell recovers cleanly offline without stale online HTML |
| HTTP `Cache-Control: no-store / private`, `Set-Cookie`, `opaque`, or HTML returned for `/api/*` | Rejected by `shouldCacheHttpResponse` | Rejected by `shouldCacheHttpResponse` | Prevents SPA fallback HTML or private responses from poisoning caches |

Additionally, Nginx `apps/frontend-user/docker/nginx.conf` and `apps/frontend-admin/docker/nginx.conf` set:
- `application/manifest+json` MIME header and `Cache-Control: no-cache, must-revalidate` for `/manifest.webmanifest`
- `Cache-Control: no-cache, must-revalidate` and `Service-Worker-Allowed: /` for `/sw.js` and `/admin-sw.js`
- `no-cache` for HTML entrypoints, preserving immutable long caching on `/assets/*`.

---

## 5. Offline Honesty, Draft Integrity & Account Cleanup

- **Honest Offline UI:** `PwaStatusHost.jsx` and `AdminPwaStatusHost.jsx` surface clear Khmer/English banners (`Offline mode · គ្មានអ៊ីនធឺណិត`) explicitly stating that saves, payments, QR ticket generation, check-in, and approvals require network connectivity. No optimistic "Saved" fakes occur while offline.
- **Install UX Context Rules:** Install prompts are strictly suppressed on guest/embedded routes (`/i/*`, `/w/*`, `/welcome/*`, `/telegram*`) so wedding guests see pure editorial invitations rather than platform install banners. iOS Safari displays explicit Share -> Add to Home Screen instructions only inside authenticated host/admin routes when not already standalone.
- **Safe Update Lifecycle:** New workers install in background and stay in `waiting` until the user explicitly taps `Reload` (posting `SKIP_WAITING`). In `InvitationStudio`, a Studio-specific notice instructs the host to save active edits before reloading. Initial first-visit `clients.claim()` (`!hadController && !updateRequestedByUser`) never interrupts active navigation or typing.
- **Logout & Account-Switch Wipe:**
  - `clearUserPrivateLocalData()` (`apps/frontend-user/src/shared/pwa/clearUserPrivateData.js`) runs inside `useAuthStore.js` on `invalidateSession()` and cross-account `login()`, removing legacy & draft storage keys, clearing IndexedDB databases (`koupreng_studio_media_v1`, `koupreng_gallery_v2`), deleting `koupreng-user-public-*` caches via SW `CLEAR_PRIVATE_CACHES` message, and broadcasting storage resets.
  - `clearAdminPrivateData()` (`apps/frontend-admin/src/shared/pwa/clearAdminPrivateData.js`) runs inside `AdminAuthProvider.jsx` on logout and administrator account switch.
  - IndexedDB gallery persistence (`galleryStorage.js`) also uses a strict storage fallback when IndexedDB is blocked in iOS/embedded webviews.

---

## 6. Notifications, Telemetry & Explicit Scope Limits

- **Telegram & In-App Polling:** Koupreng's transactional alerts (payment verification, RSVP alerts, Telegram bot webhook flow) continue using the existing Telegram integration and in-app notification polling. Web Push (`PushManager` / VAPID) is **not enabled** because backend VAPID key storage and subscription endpoints are outside the V8 frontend scope; the client architecture avoids unauthenticated subscription calls or exposed keys.
- **External Service Dependencies:** Physical device push behavior and live Cloudinary upload/signed playback require backend + Cloudinary credentials unavailable in isolated frontend CI; those constraints are explicitly documented in `KOUPRENG_V8_PWA_COMPATIBILITY_MATRIX.md`.
