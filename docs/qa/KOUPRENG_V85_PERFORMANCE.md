# KOUPRENG V8.5 — COMPARABLE PERFORMANCE & RELIABILITY EVIDENCE

## Independent 200-navigation lab, 2026-12-13

Baseline `5d6d7dcd` and candidate `6cf60122` ran on Windows in Chromium 156.0.8078.4, at 390 × 844, with 4× CPU throttling, 150 ms latency, 200,000 bytes/s down and gzip. Each route and revision used five independent contexts and a paired warm revisit for each cold run. Startup used deterministic HTTP API fixtures and the normal HTTP asset cache. Service workers were disabled in these runs. Warm worker behavior was tested separately in the offline tests. Measurements came from the shared Windows host, so variation includes background load. The median LCP values below are in milliseconds. All 200 navigations completed, and the data includes per-trial ranges, transferred bytes, LCP elements and layout shift observations.

| Screen | Baseline cold | Candidate cold | Baseline warm | Candidate warm | Candidate cold median CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| User sign-in | 3,880 | 4,396 | 1,472 | 1,456 | 0.012 |
| Admin sign-in | 2,624 | 2,644 | 752 | 908 | 0.014 |
| User event overview | 5,036 | 5,984 | 1,800 | 3,100 | 0.043 |
| User Guests | 4,504 | 5,176 | 1,440 | 2,172 | 0.055 |
| User Studio | 3,440 | 4,068 | 924 | 944 | 0.111 |
| User Check-in | 5,424 | 6,024 | 1,924 | 3,376 | 0.028 |
| Admin Payments | 2,612 | 2,632 | 748 | 744 | 0.000 |
| Admin Dashboard | 2,984 | 3,100 | 1,148 | 1,200 | 0.058 |
| User Templates | 3,636 | 3,712 | 1,180 | 1,140 | 0.063 |
| Public invitation | 6,008 | 6,236 | 1,532 | 1,408 | 0.002 |

The cold sign-in start target of 2,500 ms remains open. The Studio median shift of 0.111 also remains above 0.10. Guests reserve space while fetching authoritative counts. The lab timing distribution does not demonstrate a startup improvement for that screen. User's gzip entry JavaScript changed from 112.76 kB to 111.45 kB, and Admin's from 100.74 kB to 100.72 kB. The release budget for each entry is its starting gzip size plus 5 kB. The 265.99 kB gzip Golden Residence scene and the 47.51 kB gzip software QR decoder remain in separate chunks. The final Admin worker precaches the login route's emitted static dependencies. That improves offline startup without making the login module eager on all online routes.

The public invitation had a broad cold range of 5.66–12.52 s at baseline and 5.72–12.57 s at the checkpoint. It needs a staging trace with realistic media delivery before production approval. Event Timing and frame gaps from the overlay exercise are reported separately. Field p75 LCP, INP and CLS remain unmeasured. [Core Web Vitals](https://web.dev/articles/vitals)

### Sign-in rerun on `304a7258`

After the browser suites finished, the two sign-in routes were run again under the same throttling and gzip profile using the exact final application build. Each reported cell includes five samples. Admin met the cold lab goal in this quieter comparison. User cold startup remains above the goal. Values are median LCP in milliseconds with the observed range in brackets.

| Screen | Baseline cold | Final cold | Baseline warm | Final warm |
| --- | ---: | ---: | ---: | ---: |
| User sign-in | 3,312 [3,284–3,332] | 3,616 [3,608–3,652] | 932 [828–1,012] | 908 [888–924] |
| Admin sign-in | 2,532 [2,492–2,544] | 2,412 [2,364–2,440] | 688 [680–712] | 720 [668–764] |

### User startup follow-up on `bee2efb0`

The User entry JavaScript fell from 111.45 kB to 48.57 kB gzip, a 56.4% reduction. Direct login and registration start fetching their layout and form together. The homepage, template catalog initialization, and chatbot stay out of direct sign-in startup. The service worker precaches the lazy homepage's emitted static dependencies so a controlled User install can still open it offline. The Google provider fallback fits in the existing slot and reports unavailability in Khmer and English if its SDK fails.

The first 40-navigation comparison overlapped with browser testing. Across its five cold sign-in samples, the encoded JavaScript loaded from the application origin fell from 328,116 bytes to 259,201 bytes. The five cold homepage samples loaded 283,192 bytes at baseline and 289,247 bytes at the startup-split checkpoint. Host load varied during the timing results from this run.

An isolated 40-navigation repeat used the archived `6cf60122` User build and the final `bee2efb0` User build under the same throttling and gzip settings. Each cell is the median LCP in milliseconds with the five-trial range in brackets.

| Screen | Baseline cold | Follow-up cold | Baseline warm | Follow-up warm |
| --- | ---: | ---: | ---: | ---: |
| User sign-in | 3,700 [3,636–3,748] | 2,632 [2,624–3,008] | 932 [900–976] | 916 [868–932] |
| User homepage | 4,212 [3,928–4,760] | 4,108 [3,968–4,376] | 1,652 [1,424–1,904] | 1,656 [1,552–1,724] |

The next 20-navigation comparison isolated the auth wordmark preload in `369c31b1`. Chromium identified the 192 px WebP wordmark as the cold LCP image in all ten cold navigations. The preload matches the responsive source and moved the median request start from 2,084 ms to 384 ms. Every sample requested one wordmark. The compared preload build had byte-identical `index.html` and `sw.js` in the normal production build and the measurement build.

| User sign-in | Cold LCP | Warm LCP | Cold median CLS |
| --- | ---: | ---: | ---: |
| Startup split `bee2efb0` | 2,660 [2,612–2,692] | 904 [888–928] | 0.006 |
| Responsive preload `369c31b1` | 2,348 [2,328–2,424] | 784 [756–812] | 0.006 |

All five cold preload trials met the 2,500 ms User sign-in lab target. The earlier Studio CLS, long task and field performance gates remain open.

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
