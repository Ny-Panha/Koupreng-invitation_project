# V8.1 Cover, Opening Animation & Content Composer

## 01 Cover Page, 02 Opening Animation & 03 Full Invitation Content
Inside [CreativeStudio.jsx](../../apps/frontend-admin/src/features/templates/creative/CreativeStudio.jsx) and [CreativeStudioCanvas.jsx](../../apps/frontend-admin/src/features/templates/creative/CreativeStudioCanvas.jsx), the single workspace coordinates all three visitor phases:

1. **Invitation Flow Stage Navigator:** Switches focus cleanly between `01 Cover`, `02 Opening Animation`, and `03 Invitation Content`, alongside `Focus`, `Overview` (3-stage triptych summary showing cover layers, opening preset/duration/exit transition, and content section chips), and interactive `Journey` preview (`Restart` / `Exit preview` keeping the same URL).
2. **Stage-Aware Layer Tree & Section Management ([CreativeComponents.jsx](../../apps/frontend-admin/src/features/templates/creative/CreativeComponents.jsx)):**
   - Displays stage badges (`01 Cover` / `03 Content`) per component and provides `Active stage` vs `All layers` filtering.
   - Supports drag-and-drop reordering, quick `Above` / `Below` / `+ Add section` insertion, duplication, and confirmation-guarded deletion via `ConfirmDialog` (`AdminModal`).
3. **Opening Animation Engine & Timeline ([CreativeInvitation.jsx](../../apps/frontend-user/src/features/templates/creative/CreativeInvitation.jsx) & [creative-invitation.css](../../apps/frontend-user/src/features/templates/creative/creative-invitation.css)):**
   - Adds selectable cover exits (`fade`, `zoom`, `slide-up`, `flip`), content entrances (`fade`, `rise`, `reveal`, `scale`), easing curves, ambient particles (`.ci-open-particles`), and `reduced-motion` immediate fallback.
   - Syncs Studio bottom Motion Timeline scrubbing (`openingSeek` / `palaceSeek`) and live replay across creative and palace opening sequences.

## Modal & Admin Shell Refinements
- Replaced native `<dialog className="cs-dialog">` and browser `window.confirm` in [CreativeLibrary.jsx](../../apps/frontend-admin/src/features/templates/creative/CreativeLibrary.jsx) with accessible centered `AdminModal` and `ConfirmDialog` components.
- Added `position: fixed; inset: 0; margin: auto;` centering to `.management-print-preview` in [reports.css](../../apps/frontend-admin/src/features/reports/reports.css).
- Added desktop route breadcrumb (`admin-header-crumb`) to [AdminHeader.jsx](../../apps/frontend-admin/src/layouts/components/AdminHeader.jsx) and removed redundant footer snapshot copy from [AdminDashboardPage.jsx](../../apps/frontend-admin/src/features/dashboard/AdminDashboardPage.jsx).
