# Koupreng V9.0 — Product & UX Audit (`Atelier Signature: Executive Edition`)

## Scope Inspected
- **Frontend Admin**: `apps/frontend-admin` (all executive, business, creative, reporting, and platform operations routes).
- **Backend API & Schema**: `apps/backend` Flyway migrations, Creative Studio contracts, and Admin Reporting APIs.
- **Comparison Baseline**: 24 `before` screenshots (`docs/ux-v9/evidence/before/`) captured prior to V9.0 changes, compared against 31 `after` screenshots (`docs/ux-v9/evidence/after/`).

## Baseline Defects Uncovered (Phase 0)
1. **Flyway Migration & Check Constraint Collision on `origin/main` (`ade5a7ec`)**:
   - Two pairs of colliding version numbers existed (`V60__creative_template_versions.sql` / `V60__housewarming_wish_approval.sql` and `V61__template_featured_flag.sql` / `V61__register_golden_residence_template.sql`).
   - `V61__register_golden_residence_template.sql` inserted `'HOUSEWARMING'` into `template_event_types` while MySQL 8 constraint `ck_template_event_types_type` did not include `'HOUSEWARMING'`.
   - Fixed by moving those two newly merged migrations to `V64__housewarming_wish_approval.sql` and `V65__register_golden_residence_template.sql`, updating `ck_template_event_types_type` in `V65`, and updating `GoldenResidenceMigrationTests.java`.
2. **Orphan Legacy Template Editor**:
   - Unreferenced `apps/frontend-admin/src/features/templates/AdminTemplateEditFeature.jsx` removed cleanly without impacting any router import.
3. **Typography & Chrome Mismatch Across Admin Pages**:
   - Dashboard used `var(--ui-font-display)` (`Cormorant Garamond`) while internal management pages (`AdminPageHeader` `.page-title`) rendered sans-serif headers with inconsistent masthead separation.
4. **Sidebar Duplication**:
   - `/templates/new` appeared both in navigation and as an extra rail footer CTA button.
5. **Report Center Theme Isolation (`reports.css`)**:
   - `--report-*` tokens and `.report-export-dialog` relied on isolated light hex values, causing mismatched surfaces in Obsidian Dark mode.
6. **API Monitor Contrast & Visual Alignment**:
   - `/dev/api-monitor` header, cards, charts, and `SlowRequestsPanel` mixed isolated `slate-*`/`zinc-*`/`white` utilities outside Atelier semantic tokens, causing Axe WCAG `color-contrast` violations (`2.63:1` on `text-slate-400`).
7. **Currency & Copy Clutter**:
   - `AdminPaymentsFeature.jsx` displayed redundant `KHR KHR 0` next to the `KHR` badge; `AdminOperationsFeature.jsx` rendered prose invariant lists upfront; `AdminNotificationsFeature.jsx` queued toast copy was wordier than needed.

## Preserved Platform Commitments
- Khmer (`Noto Sans Khmer`, `Kantumruy Pro`) and English (`Cormorant Garamond`, `Plus Jakarta Sans`) localization preserved across every surface.
- Server-owned pricing, RBAC boundaries, ABA/Telegram payment reconciliation semantics, USD (`2dp`) / KHR (`0dp`) currency separation, V8.1 single-document Multi-Stage Creative Studio architecture, `GoldenResidence`, and `la-vie` preserved intact.
