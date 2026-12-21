# Koupreng V10.1 template visual acceptance

The V10 report covered nine static wedding templates. The current implementation also contains two active creative wedding records in V62 and V63. The browser matrix loads the checked-in creative catalog documents through a mocked catalog reply. This verifies the actual frontend rendering of those documents. Live Admin publication and entitlement changes were outside these fixture-backed tests.

| Wedding template | Hand-off appearance |
| --- | --- |
| Khmer Celestial | Midnight palette, gold accents and celestial framing |
| Khmer Floral Gold | Warm ivory, gold border and floral ornament |
| Royal Garden Cinematic | Deep botanical green and warm gold |
| Silk Heritage | Warm silk paper and ceremonial burgundy |
| The Digital Yes Wedding | Dark wine paper with warmer amber credit |
| Emerald Canva Luxe | Dark emerald and cream-gold |
| WithJoy Modern Portal | Rose paper and readable dark ink |
| Bliss Editorial | Parchment and a restrained editorial outline |
| Khmer Golden Canva Inspired Wedding | Gold-ivory paper and a shaped frame |
| Royal Botanical Heritage | Botanical foliage and muted green paper |
| Pink Palace Editorial | Rose spray and a pink ceremonial arch |

## Reproduction and evidence

`npm run build --prefix apps/frontend-user` builds the production renderer. From `apps/frontend-user`, run `npx playwright test v10-acceptance.spec.js --project=desktop-chromium --workers=1`. The local ignored output defaults to `output/playwright/v101/` and can be overridden with `V10_EVIDENCE_DIR`.

The matrix captures each full invitation at 390 px Khmer and 1440 px English, plus mobile Gift, Wishes, closing and programme crops. It checks the mandatory ending order, both menu days, the absence of Event Access QR and demo Memories, reflow and uncaught errors. Supporting assets are the English and Khmer portal renderings, QR sign, print PDF and responsive/axe JSON. The production demo QR used in these captures is a generated non-payable fixture.

## Skill routing

Planning used Koupreng Premium UX with Anthropic Frontend Design and UI/UX Pro Max. Implementation followed the existing template assets and Khmer product typography. QA used Koupreng QA Release and Playwright, with Koupreng Backend Standards for invitation and gallery access. Installed skill descriptions for GStack, Emil, Stageshow, Impeccable, Dimensional Drawing, Oil UI, Taste Skill, Brand Identity and the Awwwards companion were reviewed. Product demos, a new brand, alternative full mockups and component drawing packages were inapplicable to this correction. No third-party assets or designs were copied. Local template assets and the checked-in catalog documents were the visual source. A read-only Awwwards MCP query returned HTTP 403, so no Awwwards result was used.

## Review limits

The initial run preceded the owner's five annotated screenshots. Owner visual acceptance, an on-device scan and independent native-language proofreading are pending. The checked-in migrations and browser fixtures exercise reproducible local behavior. Field performance and a live publication smoke test are separate from these results.

## Annotated screenshot follow-up

The public `/templates/:id` routes for Pink Palace and Royal Botanical Heritage already omitted the marked Event Access QR and sample gallery. The follow-up removed the filled closing panel, frame artwork and social icon fills across the 11 wedding templates. It also consolidated extra closing sections in Khmer Golden Canva and Emerald Luxe, and moved Silk Heritage's apology into the shared closing to close up the transition from wishes. The separate dashboard welcome sign remains covered by the browser regression.

Browser captures at 390 px and 1440 px are in the local `output/playwright/v101-annotated/` directory. The two creative catalog responses use the checked-in V62 and V63 documents. Each loopback development demo loaded the exact WebP restored from the parent of `f4a801c0` into `.local-demo/pink-palace-demo-gift-qr.webp`. The local image was checked for matching bytes, 720 × 720 dimensions and private cache headers. The captures use the production build and its non-payable fixture.

## Browser regression

The V10.1 run passed its 16 cases, including colour-contrast checks for the 11 mobile closings and all six guest portal panels. The two focused PWA cases passed for obsolete cache asset retirement and the separate frontend manifests.

The original Studio publishing fixture had three failures. An independent build of the V10 baseline reproduced all three. The corrected fixture closes the expected post-publication sharing dialog before editing and verifies that correcting an address clears both the invalid state and its inline error. The save and publication assertions continue to exercise the same backend requests.
