# KOUPRENG V8.6 — SIGNATURE PWA: SILK MOTION DESIGN SYSTEM

**Version:** V8.6 (`codex/v85-v86-signature-pwa`)  
**Applies to:** `apps/frontend-user` (*Pocket Atelier*) & `apps/frontend-admin` (*SILK OS*)  
**Canonical Tokens:** [`apps/frontend-user/src/shared/styles/semantic-tokens.css`](../../apps/frontend-user/src/shared/styles/semantic-tokens.css) → synced to [`apps/frontend-admin/src/styles/application-tokens.css`](../../apps/frontend-admin/src/styles/application-tokens.css) via `node scripts/sync-design-tokens.cjs`.

---

## 1. Benchmark & Creative Exploration (Gate 1.1)

| Reference | Inspected | License / Constraints | Adopted | Rejected |
|---|---|---|---|---|
| `https://planessential.com/` | Live rendered (`390x844`) | Commercial ref (not PWA) | Compact warm rose/linen card spacing, concise 3-item header rhythm, legible `Moulpali` Khmer display restraint | Warm pink wash applied uniformly over workspace controls |
| `https://goevent.online/` | Live rendered (`390x844`) | Commercial ref (not PWA) | Bilingual Khmer + English hierarchy (`Noto Serif Khmer` + `Kantumruy Pro` + `Figtree` Latin rhythm) | Oversized ~50px mobile hero headings (`H1` capped at `20–26px` on operational PWAs) |
| `https://reactbits.dev/` | Live rendered (`390x844`) | MIT + Commons Clause | Vetted local adaptations already isolated in `src/shared/ui/vendor/` (`SplitText`, `AnimatedTabs`) | Heavy WebGL backgrounds on operational shell screens |
| `https://www.awwwards.com/` | MCP blocked (HTTP 403) | External anti-bot block | Not accessed/bypassed; documented genuinely as unavailable | Unverified claims or bypass attempts |
| UI/UX Pro Max + `emil-design-eng` + `koupreng-premium-ux` | Installed repository skills | Internal repo / SKILL.md | Compositor-only `transform`/`opacity` transitions, `16px` mobile inputs to prevent iOS Safari focus zoom, `44px` coarse-pointer targets | `scale(0)` entrances, `transition: all`, bouncing springs on dense lists |

### Two Explored Directions per Application

1. **User PWA (*Pocket Atelier*)**
   - **Direction A — Ivory Editorial Silk (Selected):** `#f7f5f0` ivory silk ground, `#fffefb` linen surface cards, `#1c3a32` forest jade primary, `#8c6628` burnished Khmer gold, subtle 1px hairlines (`--ui-theme-hairline`), delicate `KbachCornerOrnament` / `KouprengCrestMark`, neutral `#090909`/`#141414` dark mode. Keeps 100% focus on independent invitation artwork across 25+ templates.
   - **Direction B — Khmer Pavilion High-Contrast (Rejected):** Stark `#ffffff` + `#1a1d24` architectural blocks with crimson (`#9f1239`) buttons and 6px sharp borders; crimson accent competes visually with floral/pastel invitation artwork.
2. **Admin PWA (*SILK OS*)**
   - **Direction A — Swiss Jade Precision (Selected):** Clean hairline surfaces without thick 3px left border stripes, `#166553` jade focus, tabular numerals (`font-variant-numeric: tabular-nums`), `DetailDrawer` morphing into a bottom sheet under `640px`, compact 5-tab mobile operational dock.
   - **Direction B — Monochrome Terminal Grid (Rejected):** Zero-radius wireframe borders and monospace-heavy captions; degrades Khmer script readability inside high-density customer and ledger rows.

Dev-only comparison galleries (excluded from production builds via `import.meta.env.DEV && import.meta.env.MODE !== "test"`):
- User: [`apps/frontend-user/src/pages/dev/DesignGalleryPage.jsx`](../../apps/frontend-user/src/pages/dev/DesignGalleryPage.jsx)
- Admin: [`apps/frontend-admin/src/pages/dev/DesignGalleryPage.jsx`](../../apps/frontend-admin/src/pages/dev/DesignGalleryPage.jsx)

---

## 2. Token Architecture & Theme Ownership

- **Light Ground / Surface Hierarchy:** `--ui-theme-canvas` (`#f7f5f0`), `--ui-theme-surface` (`#fffefb`), `--ui-theme-subtle` (`#efebe2`), `--ui-theme-surface-glass` (`rgb(255 254 251 / 86%)`), `--ui-theme-card-shadow`, `--ui-theme-hairline`.
- **Dark Mode Parity:** Scoped exclusively to `.dash-wrapper`, `.admin-shell`, `.k-modal-container`, and `.kp-marketing-shell` via `:root[data-color-mode="dark"]` / `:root.dark` (`#090909`–`#303030` verified neutral gray scale in `semanticTokens.test.js`). **Saved public invitations, Studio live preview iframes, and ticket A4 print exports remain immune to workspace dark overrides.**
- **Typography & Mobile Safeguards:**
  - Khmer display/body (`Kantumruy Pro` / `Noto Serif Khmer`, `--ui-leading-khmer: 1.8`, `letter-spacing: 0` on `:lang(km)`).
  - Under `max-width: 767px`, interactive inputs/selects/textareas inside app shells enforce `font-size: 16px` (`app-experience.css` & `apps/frontend-admin/src/styles/index.css`) to prevent iOS Safari focus zoom without disabling pinch-zoom.

---

## 3. Unified Signature Icon Registry

Operational icons across both PWAs use named, tree-shaken `lucide-react` vectors at `1.75px` optical stroke (`16/18/20/24px` sizes), removing all 25 legacy non-template `react-icons/io5` / `fa6` operational imports from `frontend-user`:
- User registry & constants: [`iconRegistry.jsx`](../../apps/frontend-user/src/shared/icons/iconRegistry.jsx), [`iconConstants.js`](../../apps/frontend-user/src/shared/icons/iconConstants.js) (`62` mapped semantic actions) + original cultural SVG primitives in [`KouprengOrnaments.jsx`](../../apps/frontend-user/src/shared/ui/KouprengOrnaments.jsx).
- Admin registry & constants: [`iconRegistry.jsx`](../../apps/frontend-admin/src/shared/icons/iconRegistry.jsx), [`iconConstants.js`](../../apps/frontend-admin/src/shared/icons/iconConstants.js) (`41` mapped operational symbols).
- **Preserved invariants:** All 44 localized `FOOD_ICON_CATALOG` menu SVG icons and all 7 digital ticket presets/frames (`ticketCatalog.js`) remain intact. License: Lucide (ISC License), zero remote icon CDNs.

---

## 4. Motion Tokens & Overlay Layering

Root User motion wrapper: `<MotionConfig reducedMotion="user">` in [`apps/frontend-user/src/app/App.jsx`](../../apps/frontend-user/src/app/App.jsx) + compositor-only [`PageTransition.jsx`](../../apps/frontend-user/src/shared/motion/PageTransition.jsx).

| Token | Value | Reduced-Motion | Usage |
|---|---:|---:|---|
| `--ui-ease-silk` | `cubic-bezier(.22, 1, .36, 1)` | — | Page/card settle |
| `--ui-ease-out` | `cubic-bezier(.23, 1, .32, 1)` | — | Button/popover entrance |
| `--ui-ease-drawer` | `cubic-bezier(.32, .72, 0, 1)` | — | Bottom sheet / drawer |
| `--ui-duration-press` | `100ms` | `0ms` | Active press `scale(0.97)` |
| `--ui-duration-feedback` | `160ms` | `0ms` | Hover / focus / tab pill |
| `--ui-duration-overlay` | `220ms` | `0ms` | Modal / mobile sheet |

### Single-Dock Shell Rule & Overlays
- **Top-level `/app/*` User routes:** [`HostNav.jsx`](../../apps/frontend-user/src/layouts/components/HostNav.jsx) + [`HostMobileDock.jsx`](../../apps/frontend-user/src/layouts/components/HostMobileDock.jsx) (5 slots, yields automatically on `/app/events/:id/*` and `/invitation` Studio).
- **Event Workspace `/app/events/:id/*`:** Yields top-level dock cleanly to `.event-mobile-dock` with `86px + safe-area` content clearance ([`EventWorkspace.css`](../../apps/frontend-user/src/features/events/workspace/EventWorkspace.css)).
- **Overlays:** User [`Modal.jsx`](../../apps/frontend-user/src/shared/ui/Modal.jsx) & Admin [`DetailDrawer.jsx`](../../apps/frontend-admin/src/shared/ui/DetailDrawer.jsx) adapt automatically to bottom sheets (`<600px` / `<640px`) with drag-handle cues, safe-area padding, keyboard awareness, and focus restoration.
