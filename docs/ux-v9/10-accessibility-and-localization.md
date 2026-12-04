# Koupreng V9.0 — Accessibility & Localization

## WCAG 2.2 AA Verification (Axe + Keyboard)
- Automated `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag22aa`) scans ran across all primary Admin routes (`/dashboard`, `/users`, `/invitations`, `/payments`, `/packages`, `/templates`, `/reports`, `/notifications`, `/operations`, `/support`, `/system-logs`, `/dev/api-monitor`, and Creative Studio `/templates/8`):
  - **0 violations** across `/dashboard`, `/users`, `/invitations`, `/payments`, `/packages`, `/templates`, `/reports` (light & dark), `/notifications`, `/operations`, `/support`, `/system-logs`, `/templates/8`, and `/dev/api-monitor` (dark mode + standalone light re-check after HMR stabilization). Note: during the multi-route sweep `task-2015`, `/dev/api-monitor` light mode reported `1` `color-contrast` hit just before an immediate targeted re-scan (`check-axe-monitor.mjs`) confirmed `0` (`[]`) violations once all token edits settled.
- Added accessible `aria-label="Command Palette (Ctrl+K)"` on API Monitor's palette trigger and keyboard focus support (`tabIndex={0}`, `Enter`/`Space`) on Report Center analytics charts.
- Measured centered modal dialog geometry (`studio-shortcuts` and `users-create-admin`): both measured **`deltaX: 0`, `deltaY: 0`** at `1440x900`.

## Bilingual Khmer / English Fidelity
- Verified `en` and `km` modes across Dashboard (`20-dashboard-khmer.png`), Reports (`19-reports-khmer.png`), API Monitor, and Creative Studio.
- `.page-title[lang="km"]` overrides serif tightening (`letter-spacing: 0; line-height: 1.55; font-family: var(--ui-font-management)`), protecting Khmer subscripts (`ជើង`), vowels, and stacked glyphs from clipping or crowding.
- Payments currency display uses distinct `[USD] $0.00` and `[KHR] 0 ៛` badges instead of redundant `KHR KHR 0` prefixes.
