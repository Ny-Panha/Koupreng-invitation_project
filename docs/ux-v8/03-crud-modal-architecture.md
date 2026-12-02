# KOUPRENG V8.0 — ATELIER SIGNATURE
## Phase 3: Unified Centered Modal CRUD Architecture (`03-crud-modal-architecture.md`)

**Core Component:** [AdminModal.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/AdminModal.jsx)  
**Dialog Primitive:** [AdminDialog.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/layouts/components/AdminDialog.jsx)  
**Unit Verification:** [AdminModal.test.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/AdminModal.test.jsx) (`44/44` files, `206/206` Vitest tests passing post-unification)

---

## 1. Viewport Centering Fix

Tailwind CSS v4 preflight resets `dialog { margin: 0; padding: 0; }`, which previously anchored every `<AdminDialog>` modal to viewport coordinates `(0, 0)`.

V8.0 enforces deterministic centering across all operational dialogs while isolating the mobile navigation drawer:
- `dialog.admin-dialog:not(.admin-navigation-dialog)` and `dialog.admin-modal-dialog` apply `position: fixed; inset: 0; margin: auto; max-width: calc(100vw - 32px); max-height: min(90dvh, 880px); display: flex; flex-direction: column; overflow: hidden;`
- Backdrop scrim (`::backdrop`) applies `--ui-theme-scrim` with subtle blur (`blur(4px)`).
- `.admin-modal--compact` (`480px`), `.admin-modal--standard` (`640px`), and `.admin-modal--large` (`860px`) provide predictable proportion tiers across Confirmations, CRUD Forms, and Multi-Tab Package configuration.

---

## 2. CRUD Surface Migrations Completed

| Domain Feature | V7.0 Defect | V8.0 Unified Workflow |
|---|---|---|
| **Users** ([AdminUsersFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/users/AdminUsersFeature.jsx)) | Inline `<details open>` "Create New Admin Account" pinned above directory table | Header `+ Create Admin` button launches centered `standard` `AdminModal` with dirty-form guard and password strength meter |
| **Notifications** ([AdminNotificationsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/notifications/AdminNotificationsFeature.jsx)) | Inline composer card + disabled dead `Action URL` field + hardcoded `slate-*`/`amber-500` Tailwind classes | Header `+ Send Notification` launches centered `standard` `AdminModal`; broadcast confirmation opens `compact` `AdminModal`; dead `Action URL` removed; `--ka-*` tokens unified |
| **Packages** ([PackageEditorModal.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/packages/PackageEditorModal.jsx)) | Top-left `(0,0)` modal offset + numbered `1./2./3.` tutorial labels | Centered `large` `AdminModal` with sticky tab bar (`headerExtra`), clean presets, quota grid, feature switches, and sticky footer |
| **Payments** ([AdminPaymentsFeature.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/features/payments/AdminPaymentsFeature.jsx)) | Top-left `(0,0)` modal offset + hardcoded `amber-*`/`rose-*` colors | Centered `standard` `AdminModal` preserving ABA transaction reference & merchant bank record audit invariant |

---

## 3. Interaction & Accessibility Guarantees

1. **Keyboard & Focus Management:** Tab/Shift+Tab wraps cleanly inside the modal top layer; `Escape` and scrim click check `dirty` state before dismissing; closing returns focus reliably to the opening trigger control.
2. **Scroll Architecture:** Modal header and footer remain pinned while `.admin-modal-body` scrolls internally (`overscroll-behavior: contain`) for long forms on smaller screens.
3. **Dirty Close Guard:** Forms with modified fields (`Users`, `Notifications`, and `Templates` metadata/duplicate) prompt inline discard confirmation rather than silently discarding unsaved edits.
