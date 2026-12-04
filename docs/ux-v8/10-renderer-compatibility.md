# V8.1 Native & Creative Renderer Compatibility

## Root Cause Fixed for Khmer Celestial & Khmer Floral Gold Parity
Previously, opening `khmer-celestial` or `khmer-floral-gold` inside Creative Studio preview could diverge from the live guest landing flow because:
- [KhmerCelestialLayout.jsx](../../apps/frontend-user/src/features/templates/layouts/KhmerCelestial/KhmerCelestialLayout.jsx) ignored Studio's `previewStartClosed` and `previewGateCommand` props, initializing open state solely from `preview`.
- [KhmerFloralGoldLayout.jsx](../../apps/frontend-user/src/features/templates/layouts/KhmerFloralGold/KhmerFloralGoldLayout.jsx) could remain at its `'welcome'` state inside `preview` mode without smooth cover-to-content preview transition.

## Implemented Parity Behavior
- `KhmerCelestialLayout` now initializes closed when `previewStartClosed` is set and reacts to `{ open, replay }` commands from `previewGateCommand`, pausing gate audio when returning to the closed cover.
- `KhmerFloralGoldLayout` transitions `'welcome'` to `'content'` automatically in preview without stealing parent Studio focus.
- [CreativeCanvas.jsx](../../apps/frontend-user/src/features/templates/creative/CreativeCanvas.jsx) forwards stage switches (`creativeStage`), `creativeForceOpen` -> `forceOpen`, and `creativeOpeningSeek` across native and creative templates so Stage `01 Cover` and Stage `03 Invitation Content` render identically between Studio edit preview and the public guest route.

## Observed Live Loopback Parity Evidence
- `khmer-celestial` (`id: 3`): Studio cover button count `13`, public guest background `rgb(251, 246, 238)`. Captures: [Studio cover crop](../qa/royal-botanical-reference-recreation/screenshots/crop-studio-khmer-celestial-cover.png) vs [Guest cover](../qa/royal-botanical-reference-recreation/screenshots/guest-khmer-celestial-cover.png); [Studio content crop](../qa/royal-botanical-reference-recreation/screenshots/crop-studio-khmer-celestial-content.png) vs [Guest content](../qa/royal-botanical-reference-recreation/screenshots/guest-khmer-celestial-content.png).
- `khmer-floral-gold` (`id: 7`): Studio cover button count `3`, public guest background `rgb(251, 246, 238)`.
- `creative-botanical-heritage` (`id: 8`): Studio cover button count `1`, public guest background `rgb(251, 246, 238)`.
- `royal-garden-cinematic`: Skipped in the disposable QA database run because no seeded record with code `royal-garden-cinematic` was present in that local dev sample catalog (verified separately via Vitest and `RoyalGardenCatalogMySqlTests`).
