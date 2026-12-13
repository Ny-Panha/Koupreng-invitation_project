# KOUPRENG V8.5 — PHYSICAL DEVICE, PUSH & CAPABILITY ACCEPTANCE WORKSHEET

**Rule:** Browser engine emulation (Desktop Chromium, Mobile Chromium Pixel 7 emulation, Desktop Firefox, Desktop WebKit) verifies runtime logic and responsive layout only — **it does not substitute for physical hardware tests.** All physical hardware rows below require owner verification on actual devices with staging HTTPS and configured VAPID keys.

---

## 1. Automated Verification Summary (Code & Architecture)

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
