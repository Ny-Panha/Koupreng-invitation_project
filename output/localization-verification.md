# Language consistency verification

The interface now uses the saved Khmer/English selection for component copy, shared status badges and dialogs, built-in guest groups/categories, invitation sharing text, editor labels, account pages, notifications, and payment pages. Editor controls follow the interface language independently of the invitation content language. Custom names and saved invitation content are preserved.

The translation resolver rejects responses declared in another locale and falls back to the selected local translation when server copy contains the other language. Local dictionaries have matching keys and interpolation fields in both languages.

## Checks

- `npm test -- --reporter=json --outputFile=../../output/localization-full-results.json` from `apps/frontend-user`: **700 passed, 1 failed, 701 total**. All 129 tests selected for localization, guests, payments, the invitation form, and its configuration pass in this final run.
- The remaining failure is `KhmerCelestialLayout integration > uses the optimized branded opening film and respects an explicit video opt-out`: the current tree expects three matching images and renders two. This test also fails on an archived, unchanged HEAD, where its opening-video assertion fails first. No template rendering code was changed for this task.
- `npm run build` from `apps/frontend-user`: **passed**.
- `npx eslint` over changed JavaScript/JSX files and the new localization files: **passed**, no lint output.
- `npm run lint` over the entire frontend: existing errors remain in untouched `TemplateExperience.jsx` (manual memoization dependencies) and `TemplateSchedule.jsx` (conditional hooks), plus one dependency warning in `TemplateSchedule.jsx`.
- `git diff --check`: **passed**.

## Browser checks

Playwright CLI used local API fixtures, including deliberately incorrect server-language messages; it did not access or modify production data.

- Guest page: Khmer and English labels, built-in group/category names, status badges, and navigation inspected.
- English guest workspace contained no Khmer text after switching and reloading.
- Mobile: 375 × 812, both languages captured. After selecting Khmer and reloading, document language and persisted language were both `km`; document content width was 360px, within the 375px viewport.
- Screenshots and snapshots: `output/playwright/localization/guests-en-desktop.png`, `guests-en-mobile.png`, `guests-km-mobile.png`, `mobile-en.txt`, and `mobile-km.txt`.
- Editor localization was verified by component/configuration tests; the additional browser editor capture attempt did not complete.

## Temporary verification files

Automatic approval review rejected removal of the temporary dependency junction with “blocked by policy.” The archived baseline remains in `output/localization-baseline`, with its archive and verification logs under `output`. The junction points to the existing frontend dependencies; no dependencies were deleted. Temporary codemod input files also remain under `output`.
