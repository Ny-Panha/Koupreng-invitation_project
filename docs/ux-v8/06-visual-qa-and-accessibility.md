# KOUPRENG V8.0 — ATELIER SIGNATURE
## Phase 7 & 8: Visual QA, Accessibility & Responsive Verification (`06-visual-qa-and-accessibility.md`)

**Verification Artifact:** [qa-report.json](file:///d:/Koupreng-invitation_project/docs/ux-v8/evidence/after/qa-report.json)  
**Baseline Artifact:** [baseline-report.json](file:///d:/Koupreng-invitation_project/docs/ux-v8/evidence/before/baseline-report.json)  
**Screenshots:** [evidence/before/](file:///d:/Koupreng-invitation_project/docs/ux-v8/evidence/before/) & [evidence/after/](file:///d:/Koupreng-invitation_project/docs/ux-v8/evidence/after/)

---

## 1. Visual Regression Fixes Caught During Screenshot Inspection

Live browser inspection captured edge cases missed by unit tests and resolved them prior to the final verification pass:

1. **Template Grid Card Footer Overflow (`templates-en-light.png`):** On dense 4-column desktop cards, side-by-side Studio, Metadata, Duplicate, and Deactivate actions overflowed horizontally. Fixed card footer button wrapping and compact spacing in `AdminTemplatesFeature.jsx`.
2. **Undefined Active Pill Token (`users-en-light.png`):** Active role/status pill styling referenced an undefined `--ui-theme-primary` token instead of Atelier Signature primary surface tokens. Fixed to high-contrast Botanical Forest / Champagne Gold tokens across light/dark themes.
3. **360px Mobile Header Overflow (`mobile-360x800.png`):** Compact viewport width introduced a `12px` horizontal header overflow. Adjusted header actions and compact `ICT` badge responsive rules in `AdminLayout.css` and `AdminHeader.jsx`, achieving `scrollWidth === innerWidth` (`360 === 360`).
4. **Legacy Auto-Migration Actor Resolution (`401` on `GET /creative/{id}`):** Auto-migrating a legacy template on first `draft` open passed a null actor into `AuditLogService`. Resolved explicit actor fallback so auto-migration completes atomically inside authenticated admin sessions.

---

## 2. Before / After Centered Modal Geometry (Playwright `getBoundingClientRect`)

| Modal | Before (`1440×900`) | After (`1440×900` / `390×844`) | Center Delta (`X`, `Y`) | Within Viewport |
|---|---|---|---|---|
| **PackageEditorModal** | `x: 0, y: 0` (`672×812`) | `x: 290, y: 45` (`860×810`) | `(0px, 0px)` | Yes |
| **CreateAdminModal** | Inline `<details open>` | `x: 400, y: 291` (`640×318`) | `(0px, 0px)` | Yes |
| **NotificationComposerModal** | Inline card + dead `Action URL` | `x: 400, y: 118` (`640×665`, `hasDeadActionUrl: false`) | `(0px, 0px)` | Yes |
| **TemplateMetadataModal** | Inline / missing | `x: 400, y: 158` (`640×585`) | `(0px, 0px)` | Yes |
| **DuplicateTemplateModal** | Missing | `x: 482, y: 320` (`475×271`) | `(0px, +5px)` | Yes |
| **StudioVersionHistoryModal** | Raw `.cs-dialog` | `x: 405, y: 360` (`630×195`) | `(0px, +8px)` | Yes |
| **MobileUsersModal (`390×844`)** | — | `x: 16, y: 196` (`358×452`) | `(0px, 0px)` | Yes |

---

## 3. Multi-Viewport, Theme & Locale Verification

- **Responsive Viewports (`hasHorizontalOverflow: false`, `0/5` overflows):**
  - `1280×800` (`/dashboard`): `scrollWidth: 1280`
  - `1024×768` (`/templates`): `scrollWidth: 1024`
  - `768×1024` (`/users`): `scrollWidth: 768`
  - `390×844` (`/dashboard`): `scrollWidth: 390`
  - `360×800` (`/payments`): `scrollWidth: 360`
- **Desktop Route Audit (`1440×900` across all 12 core routes):**
  - `/dashboard`, `/users`, `/invitations`, `/templates`, `/payments`, `/packages`, `/notifications`, `/system-logs`, `/reports`, `/operations`, `/support`, `/dev/api-monitor`
  - All 12 routes measured `scrollWidth === 1440`, `inlineCreateCardCount === 0`, `actionUrlFieldCount === 0`.
  - Zero runtime issues across the entire Playwright E2E suite: `consoleErrors: []`, `pageErrors: []`, `failedRequests: []`.
- **Light / Dark & EN / KM Coverage:**
  - Verified Light Porcelain (`dashboard-en-light.png`, `templates-en-light.png`), Dark Obsidian (`dashboard-en-dark.png`, `templates-en-dark.png`, `creative-studio-dark.png`), and Khmer (`dashboard-km-light.png`, `templates-km-light.png`) layouts.
  - Enforced `:lang(km)` `letter-spacing: 0 !important` and `line-height >= 1.75` to prevent Khmer vowel/subscript clipping.

---

## 4. Accessibility & Interaction Highlights (WCAG 2.2 AA)

- **Top-Layer Modal Semantics:** All `AdminModal` and `ConfirmDialog` instances use native `<dialog>.showModal()` with clear `aria-labelledby`, scrim backdrop blur, keyboard focus trapping, `Escape` / dirty-state protection, and trigger focus restoration.
- **Keyboard Command Palette (`Ctrl/Cmd + K`):** Verified interactive launch, navigation commands, theme/density/locale switching, and live template search (`templateSearchMatches: 1`).
- **Reduced Motion:** `atelier-tokens.css`, `index.css`, `AdminLayout.css`, and `creative-studio.css` honor `@media (prefers-reduced-motion: reduce)` with zero-duration transitions.
- **Dual-Surface E2E Compatibility (`frontend-user`):** Verified legacy `/templates/khmer-celestial` renders intact (`កឿង វីរៈ ◆ ឡុង សុម៉ាលី`) and a Studio-duplicated + published template renders cleanly in `frontend-user` with `userPageErrors: []`.
