# Koupreng V9.0 — Report Metrics & Data Definitions

## Strict Data Integrity Rules Observed
- **Zero Synthetic Figures**: Every number on `Executive Summary`, `Finance Ledger`, `Payment Reconciliation`, `Events & Engagement`, `Customers`, `Templates`, and `System` comes directly from `/api/v1/admin/reports/management/**` and `/api/v1/admin/invitations/report`. Unavailable denominators (such as baseline period comparisons with zero prior receipts) render explicitly as `Unavailable` rather than fabricated growth percentages.
- **USD / KHR Currency Separation**: Verified cash receipts, pending order values, and failed/rejected values are displayed strictly separately (`Verified cash receipts · USD` and `Verified cash receipts · KHR`, formatted `0 USD` / `0 KHR`), never combined into a blended dollar/riel sum.
- **Payment Settlement Trust Boundaries**: Only matched, verified receipts count toward verified cash metrics; unconfirmed `PENDING` / failed / rejected orders remain explicitly labeled (`Order value · not confirmed cash`).

## Filter & Time-Zone Discipline (`ReportFilters.jsx`)
- Date boundaries enforce Asia/Phnom Penh inclusive ranges (`Both dates included · Phnom Penh time`).
- Moved verbose `.report-date-explanation` copy into concise caption tooltips (`title={text(\`\${dimension}Hint\`)}`) to keep analytical cards visible higher in the viewport without sacrificing metric definition traceability.
