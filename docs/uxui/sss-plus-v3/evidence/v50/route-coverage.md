# Frontend User route coverage

Chromium accessed the [37 canonical fixture routes](after-route-smoke.json). The list below records the kind of review per surface. A route smoke check covers navigation and rendering. The focused scenarios add interactions, authority checks, or responsive assertions where called out. The [initial viewport comparisons](routes.html) cover 37 routes in English light theme at 390 and 1440 CSS px. [Baseline](route-captures/before.json) and [redesign](route-captures/after.json) capture metadata include the visible paragraphs and observed destination for each viewport. The dashboard, ticket designer, attendance analytics and guest ledger use the richer signature fixtures. The other captures use the UX fixtures.

| Route or family | Treatment and verification |
| --- | --- |
| `/` | Layout now gives the real invitation demo and actions distinct space. The brief inline capability list sits below the hero. Fixture route smoke. |
| `/templates`, `/templates/:id`, `/templates/:id/demo`, `/templates/:id/preview` | Existing marketplace and guest renderer boundaries. Catalog smoke and protected template preview tests. |
| `/pricing`, `/contact`, `/venues`, `/venues/:id` | Existing public surfaces. Canonical routes were exercised with fixtures. Venue detail is covered by the same router component and remains inventoried. |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Protected authentication surfaces, inventoried from the router. The unit suite covers the auth components and guards. |
| `/app/events` | Existing card and collection behaviors. Verified collection filtering, URL state and authorized event totals through fixture scenarios. |
| `/app/events/new` | Five-step redesign. Browser exercises initial, invalid, corrected, local recovery, successful creation and upload retry states. |
| `/app/events/:id` | Overview redesign. Verified response distribution, selected RSVP filter, published/draft context, dashboard-only chart traffic and reflow. |
| `…/invitation` | Advanced-only Studio. Tested legacy links, save and recovery, focus, template change, hidden data roundtrip, and live Floral Gold and Event Essential preview. |
| `…/guests` | The guest ledger starts with grouped status data and the existing actions. Existing authority, pagination, import and export assertions remain represented in the unit and interaction suites. |
| `…/rsvp`, `…/wishes` | RSVP lists and count definitions, with accessible disclosures and report filter links. Wishes retained their existing wall and content. |
| `…/check-in`, `…/analytics` | Scanner and lookup precede secondary totals. Tested wrong-event state and the confirmation receipt when the gift write fails. The compact analytics date range keeps whole-event totals visible on a phone. Bounds errors are linked to the field and focus moves to the first affected control. |
| `…/budget`, `…/gifts`, `…/reports` | Existing currency-separated ledgers and exports. Budget and report copy clarified. Fixture tests cover filters, cash semantics, and scoped report preview actions. |
| `…/delivery`, `…/media`, `…/seating`, `…/tickets/design`, `…/qr` | Existing operations gained the shared mobile nav without changes to data ownership. Route smoke, ticket preview and chart traffic checks. |
| `…/settings`, `…/team`, `…/assistant` | Settings regrouped and translation disclosures consolidated. Team and assistant retain existing permission and authored-content behavior. Owner fixture smoke and existing unit tests. |
| `…/preview`, `/i/:slug`, `/w/:slug`, `/event/:draftId`, `/preview/:draftId` | Protected invitation routes and aliases. Existing preview and public renderer checks represent the directly exercised paths. |
| `/app/profile`, `/app/change-password`, `/app/notifications` | Existing account surfaces. Owner fixture route smoke and unit tests. |
| `/app/packages`, `/app/payments`, `/app/payments/:orderCode`, `/app/templates/paid` | Protected payment semantics and server-owned amounts. Fixture route smoke. |
| `/templates/:templateId/checkout`, `/payments/:orderCode/status`, `/payments/success`, `/payments/return`, `/payments/cancel` | Protected billing and return surfaces, inventoried from the router. Live payment and provider verification were outside this run. |
| `/app/organizations`, `/app/organizations/:id`, `/templates/browse`, `/templates/browse/:id` | Existing organization and host catalog surfaces. Owner fixture route smoke and scoped operational chart checks. |
| `/dashboard/*`, legacy `/event/*`, `/events`, `/create/wedding/*`, legacy shortcuts | Existing redirects and aliases. The unit suite covers aliases and authorization. Studio mode query normalization has a direct browser assertion. |
| `/telegram` | Protected Mini App. Excluded from redesign and live testing. |

Physical devices, assistive-technology users, and a full visual state matrix for the retained routes remain open.
