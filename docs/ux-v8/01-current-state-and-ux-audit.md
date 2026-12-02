# KOUPRENG V8.0 — ATELIER SIGNATURE
## Phase 0: Current State & UX Audit (`01-current-state-and-ux-audit.md`)

**Audit Date:** 2026-12-03  
**Target Branch:** `main` (`ab29bf8580893745990768a2faa7b556d634263e`)  
**Previous Milestone:** V7.0 — Silk & Ink Atelier  
**Scope:** Complete live application audit, codebase feature inventory, Creative Studio / legacy routing audit, modal geometry measurement, and baseline verification.

---

## 1. Repository & Baseline Verification State

### Git & Workspace Baseline
- `main` matches `origin/main` at commit `ab29bf8580893745990768a2faa7b556d634263e` (`feat(studio): add Royal Botanical Heritage invitation and font library`).
- Pre-existing untracked compiled test artifact folder `apps/backend/target_test-classes/` observed; excluded from version control and untouched.
- External reference lookup via `awwwards` MCP (`get_index`) returned `sitesCount: 0` with HTTP 403 block from `awwwards.com`; per `DESIGN.md`, web design research for Linear, Figma, Stripe, and Raycast UX patterns was used instead.

### Automated Baseline Checks
- **AI Skills & Routing:** `powershell -ExecutionPolicy Bypass -File .\scripts\setup-ai-skills.ps1 -VerifyOnly` and `python scripts/validate-agent-routing.py` passed (`58` skills, `10` pinned, `0` errors).
- **Frontend Admin:**
  - `npm --prefix apps/frontend-admin test` -> **44 files, 229 tests passed**.
  - `npm --prefix apps/frontend-admin run lint` -> **0 errors**.
  - `npm --prefix apps/frontend-admin run build` -> **Vite 8 build passed (608ms)**; legacy `AdminTemplateEditFeature` chunk measured at `199.14 kB`.
  - `npm --prefix apps/frontend-admin run analyze:knip` -> **Passed (exit 0)**.
- **Telegram Bot:** `pytest apps/telegram-bot/tests` -> **112 passed**.
- **Backend Targeted Suite:** `ArchitectureRulesTests`, `AdminManagementServiceTests`, `AdminReconciliationServiceTests`, `CreativeTemplateContractTests`, `TemplateCatalogServiceTests` -> **29 tests run, 0 failures, 0 errors, 0 skipped**.

---

## 2. Live Browser Baseline Audit (`1440×900`, Light & Dark)

Evidence captured against running local stack (`:8080`, `:5173`, `:5174`) in [baseline-report.json](file:///d:/Koupreng-invitation_project/docs/ux-v8/evidence/before/baseline-report.json) and screenshots under `docs/ux-v8/evidence/before/`:
- `login-en-light.png`
- `dashboard-en-light.png`
- `users-en-light.png`
- `templates-en-light.png`
- `legacy-template-editor.png`
- `creative-studio-new.png`
- `payments-en-light.png`
- `packages-en-light.png`, `packages-modal.png`
- `notifications-en-light.png`
- `operations-en-light.png`, `support-en-light.png`, `reports-en-light.png`

---

## 3. Confirmed Root Causes & Critical Defects

### Defect 1 (P0): `AdminTemplateEditPage` Routes Existing Legacy Templates to Legacy Studio & Backend Throws 404 on Creative Endpoint
- **Affected Files:**
  - [AdminTemplateEditPage.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/pages/templates/AdminTemplateEditPage.jsx#L1-L32)
  - [CreativeTemplateService.java](file:///d:/Koupreng-invitation_project/apps/backend/src/main/java/com/koupreng/backend/template/application/CreativeTemplateService.java#L67-L70)
  - [AdminTemplateEditFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/templates/AdminTemplateEditFeature.jsx)
- **Root Cause:**
  1. `AdminTemplateEditPage.jsx` evaluates `const creative = templateId ? item?.data?.creative : query.get("editor") !== "legacy";`.
  2. In the current database (`11` seeded/existing templates), `7` records (`#22 koupreng-demo-wedding` ACTIVE, `#15 khmer-floral-gold` ACTIVE, `#14 royal-garden-cinematic` ACTIVE, `#13 khmer-royal-lotus` INACTIVE, `#5 silk-heritage` ACTIVE, `#4 khmer-celestial` ACTIVE, `#2 garden-royal-khmer-wedding` INACTIVE) have `creative = false` (`creativeDraftJson == null`).
  3. Navigating to `/templates/22` opens `AdminTemplateEditFeature.jsx` (legacy 4,280-line editor with dark gray styling, emoji section icons `🌸`, `💌`, `🌿`, `🚀`, and raw JSON import/export).
  4. Calling `GET /api/v1/admin/templates/creative/{id}` directly for a legacy template fails in `CreativeTemplateService.require()` with `404 "Creative template not found"`.
  5. Additionally, `AdminTemplatesFeature.jsx` disables `togglePremium`, `activate`, and `delete` buttons when `template.creative` is true, and `AdminManagementService.java` throws `409 "Manage this template through Creative Studio"` on those endpoints.
- **Compatibility Constraint:**
  - `frontend-user` checks `tpl?.creativeVersionId != null` in `templateRegistry.js` to decide whether to use `CreativeInvitation` or dedicated legacy React layouts (`KhmerCelestialLayout`, `SilkHeritageLayout`, `KhmerFloralGoldLayout`, etc.). Existing invitations pin `creative_template_version_id`.
  - **Solution:** Migrate legacy templates idempotently into `creativeDraftJson` on demand/safely **without overwriting `creative_active_version_id`** or legacy `description` config until an admin explicitly publishes a new Studio revision; update `InvitationService.assignTemplate` carefully to respect active legacy-compatible templates; remove `AdminTemplateEditFeature` and `?editor=legacy` routing so `<CreativeStudio />` is the sole editor.

### Defect 2 (P0): Centered Modal Geometry Broken Across All `<dialog>` Components
- **Affected Files:**
  - [AdminLayout.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/layouts/AdminLayout.css#L368-L373)
  - [AdminDialog.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/layouts/components/AdminDialog.jsx#L1-L53)
  - [PackageEditorModal.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/packages/PackageEditorModal.jsx)
  - [AdminPaymentsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/payments/AdminPaymentsFeature.jsx)
  - [ConfirmDialog.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/ConfirmDialog.jsx)
- **Measured Evidence (`packages-modal.png`):**
  - `PackageEditorModal` `<dialog open>` bounding box in `1440×900`: `{ x: 0, y: 0, width: 672, height: 812 }` (`centerDeltaX: -384px`, `centerDeltaY: -44px`).
- **Root Cause:** Tailwind CSS v4 Preflight resets `dialog { margin: 0; padding: 0; }`, overriding native top-layer `margin: auto` centering. `.admin-dialog` did not define `position: fixed; inset: 0; margin: auto;`.
- **Solution:** Build a unified `AdminModal` architecture (`compact` 480px, `standard` 640px, `large` 860px) anchored with `position: fixed; inset: 0; margin: auto; max-height: 90dvh; display: flex; flex-direction: column;` on desktop and responsive bottom-sheet / full-height framing on mobile (`<= 640px`), while preserving `.admin-navigation-dialog` left-docking for mobile sidebar navigation.

### Defect 3 (P1): Inline CRUD Forms Instead of Unified Modal Workflows
- **`/users` (`AdminUsersFeature.jsx`):** Pins `<details className="card admin-create-card" open>` with the "Create New Admin Account" form directly above the user directory table.
- **`/notifications` (`AdminNotificationsFeature.jsx`):** Pins an entire "Create System Notification" composer card directly on the page, mixes legacy `slate-*`/`amber-500`/`sky-500` Tailwind classes with `--ui-theme-*` tokens, and renders a permanently disabled `Action URL` field with helper text explaining it is unsupported.
- **`/packages` (`PackageEditorModal.jsx`):** Uses numbered tutorial headings (`1. Quick Presets`, `2. Package Name`) and redundant instructional paragraphs inside the modal.
- **Solution:** Move user creation and notification composition into centered `AdminModal` dialogs launched from primary header CTAs (`+ Create Admin`, `+ Send Notification`), add clean catalog metadata & duplicate modals on `/templates`, remove dead `Action URL` inputs and tutorial numbering.

### Defect 4 (P1): Excessive Instructional Copy, Visual Noise & Creative Studio Token Split
- Multiple routes display repetitive explanatory subheaders, always-visible instruction/warning banners where no financial/destructive gate exists, emoji icons (`AdminTemplateEditFeature`), and legacy hard-coded colors (`emerald-600`, `rose-600`, `slate-*`, `amber-500`).
- `CreativeStudio` (`creative-studio.css`) uses an isolated `--cs-*` palette with emerald accents and `5px` corners that visually clashes with `--ka-*` Silk & Ink Atelier porcelain/obsidian/champagne-bronze tokens.

---

## 4. Complete Route & Component Inventory

| Route | Component | Current State | V8.0 Planned Action |
|---|---|---|---|
| `/login` | `LoginPage` | Functional | Refine Atelier Signature split framing, remove boilerplate clutter |
| `/dashboard` | `AdminDashboardPage` | Functional; repetitive card borders | Upgrade metric hierarchy, Action Center, compact conversion & chart framing |
| `/users` | `AdminUsersFeature` | Inline `<details open>` create form | Move Create Admin to centered `AdminModal`; clean filters & table density |
| `/users/:userId` | `AdminUserDetailFeature` | Functional | Align surface hierarchy, tabular numbers, action modals |
| `/invitations` | `AdminInvitationsFeature` | Functional | Tighten filters, status badges, preview drawer/modal consistency |
| `/payments` | `AdminPaymentsFeature` | Verify modal renders at `(0,0)` | Upgrade Verify Payment to centered `AdminModal`, enforce clean ABA audit hierarchy |
| `/packages` | `AdminPackagesFeature` + `PackageEditorModal` | Editor modal renders at `(0,0)` + numbered steps | Center modal cleanly (`large`), strip instructional numbering & clutter |
| `/templates` | `AdminTemplatesFeature` | Legacy cards, disables studio toggle/delete | Add duplicate/metadata modals, unified lifecycle controls, sole Studio entry |
| `/templates/new`, `/templates/:id` | `AdminTemplateEditPage` | Splits between `CreativeStudio` & legacy `AdminTemplateEditFeature` | Always route to redesigned `CreativeStudio`; retire legacy editor UI |
| `/notifications` | `AdminNotificationsFeature` | Inline composer + disabled `Action URL` + `slate-*` colors | Move composer to centered `AdminModal`, remove dead field & legacy colors |
| `/operations` | `AdminOperationsFeature` | Functional | Tighten hierarchy, remove tutorial copy, align tokens |
| `/support` | `AdminSupportFeature` | Functional | Tighten SLA/moderation hierarchy, align tokens |
| `/system-logs` | `AdminSystemLogsFeature` | Functional | Dense log inspection, clean detail dialog, align tokens |
| `/reports` | `AdminReportOverview` + `FinancialReport` | Separate styling & preview modal | Unify surface/typography tokens & centered preview modal |
| `/dev/api-monitor` | `ApiMonitorFeature` | Functional | Align tokens & structured inspector density |
| `/telegram/admin` | `TelegramMiniAppPage` | Specialized TWA route | Preserve Telegram WebApp contract and visual polish |

---

## 5. Implementation Roadmap Summary

1. **Phase 1 — Atelier Signature Design System:** Upgrade `--ka-*` / `--ui-theme-*` tokens, typography, shadows, elevation, motion curves, and remove legacy utility mismatches.
2. **Phase 2 — Global Admin Shell:** Compact collapsible sidebar, refined header with breadcrumbs & context toggles, instant `Ctrl/Cmd+K` command palette.
3. **Phase 3 — Unified Centered Modal CRUD System:** Universal `AdminModal` component + CSS viewport centering + migrate Users, Notifications, Packages, Payments, Templates.
4. **Phase 4 — Creative Studio Unification & Backend Legacy Migration:** Transactional `LegacyTemplateMigrationService`, duplicate/metadata/lifecycle APIs, single Studio routing, remove `AdminTemplateEditFeature`.
5. **Phase 5 — Creative Studio Workbench Redesign:** Unify Studio with Atelier Signature tokens, command bar, collapsible inspector, bottom motion timeline, Khmer typography studio.
6. **Phase 6 — Workspace Page-by-Page Redesign:** Polish every admin view and remove unnecessary guideline clutter.
7. **Phase 7–9 — Accessibility, Multi-Viewport Visual QA & Release:** Full Vitest, Maven, Pytest, and Playwright cross-viewport verification (`1440×900` to `360×800`, Light/Dark, EN/KM).
