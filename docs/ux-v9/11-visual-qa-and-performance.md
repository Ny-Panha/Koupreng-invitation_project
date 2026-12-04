# Koupreng V9.0 — Visual QA & Performance

## Live Browser Evidence Inventory
- **Before Baseline (`docs/ux-v9/evidence/before/`)**: 24 screenshots documenting initial sans-serif header mismatches, legacy template card badge clutter, isolated light-only Report Center dark-mode styling, `KHR KHR 0` duplication, and `SlowRequestsPanel` slate/zinc contrast gaps.
- **After Verification (`docs/ux-v9/evidence/after/`)**: 31 screenshots covering Light Porcelain (`1440x900`), Dark Obsidian (`17-dashboard-dark.png`, `18-reports-dark.png`, `18b-api-monitor-dark.png`), Khmer localization (`19-reports-khmer.png`, `20-dashboard-khmer.png`), Reports sub-views (`payments`, `reconciliation`, `engagement`, `users`, `templates`, `system`), Multi-Stage Creative Studio (`16-studio-light.png`, `16b-studio-stage02.png`, `16c-studio-overview.png`), and responsive tablet/mobile captures (`21`–`24`).

## Viewport Overflow & Runtime Diagnostics
- Checked document horizontal overflow (`scrollWidth - clientWidth`) across 23 route/viewport pairs (`1440x900`, `1280x800`, `1024x768`, `768x1024`, `390x844`, `360x800`): **all 23 measurements recorded `0` px horizontal overflow**.
- Fixed a Vite dependency cache mismatch in the local QA `frontend-user` dev server (`--force` pre-bundle rebuild) so embedded Creative Studio iframe previews rendered Royal Botanical Heritage cleanly with **0 page errors**, **0 console errors**, and **0 >=500 failed API requests** in `capture-v90-qa.mjs`.

## Production Bundle Sizes
- `apps/frontend-admin` Vite production build succeeded in `5.42s` (`dist/assets/index-CQdy1ZzO.js` `301.24 kB`, `CreativeStudio-DkIc8rdz.js` `190.16 kB`, `ApiMonitorPage-BB3to-Gt.js` `170.63 kB`, `AdminReportsPage-D2QkNxCJ.js` `70.51 kB` lazy-split per route).
- `apps/frontend-user` Vite production build succeeded in `2.75s` (zero build errors).
