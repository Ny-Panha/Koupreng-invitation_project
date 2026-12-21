# Koupreng V7.0 — Atelier Admin: Research, Art Direction & Token Specification

**Date:** 2026-12-02  
**Selected Direction:** **Silk & Ink Atelier** (synthesizing Editorial Porcelain & Ink with Contemporary Khmer Craft)

---

## 1. Accessible Public Research References (Accessed 2026-12-02)

| Source URL | Observed Pattern & Standard | Original Adaptation for Koupreng Admin |
| --- | --- | --- |
| `https://linear.app/now/behind-the-latest-design-refresh` | Warmer neutral palettes over cool blue-grays; dimmer navigation rail relative to main canvas so workspace content leads; unified view controls; perceptually uniform token stepping. | Warm porcelain `#F6F4EF` / atelier obsidian `#111310` canvas with slightly recessed rail (`#EEECE5` light / `#0C0E0C` dark) and crisp white/charcoal work surfaces. |
| `https://stripe.com/` | Summary-to-table financial hierarchy; side-sheet reconciliation drawers preserving table scroll/filter context; right-aligned tabular numerals; explicit currency separation; destructive/financial confirmation dialogs showing exact amounts. | Side-by-side Payment Reconciliation Drawer on `/payments`, tabular-nums across all USD/KHR columns, strict separation of USD vs KHR, verified vs pending totals. |
| `https://www.figma.com/` | UI3 maximized canvas breathing room; collapsible/resizable side panels; contextual right inspector adapting to selection; bottom/compact floating action bars; explicit property labels toggle. | Creative Studio three-pane workbench with collapsible sidebars, clean canvas rulers/safe-area guides, selection breadcrumb, and docked bottom motion timeline. |
| `https://www.raycast.com/` & `https://vercel.com/` | Zero-latency `Ctrl/Cmd+K` command palette (no sluggish open/close animation); crisp hairline 1px borders over heavy drop shadows; keyboard-first navigation. | Instantaneous `Ctrl/Cmd+K` workspace command palette for routes, recent items, theme/locale/density toggles, and server-scoped quick search. |
| `https://emilkowal.ski/` & `https://60fps.design/` | Ban `ease-in` on UI transitions; strong custom `ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` under 300ms; `:active` press scale `0.97`; `transform-origin` on popovers; zero animation on 100x/day keyboard actions; composite-only `transform`/`opacity`. | Semantic motion CSS tokens (`--ka-ease-out`, `--ka-dur-press`, `--ka-dur-drawer`), reduced-motion collapse to `0ms`. |
| `https://www.w3.org/TR/WCAG22/` | WCAG 2.2 AA: `2.4.11 Focus Not Obscured` (sticky headers/drawers must not hide focus), `2.5.7 Dragging Movements` (keyboard/click alternatives for Studio drag & reorder), `2.5.8 Target Size Minimum` (>=24px, target 36–44px for touch), contrast >=4.5:1 text / >=3:1 UI. | All drag controls in Creative Studio paired with move up/down/duplicate/numeric inputs; >=4.5:1 verified token pairs; single `<h1>` per page. |
| `https://web.dev/articles/vitals` | Good Core Web Vitals thresholds: `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1` (evaluated at p75 in field; measured in lab during QA). | Route-level `React.lazy`, no layout-shift animations, local self-hosted WOFF2 fonts (`font-display: swap`), deferred heavy charts/Studio. |

---

## 2. Three Art Directions Evaluated

1. **Direction A — Editorial Porcelain & Ink:** Warm paper `#F6F4EF`, pure crisp `#FFFFFF` elevated cards, deep botanical charcoal `#242720`, editorial serif headings (`Cormorant Garamond` Latin / `Moul` selective Khmer accents), generous whitespace.
   - *Pros:* High legibility, calm over long admin shifts, distinct from cold blue SaaS dashboards.
   - *Cons:* Without metallic warmth, can feel overly editorial and less anchored to Cambodian ceremonial heritage.
2. **Direction B — Precision Monochrome with Bronze:** Strict slate/stone monochrome `#111310` / `#1B1E19` with hairline `#30352E` dividers and muted champagne-bronze `#BDA575` indicators, pure sans/tabular typography.
   - *Pros:* Maximum density and precision for Creative Studio and financial tables.
   - *Cons:* Lacks warmth in light mode and diminishes Koupreng's cultural distinction.
3. **Direction C — Silk & Ink Atelier (Selected):** Synthesizes A's warm porcelain/ink editorial clarity in light mode and B's calm atelier obsidian/bronze precision in dark mode, grounded by deep Khmer botanical forest (`#1C3A32`) as the primary structural ink/action in light mode and warm brushed bronze (`#BDA575` dark / `#826338` accessible text, `#967647` borders/ornament) as the signature atelier accent. Restrained silk-weave hairline dividers only on brand headers/empty states—never behind dense tables or inputs.

---

## 3. Verified Semantic Design Tokens (WCAG 2.2 AA Checked)

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Verified Contrast |
| --- | --- | --- | --- |
| `--ka-canvas` | `#F6F4EF` | `#111310` | Base backdrop |
| `--ka-rail` | `#EEECE4` | `#0C0E0C` | Slightly recessed sidebar per Linear discipline |
| `--ka-surface` | `#FFFFFF` | `#1B1E19` | Primary card/table surface |
| `--ka-surface-elevated` | `#FAF9F5` | `#232720` | Popovers, drawers, sticky headers |
| `--ka-border` | `#E4E1D8` | `#30352E` | Hairline 1px rules |
| `--ka-border-strong` | `#C7C1B2` | `#4A5046` | Interactive inputs & active dividers |
| `--ka-text` | `#242720` | `#F4F1EA` | **13.78:1** (canvas light) / **15.15:1** (surface light) / **16.56:1** (canvas dark) / **14.94:1** (surface dark) |
| `--ka-text-muted` | `#565A4F` | `#ABA89E` | **6.43:1** (canvas light) / **7.07:1** (surface light) / **7.08:1** (surface dark) |
| `--ka-accent` (Interactive Primary) | `#1C3A32` (on-accent `#FFFFFF`) | `#BDA575` (on-accent `#111310`) | **12.35:1** (light) / **7.83:1** (dark) |
| `--ka-bronze` (Brand Text) | `#826338` | `#BDA575` | **5.04:1** (canvas light) / **5.54:1** (surface light) / **7.06:1** (surface dark) |
| `--ka-bronze-ornament` | `#967647` | `#BDA575` | Borders, icons, large headings >=18pt |
| `--ka-success` / soft | `#166534` on `#E8F5E9` | `#86EFAC` on `#143321` | **6.34:1** (light) / **9.81:1** (dark) |
| `--ka-warning` / soft | `#854D0E` on `#FEF3C7` | `#FCD34D` on `#352710` | **6.15:1** (light) / **10.05:1** (dark) |
| `--ka-danger` / soft | `#B91C1C` on `#FEE2E2` | `#FCA5A5` on `#3D1717` | **5.30:1** (light) / **8.30:1** (dark) |
| `--ka-info` / soft | `#1E40AF` on `#DBEAFE` | `#93C5FD` on `#152A45` | **7.15:1** (light) / **8.04:1** (dark) |

---

## 4. Bilingual Typography & Density Rules

- **English UI:** `"DM Sans", system-ui, sans-serif` (self-hosted WOFF2, variable 100–900).
- **Khmer UI:** `"Kantumruy Pro", "Noto Sans Khmer", system-ui, sans-serif` (self-hosted WOFF2, variable 100–900).
- **Editorial Display (selected titles & Studio headings):** `"Cormorant Garamond", Georgia, serif` (Latin) and `"Moul", "Kantumruy Pro", serif` (Khmer display — never apply Latin letter-spacing/tracking to Khmer text!).
- **Khmer Line Height:** Minimum `1.65` for body (`1.75` default) and `1.55` for display headings so upper vowels (`ិ ី ឹ ឺ ំ`) and sub-consonants (`្ក ្ខ...`) never clip.
- **Financial Numerals:** `font-variant-numeric: tabular-nums` on every KPI, table amount, and report cell.
- **Density Modes:** `comfortable` (default, 44px touch/row comfort) and `compact` (36px dense operational rows on desktop), persisted in `localStorage` (`koupreng.admin.density`).
