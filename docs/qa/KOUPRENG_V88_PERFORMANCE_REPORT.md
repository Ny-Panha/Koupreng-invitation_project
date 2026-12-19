# Koupreng V8.8 performance report

Baseline `811b4bf3` was built into a separate output directory. The candidate was built with each app's regular production configuration. The browser was headless Chromium 156 at a 390 × 844 CSS pixel viewport with 4× CPU throttling, 150 ms added latency, and 200,000 bytes per second configured in both directions. Each measurement used five new browser contexts and the same fixture routes. The lab blocks service workers to measure cold navigation. PWA caching, update consent, and logout were measured separately in the browser matrix.

The Studio fixture opens `/app/events/101/invitation` and waits for the Preview button, then holds 1.1 seconds before opening the preview. Readiness is the elapsed time from `pointerdown` to the preview recovery notice disappearing after the existing `PREVIEW_READY` handshake. Frame measurements cover the first 1.8 seconds after the pointer interaction. Listeners capture browser Event Timing entries for the interaction as a lab proxy. Field INP and device refresh rates remain unmeasured. Login samples wait for the password field before collecting the last LCP observation. The User login samples were repeated on the final build after adding auth-specific preload hints. The Studio route kept the same hints tested in the paired trials.

## What changed on the critical path

- The initial trace showed a request waterfall across the authenticated host shell, the event workspace, and the Studio module. The generated HTML now adds route-specific script and stylesheet preload hints before the blocking theme bootstrap. In the paired Studio trials, the median start of the editor entry request moved from 3,197 ms to 211 ms. The router retains responsibility for authorization and evaluation. [Vite Plugin API](https://vite.dev/guide/api-plugin.html#transformindexhtml) · [Module preload behavior](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/modulepreload)
- Preview code used to be imported from three Studio components before the preview opened. The preview document now loads its own route resources. It keeps the same isolated iframe, template registry, trusted message channel, and rendering behavior.
- Two thumbnails in the editor previously used full-size Celestial art. Studio now requests a 31,064-byte botanical thumbnail and an 18,808-byte gold-mark thumbnail. The full-size 305,336-byte and 179,704-byte originals still supply the invitation renderer and existing draft references.
- User event and Admin mobile chrome use solid theme colors above scrolling content. This removes repeated backdrop sampling from those bars. Press and visibility feedback use existing motion tokens, with opacity and translation where transitions matter. Reduced-motion preferences still apply. [Interaction reference library](https://60fps.design/)

## Paired lab results

Medians are followed by the observed minimum and maximum. Layout shift scores use the largest burst of unexpected shifts in a session window. [CLS measurement](https://web.dev/articles/cls)

| Metric | V8.7 baseline | V8.8 candidate | Target status |
|---|---:|---:|---|
| Studio cold LCP | 6,696 ms [6,568–6,932] | 5,780 ms [5,692–6,092] | Above 4,000 ms. |
| Studio CLS | 0 [0–0] | 0 [0–0] | Within 0.05 in the paired trials. |
| Preview readiness | 4,980 ms [4,874–5,008] | 4,513 ms [4,365–4,714] | Above 3,000 ms. |
| Preview interaction Event Timing | 192 ms [160–200] | 176 ms [168–200] | Above the 100 ms interaction target. Field INP was not measured. |
| Largest frame gap during preview opening | 154 ms [137–172] | 140 ms [139–171] | Gaps above 100 ms persist. |
| Preview frame-time p50 across trials | 17 ms [17–17] | 17 ms [17–17] | Stable median. |
| Preview frame-time p95 across trials | 17 ms [17–33] | 17 ms [17–17] | More consistent across trials. |
| Studio transferred bytes before preview interaction | 1,456,462 [1,456,462–1,456,581] | 965,247 [965,247–965,247] | Median reduction of 34%. |
| User cold login LCP | 2,384 ms [2,348–2,544] | 2,516 ms [2,352–2,588] | 16 ms above 2,500 ms. |
| SILK OS cold login LCP | 2,392 ms [2,388–2,416] | 2,388 ms [2,384–2,448] | Within 2,500 ms. |

The exploratory run recorded an intermittent 0.7269 layout-shift total on one first trial per build. It did not recur in the final paired run or the authored-source diagnosis sample. [Baseline samples](evidence/v88/before-metrics.json) · [Candidate samples](evidence/v88/after-metrics.json)

### Production entry bundles

The User entry grew from 155.13 kB raw and 48.64 kB gzip to 155.77 kB raw and 48.66 kB gzip. The SILK OS entry grew from 321.44 kB raw and 100.72 kB gzip to 323.38 kB raw and 101.16 kB gzip. These entries are separate from the Studio route chunks. Vite still reported larger separately built User chunks above 500 kB.

## Limits

These fixture measurements apply to the scoped Studio and login routes. They do not certify live API latency, physical-device rendering, loaded customer media, or field Core Web Vitals. Under throttling, the preview still starts a full isolated document, loads the shared entry and template renderer, then completes the message handshake. Heavy templates and fonts can continue loading after the preview signals readiness. The login hints bring the first auth chunks forward. The User form still waits for the shared entry and dependencies to load and evaluate.
