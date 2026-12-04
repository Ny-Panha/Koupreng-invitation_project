# Koupreng V9.0 — Report Center Architecture (Khmer Executive Bento Rebuild)

## Old Design Removed
- Deleted legacy orphaned `FinancialReport.jsx`, `FinancialReport.css`, `useFinancialReportData.js`, `FinancialReport.test.jsx`, and `useFinancialReportData.test.jsx`.
- Replaced the stacked white-box filter/navigation layout and bloated `reports.css` styles with a unified flush editorial workspace (`AdminReportOverview.jsx`, `ReportNavigation.jsx`, `ReportFilters.jsx`, `ReportOverviewCards.jsx`).

## New Architecture (`/reports`)
- **Flush Editorial Masthead (`AdminReportOverview.jsx`)**: Displays natural Khmer/English title (`របាយការណ៍ និងការវិភាគ` / `Reports & Analytics`), localized period string (`៥ វិច្ឆិកា ២០២៦ – ៤ ធ្នូ ២០២៦ · ម៉ោងភ្នំពេញ (ICT)`), and direct top-bar actions (`Print preview / មើលគំរូបោះពុម្ព`, `Export report / នាំចេញ`, `Save view / រក្សាទុកតម្រង`, `Refresh / ទាញទិន្នន័យថ្មី`).
- **Underline Segment Tabs (`ReportNavigation.jsx`)**: Single-line hairline horizontal category tabs (`Overview`, `Finance`, `Events`, `Customers`, `Performance`, `Operations`) with an active Heritage Gold indicator and inline sub-report pill selector (`Financial transaction ledger | Payment reconciliation`, etc.), collapsing cleanly to a single dropdown on mobile (`<= 820px`).
- **Inline Period Quick-Pills & Search (`ReportFilters.jsx`)**: 1-click period pills (`Today`, `7D`, `30D`, `Month`, `Year`, `Custom`) paired directly with inline search, primary status filter, and `More filters` drawer.
- **Executive Bento Grid (`ReportOverviewCards.jsx`)**:
  - **Left Feature Card (Royal Emerald & Gold Treasury Split)**: Separates verified **USD (`US Dollar`)** and **KHR (`Khmer Riel`)** cash collections side-by-side inside a cohesive dark-emerald panel.
  - **Right 2×2 Operational Mosaic**: Clean cards for `Invitations`, `Registered customers`, `Active subscriptions`, and `Growth vs. prior period` (with directional delta tone).
- **Minimalist Executive Copy**: Removed multi-sentence tutorial/explanation paragraphs, raw snapshot UUID banners, and developer notice dumps.
