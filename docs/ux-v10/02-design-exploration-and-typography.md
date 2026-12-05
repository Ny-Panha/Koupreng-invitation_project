# Koupreng V10.0 — Design Exploration & Typography Architecture

## Three Materially Different Rendered Directions
The three inherited prototypes use representative Koupreng workflows and synthetic values for USD and KHR, grants, phone and email provisioning, and bilingual Studio. The rendered prototypes are in [the exploration folder](evidence/explorations).

1. **Direction A — Neutral Swiss Precision (`direction-a-swiss.png`)**
   - Light neutral `#F6F7F8` canvas, crisp `#FFFFFF` architectural sheets, `1px` structural hairlines (`#DFE3E6`), `#141A1C` high-contrast charcoal ink, `#176B58` Jade primary accent, restrained `#946E32` champagne accent strictly for tier/crown markers.
   - Unified hairline-divided KPI ribbon replacing floating stat boxes; asymmetric table + analytics split planes; dark obsidian Creative Studio strip.
2. **Direction B — Expressive Creative-Command Hybrid (`direction-b-command.png`)**
   - High-contrast obsidian rail (`#090B0C`), deep slate workspace (`#101315`), saturated `#77D4B1` jade primary actions, dense gradient-kissed hero treasury block.
3. **Direction C — Cambodian Contemporary Editorial Minimalism (`direction-c-editorial.png`)**
   - Warm mineral paper (`#F5F4F0`) with full architectural sheets divided by 2px horizontal rules (`#171D1B`), serifless executive ledger columns.

### Selection Rationale
**Selected: Direction A (Neutral Swiss Precision) for Light Mode + Direction B Obsidian Elevation for Dark Mode (`SILK OS`).**
- Direction A delivers maximum operational clarity, unmistakable visual departure from V8/V9 ivory-cream boxes, instant visual focal hierarchy, clean breathing room, and disciplined 1px geometry suitable for dense financial, customer provisioning, and Creative Studio workflows.
- Direction B's obsidian elevation (`#101214` / `#171A1D` / `#22272B` + `#77D4B1` jade + `#D9B675` champagne badges) pairs cleanly as the independent Dark Mode counterpart without murky grays.

## Mandatory English & Bilingual Typography Overhaul
- **Operational English**: Self-hosted **Geist** Variable (`Geist-Variable.woff2` + `Geist-Variable-LatinExt.woff2`, OFL 1.1) across headings, navigation, controls, tables, dialogs, charts, and login `<h1>`.
- **Technical Monospace**: Self-hosted **Geist Mono** Variable (`GeistMono-Variable.woff2` + `GeistMono-Variable-LatinExt.woff2`, OFL 1.1) for order codes, UUIDs, correlation IDs, timestamps, and tabular telemetry.
- **Khmer Operational Script**: Self-hosted **Kantumruy Pro** & **Noto Sans Khmer** with `letter-spacing: 0 !important`, `line-height: 1.72` (control-safe), and no English uppercase tracking transforms. Font fallback includes `"Kantumruy Pro"` after `"Geist"` and `"Geist Mono"` so Khmer text and `៛` (Riel) symbols always render with proper shaping.
- **Zero Operational Serif**: Removed Google Fonts `Cormorant Garamond`, `Cinzel`, and `Playfair Display` stylesheet links from `apps/frontend-admin/index.html` and removed `Cormorant Garamond` from `--ui-font-display`, `.page-title`, and `LoginPage`. Creative Studio's isolated `'Creative ...'` font library (`creative-fonts.css` + `/fonts/creative/*.woff2`) remains untouched for invitation canvas art.

## Accessibility & Scale Targets
- Captions/metadata: `12px`; controls/table cells: `13–14px`; body: `14–15px`; section titles: `18–20px`; page titles: `26–30px` (`-0.028em` English, `0` Khmer); KPI values: `28–34px` (`tabular-nums`).
- Motion discipline (Emil Kowalski / 60fps.design): transform/opacity transitions only (`press: 95ms`, `hover: 120ms`, `popover: 150ms`, `tabs: 180ms`, `modal: 200ms`, `drawer: 240ms`), zero blanket delays, full `prefers-reduced-motion` instant reveal.

The operational design used grouped navigation and clear command placement from [Linear’s design write-up](https://linear.app/now/behind-the-latest-design-refresh), the self-hosted font family documented by [Vercel Geist](https://vercel.com/font), and reduced-motion behavior documented by [Motion](https://motion.dev/docs/react-accessibility).
