# KOUPRENG V8.5 — VISUAL ACCEPTANCE & ACCESSIBILITY REPORT

See [`KOUPRENG_V86_ROUTE_VISUAL_MATRIX.md`](./KOUPRENG_V86_ROUTE_VISUAL_MATRIX.md) for the complete route-by-route inventory, before/after capture paths (`output/playwright/v86-before/` vs `output/playwright/v86-after/`), and [`KOUPRENG_V86_SIGNATURE_PWA_DESIGN_SYSTEM.md`](../design/KOUPRENG_V86_SIGNATURE_PWA_DESIGN_SYSTEM.md) for Gate 1.1 visual direction comparisons (`output/playwright/v86-gallery/`).

---

## 1. Visual Defects Resolved Between Before & After

| Surface | Observed Defect (`v86-before`) | Verified Fix (`v86-after`) |
|---|---|---|
| User Global Header (`HostNav`) | Boxy mismatched top-right utilities (`ខ្មែរ`, `Moon`, dark-brown square `A`, `Menu`) crowding 390px header | Unified hairline buttons, circular gold-tinted avatar crest, slimmer `54px` mobile header |
| User Non-Event `/app/*` Routes | No bottom navigation dock outside `/app/events/:id/*` | Added 5-slot `HostMobileDock` with spring `layoutId` indicator; auto-yields to `.event-mobile-dock` & keyboard |
| User Event Workspace (`EventOverview` & `EventWorkspace`) | Hardcoded `#fff`/`#203e30`/`#2d5a40` clashing with `DashboardPage.css`; bottom dock colliding with last card on 390px | Bound `EventOverview.css` to semantic tokens; increased mobile bottom clearance to `86px + safe-area` |
| User Guests (`GuestsPage` mobile) | 8 status pills wrapped across 4 stacked vertical lines, consuming viewport before first row | Restored single-row horizontal scroll filter bar + tighter mobile padding |
| User Modal Backdrop Layers | `ChatBot` widget z-index competed visually on mobile sheets during early animation frames | Coordinated modal fade/slide-up timings + clean scrim opacity |
| Admin Cards Across Consoles | Heavy 3px dark-green / bronze left accent border stripe on `.card` panels | Replaced across dashboard, payments, users, operations, templates & reports with refined 1px hairlines |
| Admin `DetailDrawer` on Mobile | Desktop right-side drawer did not present native bottom-sheet ergonomics on phones | Morphs into slide-up bottom sheet `<640px` (`ka-sheet-up`, drag pill, safe-area footer) |
| Admin Login (`390×844`) | Excess white void above form on mobile portrait | Anchored mobile stack upward cleanly (`justify-content: flex-start`) |

---

## 2. Internal Visual Rubric & Honesty Constraints

Target dimensions (brand clarity, hierarchy, density, icon consistency, Khmer line height, light/dark parity, mobile ergonomics, accessibility) were manually inspected across loaded light/dark `390×844` and `1440×900` PNGs and `206` Admin + `2,291` User unit tests.
- **Automated Accessibility:** Zero critical or serious violations reported by `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag22aa`) on User `/login@390`, User `/app/events/101@390`, and Admin `/dashboard@390`, plus 200% zoom reflow pass at `640×480`.
- **Unverified / Pending Human Gates:** Native Cambodian Khmer editorial wording review by a human reviewer and physical screen-reader/device verification remain open owner tasks (AI inspection is NOT human sign-off).
