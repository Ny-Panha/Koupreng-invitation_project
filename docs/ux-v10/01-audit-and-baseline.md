# Koupreng V10.0 (SILK OS) — Phase 0 Audit & Baseline

## Verified Starting Repository State
- **Branch / HEAD**: `main` at `4d985541` (following V9.0 `5c78b095` and Report Center rebuild `4d985541`).
- **Baseline Frontend Admin (`apps/frontend-admin`)**:
  - `npm --prefix apps/frontend-admin run lint`: `0` errors, `0` warnings.
  - `npm --prefix apps/frontend-admin test -- --maxWorkers=2`: `43/43` files, `200/200` tests passing.
- **Baseline Frontend User (`apps/frontend-user`) Failing Tests**:
  - `batch11RouteInventory.test.jsx`, `phase06ShellInventory.test.jsx`, `studioTemplateProfile.test.js` and `templatePresentation.test.js` had assertions out of sync with the Golden Residence aliases and the existing dedicated `/templates/birthday/la-vie` route.
- **Baseline Backend (`apps/backend`) Failing Tests**:
  - `AdminManagementServiceTests.platformReportIncludesAllSixEventCategoriesAndExplicitPrivacySuppression`: expected `<6>` event categories, observed `<7>` (`HOUSEWARMING` added to `EventType`).
  - `OpenApiIntegrationTests.checkedInOpenApiContractMatchesRuntimeDocument`: checked-in OpenAPI contract out of sync with runtime endpoints.
- **Flyway**: The base commit ended at V65. The working checkout already had the V66 draft and the local development schema had recorded V66. V67 made the provenance correction in a new migration, verified against disposable schemas.
- **Awwwards MCP**: Attempted `search_references` and `get_index` (`status`); live site returned HTTP 403 block (`sitesCount: 0`, offline index empty). Recorded cleanly per `DESIGN.md`; substituted official design references (Linear, Vercel Geist, Stripe, Raycast, 60fps.design, Laws of UX).

## Visual Baseline Critique (`docs/ux-v9/evidence/after/` → `docs/ux-v10/evidence/before/`)
Inspecting the rendered V9.0 screenshots across Login, Dashboard, Users, Payments, Packages, Templates, Reports, and Creative Studio revealed why owner acceptance was rejected:
1. **Wedding serif typography in operational Admin UI**: `Cormorant Garamond` applied to `.page-title` and Login `h1`, creating a ceremonial/blog appearance rather than precision operational software.
2. **Stacked bordered beige boxes everywhere**: Page mastheads wrapped in white rounded cards, uniform 4-card KPI strips with identical weights, thick cream hairline borders (`#E2DDD2`), and flat vertical stacks lacking a strong focal plane.
3. **Missing Customer Provisioning & Admin Subscription Grants**: `/users` only exposed `Create Admin` (email-only, `ADMIN` default), with no email/phone normal customer provisioning, temporary password expiry/forced password change, or direct Basic/Pro/Premium grant workflow.
4. **Template Catalog & Studio Chrome Cramps**: Template card footer buttons wrapped awkwardly across lines; Creative Studio command bar wrapped into two stacked header bars, and bottom timeline bar lacked an authentic studio workbench feel.

## Route & Surface Inventory
| Route | Surface | Primary Task | V9 Defect Summary |
| --- | --- | --- | --- |
| `/login` | Admin Auth | Sign in EN/KM | Serif `h1`, soft cream radial gradient box |
| `/dashboard` | Executive Command | Pulse, receipts, attention queues | Header boxed inside card; 4 identical stat cards; verbose sub-cards |
| `/users` | Directory | Search, filter, create admin/customer, inspect | No Customer creation, no subscription column or grant action |
| `/users/:userId` | Customer 360 | Identity, subs, invitations, payments, logs | Missing live entitlement & temporary credential panel |
| `/invitations` | Event Moderation | Filter, moderate, aggregate RSVP | Unstructured card list & dense stacked badges |
| `/payments` | KHQR Treasury | Currency-separated receipts, reconciliation | Stacked boxes; disconnected toolbar |
| `/packages` | Catalog & Subs | Plans catalog + subscription tracking | Marketing card repetition; no grant/extend/revoke controls |
| `/reports` | Report Center | Multi-domain analytics & A4 KH print | Extend for customer source & grant vs paid separation |
| `/templates` | Catalog | Filter, edit in Studio, preview, publish | Cramped bottom button strip; thumbnail serif leakage |
| `/templates/new`, `/:id` | Creative Studio | Multi-stage 01 Cover / 02 Opening / 03 Content | Wrapped 2-row top toolbar; boxy stage card; thin bottom timeline |
| `/notifications` | Messaging | Delivery queue, compose, retry | Stacked card chrome |
| `/operations` | Platform Ops | Alerts, system summary | Card monotony |
| `/support` | Support Queue | Reported invitations, triage | Card monotony |
| `/system-logs` | Audit Logs | Security/audit trail | Generic table wrapper |
| `/dev/api-monitor` | Dev Telemetry | Request waterfall & health | Card wrap & contrast edge polish |
