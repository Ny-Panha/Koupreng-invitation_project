# V8.1 Visual QA, Accessibility & Responsive Verification

## Live Browser Inspection Scope
Verified locally against ephemeral loopback processes (`127.0.0.1:8188` Spring Boot + disposable `koupreng_v81_qa` schema, `127.0.0.1:5193` Vite User, `127.0.0.1:5194` Vite Admin; all processes torn down and schema dropped after verification).

- **Console & Page Errors:** `0` uncaught `pageerror` events and `0` console errors across Admin Dashboard, Users, Packages, Notifications, Payments, Templates, Multi-Stage Creative Studio, and public catalog/guest checks.
- **Accessibility (Axe WCAG 2.2 AA — `wcag2a`, `wcag2aa`, `wcag22aa`):**
  - `admin-dashboard-light`: `0` violations
  - `admin-payments`: `0` violations
  - `studio-dark`: `0` violations
  - `studio-light`: `0` violations
- **Programmatic Modal Centering Audit (`1440x900`):**
  - `users-create-admin`: `640 x 318` at `(400, 291)` — `deltaX: 0`, `deltaY: 0` ([screenshot](evidence/v81/modal-users-centered.png))
  - `packages-create`: `860 x 810` at `(290, 45)` — `deltaX: 0`, `deltaY: 0` ([screenshot](evidence/v81/modal-packages-centered.png))
  - `notifications-composer`: `640 x 664.75` at `(400, 117.625)` — `deltaX: 0`, `deltaY: 0` ([screenshot](evidence/v81/modal-notifications-centered.png))
  - `studio-asset-preview`: `640 x 589.36` at `(400, 155.31)` — `deltaX: 0`, `deltaY: 0` ([screenshot](evidence/v81/modal-studio-asset-preview.png))
- **Responsive Overflow Audit (`scrollWidth - clientWidth === 0`):**
  - `admin-dashboard` (`1440x900`, `1280x800`, `1024x768`, `768x1024`, `390x844`, `360x800`): `0px` overflow across all 6 viewports.
  - `creative-studio` (`1440x900`, `1280x800`, `1024x768`, `768x1024`, `390x844`, `360x800`): `0px` overflow across all 6 viewports.

## Visual Deficiencies Found & Fixed via Screenshot Review
1. **Desktop Toolbar Wrap & Journey Control Clipping:** Compacted `.cs-toolbar` and `.cs-publish-tools`, set explicit `width: auto` on `.cs-inline-journey-btn` (`Restart` / `Exit preview`), and widened `.cs-asset-filters` first column (`minmax(94px, 1fr)`) so `"All media"` renders unclipped.
2. **Tablet Motion Timeline Scrub Overlap (`768x1024`):** Updated `.cs-scrub-bar` to `flex-wrap: wrap; overflow: hidden;` and expanded `--cs-track-column` at `@media (max-width: 820px)` so `0 s / 15 s` wraps cleanly without colliding with the `0 s` ruler tick.

## Gallery of Captured Evidence
- Admin Login & Dashboard: [admin-login-v81.png](evidence/v81/admin-login-v81.png) · [admin-dashboard-v81.png](evidence/v81/admin-dashboard-v81.png) · [admin-command-palette.png](evidence/v81/admin-command-palette.png) · [admin-templates-catalog.png](evidence/v81/admin-templates-catalog.png)
- Multi-Stage Composer: [studio-stage01-cover.png](evidence/v81/studio-stage01-cover.png) · [studio-stage02-opening-timeline.png](evidence/v81/studio-stage02-opening-timeline.png) · [studio-stage03-content.png](evidence/v81/studio-stage03-content.png) · [studio-overview-triptych.png](evidence/v81/studio-overview-triptych.png)
- Full Journey, Dark Mode, Khmer & Responsive Studio: [studio-full-journey-cover.png](evidence/v81/studio-full-journey-cover.png) · [studio-full-journey-open.png](evidence/v81/studio-full-journey-open.png) · [studio-dark-desktop.png](evidence/v81/studio-dark-desktop.png) · [studio-khmer-1440x900.png](evidence/v81/studio-khmer-1440x900.png) · [studio-tablet-768x1024.png](evidence/v81/studio-tablet-768x1024.png) · [studio-mobile-390x844.png](evidence/v81/studio-mobile-390x844.png)
