# Koupreng V9.0 — Accessibility & Bilingual Khmer Review

## Corrected Natural Khmer Localization
- Audited and corrected literal/machine-translated Admin Report & Breadcrumb terms across `AdminLayout.jsx`, `adminNavigation.js`, `reportModel.js`, `reportWorkspace.js`, and `AdminReportCatalog.java`:
  - Workspace breadcrumb: `ប្រព័ន្ធគ្រប់គ្រង` (replacing `កន្លែងធ្វើការ`)
  - Page heading: `របាយការណ៍ និងការវិភាគ` (replacing `របាយការណ៍ និងវិភាគ`)
  - Executive summary: `របាយការណ៍សង្ខេបប្រតិបត្តិ` (replacing `របាយការណ៍សង្ខេបប្រព័ន្ធ`)
  - Period totals & growth: `ក្នុងរយៈពេលជ្រើសរើស` and `កំណើនធៀបនឹងគ្រាមុន` (replacing awkward `សរុបទិន្នន័យចម្រាញ់ទាំងអស់` / `កំណើនរយៈពេលប្រៀបធៀប`)
  - Actions & filters: `មើលគំរូបោះពុម្ព`, `រក្សាទុកតម្រង`, `ទាញទិន្នន័យថ្មី`, `តម្រងទិន្នន័យ`, `ចំណូលបានផ្ទៀងផ្ទាត់`, `អតិថិជនសរុប`, `សមាជិកភាពសកម្ម`
  - Date range formatting: Explicit Khmer calendar month formatting (`៥ វិច្ឆិកា ២០២៦ – ៤ ធ្នូ ២០២៦`) replacing Chrome English-month fallback (`Nov 5, 2026`).
  - Added `'HOUSEWARMING'` localization (`ឡើងផ្ទះថ្មី`).

## WCAG 2.2 AA Verification
- Fixed invalid `role="list"` on `ReportNavigation.jsx` button container.
- Automated `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag22aa`) scans across redesigned `/reports` passed with **0 violations in Light Porcelain (`0`) and 0 violations in Dark Obsidian (`0`)**.
- Verified **0 px horizontal overflow** across `1440×900` (EN & KM), `768×1024`, and `390×844`.
