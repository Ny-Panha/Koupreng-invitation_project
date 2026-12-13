# KOUPRENG V8.6 — MOTION, ACCESSIBILITY & LAB PERFORMANCE TRACE REPORT

See [`KOUPRENG_V85_PERFORMANCE.md`](./KOUPRENG_V85_PERFORMANCE.md) for the complete 5-trial cold/warm throttled metrics and Vite bundle audit.

---

## 1. Interaction Recordings & Frame Stability

Short mobile (`390×844`) interaction journeys recorded on production builds (`dist/`):
- User Mobile Journey (`Events → HostMobileDock → Event Overview → Guests`):
  - **CLS:** `0.0001`
  - **Post-load Long Tasks (>250 ms):** `0`
  - Artifact: `output/playwright/v86-motion/user-mobile-journey.webm`
- Admin Mobile Journey (`Dashboard → AdminMobileDock → Payments`):
  - Artifact: `output/playwright/v86-motion/admin-mobile-journey.webm`

---

## 2. Motion Architecture & Reduced-Motion Compliance

- **Compositor-only discipline:** Route entries (`app-page-enter`), tab indicators (`layoutId="hostMobileDockIndicator"`), mobile sheet (`ka-sheet-up`), and press micro-interactions (`scale(0.97)` over `100ms`) strictly animate `transform` and `opacity`. Zero `scale(0)` entrances, zero `transition: all`, zero Khmer grapheme splitting.
- **Root Reduced Motion:** `<MotionConfig reducedMotion="user">` wrapped in [`apps/frontend-user/src/app/App.jsx`](../../apps/frontend-user/src/app/App.jsx), alongside CSS `@media (prefers-reduced-motion: reduce)` resetting durations to `0ms` in [`semantic-tokens.css`](../../apps/frontend-user/src/shared/styles/semantic-tokens.css), [`app-experience.css`](../../apps/frontend-user/src/shared/styles/app-experience.css), [`Modal.css`](../../apps/frontend-user/src/shared/ui/Modal.css), and [`DetailDrawer.jsx`](../../apps/frontend-admin/src/shared/ui/DetailDrawer.jsx).

---

## 3. Automated Accessibility (Axe WCAG 2.2 AA) & 200% Zoom Reflow

Scanned with `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag22aa` tags):

| Surface (`390×844`) | Critical Violations | Serious Violations | All Violations |
|---|---:|---:|---:|
| User `/login` | 0 | 0 | 0 |
| User `/app/events/101` | 0 | 0 | 0 |
| Admin `/dashboard` | 0 | 0 | 0 |

- **200% Zoom Reflow Check (`640×480` CSS viewport):** Verified zero horizontal overflow (`scrollWidth <= innerWidth + 1`) on User `/app/events`.
- **Accessibility Limitation Statement:** Automated Axe scans cover ~30–50% of WCAG criteria; full screen-reader announcements (VoiceOver / TalkBack) and physical native picker keyboard focus require manual hardware testing recorded in [`KOUPRENG_V85_DEVICE_ACCEPTANCE.md`](./KOUPRENG_V85_DEVICE_ACCEPTANCE.md).
