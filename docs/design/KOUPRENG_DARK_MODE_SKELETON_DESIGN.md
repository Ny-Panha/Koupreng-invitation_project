# Koupreng Dark Mode & Skeleton Loading Design System

**Scope:** `apps/frontend-user` (*Pocket Atelier*) and `apps/frontend-admin` (*SILK OS*)  
**Baseline reference:** [V9.0 UX Design Direction](KOUPRENG_V90_UX_DESIGN_DIRECTION.md) · [Design Engineering Standard](../DESIGN.md)  
**Verified builds & audits:** [Dark Mode Audit](../qa/KOUPRENG_DARK_MODE_AUDIT.md) · [Skeleton Loading Audit](../qa/KOUPRENG_SKELETON_LOADING_AUDIT.md)

---

## 1. Dual Design Identities Preserved

Koupreng separates host/guest warmth from internal operational precision rather than forcing one generic dark palette:

| System | Surface Role | Light Mode | Dark Mode | Intent |
| --- | --- | --- | --- | --- |
| **Pocket Atelier** (`frontend-user`) | Canvas (`--ui-theme-canvas`) | `#f7f5f0` | `#090909` | Warm obsidian ink base (avoids sterile `#000000` glare) |
| **Pocket Atelier** | Primary Surface (`--ui-theme-surface`) | `#fffefb` | `#141414` | Primary cards, studio columns, sheets |
| **Pocket Atelier** | Subtle / Elevated | `#efebe2` / `#ffffff` | `#1c1c1c` / `#242424` | Input wells, popovers, raised drawers |
| **Pocket Atelier** | Brand Accent (`--ui-theme-action`) | `#1c3a32` | `#d8b875` | Refined Cambodian champagne gold in dark mode |
| **Pocket Atelier** | Focus Ring (`--ui-theme-focus`) | `#176f67` | `#f0cf8b` | High-contrast 3px keyboard outline |
| **SILK OS** (`frontend-admin`) | Canvas (`--ka-bg`) | Editorial neutral | `#0D0F11` | Precision obsidian console backdrop |
| **SILK OS** | Surface / Elevated | `#FFFFFF` | `#14171A` / `#1B1F23` | Enterprise tables, inspection drawers |
| **SILK OS** | Primary Accent (`--ka-primary`) | `#176B58` | `#77D4B1` (`on`: `#0A1B16`) | Operational emerald status & actions |
| **SILK OS** | Secondary Gold (`--ka-accent`) | `#855D1E` | `#D9B675` | Measured Cambodian editorial metadata |

### Protected Invariants (Immune to Dark Mode)
Public wedding invitation artwork and printed statements keep their authored heritage ivory/gold palettes even when a host or device uses Dark Mode:
- Public routes `/w/:slug`, `/i/:slug`, `/templates/*/preview`, `.wedding-site`, `.tpl-demo-root`
- Embedded phone mockups `.pe-device-frame`, `.kp-phone-frame`, `.kp-first-page-canvas`
- Print preview `.is-print-preview`, `.report-sheet-simulation`, `@media print`
- Scannable white QR cards `.qr-frame:not(:has(.qr-placeholder))` and `.payment-qr-box-lux`
- Ceremonial public loading states `[data-loading-layout="public"]`

---

## 2. Canonical Semantic Token Upgrades

Tokens are defined strictly inside the existing architecture (`semantic-tokens.css` synced identically to `application-tokens.css`, plus `atelier-tokens.css` for SILK OS) without creating a duplicate token system.

### Control Border & Interactive Contrast Boost
In Dark Mode, `--ui-theme-control-border` and `--ui-theme-border-strong` were raised from `#777777` to `#8a8a8a` in both [semantic-tokens.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/styles/semantic-tokens.css#L202-L243) and [application-tokens.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/styles/application-tokens.css#L202-L243), lifting input/control boundary contrast above WCAG 1.4.11 (`>= 3:1` against `#141414` and `#242424`).

### Semantic Skeleton Loading Tokens

| Token | Pocket Atelier Light | Pocket Atelier Dark | SILK OS Light | SILK OS Dark |
| --- | --- | --- | --- | --- |
| `--ui-skeleton-base` | `#ebe5d9` | `#1c1c1c` | `#E7EBEE` | `#1F2429` |
| `--ui-skeleton-highlight` | `rgb(255 253 249 / 72%)` | `rgb(216 184 117 / 8%)` | `rgb(255 255 255 / 72%)` | `rgb(119 212 177 / 9%)` |
| `--ui-skeleton-surface` | `#fffefb` | `#141414` | `#FFFFFF` | `#14171A` |
| `--ui-skeleton-border` | `#e4dccd` | `#303030` | `#E0E4E8` | `#282F36` |
| `--ui-skeleton-inset` | `#efebe2` | `#242424` | `#F1F3F5` | `#191D21` |

*Implemented in:* [semantic-tokens.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/styles/semantic-tokens.css), [application-tokens.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/styles/application-tokens.css), and [atelier-tokens.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/styles/atelier-tokens.css).

---

## 3. Theme Initialization, Persistence & OS Reactivity

### Pocket Atelier (`frontend-user`)
- [color-mode.js](file:///d:/Koupreng-invitation_project/apps/frontend-user/public/color-mode.js) applies `koupreng.colorMode` (`light | dark | system`) synchronously in `<head>` before React mounts.
- [useAppearanceStore.js](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/stores/useAppearanceStore.js) now exposes `resolvedMode` alongside `mode` (`resolveColorMode`), kept live on OS `prefers-color-scheme: dark` transitions by [ThemeProvider.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/app/providers/ThemeProvider.jsx).
- [DisplayPreferences.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/preferences/DisplayPreferences.jsx) and [ChartRenderer.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/charts/ChartRenderer.jsx) consume the resolved dark mode so ECharts tooltips, legends, and theme toggles update cleanly when OS theme switches under `system` mode.
- [app-experience.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/styles/app-experience.css#L36-L40) extends the obsidian canvas (`#090909`) to `body` when dark mode hosts management, auth, marketing, or non-public loading shells so mobile skeletons never expose a `#fbf6ee` cream backdrop.

### SILK OS (`frontend-admin`)
- Previously, [index.html](file:///d:/Koupreng-invitation_project/apps/frontend-admin/index.html), [main.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/main.jsx), and [AdminLayout.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/layouts/AdminLayout.jsx) disagreed on `null` vs `'system'` and wrote mismatched attributes (`dataset.theme` vs `dataset.colorMode`).
- All three now enforce the identical contract (`saved === 'dark' || (saved === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)`), defaulting `null` to `'light'`, listening to OS changes for `'system'` on standalone routes (`/login`, `/templates/:id/edit`), and setting `.dark`, `dataset.colorMode`, `dataset.theme`, and `style.colorScheme` in lockstep.

---

## 4. Contextual Skeleton System Design

### Motion & Perceived-Performance Mechanics
- **Composite-only shimmer:** `::after` sweeps exclusively with `transform: translateX(-100%) -> translateX(100%)` on `cubic-bezier(0.4, 0, 0.2, 1)` (`1.75s` User, `1.7s` Admin) without `will-change`, blur filters, or layout triggers.
- **Anti-flicker delay:** Shimmer animation starts after `180ms` (`animation-delay: 180ms`), paired with a subtle `160ms` opacity reveal (`0.92 -> 1`) so sub-180ms responses never flash movement while initial `role="status"` and `[aria-busy="true"]` remain present immediately for assistive technology and layout stability.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` sets `.k-skeleton::after` and `.admin-skeleton-shape::after` to `animation: none; display: none;`.
- **Assistive technology contract:** Exactly one `role="status"` text announcement and `[aria-busy="true"]` per loading region; all visual bone shapes sit inside `aria-hidden="true"`, contain zero interactive elements, and display zero invented figures, prices, or status labels.

### Contextual Variant Coverage
- **Pocket Atelier (`LoadingState.jsx` / `RouteLoadingSkeleton.jsx`):** `shell` (`ShellSkeleton`), `dashboard`, `overview`, `studio` (`InvitationStudioSkeleton`, split-ratio aware on desktop + compact mobile strip below `1024px`), `guests`, `rsvp`, `seating`, `budget` (gifts & expenses), `notifications`, `profile`, `analytics`, `wizard`, `gallery` (with dropzone), `pricing` (compact `15.5rem` cards below `768px`), `template`, `event`, `table`, `form`, `list`, `chart`, `ticket`, `public`, `preview`.
- **SILK OS (`AdminSkeleton.jsx` / `AdminRouteSkeleton.jsx`):** `shell`, `dashboard` (Action Center + 4-up Metric Ribbon + Chart + Operating rows), `reports` (Executive Bento split + KPI strip + ledger), `user-detail` (Customer 360 profile + 4 tabs + 2-up detail cards), `payments` (Summary strip + queue tabs + ledger table), `system-logs` (filter chips + monospace rows), `notifications`, `operations`, `pricing`, `template`, `chart`, `table`.
