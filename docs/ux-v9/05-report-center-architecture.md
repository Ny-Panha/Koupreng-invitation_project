# Koupreng V9.0 — Report Center Architecture

## Unified Analytics Shell (`/reports`)
- Root module: `apps/frontend-admin/src/features/reports/AdminReportOverview.jsx` paired with shared presentation components (`ReportFilters.jsx`, `ReportNavigation.jsx`, `ReportKpi.jsx`, `ReportAnalytics.jsx`, `ReportLedger.jsx`, `FinancialReportSection.jsx`, `ReportExportMenu.jsx`).
- All sub-reports (`executive`, `payments`, `reconciliation`, `invitations`, `guests`, `engagement`, `users`, `templates`, `system`) share URL query parameter state (`report`, `from`, `to`, `preset`, `dateDimension`, filters, `page`, `size`) and canonical backend snapshots from `AdminReportingController` / `AdminReportCatalog`.

## Executive Ergonomics Additions
- **Metadata Masthead**: `AdminPageHeader` displays `Asia/Phnom_Penh` timezone context and active `Report snapshot` UUID cleanly.
- **Saved Views (`localStorage` key `koupreng.admin.report.savedViews`)**: Added `Save view` button (`saveCurrentView`) storing up to `6` filter/report presets cleanly as clickable restore chips with individual remove (`×`) buttons, guarded for React Compiler memoization stability and storage fallback.
- **Responsive Navigation**: Desktop pill tabs (`Overview`, `Finance`, `Events`, `Customers`, `Performance`, `Operations`) gracefully adapt to an accessible selector dropdown (`Choose a report`) on tablet (`768px`) and mobile (`390px` / `360px`) without horizontal overflow (`23-reports-tablet-768.png`, `24-reports-mobile-390.png`).
