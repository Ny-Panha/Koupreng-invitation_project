# KOUPRENG V10 — Find Your Seat & Seating Floor Plan Acceptance

## 1. End-to-End Guest Lookup & Deep Link Verification

- **Demo Guest Fixture Verified**: `សុខ វណ្ណា` (`Sok Vanna`, `demo-guest-sok-vanna`) -> Table `តុ ០៣` (`Table 03`), Seat `០៨` (`Seat 08`), Location `ផ្នែកខាងស្តាំនៃសាល` (`Right section of the hall`).
- **Unassigned Guest Safety**: `Heng Sokly` (`demo-guest-heng-sokly`, unassigned) displays `មិនទាន់មានការរៀបចំតុសម្រាប់លោកអ្នកនៅឡើយទេ។` and never fabricates a table or renders an inaccurate table marker.
- **Deep Link Routing**: Selecting a candidate navigates to `/g/:slug/guest/:opaqueGuestToken?w=...` (hosted events) or `/templates/:id/welcome/guest/:guestToken` (template demo previews), preserving selected guest context across tab switches and page reloads.

---

## 2. Interactive Floor Plan (`InteractiveFloorPlan.jsx`)

- **Landmarks & Highlighting**: Renders stage, main entrance, tables with highlighted assigned table/seat badge, and clear legend (`Your Table`, `Other Tables`, `Walking Path`).
- **Geometry-Backed Walking Route Only**: Computes and draws the `.fp-route-path` dashed SVG path from venue entrance coordinates (`venue.entrance`) to the assigned table **only** when verified entrance and table coordinates exist; when `venue` coordinates are absent, `.fp-route-path` is suppressed cleanly without inventing a physical route (verified in `EventWelcomeHubV10.test.jsx`).
- **Mobile Touch & Accessibility Controls**:
  - Zoom In (`+`), Reset (`RotateCcw`), Zoom Out (`-`), separate `aria-live="polite"` zoom percentage badge (`100%`..`240%`), drag-to-pan when zoomed, and one-tap `Simple List` (`បញ្ជីតុ`) toggle for compact portrait phones (`320px`–`430px`).
  - Axe WCAG 2.2 AA check flagged `label-content-name-mismatch` on the reset button when percentage text sat inside the icon button; extracted the zoom readout badge outside the button (`EventWelcomeHubPage` Playwright Axe run now passes with **0 critical/serious violations**).

---

## 3. RSVP Authorized Guest Limit Protection (`RsvpService.java`)

- Added `validateAuthorizedGuestLimit(Guest, Integer)` enforcing `attendeeCount <= guest.getSeatCount()` server-side so guests cannot submit an RSVP headcount exceeding their invited seat allocation (`RsvpServiceTests`: 15/15 passed).
