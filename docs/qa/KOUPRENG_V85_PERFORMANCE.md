# KOUPRENG V8.5 — COMPARABLE PERFORMANCE & RELIABILITY EVIDENCE

**Measurement Conditions:** Headless Chromium (`390×844`), CDP `CPUThrottlingRate = 4`, CDP `Network.emulateNetworkConditions` (`latency = 150 ms`, `downloadThroughput = ~1.6 Mbps`, `uploadThroughput = ~750 Kbps`), 5 independent cold browser contexts + 5 warm reloads per route against built production `dist/` bundles and local fixture APIs.  
**Notice:** Local lab measurements are diagnostics, not real-user Core Web Vitals p75 field data.

---

## 1. Raw Uncompressed vs Production Gzip Cold & Warm Measurements (V8.6 Candidate)

Because local HTTP `serveDist` in [`verify-v86-after.mjs`](file:///C:/Users/ASER%20Nitro/.gemini/antigravity/brain/df05bfe9-19cd-4edf-9268-f9d3992b9a73/scratch/verify-v86-after.mjs) served un-gzipped JS/CSS payloads (`~990 kB` raw vs `~266 kB` gzipped), [`check-guests-cls-and-gzip-perf.mjs`](file:///C:/Users/ASER%20Nitro/.gemini/antigravity/brain/df05bfe9-19cd-4edf-9268-f9d3992b9a73/scratch/check-guests-cls-and-gzip-perf.mjs) measured cold loads with `Content-Encoding: gzip` enabled (matching `nginx.conf`).

| Route | V8.4 Prior Cold LCP (single run) | V8.6 Raw Cold Median LCP (5 trials) | V8.6 Gzip Cold Median LCP (5 trials) | V8.6 Warm SW Median LCP (5 trials) | Median Warm TBT | Max CLS (`cold` / `warm`) |
|---|---:|---:|---:|---:|---:|---:|
| User `/login` | 3,640 ms | 8,272 ms *(raw)* | **3,068 ms** *(FCP 2,612 ms)* | **812 ms** *(FCP 328 ms)* | 27 ms | `0.0049` / `0.0000` |
| Admin `/login` | 4,320 ms | 4,688 ms *(raw)* | **2,496 ms** *(FCP 1,916 ms)* | 4,468 ms *(no SW on `/login` uncached)* | 0 ms | `0.0142` / `0.0142` |
| User `/app/events/101` | — | 10,268 ms *(raw)* | — | **1,592 ms** *(FCP 388 ms)* | 353 ms | `0.0438` / `0.0000` |
| Admin `/dashboard` | — | 4,828 ms *(raw)* | — | **656 ms** *(FCP 216 ms)* | **0 ms** | `0.0000` / `0.0000` |
| User `/app/events/101/guests` | — | 10,012 ms *(raw)* | 4,040 ms *(FCP 2,648 ms)* | **1,216 ms** *(FCP 372 ms)* | 141 ms | **`0.2501`** / **`0.1577`** |

---

## 2. Production Bundle Audit (Vite 8.3.5 + Rolldown)

- **`apps/frontend-user/dist`:**
  - `index-*.js`: `463.34 kB` (`111.44 kB gzip`)
  - `vendor-react-*.js`: `250.83 kB` (`79.71 kB gzip`)
  - `vendor-icons-*.js`: `67.01 kB` (`21.39 kB gzip`)
  - `MotionConfigContext-*.js`: `55.96 kB` (`20.62 kB gzip`)
  - **Lazy-split heavy dependencies verified intact:** `GoldenResidenceLayout` (`Three.js`: `990.83 kB` / `266.01 kB gzip`), `vendor-echarts` (`551.51 kB` / `188.27 kB gzip`), `jsQR` (`129.98 kB` / `47.51 kB gzip`).
  - **Dev-only gallery excluded:** zero `*DesignGallery*` files emitted in `dist/assets/`.
- **`apps/frontend-admin/dist`:**
  - `index-*.js`: `321.30 kB` (`100.75 kB gzip`)
  - `AdminDashboardPage-*.js`: `28.14 kB` (`7.58 kB gzip`)
  - `CreativeStudio-*.js`: `195.84 kB` (`56.81 kB gzip`), **zero** Three.js or `DesignGallery` chunks.
- **Telegram Builds (`--mode telegram`):**
  - User (`dist-telegram`): `vendor-react` `65.85 kB gzip`, `telegram` `16.90 kB gzip`, **`sw.js` = `False`**.
  - Admin (`dist-telegram`): `telegram-admin` `117.46 kB gzip`, **`admin-sw.js` = `False`**.

---

## 3. Bottleneck Analysis & Honest Residual Risks

1. **Admin `/login` Cold LCP (`2,496 ms` gzipped)** meets the `<= 2.5s` lab threshold and improves cleanly over the `4,320 ms` baseline.
2. **User `/login` Cold LCP (`3,068 ms` gzipped)** improved vs `3,640 ms` baseline but still exceeds `2,500 ms` under `4x CPU + 150ms RTT` because `index` (`111.44 kB gzip`) + `vendor-react` (`79.71 kB gzip`) + `MotionConfigContext` (`20.62 kB gzip`) + inline split-artwork SVG parse block first meaningful paint before route hydration; warm cached launch drops to `812 ms`.
3. **User `/app/events/101/guests` CLS (`0.2501` cold / `0.1577` warm):** Adding `min-height: 340px` to `.guest-list-panel` did not eliminate the shift because async `EventWorkspace` breadcrumb/header + `GuestStats` 4-card summary grid push the guest table down once `/invitations/101` and `/guests/overview` resolve. Recommended follow-up for Codex: lock explicit skeleton height on `GuestStats` + `EventWorkspace` header shell before data arrives.
