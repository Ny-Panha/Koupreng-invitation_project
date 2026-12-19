# Koupreng V8.9 Studio performance

The historical V8.8 release report recorded a 5,780 ms Studio cold LCP, 4,513 ms preview readiness, 176 ms preview Event Timing, 140 ms largest preview frame gap, and 965,247 bytes requested before preview. V8.9 also built a fresh comparison from the exact V8.8 commit `ff83eef90f2265887eea1ce8cb2f103eeeb2b6e8`. [V8.8 performance report](KOUPRENG_V88_PERFORMANCE_REPORT.md)

## Test method

The lab uses production builds served on loopback, headless Chromium, a Pixel 7 profile at 390 × 844 CSS px, 4× CPU throttling, 150 ms latency, and 200,000 bytes per second in both directions. Five new browser contexts open `/app/events/101/invitation` with the same two Khmer and three English fixture profiles as V8.8. The harness waits for the preview button and then holds the same 1.1 seconds before clicking. It validates the existing readiness notice before probing the committed canvas and browser font status. Each warm trial closes and reopens the preview from the same document. HTTP cache behavior can still be affected by Playwright fixture interception. The lab blocks service workers. Installation, offline startup, and updates run in separate real-worker tests. [Measurement harness](evidence/v89/measure-studio.mjs)

Readiness is elapsed time from `pointerdown` until the recovery notice disappears after `PREVIEW_READY`. This indicates the renderer's message listener is ready to receive draft content. In V8.8 the handshake could precede final fonts and media. V8.9 keeps the same signal and samples the visible canvas and the browser's subsequent font-ready state separately. The canvas reading is taken after hydration using a renderer check and two animation frames. Treat it as an observation, since automation scheduling and font readiness can affect its timestamps. It does not certify that all high-resolution photos, background art, video, or audio have finished loading.

The lab observes Event Timing and frame gaps from the first 1.8 seconds after the pointer interaction, with 1900 ms of elapsed time before extraction. This is a scoped interaction proxy. Field INP and physical display refresh rates remain unmeasured. CLS uses the largest burst of unexpected shifts observed in the session. [LCP measurement guidance](https://web.dev/articles/optimize-lcp)

## What the waterfall showed

- The V8.8 iframe first runs the full User app and then starts WeddingSite and template chunks. In one Khmer sample, the shared template experience request started 807 ms after frame navigation and the Khmer Celestial renderer started at 3,128 ms. The template body still had active font work when the readiness sample finished.
- The protected Studio boot joined workspace data with editor modules, fonts, and tools used later in editing. Its early editor hint was already working in V8.8. V8.9 preserves that hint and isolates optional tool suspension. It keeps all core fields interactive while those tools load.
- V8.8 and the first V8.9 experiment each reproduced a 0.7269 layout-shift outlier. Chromium's continuous-scroll scenario also missed its target while section heights were estimated. The final candidate uses live section dimensions and retains layout and style containment.
- Rendering the sections at their actual size exposed another cost in the waterfall. The date-style sample fetched 233,724 bytes of full-size floral art before preview. The final editor uses a 432 × 288 WebP derivative of the same art at 38,054 bytes. The full-size art still supplies invitation templates. The mobile Studio dock also uses its opaque theme surface, which avoids sampling the editor behind a fixed blur during preview opening.
- The selected iframe bootstrap avoids mounting app-wide authentication, entitlement, support, and PWA UI. It uses the same theme provider, browser router, template engine, and channel validation. The parent removes the burst of retry sends and waits for a trusted readiness signal before sending the latest draft. Later edits send at most once per animation frame. [Vite async chunk loading](https://vite.dev/guide/features.html#async-chunk-loading-optimization)

## Production bundle composition

| Asset | V8.8 raw / gzip | V8.9 raw / gzip |
|---|---:|---:|
| User index JavaScript | 155.77 / 48.66 kB | 11.63 / 4.80 kB |
| User app mount | Included in index | 110.98 / 32.77 kB |
| Studio frame mount | Included in app | 0.81 / 0.48 kB |
| Studio editor feature | 236.86 / 61.29 kB | 211.36 / 56.25 kB |
| Khmer Celestial renderer | 29.43 / 9.09 kB | 29.42 / 9.10 kB |
| Shared React vendor | 250.84 / 79.72 kB | 250.84 / 79.72 kB |
| SILK OS index | 323.38 / 101.16 kB | 323.73 / 101.27 kB |

The split creates additional shared chunks. The measured request totals below capture the resulting network cost. Vite still warns about two separate User chunks above 500 kB. They contain ECharts and the Golden Residence template, with gzip sizes of 188.27 kB and 266.04 kB. Neither was on the measured Khmer Celestial Studio path.

## Full diagnostic run

The instrumented run additionally collected named editor stages, preview-frame resources, font status, warm reopens, and standalone login. Some of these trials overlapped other browser QA on the same workstation, increasing timing variance. The isolated cold comparison below is the release comparison. Each cell shows median [minimum–maximum]. [V8.8 diagnostic samples](evidence/v89/baseline-measurements.json) · [V8.9 diagnostic samples](evidence/v89/optimized-measurements.json)

| Diagnostic metric | V8.8 | V8.9 |
|---|---:|---:|
| Celestial renderer request start after frame navigation | 3,086 ms [3,021–3,144] | 236 ms [200–328] |
| Studio editor and Preview button observed after navigation | 5,407 ms [5,263–5,561] | 6,083 ms [5,570–6,848] |
| Cold preview handshake | 4,659 ms [4,524–4,779] | 6,330 ms [5,593–13,726] |
| Warm preview handshake | 4,978 ms [4,778–5,425] | 5,912 ms [5,282–5,972] |
| Canvas paint observation after frame navigation | 5,092 ms [4,787–5,384] | 6,479 ms [5,424–16,416] |
| Font-ready paint observation after frame navigation | 8,052 ms [7,969–8,141] | 7,839 ms [7,300–16,583] |
| User login LCP | 2,760 ms [2,596–3,200] | 2,728 ms [2,684–2,844] |
| SILK OS login LCP | 2,620 ms [2,420–3,216] | 2,496 ms [2,464–2,544] |

The frame's selected renderer request starts substantially earlier. The following dependency and paint work still dominates the total. The recorded resources include the shared template runtime, Khmer fonts, and the selected renderer. The parent timeline also includes long tasks near the preview interaction. A separate V8.9 experiment before the editor thumbnail downloaded 1,206,835 bytes per trial before preview. The optimized editor reduced that to 1,011,328, while the V8.8 comparison used 965,247 bytes. The request reduction target remains open.

## Isolated cold comparison

The cold-only run used the V8.8 measurement window and the same Chromium 156.0.8078.4 settings without other browser QA running concurrently. Each build had five fresh browser contexts. Medians are followed by the observed minimum and maximum. [V8.8 cold samples](evidence/v89/isolated-baseline-metrics.json) · [V8.9 cold samples](evidence/v89/isolated-v89-metrics.json)

| Metric | V8.8 | V8.9 | Gate |
|---|---:|---:|---|
| Studio cold LCP | 5,816 ms [5,780–5,948] | 6,140 ms [5,852–6,352] | FAIL at 4,000 ms. |
| Studio CLS | 0 [0–0] | 0 [0–0] | PASS at 0.05. |
| Preview readiness | 4,524 ms [4,377–5,205] | 4,573 ms [4,480–4,788] | FAIL at 3,000 ms. |
| Preview Event Timing | 168 ms [160–272] | 320 ms [264–400] | FAIL at 100 ms. |
| Largest preview frame gap | 138 ms [136–229] | 274 ms [236–369] | FAIL at 100 ms. |
| Frame time p50 | 17 ms [17–17] | 17 ms [17–17] | Same median. |
| Frame time p95 | 17 ms [17–33] | 17 ms [17–33] | Same median. |
| Bytes transferred before preview | 965,247 [965,247–965,247] | 1,011,328 [1,011,328–1,011,328] | FAIL. Transfer increased by 4.8%. |
| Preview button observed after navigation | 6,017 ms [5,911–6,177] | 6,676 ms [6,397–7,087] | Slower in the isolated run. |
| Celestial renderer request start inside iframe | 3,093 ms [3,025–3,099] | 196 ms [179–264] | Earlier discovery. |

**Performance acceptance is NO-GO.** The editor gained stable scrolling and the frame starts the selected renderer earlier. The paired cold data shows a slower editor startup and a higher preview interaction cost, with a small increase in median readiness inside overlapping ranges. The frame still waits for the shared renderer dependency graph, and the editor now lays out its sections at their true heights to keep navigation stable. The remaining work is reducing editor and shared template rendering costs while retaining correct layouts, fonts, and draft fidelity. Field INP and real-device frame timing were NOT RUN.

The Chrome timeline paired one Khmer fixture from each build. The candidate showed fewer recorded timeline events of at least 50 ms in this sample and a longer maximum event. The sample is diagnostic rather than a benchmark. Raw Chrome timeline files and Playwright traces are preserved locally in `.cache/v89-diagnostic-traces/`. Per-component React profiling was NOT RUN. The lab preceded a preview key correction for a template changing from native to Creative within the same route. The measured Khmer Celestial route keeps the same request graph and renderer. [Chrome timeline summary](evidence/v89/timeline-summary.json)
