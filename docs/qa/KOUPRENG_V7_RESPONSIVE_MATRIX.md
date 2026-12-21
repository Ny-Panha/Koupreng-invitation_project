# KOUPRENG V7 — RESPONSIVE VIEWPORT & ACCESSIBILITY MATRIX

**Execution Date:** 2026-12-10  
**Browser Spec:** [`apps/frontend-user/tests/e2e/v7-responsive-audit.spec.js`](../../apps/frontend-user/tests/e2e/v7-responsive-audit.spec.js)  
**Regression Batch:** `next-studio-ux.spec.js`, `guest-workspace.spec.js`, `v61-studio-welcome-qr.spec.js`, `studio-tickets.spec.js`  
**Screenshot Output Directory:** `output/playwright/v7/`  

---

## 1. 11-Viewport Horizontal Overflow & Layout Matrix (Chromium Playwright)

Every intersection below was executed against live production `vite preview` builds (`127.0.0.1:4173` for User App, `127.0.0.1:4174` for Admin App) asserting `document.documentElement.scrollWidth <= window.innerWidth + 1`, `document.fonts.ready`, and `errors === []`.

| Application / Route | 320×720 | 360×800 | 375×812 | 390×844 | 430×932 | 768×1024 | 820×1180 | 1024×768 | 1280×800 | 1440×900 | 1920×1080 | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **User — Event Dashboard** (`/app/events/101`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **User — Template Gallery** (`/templates`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **User — Invitation Studio** (`/app/events/101/invitation`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **User — Guests** (`/app/events/101/guests`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **User — Seating** (`/app/events/101/seating`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **User — Check-In** (`/app/events/101/check-in`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **User — Ticket Designer** (`/app/events/101/tickets/design`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **User — Public Invitation** (`/i/audit-event`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **Admin — Dashboard** (`4174/dashboard`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **Admin — Users / Customers** (`4174/users`) | PASS | PASS | PASS | PASS* | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **Admin — Payments (KHQR)** (`4174/payments`) | PASS | PASS | PASS | PASS* | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |
| **Admin — Templates Catalog** (`4174/templates`) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **PASS (11/11)** |

*\*At `390×844`, `Admin — Users` and `Admin — Payments` also passed explicit CSS verification that `<table class="data">` rows convert into stacked mobile cards (`display: grid | block`, not `table-row`).*

---

## 2. Targeted Interaction, Adaptive Breakpoint, Locale & Theme Checks

| Check | Target Width / Mode | Verified Assertion | Result |
|---|---|---|---|
| **Studio Mobile Dock (`320px`)** | `320×720` (`en`) | Fixed bottom `.studio-toolbar-actions` (`Preview`, `Save`, `Share`, `...`) visible with zero clipping | **PASS** |
| **Studio Adaptive Tablet Rail (`768px`)** | `768×1024` (`en`) | Horizontal scrollable `.studio-section-list` pill rail visible (replaces mobile `<select>` dropdown) | **PASS** |
| **Studio Desktop Split Workspace** | `1440×900` (`km`, dark) | 3-pane desktop composition (sidebar + continuous editor + live phone frame preview) visible | **PASS** |
| **Check-In USB/HID `Enter` Scanner** | `390×844` (`km`) | Pressing `Enter` inside `textarea.checkin-textarea` submits `/api/v1/invitations/101/check-in/scan` | **PASS** |
| **Khmer Typography & Opening Gate** | `390×844`, `768×1024` (`km`) | Mixed Khmer (`km-KH`) & English copy renders after `document.fonts.ready` with zero overflow | **PASS** |
| **Studio Role Revocation & Draft Recovery** | Desktop Chromium | `next-studio-ux.spec.js` (`4/4` tests including `Download recovery draft` / `Download unsaved draft`) | **PASS** |
| **Guest Workspace 8-Width + Ticket Exports** | Multi-width E2E | `guest-workspace.spec.js` (`12/12`), `studio-tickets.spec.js` (`7/7`), `v61-studio-welcome-qr.spec.js` (`1/1`) | **PASS** |

---

## 3. WCAG 2.2 AA Automated Accessibility (`@axe-core/playwright`)

Executed `AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])` failing on any `serious` or `critical` violation:

| Surface Audited | Viewport & Theme | Critical Violations | Serious Violations | Result |
|---|---|---|---|---|
| **User — Event Dashboard** (`/app/events/101`) | `390×844` (Light) | `0` | `0` | **PASS** |
| **User — Template Gallery** (`/templates`) | `1440×900` (Light) | `0` | `0` | **PASS** |
| **User — Invitation Studio** (`/app/events/101/invitation`) | `1440×900` (Light) | `0` | `0` | **PASS** |
| **User — Check-In Desk** (`/app/events/101/check-in`) | `390×844` (Light) | `0` | `0` | **PASS** |
| **User — Public Invitation** (`/i/audit-event`) | `390×844` (Light) | `0` | `0` | **PASS** |
| **Admin — Dashboard** (`4174/dashboard`) | `1440×900` (Dark) | `0` | `0` | **PASS** |

---

## 4. Captured Visual Screenshot Evidence (`output/playwright/v7/`)

| Artifact File | Surface & Viewport / Mode | Visual Review Finding |
|---|---|---|
| `output/playwright/v7/user-dashboard-390-light.png` | User Dashboard · `390×844` · EN Light | Clean responsive mobile shell, bottom dock, zero overflow |
| `output/playwright/v7/user-dashboard-390-dark.png` | User Dashboard · `390×844` · KM Dark | Obsidian × Champagne Gold contrast verified, clean Khmer KPI cards |
| `output/playwright/v7/user-dashboard-768-km.png` | User Dashboard · `768×1024` · KM Light | Balanced tablet grid (hero + 4-col stats + priority card) |
| `output/playwright/v7/user-dashboard-1440-light.png` | User Dashboard · `1440×900` · EN Light | Full desktop rail + command center hero layout |
| `output/playwright/v7/user-templates-1440.png` | Template Gallery · `1440×900` · EN Light | Multi-column gallery cards cleanly proportioned |
| `output/playwright/v7/user-studio-320.png` | Invitation Studio · `320×720` · EN Light | Compact header badge, dropdown section bar, clean 4-action bottom dock |
| `output/playwright/v7/user-studio-768.png` | Invitation Studio · `768×1024` · EN Light | Horizontal tablet section pill rail + 2-column form fields |
| `output/playwright/v7/user-studio-1440-dark.png` | Invitation Studio · `1440×900` · KM Dark | Dark theme studio + rendered phone iframe (`Khmer Celestial`, 54% fit) |
| `output/playwright/v7/user-guests-390.png` | Guests Workspace · `390×844` · EN Light | Mobile card list & action controls verified |
| `output/playwright/v7/user-seating-1440.png` | Seating Planner · `1440×900` · EN Light | Desktop seating summary ribbon + floor-plan workspace |
| `output/playwright/v7/user-checkin-390.png` | Check-In Desk · `390×844` · EN Light | Thumb-friendly mode pills & USB HID scanner textarea verified |
| `output/playwright/v7/user-ticket-390.png` | Ticket Designer · `390×844` · EN Light | Mobile mode tab switch & controls verified |
| `output/playwright/v7/user-ticket-1440.png` | Ticket Designer · `1440×900` · EN Light | Split customization controls + sticky Khmer digital ticket preview |
| `output/playwright/v7/user-public-390-km.png` | Public Invitation · `390×844` · KM | Opening gate artwork preserved (`សុខ ♦ ស្រីពេជ្រ`, legible CTA) |
| `output/playwright/v7/user-public-1440.png` | Public Invitation · `1440×900` · EN | Opening gate desktop composition preserved |
| `output/playwright/v7/admin-dashboard-390.png` | Admin Dashboard · `390×844` · EN Light | Mobile stacked cards & header trigger verified |
| `output/playwright/v7/admin-dashboard-820.png` | Admin Dashboard · `820×1180` · EN Light | Tablet 2×2 platform summary & action bar verified |
| `output/playwright/v7/admin-dashboard-1440-dark.png` | Admin Dashboard · `1440×900` · EN Dark | Sidebar & Axe dark mode pass (`0` violations) *(screenshot snapped on initial skeleton mount)* |
| `output/playwright/v7/admin-users-390.png` | Admin Users · `390×844` · EN Light | Verified mobile card rows with zero overlap (`Role` -> `Regular User`) & full-width action buttons |
| `output/playwright/v7/admin-payments-390.png` | Admin Payments · `390×844` · EN Light | USD/KHR separated settled receipts + order queue grid verified |
