# Koupreng V9.0 performance report

**Baseline** V8.9 local main at `7dd9a734`  
**Verification completed** 2026-12-14, Cambodia time

## Method

The labs used production bundles on loopback, headless Chromium 156.0.8078.4, a Pixel 7 emulation at 390 × 844 CSS pixels, 4× CPU throttling, 150 ms latency and a 200,000 byte/s throughput setting. Each comparison used five fresh contexts. API interception supplied identical fictional data and the labs blocked service workers. Playwright workers verified service-worker behavior separately. These are lab results. No production real-user measurements were collected.

The route harness records LCP, the first visible route marker, layout shifts, long tasks and encoded JavaScript bytes. The event-creation interaction measures pointer-down to the next step’s title field. The Studio harness measures from preview pointer-down to the trusted readiness handshake. Its Event Timing sample reflects the tested click. The maximum animation-frame gap reflects the sampled preview window. Global page INP and physical-device performance remain unverified.

[Route harness](evidence/v90/measure-routes.mjs) · [Studio harness](evidence/v90/measure-studio.mjs)

## Route timings

Five-trial medians in milliseconds. The route timing candidate preceded the narrow Studio placeholder fix and the selected CSV export callback cleanup. The final Studio run used the compact-toolbar build. The subsequent sign-out prefix addition is covered by the cleanup tests.

| Metric | V8.9 | V9.0 | Result |
| --- | ---: | ---: | --- |
| User Home LCP | 4,224 | 4,260 | Both above the 2.5 s target. |
| User event overview LCP | 4,676 | 4,512 | Observed improvement. |
| User event creation LCP | 3,884 | 3,816 | Observed improvement. |
| User event creation step interaction | 111 | 94 | Observed improvement. |
| SILK OS dashboard LCP | 2,616 | 2,592 | Both slightly above the 2.5 s target. |

[Baseline route samples](evidence/v90/baseline-route-timings.json) · [Candidate route samples](evidence/v90/candidate-route-timings.json)

## Studio and sign-in timings

Five-trial median [minimum–maximum]. Studio entry and preview timing remain open release gates. The final run retained a slow cold trial with a 7,984 ms handshake.

| Metric | V8.9 | Final V9.0 | Result |
| --- | ---: | ---: | --- |
| User sign-in LCP | 2,708 [2,640–2,764] ms | 2,604 [2,584–2,712] ms | Observed improvement. Above 2.5 s. |
| SILK OS sign-in LCP | 2,488 [2,436–2,508] ms | 2,416 [2,364–2,444] ms | PASS at 2.5 s. |
| Studio cold LCP | 6,036 [4,980–6,468] ms | 6,368 [6,252–7,444] ms | FAIL. The candidate median rose by 332 ms. |
| Studio cold preview readiness | 4,336 [4,195–5,314] ms | 4,603 [4,351–7,984] ms | FAIL at the V8.9 3,000 ms gate. |
| Studio cold preview click Event Timing | 232 [216–1,056] ms | 264 [192–288] ms | FAIL at the 200 ms interaction target. |
| Studio warm preview click Event Timing | 240 [200–504] ms | 200 [136–352] ms | Median improved. Slow trials remain. |
| Studio cold preview max frame gap | 196 [186–987] ms | 229 [148–633] ms | FAIL at the 100 ms stall target. |
| Longest recorded cold preview-window task across five trials | 990 ms | 329 ms | Diagnostic maxima. The candidate still recorded tasks above 100 ms. |
| Studio cold CLS | 0.0000 [0.0000–0.0003] | 0.0000 [0.0000–0.0000] | PASS at 0.05. |
| Studio cold transferred bytes before preview | 1,011,343 | 1,016,481 | Median increased by 5,138 bytes. |

[Baseline measurements](evidence/v90/baseline-measurements.json) · [Initial candidate measurements](evidence/v90/candidate-measurements.json) · [Final measurements](evidence/v90/final-measurements.json) · [Final Khmer Celestial preview](evidence/v90/final-studio-preview-km.jpg)

The first V9.0 candidate reserved 99 px for an unloaded compact toolbar. At 390 px the new toolbar occupied 74 px after it mounted, shifting `.event-workspace-content` in all five trials. The responsive workspace now shares its 74 px minimum with the toolbar and uses 76 px at 360 px and below. All five final trials had zero reported layout shifts. The Studio retains its continuous section rendering because V8.9 recorded scroll and validation failures when section size estimates were used. [Pre-fix layout-shift samples](evidence/v90/toolbar-shift-investigation.json)

## Bundle output

Compressed sizes in kB are the Vite production build gzip estimates. User and Admin preserve separate entry bundles and builds.

| Chunk | V8.9 | Final V9.0 | Change |
| --- | ---: | ---: | ---: |
| User entry | 4.80 | 4.84 | +0.04 |
| User app mount | 32.77 | 32.89 | +0.12 |
| User host shell | 5.08 | 6.61 | +1.53 |
| User event workspace | 7.56 | 7.69 | +0.13 |
| User invitation workspace entry | 1.71 | 1.74 | +0.03 |
| SILK OS entry | 101.27 | 105.40 | +4.13 |
| SILK OS dashboard | 7.54 | 7.58 | +0.04 |

The shell changes add the command search and preference controls. Vite continues to flag the lazy ECharts and Golden Residence chunks above 500 kB uncompressed. The QA report keeps implementation and production release decisions separate. [UX acceptance](KOUPRENG_V90_UX_ACCEPTANCE.md)
