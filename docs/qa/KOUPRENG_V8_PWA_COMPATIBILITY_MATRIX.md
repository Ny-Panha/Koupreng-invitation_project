# Koupreng V8 — PWA Compatibility, Device & Test Matrix

**Test Date:** 2026-12-10  
**Verified Against Build:** `apps/frontend-user/dist` (`sw.js` 9,399 B) & `apps/frontend-admin/dist` (`admin-sw.js` 9,292 B)

---

## 1. Automated 11-Viewport Responsive & Visual Density Matrix (Chromium Headless)

Executed via `apps/frontend-user/tests/e2e/v8-pwa-audit.spec.js` and `v7-responsive-audit.spec.js` (`--project=desktop-chromium`, `--workers=3`) across both User and Admin PWAs in Khmer (`km`), English (`en`), Light (`light`), and Obsidian Dark (`dark`) modes:

| Viewport | Dimensions | Form / UI Class | Horizontal Overflow | Mobile / Tablet Nav Shell | Pass Status |
|---|---:|---|---|---|---:|
| Small mobile | `320 × 720` | Single-col compact cards & sheets | `0 px` (`scrollWidth <= 320`) | 5-tab compact dock + 50px top bar | **PASS** (Chromium) |
| Standard mobile | `360 × 800` | Compact 40px inputs / 38px btns | `0 px` (`scrollWidth <= 360`) | 5-tab dock (`user` & `admin`) | **PASS** (Chromium) |
| Mobile | `375 × 812` | Mobile card tables & sheets | `0 px` (`scrollWidth <= 375`) | 5-tab dock + drawer z>header | **PASS** (Chromium) |
| iPhone standard | `390 × 844` | 2x2 KPI tiles + compact forms | `0 px` (`scrollWidth <= 390`) | Sticky `<42px` context bar + dock | **PASS** (Chromium) |
| Large mobile | `430 × 932` | Two-column quick actions | `0 px` (`scrollWidth <= 430`) | Bottom dock + drawer | **PASS** (Chromium) |
| Small tablet | `768 × 1024` | Adaptive grid + drawer nav | `0 px` (`scrollWidth <= 768`) | Responsive drawer + 20px gutter | **PASS** (Chromium) |
| Tablet | `820 × 1180` | Balanced 2-col workspace | `0 px` (`scrollWidth <= 820`) | Tablet Studio rail + 2-col Admin | **PASS** (Chromium) |
| Large tablet | `1024 × 768` | Sidebar rail + full tables | `0 px` (`scrollWidth <= 1024`) | Collapsed desktop rail + tables | **PASS** (Chromium) |
| Laptop | `1280 × 800` | Expanded workspace + split Studio | `0 px` (`scrollWidth <= 1280`) | Persistent sidebar + desktop nav | **PASS** (Chromium) |
| Desktop | `1440 × 900` | Studio split preview + full tables | `0 px` (`scrollWidth <= 1440`) | Expanded workspace | **PASS** (Chromium) |
| Large desktop | `1920 × 1080` | Max-width bounded layout | `0 px` (`scrollWidth <= 1920`) | Centered workspace (`max-width`) | **PASS** (Chromium) |

---

## 2. Platform & Browser Verification Matrix

> [!IMPORTANT]
> Physical Android hardware, Samsung Internet APK, iOS Safari hardware, and Apple WebKit Home Screen WebApp shells are **not present in this Windows CI environment** and therefore remain **UNTESTED on physical devices**. Only headless Chromium Playwright behavior and static meta/CSS contracts are claimed as verified below.

| Target Environment | Manifest & Icons | SW Scope & Cache Isolation | Offline Shell Reload | Install UX / Guidance | Standalone / Safe Areas / Keyboard CSS | Verification Status |
|---|---|---|---|---|---|---|
| **Desktop Chrome / Edge (Chromium)** | Valid JSON, distinct IDs (`/` vs `/dashboard`), 192/512 `any` + `maskable` PNGs | `/sw.js` (`koupreng-user-*`) & `/admin-sw.js` (`koupreng-admin-*`) isolated | Offline `/i/audit-event` reloads cached `index.html` + shows `Offline mode` banner | `beforeinstallprompt` captured; suppressed on `/i/*`, `/w/*`, `/welcome/*`, `/telegram*` | `viewport-fit=cover`, `interactive-widget=resizes-content`, `overscroll-behavior-y: contain` in standalone | **PASS** (Playwright Chromium) |
| **Android Chrome (Physical)** | `manifest.webmanifest` passes schema + icon tests | Same Chromium SW engine & origin policy | Untested on physical cellular handoff | Chrome install banner contract wired | `interactive-widget=resizes-content`, `data-keyboard-open` + `:has(input:focus)` hides docks | **UNTESTED (Physical hardware unavailable)** |
| **Samsung Internet** | Distinct icons + `maskable` safe zones prepared | Same WebAPK + SW standard | Untested on physical device | Same Chrome WebAPK flow | CSS safe-area insets applied | **UNTESTED (Physical hardware unavailable)** |
| **iOS Safari (Browser mode)** | `<link rel="apple-touch-icon">` & PNG icons bundled | WebKit SW API compatible in source | Untested in WebKit Engine | `isIosSafari()` triggers Share -> Add to Home Screen banner only in auth routes | `viewport-fit=cover` + safe-area insets + `16px` input font rules on narrow screens | **UNTESTED (WebKit / iOS device unavailable)** |
| **iOS Installed Home Screen PWA** | Separate `apple-mobile-web-app-title` (`Koupreng` vs `KP Admin`) | Isolated origin WebKit data store | Untested in WebKit | Suppresses install banner when `navigator.standalone === true` | `100dvh`, safe-area-bottom padding on docks & modals | **UNTESTED (iOS hardware unavailable)** |
| **Desktop Safari (macOS)** | Standard manifest + apple icon meta | Standard SW in source | Untested in WebKit | Native Safari dock/install | Responsive CSS standard | **UNTESTED (macOS / Safari unavailable)** |

---

## 3. Automated Security, Privacy, Offline & Accessibility Checks Run After Final Edit

| Check Command | Scope | Result |
|---|---|---|
| `node scripts/sync-design-tokens.cjs --check` | Token parity across User & Admin | **PASS** (2 exports verified) |
| `node scripts/sync-pwa-assets.cjs --check` | Shared PWA helpers synced across User & Admin | **PASS** (6 files verified) |
| `npm --prefix apps/frontend-admin run lint` | Admin ESLint | **PASS** (0 errors) |
| `npm --prefix apps/frontend-user run lint` | User ESLint | **PASS** (0 errors) |
| `npm --prefix apps/frontend-admin test -- --maxWorkers=2` | Admin Vitest suite | **PASS** (`43 files, 204 tests passed`) |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | User Vitest suite (incl. `pwaArchitecture.test.js`, `clearUserPrivateData.test.js`) | **PASS** (`291 files, 2275 tests passed`) |
| `npm --prefix apps/frontend-admin run build` | Production Vite bundle + `admin-sw.js` | **PASS** |
| `npm --prefix apps/frontend-user run build` | Production Vite bundle + `sw.js` | **PASS** |
| `npm --prefix apps/frontend-user run test:e2e -- tests/e2e/v8-pwa-audit.spec.js tests/e2e/v7-responsive-audit.spec.js tests/e2e/batch12-core-hardening.spec.js tests/e2e/v61-studio-welcome-qr.spec.js tests/e2e/guest-workspace.spec.js --project=desktop-chromium --workers=3` | PWA manifests, SW privacy/isolation, offline reload, CLS budget, 11-viewport density, WCAG 2.2 AA Axe, V6.1 Studio/Welcome/QR, Guest workspace & Batch 12 | **PASS** (`27 / 27 passed in 1.1m`) |

---

## 4. Measured Performance & Bundle Notes

- **Core Web Vitals (Local Playwright Emulation on `/app/events/101`):**
  - **CLS:** Measured `<= 0.1` cleanly enforced by `v8-pwa-audit.spec.js`.
  - **LCP / INP:** Headless local Vite preview does not represent 4G mobile production latency or backend TTFB (`<= 2.5s` LCP and `<= 200ms` INP remain target SLAs to validate against deployed Nginx + Spring Boot).
- **Large Chunk Observations from Vite Build Output:**
  - `apps/frontend-user/dist/assets/vendor-three-*.js`: `885.43 kB` (`236.95 kB` gzip) — lazy-loaded solely on 3D wax/envelope invitation templates.
  - `apps/frontend-user/dist/assets/vendor-echarts-*.js`: `551.51 kB` (`188.27 kB` gzip) — lazy-loaded solely on analytics/chart routes.
  - Core shell `index-*.js` sits at `463.17 kB` (`111.53 kB` gzip).
