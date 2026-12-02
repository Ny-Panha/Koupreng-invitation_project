# KOUPRENG V8.0 — ATELIER SIGNATURE
## Phase 1: Atelier Signature Design System (`02-atelier-signature-design-system.md`)

**Files Updated:**
- [atelier-tokens.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/styles/atelier-tokens.css)
- [index.css](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/styles/index.css)
- [AdminUI.jsx](file:///d:/Koupreng-invitation_project/apps/frontend-admin/src/shared/ui/AdminUI.jsx)

---

## 1. Visual Language Evolution (V7.0 -> V8.0)

Atelier Signature builds directly on V7.0 Silk & Ink Atelier semantic `--ka-*` and `--ui-theme-*` palettes without breaking downstream contrast guarantees:

- **Light Mode:** Warm Porcelain canvas (`#F6F4EF`), Pure Silk level-1 cards (`#FFFFFF`), Linen level-2 headers/table bands (`#FAF8F4`), Botanical Forest primary actions (`#1C3A32`), Muted Champagne Bronze accents (`#826338`), Charcoal Ink text (`#20231C`).
- **Dark Mode:** Atelier Obsidian canvas (`#111310`), Deep Basalt level-1 surfaces (`#181B16`), Raised Slate Basalt level-2 (`#20241D`), Champagne Gold primary actions (`#BDA575`), High-Contrast Silk Ivory text (`#F4F1EA`).

---

## 2. Token Hierarchy Enhancements

### Surface & Border Elevation Scale
- `--ka-surface-1`, `--ka-surface-2`, `--ka-surface-3` distinguish resting panels, elevated table/modal headers, and nested interactive wells cleanly.
- `--ka-border-subtle`, `--ka-border-default`, `--ka-border-strong`, `--ka-border-focus` replace generic flat grey dividers with hairline warm neutral separation.
- `--ka-shadow-subtle`, `--ka-shadow-card`, `--ka-shadow-popover`, `--ka-shadow-modal` shift resting widgets to whisper-quiet elevation while isolating centered dialogs and command palettes clearly above the scrim.

### Typography & Khmer Script Discipline
- Preserves English (`DM Sans`, `Cormorant Garamond`) and Khmer (`Kantumruy Pro`, `Noto Sans Khmer`, `Moul`, `Battambang`, `Koulen`) self-hosted OFL fonts.
- Tightened executive page title scale (`--ui-text-page-title: clamp(1.25rem, 1.08rem + 0.72vw, 1.625rem)`) reduces vertical bloat.
- Khmer `:lang(km)` enforces `letter-spacing: 0 !important` and `line-height: 1.75` everywhere, with `text-transform: none` in Khmer table headers.

### Purposeful Motion Discipline
- Emil Kowalski / 60fps.design ease-out curves (`cubic-bezier(0.23, 1, 0.32, 1)`), fast tactile active feedback (`scale(0.97)` on `--ka-dur-press`), `200ms` modal entry, and automatic zero-duration collapse under `prefers-reduced-motion: reduce`.

### Global Viewport-Centered Modal Foundation
- Overrode Tailwind CSS v4 preflight `dialog { margin: 0; }` on `dialog.admin-dialog:not(.admin-navigation-dialog)` and `dialog.admin-modal-dialog` with `position: fixed; inset: 0; margin: auto; max-height: min(90dvh, 880px); display: flex; flex-direction: column; overflow: hidden;` plus `.admin-modal--compact` (`480px`), `--standard` (`640px`), and `--large` (`860px`) tiers.
