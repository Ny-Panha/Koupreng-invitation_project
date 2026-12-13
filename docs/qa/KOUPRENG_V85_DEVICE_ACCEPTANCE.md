# KOUPRENG V8.5 — PHYSICAL DEVICE, PUSH & CAPABILITY ACCEPTANCE WORKSHEET

**Rule:** Browser engine emulation (Desktop Chromium, Mobile Chromium Pixel 7 emulation, Desktop Firefox, Desktop WebKit) verifies runtime logic and responsive layout only — **it does not substitute for physical hardware tests.** All physical hardware rows below require owner verification on actual devices with staging HTTPS and configured VAPID keys.

---

## 1. Automated Verification Summary (Code & Architecture)

Full Chromium 156 on Windows accepted both app installs using a disposable profile. It launched each separate manifest identity and reported the expected worker script. After disconnecting, the User landing page rendered and the Admin dashboard shortcut reopened the sign-in page with the offline status visible. The headless windows reported `display-mode: standalone` as false. This verifies installation API, launch routing and offline content on the test host. OS window chrome and physical devices remain open. The disposable apps were uninstalled after testing.

The Web Push MySQL checks ran with the fresh and upgrade migration tests and passed 8/8 as a combined group. Real receipt requires authorized staging settings `KOUPRENG_PUSH_PUBLIC_KEY`, `KOUPRENG_PUSH_PRIVATE_KEY`, `KOUPRENG_PUSH_STORAGE_KEY` and `KOUPRENG_PUSH_SUBJECT`, plus controlled devices and a synthetic account. No live provider acceptance or notification receipt is recorded. [WebKit Home Screen push behavior](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)

| Capability | Verified Scope | Result | Limitation / Residual |
|---|---|---|---|
| Push Subscription Storage & SSRF Guard | Backend V74 encrypted push preferences & allowlisted URLs ([`KOUPRENG_V82_DEVICE_AND_PUSH.md`](./KOUPRENG_V82_DEVICE_AND_PUSH.md)) | **PASS (Code/Unit)** | Live APNS/FCM push receipt requires configured `KOUPRENG_PUSH_*` VAPID env vars on staging HTTPS |
| Separate Manifests & Scopes | `User` (`/manifest.webmanifest`, `sw.js`, `/login`) vs `Admin` (`/manifest.webmanifest`, `admin-sw.js`, `/dashboard`) | **PASS (HTTP Fixture)** | Installed standalone launch behavior requires physical iOS/Android check |
| Visual Viewport Keyboard Avoidance | `useVisualViewportKeyboard()` toggles `[data-keyboard-open="true"]` → hides `.host-mobile-dock`, `.event-mobile-dock`, `.admin-mobile-dock` | **PASS (CSS/Runtime)** | Real software keyboard geometry varies by iOS/Android OS version |
| Telegram Mini App Mode | `--mode telegram` excludes `sw.js` & `admin-sw.js` (`Test-Path -> False`) | **PASS (Build Verification)** | Live Telegram client WebView testing not run here |
| Lazy QR Scanner (`jsQR`) | Excluded from initial `index` chunk; emitted as separate lazy `jsQR-*.js` bundle | **PASS (Vite Build)** | Physical camera autofocus/lighting & USB HID barcode scanner require real device |

---

## 2. Fillable Physical-Device Acceptance Worksheet (Owner Action Required)

| # | Platform & Browser Mode | App | Required Journeys & Hardware Checks | Candidate SHA / Env | Observed Result | Status |
|---|---|---|---|---|---|---|
| D-01 | iPhone Safari + Add to Home Screen | User | Independent Home Screen icon/launch, Notch/Dynamic Island safe areas, focus input (`16px` no iOS auto-zoom), Khmer text input, landscape dock, swipe-safe bottom sheets | *Staging HTTPS* | Pending physical iPhone test | **NOT RUN (No iOS hardware)** |
| D-02 | iPhone Safari + Home Screen | User | Explicit user-gesture Web Push opt-in, lock-screen generic alert (no PII/amounts), tap opens `/app/events/:id/*`, app badge update, unsubscribe | *Staging + VAPID* | Pending physical iPhone + VAPID | **BLOCKED (No hardware/VAPID)** |
| D-03 | iPhone Safari + Home Screen | Admin | Separate Admin install, login, `DetailDrawer` bottom sheet review, offline sign-out lock | *Staging + VAPID* | Pending physical iPhone test | **NOT RUN (No iOS hardware)** |
| D-04 | iPad Safari (Portrait/Landscape & Split View) | User & Admin | Event workspace sticky rail + Studio split editing + Floor plan zoom | *Staging HTTPS* | Pending physical iPad test | **NOT RUN (No iPad hardware)** |
| D-05 | Android Chrome (Installed WebAPK) | User & Admin | Both apps install independently, Android system Back behavior across modals/drawers, camera QR scan permission grant/deny/revoke teardown, offline launch & reload | *Staging HTTPS* | Pending physical Android test | **NOT RUN (No Android hardware)** |
| D-06 | Android Samsung Internet | User | Verify capability fallbacks when Web Push / Badging / Share APIs differ | *Staging HTTPS* | Pending Samsung Internet device | **NOT RUN** |
| D-07 | Desktop Chrome / Edge + USB HID Scanner | User | Install standalone PWA window, two-window update pill with dirty draft, exported ticket A4 print/PDF & live HID check-in scan | *Staging HTTPS* | Pending physical scanner & printer | **NOT RUN (Hardware check)** |
| D-08 | Printed Ticket & Welcome QR Posters | Guest / Check-in | Print sample tickets (7 designs) + Entrance Welcome QR at 100% scale; scan across phones verifying quiet zones & duplicate check-in rejection | *Staging HTTPS* | Pending print & scan | **NOT RUN (Physical print)** |
