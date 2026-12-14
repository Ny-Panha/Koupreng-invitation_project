# Koupreng Dark Mode Audit & Verification Report

## Independent Codex review of `46091375`

The sections below retain Gemini’s original evidence. The current verification and commands are in [combined acceptance](KOUPRENG_DARK_MODE_SKELETON_ACCEPTANCE.md).

| Defect reproduced or found in source | Resolution |
| --- | --- |
| Dark homepage chrome painted a charcoal inner slab over a nearly black wrapper, separate from the forest hero. | Marketing chrome and the homepage sections use the same canvas. See the [homepage comparison](KOUPRENG_HOMEPAGE_DARK_MODE_ACCEPTANCE.md). |
| Marketing theme overrides recolored the Silk Heritage anatomy sample. | The sample owns its paper and ink values. Homepage surface tokens apply to its surrounding frame and controls. |
| User and Admin status-bar metadata followed device scheme even with explicit in-app appearance selected. | Boot and runtime resolve one `theme-color` from each app’s preference. SILK OS keeps its own canvas values. |
| User cross-tab synchronization could write an obsolete storage event back to local storage. | The listener reads the current stored value and updates runtime state. Tests simulate a storage event arriving after a newer write. |
| The ceremonial ivory loading surface inherited dark-mode muted ink. | The ceremonial fallback owns its foreground. Static marketing and auth chunks now use the active document canvas. |

The source sweep covered CSS, inline styles, SVG references, route definitions, theme bootstraps, and portal/control rules in both applications. White and black remain intentional in authored invitation art, phone hardware, QR cards, and print layouts. Browser evidence is reported by state. Full WCAG conformance, every data-dependent control variant, and physical installed status bars require additional verification.

**Date:** 2026-12-14  
**Scope:** `apps/frontend-user` (*Pocket Atelier*, 18 routes) & `apps/frontend-admin` (*SILK OS*, 11 routes + open interactive overlays)  
**Target Standard:** WCAG 2.2 AA contrast (`>= 4.5:1` normal text, `>= 3:1` UI components/borders), zero unintentional light surfaces in Dark Mode, zero startup theme flash, preserved Light/Cream wedding artwork.

---

## 1. Executive Summary (Before vs. After)

| Verification Metric | Before Baseline | After Redesign |
| --- | ---: | ---: |
| Routes Audited (Live Dark Mode @ `1440x900`) | 29 (18 User + 11 Admin) | 29 (18 User + 11 Admin) |
| Axe-Core WCAG 2.2 AA Violations (Routes) | 1 (`/app/events/101/qr`) | **0** across all 29 routes |
| Axe-Core WCAG 2.2 AA Violations (Open Modals/Palettes) | 1 (Admin Command Palette nested interactive) | **0** (`user-command-palette-dark` & `admin-command-palette-dark`) |
| Routes with Low-Contrast Text Defects (`< 4.4:1`) | 16 routes (skip links, QR placeholder, buttons, studio items) | **0** across all 29 routes |
| Unintentional Non-Template Light Surface Leaks | Dashboard/Studio (`pe-*`), Modals, Skeletons, Spot Picker | **0** (remaining items are intentional artwork/GSI/skip-link) |
| Dark Skeleton Surface Background | `#eae9f8` (light lavender outside `.dash-wrapper`) | **#1c1c1c** (`rgb(28, 28, 28)`) User / **#1F2429** (`rgb(31, 36, 41)`) Admin |

---

## 2. Complete Route Audit Inventory (`1440x900`, Dark Mode)

All 29 routes were verified in headless Chromium with `koupreng.colorMode = 'dark'` (User) and `theme = 'dark'` (Admin) using `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`), DOM luminance inspection, and before/after visual screenshots.

### A. `apps/frontend-user` (Pocket Atelier)

| Route | Before Axe / LC / LightBg | After Axe / LC / LightBg | Notes on After State |
| --- | --- | --- | --- |
| `/` (`user-home`) | `0 / 2 / 9` | `0 / 0 / 1` | Remaining `1` LightBg is `.kp-first-page-canvas` (intentional cream wedding invitation demo) |
| `/login` (`user-login`) | `0 / 0 / 2` | `0 / 0 / 3` | `.login-atelier__*` invitation paper scene + third-party Google GSI OAuth button |
| `/app/events` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed `.host-skip-link` contrast (`1.04:1 -> >9:1`) |
| `/app/events/new` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed skip link; verified upload dropzone & controls |
| `/app/events/101` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed skip link & semantic surface hierarchy |
| `/app/events/101/invitation` | `0 / 5 / 7` | **`0 / 0 / 0`** | Fixed `InvitationPlanEssentialEditor.css` & `SpotifyMusicPicker.css` dark theme + mobile preview drawer |
| `/app/events/101/guests` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed `.pe-guests-page` table, toolbar, inline add row, empty copy |
| `/app/events/101/rsvp` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed skip link & dark surface tokens |
| `/app/events/101/seating` | `0 / 1 / 1` | **`0 / 0 / 0`** | Tokenized `.sfp-modal-head`, `.sfp-add-modal-box`, `.sfp-field`, `.sfp-tables-counter-badge` |
| `/app/events/101/gifts` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed skip link |
| `/app/events/101/budget` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed skip link |
| `/app/events/101/reports` | `0 / 1 / 1` | `0 / 0 / 1` | Fixed `text-gray-800`; framed `/logo.png` (`#fffefb` seal badge); A4 `.is-print-preview` kept crisp white |
| `/app/events/101/media` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed upload dropzone & dark buttons |
| `/app/events/101/delivery` | `0 / 2 / 1` | **`0 / 0 / 0`** | Fixed `.workspace-button.operational` & `.delivery-*` inputs/pills/cards |
| `/app/events/101/qr` | `1 / 1 / 1` | **`0 / 0 / 0`** | Fixed `.qr-placeholder` text (`#1f2421` on `#1c1c1c` `1.08:1`) -> `--ui-theme-ink` |
| `/app/profile` | `0 / 1 / 3` | `0 / 0 / 1` | Remaining `1` LightBg is official vendor Google Sign-In (`nsm7Bb-HzV7m-LgbsSe`) widget |
| `/app/packages` | `0 / 0 / 0` | **`0 / 0 / 0`** | Preserved dark green/gold featured card contrast |
| `/app/notifications` | `0 / 1 / 1` | **`0 / 0 / 0`** | Fixed skip link & delivery overview tokens |

### B. `apps/frontend-admin` (SILK OS)

| Route | Before Axe / LC / LightBg | After Axe / LC / LightBg | Notes on After State |
| --- | --- | --- | --- |
| `/login` | `0 / 0 / 0` | **`0 / 0 / 0`** | Startup dark script fixed to match `AdminLayout` `'light'`/`'system'`/`'dark'` contract |
| `/dashboard` | `0 / 0 / 1` | `0 / 0 / 1` | `.admin-skip-link` (`rgb(241, 243, 244)` visible only on focus) |
| `/users` | `0 / 0 / 1` | `0 / 0 / 1` | Clean obsidian table & skip link |
| `/users/11` | `0 / 0 / 1` | `0 / 0 / 1` | Clean profile & tabs |
| `/payments` | `0 / 0 / 1` | `0 / 0 / 1` | Clean currency badges & audit ledger |
| `/invitations` | `0 / 0 / 1` | `0 / 0 / 1` | Clean table & filters |
| `/templates` | `0 / 0 / 1` | `0 / 0 / 1` | Clean catalog cards (preview thumbnails preserved) |
| `/packages` | `0 / 0 / 1` | `0 / 0 / 1` | Clean pricing tier cards |
| `/system-logs` | `0 / 0 / 1` | `0 / 0 / 1` | Verified monospace JSON & filters |
| `/notifications` | `0 / 0 / 1` | `0 / 0 / 1` | Clean status badges & table |
| `/reports` | `0 / 0 / 1` | `0 / 0 / 1` | Fixed `.report-count` white-on-gold (`1.89:1` -> `--ui-theme-action` / `--ui-theme-on-action`) |

---

## 3. Defects Found & Remediation Inventory

### Theme Startup & OS Reactivity
1. **Admin startup flash & `system` mismatch:** Unified [index.html](file:///d:/Koupreng-invitation_project/apps/frontend-admin/index.html), [main.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/main.jsx), and [AdminLayout.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/layouts/AdminLayout.jsx) so null storage defaults to `'light'`, `'system'` dynamically tracks `prefers-color-scheme: dark`, and `.dark`, `dataset.colorMode`, `dataset.theme`, and `style.colorScheme` stay synchronized even on standalone routes.
2. **User OS `system` reactivity:** Added `resolvedMode` and `resolveColorMode()` in [useAppearanceStore.js](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/stores/useAppearanceStore.js), updated in [ThemeProvider.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/app/providers/ThemeProvider.jsx), and wired into [DisplayPreferences.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/preferences/DisplayPreferences.jsx) and [ChartRenderer.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/charts/ChartRenderer.jsx).
3. **Cream body leak on direct dark routes:** Scoped dark body canvas (`#090909`) in [app-experience.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/styles/app-experience.css#L36-L40) when hosting app/auth/marketing or non-public loading states.

### Contrast & Hardcoded Light/Dark Component Fixes
- **User Skip Links & Action Buttons:** Fixed white-on-white `.host-skip-link` in [HostShell.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/layouts/HostShell.css#L99-L100) and white-on-gold in [MarketingChrome.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/layouts/components/MarketingChrome.css#L52-L53); fixed `.workspace-button.operational` (`3.77:1 -> >= 7:1`) in [workspace-ui.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/styles/workspace-ui.css#L65-L66) and [DeliveryWorkspace.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/invitations/DeliveryWorkspace.css#L338-L348).
- **QR Fallback Contrast (WCAG 1.4.3 Axe Fail -> 0):** Fixed `#1f2421` on `#1c1c1c` in [QrPage.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/qr/QrPage.css#L220-L243).
- **Invitation Studio Plan Essential & Spotify Pickers:** Added full obsidian-charcoal & warm-gold overrides in [InvitationPlanEssentialEditor.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/invitations/InvitationPlanEssentialEditor.css) and [SpotifyMusicPicker.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/invitations/components/SpotifyMusicPicker.css) covering toolbar, section cards, switches, upload dropzones, delete buttons, template chooser modal, save popup, and mobile preview drawer while leaving `.pe-device-frame` untouched.
- **Guests, Delivery, Seating, Upload, Templates, Vendor UI, ChatBot & Reports:**
  - [GuestsPage.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/guests/GuestsPage.css): dark toolbar, select filters, data table, inline add row, icon buttons, empty state copy.
  - [InvitationPages.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/invitations/InvitationPages.css): delivery inputs/textareas, metric card semantic values, mobile card table rows, channel hint pill.
  - [SeatingFloorPlan.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/seating/components/SeatingFloorPlan.css): tokenized `.sfp-modal-head`, `.sfp-add-modal-box`, `.sfp-field`, and fixed undefined `--ui-theme-gold-text` on `.sfp-tables-counter-badge`.
  - [EventPhotoUpload.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/events/onboarding/EventPhotoUpload.css), [TemplateChooser.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/invitations/studio/TemplateChooser.css), [BentoCard.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/vendor/kokonutui/BentoCard.css), [Accordion.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/vendor/shadcn/Accordion.css), [CardHoverEffect.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/vendor/aceternity/CardHoverEffect.css), [ChatBot.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/shared/ui/ChatBot.css).
  - [ReportsPage.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/reports/ReportsPage.jsx#L174) & [ReportsPage.css](file:///d:/Koupreng-invitation_project/apps/frontend-user/src/features/reports/ReportsPage.css#L1167): removed hardcoded `text-gray-800` and framed document crest image cleanly.
- **SILK OS Pickers, Auth Guard & Command Palette:**
  - Refactored hardcoded dark-only `bg-zinc-950` / `text-amber-400` in [DatePicker.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/DatePicker.jsx) and [TimePicker.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/TimePicker.jsx) to SILK OS `--ka-*` tokens so both Light Mode and Dark Mode render cohesively with emerald accents.
  - Tokenized [RequireAdmin.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/app/guards/RequireAdmin.jsx) access-denied card.
  - Fixed `.report-count` badge contrast in [reports.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/reports/reports.css#L452-L463).
  - Fixed WCAG 4.1.2 `nested-interactive` in [CommandPalette.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/CommandPalette.jsx#L256-L260) by moving `role="option"` and `aria-selected` onto the `<button>`.

---

## 4. Visual Before / After Evidence

- Home (`/`): [Before](evidence/dark-mode-skeleton/before-user-home-1440.png) · [After](evidence/dark-mode-skeleton/after-user-home-1440.png)
- Invitation Studio: [Before](evidence/dark-mode-skeleton/before-user-studio-1440.png) · [After](evidence/dark-mode-skeleton/after-user-studio-1440.png)
- Public QR Code: [Before](evidence/dark-mode-skeleton/before-user-qr-1440.png) · [After](evidence/dark-mode-skeleton/after-user-qr-1440.png)
- Financial Reports: [Before](evidence/dark-mode-skeleton/before-user-reports-1440.png) · [After](evidence/dark-mode-skeleton/after-user-reports-1440.png)
- SILK OS Dashboard: [Before](evidence/dark-mode-skeleton/before-admin-dashboard-1440.png) · [After](evidence/dark-mode-skeleton/after-admin-dashboard-1440.png)
- SILK OS Reports: [Before](evidence/dark-mode-skeleton/before-admin-reports-1440.png) · [After](evidence/dark-mode-skeleton/after-admin-reports-1440.png)

---

## 5. Known Remaining Constraints
- **Third-party Google Sign-In button (`nsm7Bb-HzV7m-LgbsSe`)** on `/login` and `/app/profile` uses Google Identity Services light surface styling managed externally by Google SDK.
- **Unmodified Public Invitation Templates:** Individual template skins in `features/templates/layouts/` and `wedding-site/` remain intentionally cream/heritage regardless of shell theme.
