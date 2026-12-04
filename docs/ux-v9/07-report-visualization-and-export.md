# Koupreng V9.0 — Report Visualization, Export & Khmer Print Studio

## Direct Print Preview & Official Khmer A4 Sheet (`AdminReportSnapshotWriter.java`, `ReportPrintPreviewModal.jsx`)
- **1-Click Print Preview Access**: Placed **`Print preview / មើលគំរូបោះពុម្ព`** directly in the Reports masthead alongside `Export`.
- **A4 Khmer Print Studio Modal (`ReportPrintPreviewModal.jsx`)**: Full-viewport centered paper workbench with A4 Portrait / Landscape selector, `60%–150%` zoom, crisp white sheet elevation, and direct `Print / Save as PDF` control.
- **Authentic Khmer Official Print Document (`AdminReportSnapshotWriter.html()`)**:
  - Heritage Gold `#9C7637` top masthead with `Moul` display typography (`គូព្រេង · KoupReng Platform · របាយការណ៍ផ្លូវការ`), clean 4-cell Period/Basis/Record Count/Printed Time header box (`ALL FILTERED RECORDS` scope preserved), and separated USD / KHR cash highlight cards before tabular metrics.
  - Bilingual Khmer-bold / English-sublabeled ledger table (`ល.រ` index, right-aligned numeric values, repeating `thead` across printed pages).
  - Bottom Cambodian institutional sign-off block (`បានត្រួតពិនិត្យដោយ / Reviewed by` and `រាជធានីភ្នំពេញ... · អ្នករៀបចំរបាយការណ៍ / Prepared by` blank signature lines with explicit non-implied electronic signature notice).

## Interactive Charts & Clean Export Drawer (`ReportAnalytics.jsx`, `ReportExportMenu.jsx`)
- Removed redundant subtitle/explanation prose from chart cards and from the `Export` drawer, keeping only matching record count, period scope, column selector, and 5 export triggers (`Excel .xlsx`, `CSV All`, `CSV Page`, `Print / Save as PDF`, `Excel · All 10 reports`).
- Chart points support mouse hover and keyboard (`Tab` / `Enter` / `Space`) inspection readouts.
