# Koupreng V7.0 — Atelier Admin: Phase 0 Baseline Audit & Feature Matrix

**Audit date:** 2026-12-02  
**Branch:** `main` (base commit `8158c462`)  
**Scope:** `apps/frontend-admin`, `apps/backend` admin/payment/template/telegram/security APIs, `apps/frontend-user` Creative Studio consumer, `apps/telegram-bot`.

---

## 1. Baseline Toolchain & Automated Suite Snapshot

| Subsystem | Command Executed | Result | Duration | Notes |
| --- | --- | --- | --- | --- |
| Skills & Routing | `powershell -ExecutionPolicy Bypass -File .\scripts\setup-ai-skills.ps1 -VerifyOnly` & `python scripts/validate-agent-routing.py` | PASS (0 errors, 58 skills verified) | ~20s | All pinned vendor hashes & local links valid. |
| `apps/frontend-admin` Tests | `npm --prefix apps/frontend-admin test` | PASS (40 files, 222 tests) | 5.71s | Happy-DOM Vitest run. |
| `apps/frontend-admin` Lint | `npm --prefix apps/frontend-admin run lint` | PASS (exit 0) | ~2s | ESLint clean. |
| `apps/frontend-admin` Build | `npm --prefix apps/frontend-admin run build` | PASS (exit 0) | 555ms | Vite 8 bundle clean. |
| `apps/frontend-user` Tests | `npm --prefix apps/frontend-user test` | PASS (276 files, 2,114 tests) | 48.12s | Preserved regression baseline. |
| `apps/backend` ArchUnit | `.\mvnw.cmd test -Dtest=ArchitectureRulesTests` | PASS (5 tests) | 9.05s | Clean architecture boundaries enforced. |
| `apps/telegram-bot` Tests | `apps/telegram-bot/.venv/Scripts/python.exe -m pytest apps/telegram-bot/tests` | PASS (112 tests) | 7.85s | Webhook security & delivery tests green. |

---

## 2. Design Skill & MCP Verification Log

- **Awwwards MCP (`awwwards`):** `get_index { request: { kind: "status" } }` executed on 2026-12-02 returned `sitesCount: 0`, `lastError: "Awwwards is blocking requests (HTTP 403 on https://www.awwwards.com/websites/)."` Disclosed honestly; did not bypass. Public accessible references were researched via `search_web` instead.
- **Activated Project & Global Skills (phased per `.agents/ROUTER.md`):**
  - Phase 0: `koupreng-qa-release` (primary), `gstack` (supporting).
  - Phase 1: `frontend-design` (primary), `koupreng-premium-ux`, `tailwind-design-system` (supporting), plus `impeccable` craft-floor, `emil-design-eng` motion rules, `ui-ux-pro-max` UX/accessibility search, `oil-ui` 3-direction comparison structure, `dimensional-drawing` slot geometry rules, `brand-identity` measured contrast discipline.
  - Other installed skills (`animate-expo`, `write-swift`, `fastapi`, `stageshow` marketing mockups) were reviewed and marked inapplicable to the live enterprise React/Spring admin app except where `stageshow`-style miniature preview cards inform template thumbnails.

---

## 3. Live Browser Baseline Findings (`http://localhost:5174`, `admin.demo@koupreng.local`)

Playwright captured `1440x900` (light/dark, EN/KM), `1280x800`, `1024x768`, and `390x844` across all 11 reachable admin routes + Creative Studio (`/templates/21`). Zero console/page errors or 4xx/5xx API failures occurred on initial load, **however visual and structural inspection revealed critical defects:**

1. **Broken CSS Input Padding (Search Icon Overlap):** On `/users`, `/packages`, `/notifications`, `/system-logs`, and `/payments`, the magnifying-glass icon overlaps placeholder text (`QSearch by name...`, `QSearch logs...`) because Tailwind v4 base padding overrides legacy `.search-input` padding rules.
2. **Broken Heading Hierarchy (`h1: null` on 8/11 routes):** `/users`, `/users/:id`, `/templates`, `/payments`, `/notifications`, `/system-logs`, `/reports`, and `/dev/api-monitor` omit an `<h1>` (using `<h2>` instead), violating WCAG 2.2 AA document outline.
3. **Mixed Language Leakage:** On `/templates` in `EN` mode, status badges (`ដំណើរការ`, `បានបិទ`), template descriptions, and date prefixes (`បង្កើត:`) render in Khmer; buttons show duplicate `+ + New Template` / `+ + New Package` icons; emoji prefixes (`🎁 FREE`, `👑 PREMIUM`) violate consistent Lucide stroke iconography.
4. **Clipped Tables & Missing Context:** `/users` and `/system-logs` tables clip right-hand columns (`STATUS`, `ACTIONS`, `DESCRIPTION`) horizontally inside the container; `/users` pins a large "Create New Admin Account" card permanently above the directory.
5. **Currency Formatting Defect:** `/payments` displays `KHR 20000.00` with two fractional decimals instead of integer KHR formatting (`KHR 20,000`).
6. **Unsupported Dead Controls:** `/notifications` displays a permanently disabled `Action URL` field with a note saying the service does not support it.
7. **Fragmented Visual Language:** `AdminLayout`/`AdminDashboardPage` use `--ui-theme-*` porcelain/forest/gold, sub-pages use legacy `tavola-glass`/`slate`/`amber-500` Tailwind classes, and `CreativeStudio` uses a separate green/gray 5px-radius stylesheet (`creative-studio.css`).
8. **Missing Core Operational Workspaces:**
   - No Command Palette (`Ctrl/Cmd+K`), global search, recent items, density toggle (comfortable/compact), collapsible rail persistence, or notification inbox popover in the shell.
   - No Action Center / operational triage queue on Dashboard; no date-range / comparison controls on Dashboard.
   - No dedicated **Events / Invitations Operations** route (`/invitations`) for platform-wide event moderation & delivery health.
   - No side-by-side **Payment Reconciliation Drawer** showing bank/Telegram evidence, discrepancies, immutable timeline, and reasoned confirmation.
   - No **Subscriptions Lifecycle** view alongside Packages (viewing customer subscriptions, expiry windows, entitlements).
   - No **Telegram Operations** or **System Health & Security** operational views (only `/telegram/admin` Mini App and basic `api-monitor`).
   - **Creative Studio** lacks rulers/guides, snap/alignment, numeric scrubbers, font specimen browser (utilizing the repo's 10 licensed WOFF2 families), synthetic Khmer/English stress-test preview datasets (e.g., long Khmer names / missing fields), interactive motion keyframe timeline scrubbing, and reduced-motion preview toggle.

---

## 4. Route & Feature Inventory Matrix

| Route | Existing Status | Target V7.0 Workspace | Priority | Planned Outcome |
| --- | --- | --- | --- | --- |
| `/login` | Existing (clean) | Auth | P0 | Upgrade to Silk & Ink Atelier tokens, password toggle, clear error/expired recovery |
| `/dashboard` | Partial (metrics only) | Overview & Action Center | P0 | Upgrade with Action Center queue, date-range selector, currency-separated verified vs pending KPIs, accessible chart/table views |
| `/users` & `/users/:userId` | Partial (clipped table, flat detail) | Business → Customers | P0 | Upgrade with Customer 360 (profile, masked PII, events, subscriptions, payments, audit), reasoned suspend/reactivate dialog, drawer/modal create-admin |
| `/invitations` *(new)* | Missing (only buried in reports/user detail) | Business → Events | P0 | Implement full platform Events & Invitations operations, moderation workflow, aggregate RSVP/delivery health (no private guest/gift leak) |
| `/payments` | Partial (flat table, legacy modal) | Business → Payments | P0 | Upgrade with side-by-side Reconciliation Drawer, evidence comparison, duplicate/mismatch alerts, KHR integer formatting, strict bank verification |
| `/packages` | Partial (cards/table) | Business → Subscriptions & Plans | P0 | Upgrade with Plans + Active Subscriptions tabs, entitlement matrix, versioned revision impact preview |
| `/templates` | Partial (broken thumbs, mixed i18n) | Creative → Template Catalog | P0 | Upgrade with live thumbnails/previews, draft/published/archived lifecycle, version badge, duplicate/preview/publish/archive actions |
| `/templates/new`, `/templates/:templateId` | Partial (Creative Studio v1 + legacy) | Creative → Creative Studio | P0 | Major upgrade: Silk & Ink Studio workbench, rulers/guides/grid, alignment, font specimen picker, synthetic stress-test datasets, keyframe motion timeline, atomic publish verification |
| `/notifications` | Partial (dead Action URL field) | Platform → Notifications & Telegram Ops | P0/P1 | Upgrade Notifications + add Telegram Operations health, delivery attempts, retry controls, masked tokens/chat IDs |
| `/system-logs` | Partial (clipped table) | Platform → Security & Audit Logs | P0 | Upgrade with responsive drawer, correlation IDs, redacted before/after inspection, role/permission matrix overview |
| `/reports` | Existing (rich backend ledger) | Business → Reports & Analytics | P1 | Restyle seamlessly into Silk & Ink Atelier tokens, fix `h1` hierarchy, preserve backend ledger & CSV/XLSX export contracts |
| `/operations` *(new)* | Missing | Platform → System Health & Flags | P1 | Real Actuator/DB/Storage/Telegram diagnostics, safe feature flags/maintenance controls |
| `/support` *(new)* | Missing | Support & Operations | P2 | Operational support/moderation queue & announcements where backed by safe persistence |
| `/dev/api-monitor` | Existing (dev-only) | Platform → API Monitor | P1 | Restyle into Atelier tokens, preserve SSE telemetry & QA recorder |
| `/telegram/admin` | Existing (Telegram Mini App) | Telegram Mini App | P0 | Preserve compatibility & token integration |
