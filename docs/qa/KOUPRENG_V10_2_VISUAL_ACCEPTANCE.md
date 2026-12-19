# Koupreng V10.2 visual acceptance

## Browser coverage

The browser matrix opens the same public `/templates/:id` routes used by guests. It loads active records from the local public API when `V102_CATALOG_URL` is set and also covers the built-in native fallback routes. The default test run uses the checked-in creative migration records for reproducible execution without a backend.

The matrix covers 320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440 and 1920 pixels. It checks document scrolling, closing and section containment, sibling overlap, frame bounds, horizontal overflow, and the transition from Gift to Wishes to Closing. Published-content fixtures exercise mixed Khmer and English, short and long copy, menu lengths, expanded agenda descriptions, Wishes, approved Memories and a fixture Gift QR. The rendered height must grow with the longer invitation.

| 390 px browser comparison | Before | After |
| --- | ---: | ---: |
| Botanical painted frame height | 900 px sticky layer | 7,904 px reading canvas |
| Botanical Gift card to Wishes section | 52 px | 16 px |
| Pink Palace Gift card to Wishes section | 70 px | 16 px |
| Silk Heritage Gift card to Wishes section | 72 px | 12 px |
| Royal Garden page height in the opened reading view | 900 px outer viewport | 7,092 px document |

The longer published fixtures increased the Botanical canvas from about 6,900 to 12,000 px and Khmer Canva from about 7,800 to 12,700 px. Both rendered the host Gift QR, approved Memories and six Wishes inside the canvas with zero horizontal document overflow.

## Evidence

- `output/playwright/v102/index.html` links the public-template screenshots and geometry.
- `output/playwright/v102/before/<template>/<width>/` and `after/<template>/<width>/` contain the 390 px and 1440 px browser comparisons with full-page, Gift, Wishes and ending captures where those sections exist.
- `output/playwright/v102/checks/<template>/geometry.json` records the 12-width sweep.
- `output/playwright/v102/content-variation/` records the longer published fixture and screenshot for each exercised renderer.
- `output/playwright/v102/local/baseline.json` records byte matching, dimensions and private responses for the loopback Gift QR. The shareable screenshots use the non-payable production fixture.

## Reproduction

Run `npm run build` from `apps/frontend-user`, then run `npx playwright test v102-invitation-canvas.spec.js v10-acceptance.spec.js --project=desktop-chromium --workers=2`. Set `V102_CATALOG_URL` to the local `/api/v1/templates` endpoint to use the current catalog. Set `V102_CAPTURE=1` to save full-page and closing screenshots in the `checks` directory. The two hosted-content stress cases intercept the public API with controlled guest responses so they can exercise growth without publishing a real invitation.

## Final results and limits

- `npm run build`, targeted ESLint and `git diff --check` passed. The build reported an existing large-chunk warning.
- The final filtered Playwright run across `v102-invitation-canvas`, `v10-acceptance`, `royal-garden-v4`, `royal-garden-video-footer` and `phase25-template-studio-boundary` passed all 44 Chromium tests in 1.4 minutes. This includes 144 route and viewport combinations, two published-content growth cases, the Royal Garden gallery focus and scroll regression, and fixture-backed Studio save, reload and published parity.
- Focused Vitest runs passed 103 frontend-user tests and six frontend-admin tests. The user cases covered the template engine, draft and public invitation adapters, creative renderer, Memories, Silk Heritage and Royal Garden. The Admin run covered the templates view and Creative Studio.
- Earlier runs identified the Royal Garden document lock and lightbox scroll shift, the Floral Gold portrait overlap, and the published Gift and Wishes projection gaps. The final run includes the corresponding assertions.
- Three live Creative Studio publication scenarios were skipped because the disposable admin, host and MySQL fixture configuration was unavailable. Browser emulation was used for mobile widths. A physical device, live publication and banking-app scanning remain outside this verification.
