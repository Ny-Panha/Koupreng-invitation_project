# Koupreng V9.0 — Art Direction & Design System

## Aesthetic System: Atelier Signature Executive Edition
- **Light Porcelain Mode**: Warm parchment-ivory canvas (`--ka-bg`), crisp `#FFFFFF` / warm elevated card surfaces (`--ka-surface-1`, `--ka-surface-2`), subtle warm hairline borders (`--ka-border-default`), deep charcoal ink (`--ka-text`), botanical emerald action fill (`--ui-theme-action`), and champagne gold accents (`--ui-theme-gold`).
- **Dark Obsidian Mode**: Deep obsidian charcoal surfaces with warm gold active indicators, soft contrast borders, and semantic status tokens mapped consistently across Admin, Report Center, API Monitor, and Creative Studio.

## Typography & Hierarchy (`index.css`, `atelier-tokens.css`, `LoginPage.css`)
- **English Editorial Masthead**: Unified `.page-title` and `.admin-login[lang="en"] .admin-login-header h1` on `var(--ui-font-display)` (`Cormorant Garamond`) with crisp tight tracking (`-0.02em`), bringing executive consistency across `/dashboard`, `/users`, `/invitations`, `/payments`, `/packages`, `/templates`, `/reports`, `/notifications`, `/operations`, `/support`, `/system-logs`, and `/dev/api-monitor`.
- **Khmer Legibility Protection**: `[lang="km"] .page-title` explicitly switches back to `var(--ui-font-management)` (`Noto Sans Khmer`), forcing `letter-spacing: 0` and generous `line-height: 1.55` so Khmer diacritics never clip or collide.
- **Editorial Header Structure**: `.page-head` establishes a consistent bottom border rule separating the title/metadata row from primary action buttons.

## Semantic Token Parity Across Isolated Modules
- **Report Center (`apps/frontend-admin/src/features/reports/reports.css`)**: Mapped all `--report-*` variables and export drawer styles (`.report-export-dialog`, `.report-context h3`, `.report-saved-views`) to `--ka-*` and `--ui-*` tokens so Dark Obsidian and Light Porcelain render with identical contrast discipline.
- **API Monitor (`ApiMonitorFeature.jsx`, `MonitorOverview.jsx`, `RequestMetricsChart.jsx`, `SlowRequestsPanel.jsx`)**: Migrated surfaces, borders, text hierarchy, status distribution bars, and traffic charts off isolated `slate`/`zinc`/`amber` Tailwind colors onto Atelier CSS tokens (`--ka-surface-1`, `--ka-text-muted`, `--ui-theme-success`, `--ui-theme-warning`, `--ui-theme-danger`, `--ui-theme-info`).
