# KOUPRENG V9.0 — ADAPTIVE UX & ICONIC NATIVE PWA EXPERIENCE
## UX/UI Audit, Product Design Direction & Codex Implementation Handoff

**Document Status:** Stage A Design Direction & Audit Specification (Unimplemented — Design & Engineering Handoff)  
**Date:** 2026-12-13  
**Baseline Verified:** Local `main` at `7dd9a7345ecdd63f4ee951ac634dbf37a4dd7989` (1 commit ahead of `origin/main` at `ff83eef90f2265887eea1ce8cb2f103eeeb2b6e8`)  
**Target Applications:**
- **Frontend User (*Pocket Atelier*):** `apps/frontend-user`
- **Frontend Admin (*SILK OS*):** `apps/frontend-admin`

> [!IMPORTANT]
> **Truthfulness & Scope Boundary:** All routes, components, CSS tokens, screenshots, and measurements cited in the audit sections were directly inspected in the current repository and V8.7–V8.9 QA reports. All V9.0 visual concepts, wireframes, and component specs are **proposed design directions** — they are **not yet implemented**, use **illustrative data** where noted, and **do not authorize** backend schema, Flyway, ABA PayWay settlement, Telegram automation, or template-renderer contract changes without explicit scope approval.

---

## 1. Verified Repository Baseline (V8.6–V8.9)

### 1.1 Git & Branch State
- **Active branch:** `main` (`7dd9a734`, V8.9 local commit ahead of `origin/main` `ff83eef9`).
- **GitHub push constraint:** Per `docs/qa/KOUPRENG_V89_ULTRA_FAST_STUDIO_ACCEPTANCE.md`, GitHub ruleset `29176985` protects `main` and requires a reviewed pull request with code-owner approval. Codex must never bypass branch protection or force-push.
- **PWA & Token Invariants Verified in Source:**
  - Canonical tokens: `apps/frontend-user/src/shared/styles/semantic-tokens.css` (274 lines), synchronized to `apps/frontend-admin/src/styles/application-tokens.css`.
  - Independent manifests: `apps/frontend-user/public/manifest.webmanifest` and `apps/frontend-admin/public/manifest.webmanifest`.
  - Independent service-worker runtime policies (`swPolicy.mjs`), cache namespaces, push bindings (`pushBinding.mjs`), and logout cleanup (`clearAdminPrivateData.js` / User storage cleanup).
  - Pre-existing V8.9 lab status (`KOUPRENG_V89_PERFORMANCE_REPORT.md`): Studio cold LCP measured **6,140 ms** (gate `4,000 ms` FAIL), preview readiness **4,573 ms** (gate `3,000 ms` FAIL), preview Event Timing **320 ms** (gate `100 ms` FAIL), Studio CLS **0.000** (PASS), User login LCP **2,728 ms**, SILK OS login LCP **2,496 ms**. V9.0 must **improve or hold** these baselines—never regress bundle size, CLS, or INP.

### 1.2 Design Collection Consultation (`DESIGN.md` Compliance)
| Collection | Role in V9.0 Stage A | Notes / Exclusions |
|---|---|---|
| **Koupreng Premium UX** | Primary identity, Khmer typography (`Moul`, `Kantumruy Pro`, `Noto Serif Khmer`), gold/ivory/jade tokens | Preserved across both shells and all 25+ templates |
| **UI/UX Pro Max** | UX heuristic searches (inline error summaries, mobile keyboard `inputmode`, table card layout, bottom nav rules) | Applied to Smart Forms, Navigation 2.0, and SILK OS tables |
| **Frontend Design** | Anti-slop editorial restraint, active voice copy, removing redundant chrome | Applied to visual hierarchy and Khmer/English microcopy |
| **Emil Kowalski (`emil-design-eng`)** | Animation frequency matrix (no animation on `Cmd+K` / frequent actions), `ease-out` curves, `:active` press (`scale(0.97)`), `transform-origin` | Core of Section 8 Motion & Interaction Specifications |
| **WCAG Audit Patterns** | WCAG 2.2 AA audit (focus restoration, `44px` targets, contrast, landmarks, reduced motion) | Applied across Light & Dark mode audit |
| **GStack / Koupreng QA** | Performance budget & verification criteria | Defines Codex Stage B gates |
| **React Bits / 60fps.design / PlanEssential / GoEvent** | Inspected `vendor/reactbits/` and live pattern research | Adopted selective micro-interactions (Stepper, Spotlight, AnimatedTabs); rejected WebGL/3D background bloat and oversized 50px mobile hero headings |
| **Brand Identity / Stageshow / Dimensional Drawing / Oil UI / Awwwards MCP** | Excluded from Stage A | Koupreng already has a locked V8.6 dual brand system (`DESIGN.md`); `awwwards.com` returned HTTP 403 in V8.6 and was not bypassed; Stageshow/Dimensional Drawing are outside product-shell UX specs |

---

## 2. Complete Route-by-Route UX/UI Audit

### 2.1 Frontend User (*Pocket Atelier* — `apps/frontend-user`)

Audited from `src/app/router.jsx`, `routes/hostRoutes.jsx`, `routes/builderRoutes.jsx`, `routes/authRoutes.jsx`, `routes/marketingRoutes.jsx`, `layouts/HostShell.jsx`, `layouts/components/HostNav.jsx`, `HostMobileDock.jsx`, and feature modules.

#### A. Global Shell & Account Routes
| Route | Current Implementation | Observed UX/UI Friction & Defects (Light / Dark / Mobile / A11y) | V9.0 Severity |
|---|---|---|---|
| **Global Header** (`HostNav.jsx`, `HostNav.css`) | Sticky glass header (`backdrop-filter: blur(16px)`), 4 nav links, Notification bell, `DisplayPreferences`, Profile pill, Hamburger (`<=1200px`) | **1. `320px` header collision:** Confirmed in `docs/qa/evidence/v89/after-user-320x700-km-light.jpg` — at `<=359px`, `.host-logo-box` (78–82px) + `DisplayPreferences` (2×44px) + `.host-profile-pill` (44px) + `.host-hamburger-btn` (44px) exceed `296px` inner width, causing the profile avatar circle (`A`) to overlap the hamburger button's left border.<br>**2. No global search / Command Palette (`Cmd+K`):** Unlike SILK OS, *Pocket Atelier* has zero `Cmd+K` or quick-jump search across events, guests, studio, or settings.<br>**3. Duplicated destinations & legacy URL:** Profile dropdown and mobile drawer both link to `/dashboard/reports` (a legacy redirect!) and duplicate `/app/packages` (already in primary nav and mobile dock).<br>**4. Scroll blur cost:** Browser-tab header still applies `backdrop-filter: blur(16px)` over scrolling lists (`standalone` uses solid surface). | **P0** |
| **Global Mobile Dock** (`HostMobileDock.jsx`) | 5 fixed tabs (`Events`, `Create`, `Designs`, `Packages`, `Alerts`) on `/app/*` outside event workspace | **1. Active state gap:** `Events` uses `<NavLink end>`, so `/app/profile`, `/app/payments`, `/app/organizations`, and `/app/templates/paid` highlight *no* dock tab.<br>**2. Virtual keyboard collision risk:** Needs explicit `data-keyboard-open="true"` hiding/clearance parity with `.event-mobile-dock`. | **P1** |
| **Auth Routes** (`/login`, `/register`, `/forgot-password`, `/reset-password`) | `AuthShell` + `AuthEntryLayout` + `LoginFeature` | Clean LCP (**2,728 ms**), good contrast in Light/Dark, `16px` mobile inputs. Needs clearer inline password policy progress on Register/Reset and smoother offline login messaging alignment. | **P2** |
| **Marketing & Discovery** (`/`, `/templates`, `/pricing`, `/contact`, `/venues`, `/templates/:id/checkout`) | `MarketingShell`, `HomeFeature`, `TemplatesPage`, `PricingFeature`, `TemplateCheckoutPage` | Marketing shell uses `vendor/reactbits/*` appropriately. `/templates/browse` (inside `HostShell`) vs `/templates` (public) create slight mental-model split for signed-in hosts switching templates; needs unified "Return to active event" context pill when entered from an event. | **P2** |
| **User Home — Events Collection** (`/app/events` — `EventsFeature.jsx`) | `EventSpotlight` + `EventCollectionInsights` (`<details>`) + Period tabs + Search + Collapsed `<details>` Filters + `EventCard` grid / `EventCalendar` | **1. Not an Adaptive Command Center:** When a user has 1–3 events, `/app/events` still presents as a filterable archive/collection rather than answering *"What should I do next?"*<br>**2. Hidden filters friction:** `Filters & sort` (`Status`, `Event type`, `Sort`) is collapsed inside `<details className="events-filter-disclosure">` (which even broke V8.7's `studio-geometry.spec.js` expectations).<br>**3. Applied filter chips show raw enum codes:** Line 360 renders raw `value` (e.g., `DRAFT`, `WEDDING`, `upcoming`) instead of localized Khmer/English labels!<br>**4. Missing Quick Actions / Cross-Event Readiness:** No direct "Continue editing Studio", "Pending RSVPs across events", or "Add guests" shortcut directly on the spotlight/command hero without entering the event first. | **P0** |
| **Smart Event Creation** (`/app/events/new` — `EventCreatePage.jsx`, `EventFields.jsx`) | 5-step wizard (`Type`, `Details`, `Schedule/Venue`, `Design`, `Review`) + sticky `TemplateFirstPageStage` specimen preview | **1. Raw HTML `<input type="date">` and `<input type="time">`:** `EventFields.jsx` bypasses Koupreng's accessible Khmer `DatePicker` & `TimePicker`, causing inconsistent mobile OS date/time pickers and 24h confusion for Cambodian hosts.<br>**2. Weak required vs. optional cues:** `EventFields.jsx` renders bare `<label><span>...</span><input>` instead of `FormField` (which supports `*` required badges, `helperText`, and `aria-describedby` error linking).<br>**3. Photo re-selection shock on draft restore:** Restoring `sessionStorage` draft drops the cover photo silently behind a text notice; needs an explicit step-2 recovery card with immediate upload CTA.<br>**4. Mobile bottom bar density:** 3-button footer (`Back`, `Save draft`, `Next`) + `Step X of 5` wraps tightly at `320px`. | **P0** |
| **Account Settings** (`/app/profile`, `/app/change-password`, `/app/notifications`, `/app/payments`, `/app/payments/:orderCode`, `/app/organizations`, `/app/organizations/:organizationId`, `/app/templates/paid`, `/app/packages`) | `AccountSettingsLayout.jsx` + `ProfileFeature.jsx` + `NotificationsPage.jsx` + `DisplayPreferences.jsx` | **1. Full-page reload bug in `AccountSettingsLayout.jsx`:** Lines 15–19 use `<a href="/app/events">`, `<a href="/app/profile">`, `<a href="/app/change-password">`, etc., instead of React Router `<Link to>` — every sidebar click wipes SPA memory and restarts Vite chunks!<br>**2. Inline raw `<svg>` in `ProfileFeature.jsx` (L382):** Violates V8.6 Lucide icon registry.<br>**3. Fragmented Personalization:** `DisplayPreferences.jsx` only has Light/Dark (no `System`) and Language (`ខ្មែរ`/`EN`); there are no Reduced Motion override, Density (`Comfortable`/`Compact`), or Text Scale controls, and PWA `DevicePreferencesCard` is buried inside `/app/notifications` instead of also being reachable from Account Settings! | **P0** |
| **Notifications** (`/app/notifications` — `NotificationsPage.jsx`, `NotificationItem.jsx`) | Search + 3 filter tabs (`All`, `Unread`, `Failed`) + flat `NotificationList` + sidebar (`Delivery overview`, `TelegramNotificationSettings`, `DevicePreferencesCard`, `Automated reminder rules`) | **1. Full-page reload bug in `NotificationItem.jsx`:** Line 68 uses `<a className="notif-target-link" href={targetUrl}>` instead of `<Link to={targetUrl}>`!<br>**2. No category/type grouping or timeline grouping:** RSVP updates, delivery failures, payment confirmations, and system alerts appear in one flat chronological list without date buckets (*Today*, *Earlier*) or category pills (*RSVP*, *Delivery*, *Billing*).<br>**3. Sidebar overload on mobile:** Pushing 4 sidebar cards below a paginated list buries `TelegramNotificationSettings` and `DevicePreferencesCard` far down the page on phones. | **P1** |

#### B. Event Workspace Routes (`/app/events/:eventId/*`)
Audited from `EventWorkspace.jsx`, `EventNavigation.jsx`, `eventNavigationModel.js`, `DashboardFeature.jsx`, `InvitationForm.jsx`, and child modules.

| Route | Current Implementation | Observed UX/UI Friction & Defects | V9.0 Severity |
|---|---|---|---|
| **Workspace Shell & Nav** (`EventWorkspace.jsx`, `EventNavigation.jsx`) | Sticky collapsible sidebar (`264px` / `80px` rail) + Breadcrumb bar + Mobile 5-slot dock (`Dashboard`, `Studio`, `Guests`, `RSVP`, `Tools` drawer) | **1. Mixed-language & clipped mobile labels:** Confirmed in `after-user-320x700-km-light.jpg` — `ផ្ទាំងគ្រប់គ្រង` is slightly wider than a 20% dock slot at `320px`, while `RSVP` stays English even in Khmer mode.<br>**2. Breadcrumb takes 72px vertical height on mobile** with only `My Events > Event Title`, duplicating the back/switcher affordance.<br>**3. Locked premium indicators (`LockKeyhole`):** Only visible inside the sidebar list, not explained in context until clicked. | **P1** |
| **Event Command Center** (`/app/events/:eventId` — `DashboardFeature.jsx`) | Hero card (artwork, status/vis pills, countdown, primary CTA, Public/Private toggle) + 4 KPI cards + Finance cards + Action Center + 4 Analytics/Chart cards + 6-step Checklist + 7 Shortcuts + Timeline + Notifications | **1. Excessive vertical scroll & cognitive load:** Stacks 11 distinct vertical sections on mobile! A user opening an active event sees Hero → 4 KPI cards → Finance → Action Center → 4 separate chart cards → Checklist → Shortcuts → Timeline → Notifications.<br>**2. Mixed parenthetical copy in Hero:** `Public (សាធារណៈ)` / `Private (ឯកជន)` wraps onto 2 lines at `320px` (`after-user-320x700-km-light.jpg`), looking unpolished.<br>**3. Redundant sections:** `Action center`, `Next steps` checklist, and `Plan the event day` 7-tile grid overlap in purpose and push `EventTimelineSection` and recent activity far below the fold.<br>**4. Missing "Continue where I left off" inside event:** Doesn't remember which Studio section or workspace module the host last worked in. | **P0** |
| **Invitation Studio** (`/app/events/:eventId/invitation` — `InvitationEditFeature.jsx`, `InvitationForm.jsx`, `StudioToolbar.jsx`, `StudioSections.jsx`, `LivePhoneSimulator.jsx`) | 3-column desktop grid (`208px` 6-tab rail + scrollable flat-group editor + draggable splitter + `LivePhoneSimulator` iframe); mobile uses `<select>` tab switcher + full-screen `StudioMobilePreviewSheet` | **1. No section completion / readiness progress:** Hosts have no visual progress indicator across the 6 Studio tabs (`Event Info`, `Schedule & Venue`, `Media & Opening`, `Design & Cover`, `Guest Experience`, `Tickets & QR`) — errors only appear on Publish.<br>**2. Mobile toolbar & sub-banner crowding:** At `390×844` (`optimized-studio-preview-km.jpg`), the toolbar wraps to 2 rows, and `.pe-lang-sub-banner` (`ខ្មែរ` / `អង់គ្លេស` + collapsed `Language & publishing` `<details>`) adds a 3rd sticky/top bar before the first input field.<br>**3. No visual feedback on Preview-Follow:** When typing in a field, `followStore` scrolls the iframe, but the editor gives zero subtle indicator (e.g., *"Preview synced to: Cover"*) and no instant toggle if the host wants to inspect another section without scrolling back.<br>**4. Heavy Studio cold-start (`6,140 ms` LCP in V8.9):** All 21 sections inside `InvitationForm.jsx` (3,506 lines!) still mount inside one giant tree (only 5 optional tools are `lazy()`), inflating main-thread mount and Event Timing (**320 ms**). | **P0** |
| **Event Preview** (`/app/events/:eventId/preview`, `/preview/:draftId`) | Dedicated preview workspace with device switch | Clean containment; keep `deferIframe` and single-iframe unmount discipline from V8.7/V8.9. | **P2** |
| **Event Settings** (`/app/events/:eventId/settings` — `EventDetails.jsx`) | Houses `EventFields` (grouped), `LocalizedEventEditor`, `WeddingProgramEditor`, `SaveTheDateEditor`, `PreWeddingVideoEditor`, `CreativeAppearance` | **Overloaded dual-purpose route:** For non-wedding events (`BIRTHDAY`, `CORPORATE`, `event-essential`), `EventDetails.jsx` IS the Studio (`EventInvitation.jsx` L7), whereas for `WEDDING` events it's `/settings`. Needs cleaner visual separation between core event metadata vs. invitation presentation, and replacement of raw `<input type="date/time">` with `DatePicker`/`TimePicker`. | **P1** |
| **Guests** (`/app/events/:eventId/guests` — `GuestsPage.jsx`, `GuestFormDialog.jsx`) | Server-paged directory, duplicate detection, bulk export & bulk mark-sent, `CrudDialog` | **Strongest module in V8.x**, but: `GuestFormDialog` lacks visible required `*` markers (`FormField`), mobile filter bar stacks vertically tall, and bulk-action bar needs clearer partial-failure summary. | **P1** |
| **RSVP & Wishes** (`.../rsvp`, `.../wishes`) | `RsvpDashboardPage`, `WishesPage` | Well-localized (`operationsMessages.js`). Needs direct quick-filter jump from Event Command Center pending-RSVP card and cleaner mobile card spacing for wish messages. | **P2** |
| **Delivery** (`.../delivery`) | Step-aware `Prepare → Select → Share → Track` workspace | Clear honest manual-share vs email semantics. Needs sticky mobile bulk-selection bar when selecting multiple recipients. | **P1** |
| **Seating & Check-in** (`.../seating`, `.../check-in`, `.../qr`, `.../tickets/design`, `.../analytics`) | Interactive floor plan, QR scanner (`jsqr`), Ticket Designer, Attendance Analytics (`echarts`) | Floor plan keyboard nav (`1%` / `5%` arrows) is thoughtful; on mobile `<640px`, table-assignment controls and floor-plan canvas compete for viewport height — needs segmented `List` / `Floor Plan` toggle pinned cleanly at top. | **P1** |
| **Media Library** (`.../media`) | Batch upload (max 5), focal point editor, template reference separation | Good honesty around template artwork vs uploaded cover; needs unified `StudioUploadField` dropzone visual polish and clearer batch progress per file. | **P1** |
| **Gifts, Budget & Reports** (`.../gifts`, `.../budget`, `.../reports`) | Dual-currency (`USD`/`KHR` strictly separated), A4 print preview, CSV exports | Preserves strict USD/KHR separation and banned-copy compliance. Needs compact mobile summary strip at top of Budget & Gifts and clearer required indicators in `GiftRecordForm` / Expense dialog. | **P1** |
| **Team & AI Assistant** (`.../team`, `.../assistant`) | Role-based invitations (`EventTeamPanel`), AI copy assistant (`AiAssistantPage`) | Keep permission checks intact; surface AI copy suggestions smoothly into Studio wording presets where authorized. | **P2** |
| **Public Guest & Portal Routes** (`/w/:slug`, `/i/:slug`, `/welcome/:slug`, `/photographer/:slug`, `/telegram`) | Independent template renderers (`WeddingSite`, `PublicInvitationPage`), Welcome Hub, Photographer Portal, Telegram Mini App | **Protected Invariant:** Do NOT alter template palettes, opening animations, or public guest URLs. Only ensure shared `TimePicker` / RSVP forms inside public flows inherit accessible focus & contrast. | **Protected** |

---

### 2.2 Frontend Admin (*SILK OS* — `apps/frontend-admin`)

Audited from `src/app/App.jsx`, `routes.js`, `layouts/AdminLayout.jsx`, `AdminSidebar.jsx`, `adminNavigation.js`, `shared/ui/CommandPalette.jsx`, `DetailDrawer.jsx`, `AdminUI.jsx`, and all feature pages.

| Route | Current Implementation | Observed UX/UI Friction & Defects (Light / Dark / Mobile / A11y) | V9.0 Severity |
|---|---|---|---|
| **Admin Shell & Navigation** (`AdminLayout.jsx`, `AdminSidebar.jsx`, `CommandPalette.jsx`) | Collapsible sidebar (`Overview`, `Business`, `Creative`, `Platform`), mobile 5-slot bottom dock (`Overview`, `Users`, `Payments`, `Events`, `More`), `Cmd+K` Command Palette | **1. Duplicate page title on mobile:** Confirmed in `after-silk-os-320x700-en-dark.jpg` — top context bar says `Dashboard`, and 16px below it `<h1>Dashboard</h1>` repeats the exact same word.<br>**2. No `Preferences` / `Personalization` drawer or System theme:** Theme (`Light`/`Dark`) and Density (`Comfortable`/`Compact`) are buried in the sidebar footer / `Cmd+K`, with no `System` theme option and no `Reduced motion` toggle.<br>**3. Mobile Command Palette discovery:** Mobile top bar shows only a tiny magnifying glass; users don't know it searches routes, templates, and report presets. | **P1** |
| **Admin Login** (`/login` — `LoginPage.jsx`) | Split Atelier scene + auth card, LCP **2,496 ms** | Solid startup and offline shell (`AdminPwaStatusHost login`). Keep fast critical path. | **P2** |
| **Admin Dashboard** (`/dashboard` — `AdminDashboardPage.jsx`, `ActionCenterPanel.jsx`, `CoreMetricsBox.jsx`) | Header + `7d/30d/90d` links + 3 action buttons → `CoreMetricsBox` → `AnimatedTrendChart` + `EventBreakdownPanel` + `ActionCenterPanel` + `ConversionHealthBox` → `RecentInvitationsCard` + `RecentUsers` → `RecentPayments` | **1. Operational priority inverted on mobile & desktop:** Confirmed in `after-silk-os-320x700-en-dark.jpg` — `ActionCenterPanel` (pending payment reviews, failed deliveries, system alerts) sits *below* 3 stacked header buttons, 4 KPI boxes, and 2 chart panels! On `320×700`, an admin sees zero operational queues above the fold.<br>**2. Redundant primary CTA:** Header primary button goes to `Customers` (`/users`), while `ActionCenterPanel` items are the actual daily triage work.<br>**3. Missing live System Health strip at top:** `analytics.health` is fetched (`dashboardService.systemHealth`) and tucked inside `ConversionHealthBox` instead of surfacing a compact top status pill (`Healthy` / `Degraded` / `Last synced`). | **P0** |
| **Users Directory** (`/users` — `AdminUsersFeature.jsx`) | Segment sidebar (`All`, `Admins`, `Staff`, `Users`) + summary counts + search + status pills + 6-col table + PII mask toggle + CSV export + `DetailDrawer` inspect | **1. Missing Saved Views & Multi-Column Sorting:** Admins cannot save frequent filter combinations (e.g., *"Active Customers with Pending Activation"*) or sort by Joined Date / Plan.<br>**2. Missing bulk operations** where safe (e.g., CSV export of *selected* rows vs current page).<br>**3. Mobile action crowding:** `Plan`, `Inspect`, `Activate/Deactivate` inside `.row-actions` wrap into tall card footers on `320px`. | **P1** |
| **Customer 360 Detail** (`/users/:userId` — `AdminUserDetailFeature.jsx`) | Two-column layout: left sticky profile card (`Email`, `Phone`, `Sign-in`, `Created`, `Updated`) + right 4-tab history (`Invitations`, `Payments`, `Plan history`, `Audit Activity`) | **1. Slow client-side fan-out:** Fetches *all* `payments()` and *all* `systemLogs()` then filters in JS (`L60-82`) — slow as data grows (document backend pagination/filter opportunity without breaking current contract).<br>**2. Support context hidden:** Support tickets/notes aren't cross-linked on Customer 360 even though `/support` exists.<br>**3. No quick-copy ID/Email button** with PII mask awareness. | **P1** |
| **Payments & KHQR Reconciliation** (`/payments` — `AdminPaymentsFeature.jsx`, `AdminPaymentOperations.jsx`) | Settled USD/KHR totals + Order Queue (`All`, `Review`, `Pending`, `Paid`, `Failed`) + Provider Health + Reconciliation Queue + Filters + 10-col table + `DetailDrawer` evidence + Manual Verify Modal | **1. Raw `<input type="date">` for UTC filters:** Confuses ICT (`Asia/Phnom_Penh`) operators because labels say `(UTC)` while Cambodian bank slips use ICT.<br>**2. Table density on `1024–1280px`:** 10 columns cause horizontal scroll or tight truncation; needs column priority tiers and sticky Order Code + Action columns.<br>**3. No saved queue presets** (e.g., *"Today's Review Required"*). | **P0** |
| **Events & Invitations Moderation** (`/invitations` — `AdminInvitationsFeature.jsx`) | Moderation queue bar + FilterTabs + Search + Moderation select + `DataTable` + `DetailDrawer` | Good structure (`data-card-primary`, `DetailDrawer`). Needs bulk moderation / status export where supported, and direct link to public preview (respecting visibility rules). | **P1** |
| **Templates Catalog & Studio** (`/templates`, `/templates/new`, `/templates/:templateId`) | Catalog grid/table + Fullscreen Creative Studio | Keep fullscreen Studio isolated (`AdminApp` outside `AdminLayout`). Catalog needs clearer Active/Premium/Featured quick-toggles with confirmation. | **P2** |
| **Packages & Subscriptions** (`/packages`) | Package CRUD + visibility/active toggles | Needs clearer USD/KHR price separation preview matching User `/pricing` cards. | **P2** |
| **Reports & Analytics** (`/reports`) | 6 report families (`Executive`, `Finance Ledger`, `Reconciliation`, `Subscriptions`, `Engagement`, `Templates`) + date presets + A4 Print/CSV | Excellent sub-navigation in sidebar; on mobile `<1024px`, switching between the 6 report families requires opening the full mobile drawer! Needs a compact horizontal sticky sub-pill bar inside `/reports` on `<1024px`. | **P1** |
| **Notifications Dispatch** (`/notifications` — `AdminNotificationsFeature.jsx`) | Channel sidebar (`All`, `Telegram`, `Email`, `System`) + Dispatch History + Compose Modal + `AdminDeviceReadinessCard` | **1. Confusing dual identity:** Mixes *outgoing dispatch log* (to users) with *admin's own device push readiness* (`AdminDeviceReadinessCard`), and lacks a clear separation from security audit logs.<br>**2. Mobile card layout:** Dispatch rows need `data-label` mobile card parity and clearer `FAILED` error-reason inspection drawer. | **P1** |
| **System Operations, Support, Audit Logs, Dev API Monitor** (`/operations`, `/support`, `/system-logs`, `/dev/api-monitor`) | Operational health, support queue, immutable audit logs, dev-only API waterfall monitor | **1. `/system-logs`:** Needs severity/actor/resource-type quick chips and saved filter presets, keeping security logs strictly separated from casual notifications.<br>**2. `/support`:** Needs direct link to `/users/:userId` Customer 360. | **P1** |

---

## 3. V9.0 Design Direction & Visual Identity System

### 3.1 Preserving Dual Identities (Zero Generic SaaS Convergence)
1. **Frontend User — *Pocket Atelier* ("Ivory Editorial Silk")**
   - **Personality:** Warm, ceremonial, welcoming, calm under event-day pressure.
   - **Surface Grammar:** Warm ivory silk ground (`--ui-theme-canvas: #f7f5f0`), paper linen cards (`--ui-theme-surface: #fffefb`), forest jade primary actions (`--ui-theme-action: #1c3a32`), burnished Khmer gold secondary accents & ceremonial badges (`--ui-theme-gold: #8c6628`, `#d8b875`), 1px structural hairlines (`--ui-theme-hairline`), and delicate `KbachCornerOrnament` reserved strictly for focal hero/ceremonial cards—never on dense tables or form inputs.
   - **Dark Mode ("Obsidian Silk"):** Neutral `#090909` canvas, `#141414` surface, `#1c1c1c` subtle, `#d8b875` warm gold action, `#fafafa` ink. **Invariant:** Invitation preview iframes, saved public invitations (`/w/:slug`, `/i/:slug`), and A4 print sheets remain 100% immune to workspace dark mode.
2. **Frontend Admin — *SILK OS* ("Swiss Jade & Obsidian Precision")**
   - **Personality:** Crisp, high-signal, audit-grade, zero ornament clutter.
   - **Surface Grammar:** Shared semantic tokens synced from `semantic-tokens.css` + `atelier-tokens.css`, tabular numerals (`font-variant-numeric: tabular-nums`) on every KPI, order code, timestamp, and USD/KHR ledger cell; `Geist` + `Kantumruy Pro` + `Geist Mono` (`--font-mono`) for IDs, slugs, and KHQR references.
   - **Status Discipline (Color + Icon + Text):** Every status badge uses `StatusBadge` with a shape/dot/icon + localized label so color alone never carries operational meaning (WCAG 1.4.1).

### 3.2 Light & Dark Mode Contrast Audit Findings & Fixes
| Token / Surface Pair | Current State | V9.0 Action |
|---|---|---|
| Light Mode Gold Badges (`.studio-pill-badge--gold`) | Fixed in V8.7 to `var(--ui-theme-link, #78551f)` (`>=5.7:1`) | Enforce `var(--ui-theme-link)` for all small gold text on `#f6efe0` / `#efebe2` in both User and Admin |
| Light Mode `--ui-theme-muted` (`#525f58` on `#efebe2`) | ~5.4:1 on `#fffefb`, ~4.6:1 on `#efebe2` | Keep `#525f58` minimum; never allow `opacity: 0.6` on muted text (drops below 4.5:1) |
| Dark Mode `--ui-theme-danger` (`#ffb4ab` on `#3e1d1b`) | High contrast (>8:1) | Ensure border contrast on Dark inputs (`--ui-theme-control-border: #777777` on `#141414` = 4.2:1) is boosted to `#8a8a8a` (`>= 5.1:1` non-text UI contrast, WCAG 1.4.11) |
| Dark Mode `Admin` Primary Button (`#d8b875` gold vs `#166553` jade) | In `after-silk-os-320x700-en-dark.jpg`, `Customers` primary button uses mint-emerald `#6ee7b7` / jade variant while `semantic-tokens.css` defines `--ui-theme-action: #d8b875` | Reconcile SILK OS dark primary button contrast (`#141414` ink on emerald/gold >= 7:1) and ensure `Customers` vs `Action Center` visual weight aligns with operational priority |
| System Theme Sync (`prefers-color-scheme`) | Missing (`light` or `dark` only) | Add `system` mode to `useAppearanceStore` and `AdminLayout` theme state with `matchMedia('(prefers-color-scheme: dark)')` live listener |

### 3.3 React Bits & Visual Reference Synthesis
- **Allowed & Useful from `src/shared/ui/vendor/reactbits/` (Zero-Dependency Local Adaptations):**
  - `SpotlightCard`: Retain on User Home hero spotlight (`EventSpotlight`) with pointer-fine check only (`@media (hover: hover)`) so mobile touch never triggers spotlight repaints.
  - `AnimatedTabs`: Use for Studio mobile section/mode switches and Admin/User segmented filters (compositor-only `transform` pill indicator).
  - `NumberTicker` / `AnimatedKpiValue`: Keep subtle count-up **only** on initial dashboard load when `reducedMotion === false`; disable on filter switches so filtering feels instantaneous.
  - **Stepper pattern (inspired by React Bits Stepper):** Adapt into a clean CSS/compositor-only **Smart Wizard Stepper** for `/app/events/new` and **6-Tab Studio Progress Ring/Bar** for Invitation Studio (no heavy Framer Motion spring layout thrash).
- **Explicitly Rejected:**
  - `Aurora`, `StarBorder`, `BlurText` continuous blurs, and Three.js/WebGL backdrops inside authenticated management or Studio shells (violates V8.7/V8.9 frame budget).
  - `TiltedCard` on dense lists or mobile viewports.

---

## 4. New Information Architecture (IA)

### 4.1 Pocket Atelier (Frontend User) IA
```mermaid
flowchart TD
    Root["Pocket Atelier Shell (HostShell)"] --> Home["/app/events (Adaptive Command Center)"]
    Root --> Create["/app/events/new (5-Step Smart Wizard)"]
    Root --> Designs["/templates/browse (Template Catalog + Active Event Context)"]
    Root --> Activity["/app/notifications (Unified Activity & Alerts Center)"]
    Root --> Account["Account & Preferences Hub"]

    Account --> Profile["/app/profile (Profile + Personalization 2.0)"]
    Account --> Security["/app/change-password"]
    Account --> Packages["/app/packages & /app/templates/paid"]
    Account --> Payments["/app/payments & /:orderCode"]
    Account --> Orgs["/app/organizations"]

    Home -->|"Open Active Event"| EventShell["/app/events/:eventId (Event Workspace)"]
    EventShell --> EvHome["Index: Event Command Center"]
    EventShell --> Studio["/invitation (Invitation Studio 2.0)"]
    EventShell --> GuestsFlow["Guests · RSVP · Wishes · Seating · Check-in · QR"]
    EventShell --> ShareFlow["Delivery · Media · Tickets Designer · Preview"]
    EventShell --> FinanceFlow["Budget · Gifts · Reports"]
    EventShell --> AdminFlow["Settings · Team · AI Assistant · Attendance Analytics"]

    Root -.->|"Cmd+K / Header Search"| CmdK["User Command Palette (Events, Modules, Actions)"]
```

### 4.2 SILK OS (Frontend Admin) IA
```mermaid
flowchart TD
    AdminRoot["SILK OS Shell (AdminLayout)"] --> Triage["/dashboard (Operational Command Center)"]
    AdminRoot --> Customers["/users & /users/:userId (Customer 360)"]
    AdminRoot --> Events["/invitations (Moderation & Event Ops)"]
    AdminRoot --> Finance["/payments (KHQR Verification & Webhooks)"]
    AdminRoot --> Catalog["/packages & /templates & /templates/:id (Creative Studio)"]
    AdminRoot --> Insights["/reports (6 Sub-Reports + Mobile Sub-Pill Bar)"]
    AdminRoot --> Platform["Platform Ops: /notifications · /operations · /support · /system-logs"]
    AdminRoot -.->|"Cmd+K + Mobile Header Search"| AdminCmdK["SILK OS Command Palette (Routes, Presets, Quick Triage)"]
```

---

## 5. Desktop, Tablet & Mobile Visual Concepts (Illustrative)

> *Note: All concepts below are illustrative UX specifications for Stage B Codex implementation. Numeric values (e.g., `142`, `18`, `$1,240`) are illustrative placeholders; real UI must bind exclusively to authorized API data.*

### Concept 1 & 2: User Adaptive Home — Desktop (`1440×900`) & Mobile (`390×844`)
```text
DESKTOP (1440x900) — /app/events (Adaptive Command Center)
+----------------------------------------------------------------------------------+
| [Logo]  My Events*   Create   Designs   Packages   | [Search Cmd+K] [Bell] [ខ្មែរ/EN] [Theme] [Avatar v] |
+----------------------------------------------------------------------------------+
| Good evening, Sokha · Ready for your next celebration         [+ Create Event]   |
|----------------------------------------------------------------------------------|
| +-- HERO: NEXT ACTION COMMAND CARD (Adaptive to State) ----+ +-- RESUME/COUNT --+|
| | [Draft]  សិរីមង្គលអាពាហ៍ពិពាហ៍ — សុខ & ស្រីពេជ្រ          | | 6 days to go     ||
| | Dec 20, 2026 · 17:30 · Phnom Penh                        | | Readiness: 4/6   ||
| | Next step: Complete venue map & publish invitation       | | [Continue Studio]||
| | [Complete & Publish ->]  [Guests (42)]  [Preview]        | | Last: Media tab  ||
| +----------------------------------------------------------+ +------------------+|
|----------------------------------------------------------------------------------|
| Quick Jump: [Add Guests] [Track RSVP (12 pending)] [Send Invites] [Budget/Gifts] |
|----------------------------------------------------------------------------------|
| Your Events (3)        [All | Upcoming | Past]   [Search...] [Status v] [List|Cal]|
| +--------------------+ +--------------------+ +--------------------+             |
| | Event Card 1       | | Event Card 2       | | Event Card 3       |             |
| +--------------------+ +--------------------+ +--------------------+             |
+----------------------------------------------------------------------------------+

MOBILE (390x844 & 320x700) — /app/events
+------------------------------------+
| [Logo]         [Cmd+K] [ខ្មែរ] [Menu] |  <-- Compact header: Theme + Profile move inside Menu on <=359px!
+------------------------------------+
| សួស្ដី សុខា · ការងារបន្ទាប់របស់អ្នក      |
| +--------------------------------+ |
| | [ព្រាង] សិរីមង្គលអាពាហ៍ពិពាហ៍     | |
| | 20 ធ្នូ · 6 ថ្ងៃទៀត · រួចរាល់ 4/6  | |
| | ជំហានបន្ទាប់៖ បំពេញទីតាំង និងផ្សាយ   | |
| | [បន្តកែក្នុងស្ទូឌីយោ ->]  [មើលជាមុន] | |
| +--------------------------------+ |
| [រំលឹក RSVP (12)] [បន្ថែមភ្ញៀវ]     |  <-- Horizontal snap chips (44px min height)
|------------------------------------|
| កម្មវិធីទាំងអស់ (3)     [បញ្ជី|ប្រតិទិន] |
| [All] [Upcoming] [Past] [Filter]   |
| +--------------------------------+ |
| | Compact Event Card             | |
| +--------------------------------+ |
+------------------------------------+
| [Events] [Create] [Designs] [Alerts] |  <-- 4-5 slot dock, <=56px + safe-area
+------------------------------------+
```

### Concept 3 & 4: Event Command Center & Mobile Navigation (`390×844` / `768×1024`)
- **Problem Solved:** Replaces 11 stacked vertical sections on `/app/events/:eventId` with a 3-tier progressive hierarchy:
  1. **Tier 1 (Above the Fold):** Event Identity + Countdown + Single Primary CTA (`primaryAction`) + Compact Readiness Ring (`4/6`) + Clean 1-line Segmented Visibility (`សាធារណៈ` / `ឯកជន` — no mixed English/Khmer wrapping).
  2. **Tier 2 (Operational Focus):** 2×2 KPI Grid (`Guests`, `Attending`, `Pending`, `Checked-in`) + Priority Action Banner (only when `pending > 0`, `deliveryFailed > 0`, or `status === 'DRAFT'`).
  3. **Tier 3 (Expandable Insights & Tools):** Tabbed/Collapsible Analytics (`RSVP & Attendance` | `Finances` | `Ceremony Timeline` | `Recent Activity`) so mobile users don't scroll 6 screens to reach Timeline or Reports.
- **Mobile Navigation 2.0:**
  - Inside `/app/events/:eventId/*`: Top breadcrumb collapses to `[< My Events] [Event Switcher v]` (`48px` height instead of `72px`), bottom dock displays `[Overview] [Studio] [Guests] [RSVP] [Tools]` (strictly localized: `ទិដ្ឋភាព`, `ស្ទូឌីយោ`, `ភ្ញៀវ`, `RSVP/ឆ្លើយតប`, `ឧបករណ៍`), and `Tools` opens a searchable bottom sheet grouped into *Design*, *Guest Day-Of*, *Money*, and *Settings*.

### Concept 5: Smart Event Creation Form (`/app/events/new`)
```text
+------------------------------------------------------------------+
| Stepper: (1) Type  ── (2) Details* ── (3) Venue ── (4) Design ── (5) Review |
+------------------------------------------------------------------+
| Left: Focused Step Card                | Right (Desktop >=1024px): |
| * Required fields marked explicitly    | Live Specimen Card        |
| [Event Title *] (helper: shown on card)| [Cover or Selected Art]   |
| [Groom Name *]  [Bride Name *]         | សិរីមង្គលអាពាហ៍ពិពាហ៍     |
| [DatePicker *]  [TimePicker *]         | 20 Dec 2026 · 17:30       |
|   ^ Khmer calendar & 12h AM/PM picker  |                           |
| [Photo Dropzone] (Restore alert if     |                           |
|  draft restored without file)          |                           |
+------------------------------------------------------------------+
| Sticky Footer: Step 2 of 5  | [Back] [Save Draft] [Continue ->]  |
+------------------------------------------------------------------+
```

### Concept 6: Invitation Studio UX 2.0 (`/app/events/:eventId/invitation`)
```text
DESKTOP (>=1024px):
+----------------------------------------------------------------------------------+
| [<-] [Menu] [Brand] Event Title · Khmer Celestial (Simple v) | [● Saved] [Preview] [Save] [Publish] [...] |
+----------------------------------------------------------------------------------+
| 6 STUDIO TABS (216px) | EDITOR COLUMN (58% default)         | SPLITTER | LIVE PREVIEW (42%)    |
| 1. Event Info   [3/3] | [ខ្មែរ] [EN]  [Lang & Publish v]    |   ||     | [Phone|Web] [Fit v] [Follow: ON] |
| 2. Schedule     [2/3] |-------------------------------------|   ||     | +---------------------+ |
| 3. Media        [1/3] | [!] 1 required field missing -> Jump|   ||     | |  Syncing: Cover     | |
| 4. Design/Cover [OK ] | +---------------------------------+ |   ||     | |  +---------------+  | |
| 5. Guest Exp    [Opt] | | Section Card (Active Accent)    | |   ||     | |  |  Khmer        |  | |
| 6. Tickets & QR [->]  | | Real required * + inline error  | |   ||     | |  |  Celestial    |  | |
|                       | +---------------------------------+ |   ||     | |  +---------------+  | |
| Overall: 6/9 required | (Lazy-mount inactive heavy groups)  |   ||     | +---------------------+ |
+----------------------------------------------------------------------------------+

MOBILE (<1024px):
+------------------------------------+
| [<-] [Menu] Event Title  [● Saved] |  <-- Single compact row (48px)
| [1. Event Info (3/3) v]  [ខ្មែរ|EN] |  <-- Sticky section + lang switcher (44px)
+------------------------------------+
| Active Section Fields (16px inputs)|
| ...                                |
+------------------------------------+
| [👁 Preview]   [Save]   [Publish]  |  <-- Sticky Bottom Action Bar (above keyboard)
+------------------------------------+
```

### Concept 7: Unified Notification & Activity Center (`/app/notifications`)
- **Top Strip:** Unread counter pill + Search + Segmented Category Tabs (`All`, `Unread`, `RSVP & Guests`, `Delivery`, `Payments & System`) + `Mark all read`.
- **Main Feed (Date-Grouped Timeline):** Grouped under `Today / ថ្ងៃនេះ`, `Yesterday / ម្សិលមិញ`, `Earlier / មុននេះ` (computed strictly from real `createdAt` timestamps in `Asia/Phnom_Penh`). Each item uses `<Link to={...}>` (zero full-page reloads) and distinct icon + status pill.
- **Desktop Sidebar / Mobile Drawer Tab:** `Delivery Overview` + `Telegram Alerts` + `Device & Push Readiness` accessible via a compact top toggle/tab (`Feed | Channels & Device`) on mobile instead of buried 1,500px below the feed.

### Concept 8 & 9: SILK OS Admin Dashboard & Mobile Operations (`1440×900` & `390×844`)
```text
SILK OS DESKTOP (1440x900) — /dashboard
+----------------------------------------------------------------------------------+
| SIDEBAR | Top Bar: [Platform Health: Healthy · Synced 22:33 ICT] [Cmd+K] [Refresh]|
| Overview|------------------------------------------------------------------------|
| Business| PRIORITY QUEUE (Action Center First — High Signal)                     |
|  Cust.  | [!] 3 Orders awaiting KHQR verification   [Review Queue ->]            |
|  Events | [!] 2 Failed notification deliveries      [Inspect ->]                 |
|  Pay    |------------------------------------------------------------------------|
|  Plans  | CORE METRICS (4-up Tabular KPIs: Users | Invitations | Guests | Tpls)  |
|  Reports|------------------------------------------------------------------------|
| Creative| Trend Chart (Revenue/Activity)       | Conversion Health & Breakdown   |
| Platform|------------------------------------------------------------------------|
|         | Recent Invitations                   | Recent Payments (USD/KHR split) |
+----------------------------------------------------------------------------------+

SILK OS MOBILE (390x844) — /dashboard & /payments
- Context Bar omits duplicate H1 text (shows "Overview" in header, subtitle + timestamp directly below).
- Action Center renders FIRST above KPI grid so urgent KHQR reviews are immediate on open.
- Tables (/users, /payments, /invitations): Mobile cards (<900px) pin Order/Name at top (`data-card-primary`), highlight Amount/Status in a 2-col metadata row, and keep `Inspect` / `Verify` in a clean 44px touch bar.
```

### Concept 10: Personalization & Accessibility 2.0
- Accessible from **both** User (`/app/profile#preferences` + `DisplayPreferences` popover) and Admin (Sidebar Preferences Drawer + `Cmd+K`):
  - **Theme:** `Light` / `Dark` / `System` (respecting `prefers-color-scheme`, never altering invitation templates).
  - **Language:** `ភាសាខ្មែរ (km)` / `English (en)`.
  - **Motion:** `System default` / `Reduced motion` (forces `data-reduced-motion="true"` + `<MotionConfig reducedMotion="always">`).
  - **Density (Admin + User Workspace tables/lists):** `Comfortable` (default, 44px+ targets) / `Compact` (tighter padding on desktop tables while preserving >=44px coarse pointer targets on mobile).
  - **Text Scale (Safe Workspace Scaling):** `Default (100%)` / `Large (112.5%)` applied via `--ui-font-scale` on `.dash-wrapper` and `.admin-shell` **only** (never on `.wedding-site` or preview iframes), keeping Khmer line-height `>= 1.8`.

---

## 6. Component-Level Implementation Specifications (The 7 V9.0 Upgrades)

### Upgrade 1: Adaptive Home & Command Center
- **User Home (`/app/events` — `apps/frontend-user/src/features/events/EventsFeature.jsx`, `EventSpotlight.jsx`):**
  - **State Machine (Derived Strictly from Real Authorized Data):**
    1. `drafts.length === 0`: Render welcoming single-card onboarding hero (*"Create your first celebration"* + 3-step preview + primary CTA to `/app/events/new`). Hide search, period tabs, and `EventCollectionInsights` so zero empty noise appears.
    2. `resumeDraft` present: Pin compact `Continue where you left off` strip above spotlight with sync badge (`Local only` vs `Sync failed`) and direct `Resume in Studio` CTA.
    3. `upcoming[0]` exists: Upgrade `EventSpotlight` into an **Adaptive Command Card** computing `nextStep` using the exact same readiness rules as `DashboardFeature.jsx` (`details complete → template → publish → guests → delivery → budget`), plus quick-jump pills (`Guests`, `RSVP`, `Studio`).
    4. All events past (`upcoming.length === 0 && drafts.length > 0`): Surface most recent completed event with `View Memories / Wishes` and `Export Financial Report` quick links.
  - **Filter UX:** Replace collapsed `<details className="events-filter-disclosure">` on desktop (`>=768px`) with an inline horizontal filter bar (`Status`, `Event Type`, `Sort`), keeping a clean toggle pill on mobile `<768px`. Map applied filter chips in `EventsFeature.jsx:359` through localized label dictionaries (never raw `DRAFT`/`WEDDING`).
- **Event Command Center (`/app/events/:eventId` — `apps/frontend-user/src/features/dashboard/DashboardFeature.jsx`):**
  - **Last-Visited Memory:** Persist `koupreng.event.lastModule.<userId>.<eventId>` in `sessionStorage` when navigating inside `EventWorkspace`, surfacing a subtle *"Resume: [Module]"* chip when returning to `/app/events/:eventId`.
  - **Progressive Hierarchy:** Group the 4 analytics cards (`AttendanceTrendCard`, `RsvpComposition`, `CheckInProgress`, `DashboardAnalytics`) and `EventTimelineSection` behind clean segmented tabs (`Action & Readiness` | `Analytics` | `Timeline & Activity`) on `<1024px`, while retaining 2-column scannability on desktop.
  - **Visibility Toggle Fix:** Replace `Public (សាធារណៈ)` / `Private (ឯកជន)` in `DashboardFeature.jsx:454-464` with pure localized labels (`សាធារណៈ` / `ឯកជន` in Khmer; `Public` / `Private` in English) plus an info tooltip/caption for draft-blocked public links.
- **Admin Operational Command Center (`/dashboard` — `apps/frontend-admin/src/features/dashboard/AdminDashboardPage.jsx`):**
  - Move `ActionCenterPanel` **above** the chart grid (and directly below the compact header on `<900px`) so pending KHQR reviews (`REVIEW_REQUIRED` / `PAID_PENDING_REVIEW`) and failed deliveries are immediately actionable.
  - Promote `analytics.health` into a compact header status chip (`System: Operational` / `Attention needed` + ICT timestamp) and collapse the 3 header buttons on mobile into a crisp 1-row toolbar (`Refresh` icon-button + primary `Review Queue` / `Customers`).

### Upgrade 2: Intelligent Navigation 2.0
- **User `HostNav.jsx` & `HostNav.css`:**
  - Fix the `320px` header overlap: At `<=479px`, render **only** `[BrandLogo (76px)]` on the left and `[Search (44px)] [Language Pill (44px)] [Hamburger (44px)]` on the right; move Theme toggle and Account Profile header cleanly inside the Mobile Drawer (`host-mobile-header`) and `HostMobileDock` / Profile. This frees `>80px` of breathing room at `320px`.
  - Remove `backdrop-filter: blur(16px)` on mobile `<1024px` `.host-header-wrapper` (use `var(--ui-theme-surface)` solid theme surface, eliminating scroll compositor lag).
  - Replace legacy `/dashboard/reports` links in `HostNav.jsx:388,538` with smart active-event resolution (or `/app/events?module=reports` if no active event). Remove duplicate `Packages` entry from profile menu (already in primary nav).
- **User Command Palette (NEW shared component: `apps/frontend-user/src/shared/ui/HostCommandPalette.jsx`):**
  - Mirror SILK OS's `CommandPalette.jsx` architecture (using `Modal.jsx`, instant zero-animation open on `Ctrl/Cmd+K`, arrow-key navigation, `Escape` focus restore).
  - Categories: *Recent Pages* (`sessionStorage` scoped by `userId`), *Your Events* (loaded from existing `invitationService.listMine()` cache — open overview, Studio, Guests, RSVP, Seating, Budget, Delivery), *Global Pages* (`Browse Templates`, `Packages`, `Notifications`, `Profile`), *Safe Quick Actions* (`Create Event`, `Switch Language`, `Toggle Theme` — **never** execute destructive deletes/unpublishes from search without confirmation!).
- **User `HostMobileDock.jsx` & `EventWorkspace.jsx`:**
  - Add `[data-keyboard-open="true"] .host-mobile-dock { display: none; }` (matching `.event-mobile-dock`) so virtual keyboards never get obstructed.
  - In `EventWorkspace.jsx:171`, localize the `RSVP` dock label in Khmer (`ឆ្លើយតប`) and shorten `ផ្ទាំងគ្រប់គ្រង` to `ទិដ្ឋភាព` so all 5 dock tabs fit cleanly at `320px`.
  - Fix `AccountSettingsLayout.jsx` (`<a href>` → `<Link to>`).
- **Admin Navigation (`AdminLayout.jsx`, `AdminSidebar.jsx`, `AdminReportsPage`):**
  - On `<1024px`, avoid duplicating the `AdminLayout` context bar title and page `<h1>` (`AdminDashboardPage`, etc.) by keeping the context bar as a breadcrumb/section indicator (`SILK OS · Overview`) while the page `<h1>` carries the primary title.
  - Add a horizontal scrollable report-family pill strip inside `AdminReportOverview` for `<1024px` viewports so mobile/tablet admins can switch between `Executive`, `Finance`, `Reconciliation`, `Subscriptions`, `Engagement`, and `Templates` in 1 tap.

### Upgrade 3: Smart Forms & Interaction System
- **Standardize on `FormField.jsx` (`apps/frontend-user/src/shared/ui/FormField.jsx`) + Admin equivalent:**
  - Add explicit `*` required indicator + optional `(Optional / ជាជម្រើស)` muted tag, consistent `error` (`aria-describedby` + `role="alert"`), and concise `helperText` explaining *why* a field matters or what happens on save.
- **Replace Raw Date/Time Inputs:**
  - Wire `DatePicker.jsx` and `TimePicker.jsx` into `EventFields.jsx` (used by `EventCreatePage.jsx` and `EventDetails.jsx`), replacing the inline `<svg>` in `TimePicker.jsx:118` with Lucide `<Clock size={16} />`.
  - Ensure `DatePicker` and `TimePicker` accept `inputMode` / mobile-friendly bottom-sheet presentation under `<600px` (`Modal` or `top/bottom` clamped popover) and respect `Asia/Phnom_Penh` conventions.
  - In `AdminPaymentsFeature.jsx:438-439`, add an explicit ICT ↔ UTC helper caption or convert date filter boundaries cleanly in `Asia/Phnom_Penh` if backend query expects date strings (note: client-side filter currently slices `payment.createdAt?.slice(0, 10)` — clarify exact timezone label in UI so operators are never misled).
- **Error Summary & Focus Management:**
  - Reuse `StudioValidationSummary` pattern across `EventCreatePage.jsx` and `ProfileFeature.jsx`: on failed submit, render a focusable summary banner linking directly to the first invalid field and moving focus there cleanly.
- **Upload Experience Polish (`StudioUploadField.jsx`, `EventPhotoUpload.jsx`):**
  - Add explicit file-size/type preflight feedback (`JPEG/PNG/WebP · <= 5MB`), visible deterministic progress bar (`0–100%`) during upload, explicit retry button on network failure, and confirmation modal before removing an image currently referenced in the invitation design. **Never** mark an upload as saved until the server returns a persisted URL.
- **Autosave Honesty:**
  - Preserve `useStudioPersistence.js` strict acknowledgment gate (`acknowledged.current`): never show `"Saved"` until `persist()` resolves `{ synced: true }`. Surface clear `"Saving…"`, `"Saved"`, `"Unsaved changes"`, `"Offline — kept locally"`, and `"Conflict"` pills.

### Upgrade 4: Invitation Studio UX 2.0
- **Preserve Core Engine & Invariants:** Keep `resolveTemplateRenderer`, `WeddingSite`, `templateId`/`templateCode`, `previewMessaging.js` origin/session checks, `useSyncExternalStore` section/follow stores, and all 25+ templates intact.
- **A. Studio Section Readiness Progress (`StudioSections.jsx`, `studioNavigation.js`):**
  - Compute real per-tab readiness from existing `publishReadiness` + `validationIssues` (using **required fields only**—never inflating percentages with optional fields like Story or Dress Code). Show subtle dot/check indicators (`● 2/3` or `✓`) beside each of the 6 tabs on desktop and inside the mobile `<select>` / tab-pill drawer.
- **B. Mobile Studio Chrome Declutter (`InvitationStudio.css`, `StudioToolbar.jsx`):**
  - Collapse `.studio-toolbar` on `<768px` to a single `48px` top bar (`[Back] [Tools Menu] [Title + Template Chip] [Save Status Dot] [More ...]`) and move `Preview`, `Save`, `Publish/Share` to a crisp `56px` sticky bottom `.studio-action-bar` (`var(--ui-theme-surface)`, solid background, `--ui-keyboard-offset` aware).
  - Merge `.pe-lang-sub-banner` (`ខ្មែរ` / `EN` switcher + `Language & publishing` disclosure) into a compact 1-row pill bar so the first editable field starts `~40px` higher on mobile.
- **C. Preview-Follow Micro-Feedback (`LivePhoneSimulator.jsx`):**
  - Display a non-intrusive floating pill inside `.pe-preview-top-bar` showing the currently synced target (e.g., `Following: Cover` / `កំពុងបង្ហាញ៖ ក្របសំបុត្រ`) with a 1-tap `Pause Follow` toggle so hosts can scroll the preview freely without fighting auto-scroll.
- **D. Studio Performance Optimization (Targeting V8.9 NO-GO Bottleneck):**
  - **Root cause observed in V8.9:** `InvitationForm.jsx` renders all 21 `sectionRenderers` simultaneously in the DOM (`flowConfig.sectionOrder.map(...)`), causing `6,140 ms` LCP and `320 ms` Event Timing.
  - **V9.0 Architecture Fix (Code-Only Handoff Spec):** Keep the flat continuous-scroll feel, or render active tab's sections immediately while deferring off-screen tabs via lightweight `IntersectionObserver` / `requestIdleCallback` progressive hydration (preserving `scrollToStudioSection` anchor heights via reserved `min-height` containers so CLS remains `0.000`). Do **not** mount `<LivePhoneSimulator>` iframe until idle/paint on desktop or sheet open on mobile.

### Upgrade 5: Unified Notification & Activity Center
- **User Activity Center (`/app/notifications` — `NotificationsPage.jsx`, `NotificationItem.jsx`):**
  - Replace `<a href={targetUrl}>` with React Router `<Link to={targetUrl}>` (and handle `targetUnavailable` gracefully).
  - Group notifications by real date buckets (`Today`, `Yesterday`, `Earlier` in `Asia/Phnom_Penh`) and add quick category pills (`All`, `Unread`, `RSVP`, `Delivery`, `Payments & System`) derived from `notification.type`.
  - On `<1024px`, split `NotificationsPage` into two top-level tabs (`Activity Feed` | `Channels & Device`) so `TelegramNotificationSettings` and `DevicePreferencesCard` are 1 tap away instead of buried below pagination.
  - Keep existing Web Push honesty (`PushPreferences.jsx`): never conflate browser permission, server subscription, and OS delivery.
- **Admin Notification & Activity Experience (`/notifications` & `/system-logs`):**
  - Keep `AdminSystemLogsFeature` (immutable security & audit trail) strictly separate from `AdminNotificationsFeature` (outgoing user/broadcast dispatches).
  - Add `data-label` mobile card markup to `AdminNotificationsFeature` history list and move `AdminDeviceReadinessCard` into a clearly labeled *"This Admin Device"* tab/section so operators don't confuse their browser push status with platform-wide Telegram/Email dispatches.

### Upgrade 6: SILK OS Admin UX 2.0
- **Data Table Standardization (`AdminUI.jsx`, `AdminUsersFeature.jsx`, `AdminPaymentsFeature.jsx`, `AdminInvitationsFeature.jsx`):**
  - Enhance `DataTable` to support optional: sortable column headers (`aria-sort`), sticky action column on medium desktop (`1024–1280px`), row multi-select checkboxes with a sticky bulk-action bar (only wired to **existing** backend batch endpoints or sequential progress-tracked calls with **explicit partial-failure reporting**—never fake "all succeeded"), and `data-label` + `data-card-primary` mobile card transformation below `900px`.
- **Saved Filters & Quick Views (Client-Persisted per Admin Account):**
  - Add lightweight `SavedViewsBar` (`localStorage` key `koupreng.admin.savedViews.<route>`) on `/payments`, `/users`, `/invitations`, and `/system-logs` with built-in presets (e.g., on Payments: `Review Required`, `USD Only`, `KHR Only`; on Users: `Pending Activation`, `Staff & Admins`) plus `+ Save current filter` and `Reset filters`.
- **Customer 360 (`/users/:userId` — `AdminUserDetailFeature.jsx`):**
  - Add a clear **Support & Quick Actions** summary strip showing account activation state, active plan badge, and masked contact with 1-click copy. Never display passwords, tokens, or raw secrets.
- **Backend Dependency Flag (Important for Codex):**
  - Currently `AdminUserDetailFeature.jsx` loads all `adminService.payments()` and `adminService.systemLogs()` and filters client-side. Flag in V9.0 QA docs that server-side `?userId=` filtering on those endpoints is a **deferred backend optimization**; Codex must preserve current API calls without inventing new endpoints.

### Upgrade 7: Personalization & Accessibility 2.0
- **Unified Preferences Model (`useAppearanceStore.js` + `AdminLayout.jsx`):**
  - Expand `useAppearanceStore` (`koupreng.preferences.v1`) to store:
    - `theme`: `'light' | 'dark' | 'system'` (resolved dynamically via `matchMedia('(prefers-color-scheme: dark)')`)
    - `reducedMotion`: `'system' | 'reduce'` (synced to `<MotionConfig reducedMotion={...}>` and `:root[data-reduced-motion="true"]`)
    - `density`: `'comfortable' | 'compact'` (synced to `:root[data-density="compact"]`, adjusting table cell padding and list row spacing—while keeping coarse-pointer touch targets `>=44px`)
    - `textScale`: `'default' | 'large'` (`1` vs `1.125`, applied strictly to management shell wrappers `.dash-wrapper` and `.admin-shell`, preserving `--ui-leading-khmer: 1.8` and **never** touching `.wedding-site` or preview iframes)
  - Expose these 4 working controls cleanly in:
    - User: `/app/profile` (*Workspace & Accessibility Preferences* card) + compact `DisplayPreferences` popover in `HostNav`.
    - Admin: `AdminPreferencesDrawer` triggered from Sidebar footer + `Cmd+K` Command Palette.
  - **Zero Fake Controls:** Every control must apply immediately and persist across reloads.

---

## 7. Motion & Interaction Specifications

Grounded in `emil-design-eng` and `semantic-tokens.css`:

| Interaction | Frequency | Motion Spec | Reduced-Motion Fallback |
|---|---|---|---|
| **Command Palette (`Cmd+K`)** | High (100+/day) | **0 ms open/close** (instant paint, zero scale/fade delay) | Instant |
| **Nav Tab / Filter Pill Switch** | High | `transform` / `background-color` `140–160ms` `var(--ui-ease-out)` | `0ms` instant |
| **Button Press (`:active`)** | High | `transform: scale(0.97)` `100ms` `var(--ui-ease-out)` | `scale(1)` (color change only) |
| **Popover / Dropdown Menu** | Occasional | `opacity` + `translateY(-4px) scale(0.98)` `160ms` `var(--ui-ease-out)`, `transform-origin` anchored to trigger | `0ms` instant |
| **Modal & Mobile Bottom Sheet** | Occasional | `opacity` + `translateY(16px)` `220ms` `var(--ui-ease-drawer)` (`cubic-bezier(.32,.72,0,1)`), no full-screen `backdrop-filter: blur()` animation | `0ms` instant |
| **Save-State Badge Morph** | Occasional | Subtle icon swap + `opacity` `160ms` `ease-out`; spinner only during active network request | Static icon swap |
| **Dashboard KPIs (`AnimatedKpiValue`)** | Initial load only | Single `450ms` ease-out count-up on first mount; **skip** on filter/tab switches | Render final value immediately |

**Hard Prohibitions:**
- Never animate `width`, `height`, `top`, `left`, `margin`, or `padding` (use `transform` and `opacity` only).
- Never animate Khmer text character-by-character (`SplitText` is banned on Khmer script and inside operational shells).
- Never use `transition: all`.
- Never allow continuous `filter: blur(...)` or `will-change` on stationary background layers.

---

## 8. Khmer & English Copy Recommendations

### 8.1 Tone & Voice Matrix
- **Pocket Atelier (User):** Warm, respectful, clear Cambodian hospitality (*សុភាព រួសរាយ និងងាយយល់*)—avoid stiff literal translations like *"ប្រតិបត្តិការជោគជ័យ"* or *"បញ្ជូនទម្រង់"*.
- **SILK OS (Admin):** Crisp, neutral, operational Khmer (*ច្បាស់លាស់ និងផ្លូវការ*)—accurate financial & audit terms.
- **Banned Copy Enforcement:** Never reintroduce the retired repetitive Gift/ABA PayWay explanatory paragraphs or retired wedding-agenda explanatory fields (`KOUPRENG` banned-copy rules). Keep necessary legal/operational payment disclosures concise where they legitimately belong (`/pricing`, checkout, `/payments`).

### 8.2 Natural Khmer Copy Upgrades (Before → After)
| Surface / Context | Current / Literal Phrasing | Recommended Natural Khmer (V9.0) | Recommended English (V9.0) |
|---|---|---|---|
| **User Home Greeting** | `កម្មវិធីរបស់ខ្ញុំ` / `រៀបចំកម្មវិធី...` | `ការងារបន្ទាប់សម្រាប់កម្មវិធីរបស់អ្នក` | `Your next step` |
| **Continue Draft CTA** | `បន្តការព្រាង` | `បន្តកែសម្រួលព្រាង` | `Resume draft` |
| **Public/Private Toggle** (`DashboardFeature.jsx`) | `Public (សាធារណៈ)` / `Private (ឯកជន)` | `សាធារណៈ` / `ឯកជន` *(no mixed parentheses)* | `Public` / `Private` |
| **Event Mobile Dock** (`EventWorkspace.jsx`) | `ផ្ទាំងគ្រប់គ្រង` · `រចនា` · `RSVP` | `ទិដ្ឋភាព` · `ស្ទូឌីយោ` · `ភ្ញៀវ` · `ឆ្លើយតប` · `ឧបករណ៍` | `Overview` · `Studio` · `Guests` · `RSVP` · `Tools` |
| **Studio Save Status** | `បានរក្សាទុក` / `មិនទាន់រក្សាទុក` | `បានរក្សាទុករួចរាល់` / `មានការកែប្រែថ្មី` / `កំពុងរក្សាទុក…` | `Saved` / `Unsaved changes` / `Saving…` |
| **Studio Preview Follow** | *(none)* | `ផ្ទាំងមើលតាម៖ {section}` | `Following: {section}` |
| **Wizard Validation Error** | `Field is required` (generic) | `សូមបញ្ចូល {field} ជាមុនសិន` | `Enter {field} to continue` |
| **Offline Save Honesty** | `Keep this editor open...` | `កំពុងគ្មានអ៊ីនធឺណិត — សូមទុកផ្ទាំងនេះឱ្យបើក ហើយភ្ជាប់ឡើងវិញដើម្បីរក្សាទុក` | `Offline — keep this tab open and reconnect to save` |
| **Admin KHQR Review Queue** | `ត្រូវការផ្ទៀងផ្ទាត់` | `រង់ចាំផ្ទៀងផ្ទាត់ធនាគារ` | `Awaiting bank verification` |
| **Admin Partial Bulk Failure** | *(none)* | `បានធ្វើបច្ចុប្បន្នភាព {ok} ធាតុ · បរាជ័យ {fail} ធាតុ` | `Updated {ok} items · {fail} failed` |

*(Note: Any subtle regional phrasing variations in Khmer wording presets should be reviewed by a native Khmer editor during Stage B acceptance.)*

---

## 9. Detailed Codex Implementation Handoff (Stage B Execution Plan)

Codex should execute Stage B in the exact phased sequence below on `main`, verifying lint, Vitest, production builds, Playwright responsive (`320×700` to `1920×1080`), WCAG 2.2 AA (`@axe-core/playwright`), and 5-trial lab performance comparisons against V8.9 baselines.

| Phase | Target Routes & Files | Existing Components to Reuse | Required Changes & States | Acceptance & Test Focus |
|---|---|---|---|---|
| **P1: Design System & Personalization 2.0** | `apps/frontend-user/src/shared/styles/semantic-tokens.css`, `apps/frontend-admin/src/styles/application-tokens.css` (via sync), `useAppearanceStore.js`, `ThemeProvider.jsx`, `DisplayPreferences.jsx`, `AdminLayout.jsx` | `semantic-tokens.css`, `Modal.jsx`, `AdminDialog.jsx` | Add `system` theme, `reducedMotion`, `density`, `textScale` (scoped to `.dash-wrapper` & `.admin-shell` only); boost Dark `--ui-theme-control-border` to `#8a8a8a`; run token sync check | `semanticTokens.test.js`, `sync-design-tokens`, Light/Dark contrast check |
| **P2: Intelligent Navigation 2.0** | `HostNav.jsx`, `HostNav.css`, `HostMobileDock.jsx`, `AccountSettingsLayout.jsx`, `EventWorkspace.jsx`, `EventWorkspace.css`, NEW `HostCommandPalette.jsx`, `AdminLayout.jsx`, `AdminReportOverview` | `Modal.jsx`, `AdminDialog.jsx`, `CommandPalette.jsx` (reference pattern), `iconRegistry.jsx` | Fix `320px` `HostNav` collision; replace `<a href>` in `AccountSettingsLayout.jsx` with `<Link>`; remove mobile header `blur(16px)`; add `HostCommandPalette` (`Cmd+K`); localize Event dock `RSVP` → `ឆ្លើយតប`; add `<1024px` report sub-pill bar in Admin | `320×700` & `390×844` overflow = 0; keyboard `Cmd+K` + focus-trap tests; zero full-page reloads in Settings |
| **P3: Adaptive User Home & Event Command Center** | `EventsFeature.jsx`, `EventSpotlight.jsx`, `DashboardFeature.jsx`, `EventCollectionInsights.jsx` | `SpotlightCard`, `AnimatedKpiValue`, `RecordSummary`, `EventIdentityArtwork`, `EventTimelineSection` | State-driven Home hero (`0 events`, `resumeDraft`, `upcoming`, `past`); unhide desktop filters & localize applied filter chips; clean `Public`/`Private` labels; tabbed mobile Insights/Timeline inside `DashboardFeature`; remember last visited module per event | `EventsFeature.test.jsx`, `DashboardFeature.test.jsx`, `studio-geometry.spec.js` (including Wedding/Birthday filter visibility) |
| **P4: Smart Forms & Interaction System** | `EventCreatePage.jsx`, `EventFields.jsx`, `EventDetails.jsx`, `GuestFormDialog.jsx`, `ProfileFeature.jsx`, `TimePicker.jsx`, `StudioUploadField.jsx` | `FormField.jsx`, `DatePicker.jsx`, `TimePicker.jsx`, `CrudDialog.jsx`, `StudioValidationSummary` | Replace raw `<input type="date/time">` with `DatePicker`/`TimePicker`; replace inline `<svg>` in `TimePicker.jsx` & `ProfileFeature.jsx` with Lucide; add required `*` indicators & focusable error summary; enhance upload preflight/retry/remove confirmation | `DatePicker.test.jsx`, `TimePicker.test.jsx`, `FormField.test.jsx`, mobile `16px` input & keyboard clearance check |
| **P5: Invitation Studio UX 2.0** | `InvitationForm.jsx`, `StudioToolbar.jsx`, `StudioSections.jsx`, `LivePhoneSimulator.jsx`, `InvitationStudio.css`, `studioNavigation.js` | `StudioValidationSummary`, `Modal.jsx`, `useStudioPersistence.js`, `previewMessaging.js` | Compute real required-only section progress badges; single-row mobile toolbar + sticky bottom action bar; compact 1-row language sub-banner; add `Following: {section}` + pause toggle in `LivePhoneSimulator`; defer off-screen/non-active Studio section mounts while reserving heights (`CLS = 0.000`) to cut cold LCP (`6,140 ms` → target `<= 3,500 ms` / `<= 2,500 ms`) and Event Timing (`320 ms` → `< 100 ms`) | `InvitationForm.test.jsx`, `previewMessaging.test.js`, `studio-geometry.spec.js`, `phase25-template-studio-boundary.spec.js`, 5-trial Studio lab benchmark |
| **P6: Unified Notification & Activity Center** | `NotificationsPage.jsx`, `NotificationItem.jsx`, `NotificationList.jsx`, `AdminNotificationsFeature.jsx`, `DevicePreferencesCard.jsx` | `EmptyState`, `LoadingButton`, `SearchInput`, `Pagination`, `PushPreferences` | Fix `<a href>` → `<Link>` in `NotificationItem.jsx`; add date buckets (`Today`/`Yesterday`/`Earlier`) & category filter chips; mobile 2-tab switch (`Feed | Channels & Device`); separate Admin outgoing dispatch log from `AdminDeviceReadinessCard` | `NotificationsPage` Vitest + keyboard link navigation + offline/retry states |
| **P7: SILK OS Admin UX 2.0** | `AdminDashboardPage.jsx`, `ActionCenterPanel.jsx`, `AdminUI.jsx` (`DataTable`), `AdminUsersFeature.jsx`, `AdminUserDetailFeature.jsx`, `AdminPaymentsFeature.jsx`, `AdminInvitationsFeature.jsx`, `AdminSystemLogsFeature.jsx` | `AdminUI.jsx`, `DetailDrawer.jsx`, `AdminModal.jsx`, `ConfirmDialog.jsx`, `StatusBadge.jsx` | Elevate `ActionCenterPanel` & system health pill to top of Dashboard; remove mobile duplicate title; add `SavedViewsBar`, sortable headers, and partial-failure-safe bulk actions to `DataTable`; clarify ICT/UTC date filters on `/payments`; add mobile `data-label` cards where missing | `apps/frontend-admin` full Vitest (`207+` tests), `320×700`–`1920×1080` overflow = 0, role/permission checks |
| **P8: Full QA, Perf & Evidence Release Gate** | `docs/qa/KOUPRENG_V90_UX_ACCEPTANCE.md`, `KOUPRENG_V90_RESPONSIVE_ACCESSIBILITY_MATRIX.md`, `KOUPRENG_V90_PERFORMANCE_REPORT.md`, `docs/qa/evidence/v90/` | Existing Playwright `v84` & `studio-geometry` configs + `measure-studio.mjs` | Run User & Admin `lint`, `test`, `build`, 12-viewport responsive matrix, WCAG 2.2 AA (`@axe-core/playwright`), 5-trial performance comparison vs V8.9, and manual screenshot review; commit on `main` | Zero regressions; truthful PASS/FAIL/BLOCKED/NOT RUN statuses; preserve V8.9 WebKit privacy note if engine-blocked |

---

## 10. Before/After Acceptance Criteria Summary

1. **Clarity ("What next?"):** User `/app/events` and `/app/events/:eventId` surface 1 clear next action derived from real state; Admin `/dashboard` surfaces `ActionCenterPanel` above fold on both `1440×900` and `390×844`.
2. **Zero Overlap / Zero Overflow:** All 12 required viewports (`320×700` through `1920×1080`) across User & Admin pass with `0` horizontal overflows, `0` header collisions (`320×700` `HostNav` fixed), and `>=44×44px` coarse-pointer targets.
3. **Zero Full-Page Reload Leaks:** Every internal link in `AccountSettingsLayout` and `NotificationItem` uses `<Link to>` so PWA shell state and unsaved drafts remain intact.
4. **Honest Contracts:** No fake progress inflation, no premature `"Saved"` or `"Uploaded"` status, no fake bulk-success claims on partial failure, and zero backend/payment/template contract alterations.
5. **Measured Performance & Accessibility:** Zero severe/critical `@axe-core/playwright` WCAG 2.2 AA violations; `CLS <= 0.05`; `INP <= 200 ms` proxy; Studio cold LCP and Event Timing measurably improved vs V8.9 (`6,140 ms` / `320 ms`) with zero initial bundle bloat.
