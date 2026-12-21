# Frontend User V4.1 component modernization

Status: **OWNER_VISUAL_ACCEPTANCE_PENDING**. This continues checkpoint
`800335a9b15d9afc14f5c99cc594ef6c55210085` on `main`. Only the owner can accept
the visual result. Local verification is not production certification.

## Implemented behavior

| Area | Result |
| --- | --- |
| Shared CRUD | `CrudDialog` composes the existing `Modal` and focus stack. Stable actions, responsive fields, duplicate-submit guard, retained failed drafts, dirty-close confirmation, and Save & add another after explicit mutation success. Record identity stays with the existing feature/API. |
| Guests | Inline add/edit rows replaced with one dialog, all existing guest fields retained. Server pagination uses authoritative totals and supported sizes. Contextual actions respect managing callbacks; menus fit the viewport and surface rejected actions. |
| Gifts/contributions | Dialog entry/edit, searchable guest/custom contributor selection, currency/method context retention, and truthful success. Failed creates reuse their request identity; the next confirmed record gets a new identity. Existing duplicate rules and ownership remain. |
| Budget/expenses | Item and total-budget editors use dialogs; expense payments retain exact supported decimals. Search/sort/pagination operate on the complete fetched collection. Full filtered CSV export is independent of the visible page. |
| RSVP | Modal editing, retained failures, existing conflict/retry behavior, canonical destructive confirmation and local pagination. |
| Seating | Table creation and guest assignment use shared dialogs. Table-list and unassigned-guest search/pagination retain the full plan for floor-plan rendering, capacity validation and export. The floor-plan add action opens the same table dialog. |
| Teams | Workspace creation supports repeated entry. Workspace/member lists share search/pagination. Role editing uses `CrudDialog`. Invitation drafts have discard protection and duplicate-request guards; the private one-time code remains visible after creation until explicitly closed. No email delivery is claimed. |
| Attendance | Canonical search and pagination. The restricted server roster retains its 50-record API page and server count; the complete owner collection is paged locally. Scan/check-in, gift, retry and authorization protocols remain intact. |
| Other collections | Events, delivery, notifications, wishes and payment history use shared collection controls. Selection, bulk delivery and export still use their declared datasets rather than silently exporting the visible slice. |
| Alerts | Existing Motion (`framer-motion`) animates confirmation emblems with reduced-motion support. Canonical `ConfirmDialog`, feedback queue and toast host are retained. Errors can remain visible, failed confirmations can retry, and request keys prevent stale pending state. **SweetAlert2 was not installed or used.** |
| Financial reports | Date/currency/report selection, exact minor-unit sums, separate USD/KHR totals, received-income filtering, surplus/deficit, allocated or planned budget basis, utilization, category subtotals, safe filtered CSV and bilingual document identity. Authoritative comparable backend budget totals are retained. Whole-event aggregates are omitted for date-filtered subsets. |
| A4 | Named A4 page rules, white paper in dark mode, repeated table headings, actual page counters, per-currency totals and blank prepared/reviewed signature areas. Product PDF action remains the browser Print / Save as PDF flow. |
| Tickets | Shared preview/export canvas, actual rounded/notched transparency, perforation, photographic header, guest identity and white QR quiet zone. Export/preview decode to the same fixture QR; absent QR prevents an incomplete export. Existing appearance settings, token semantics and entitlement checks remain. |

No guest-group/category administration API was invented for the existing option
lists. Gifts are the supported contribution ledger. Planned expense amounts are
not labeled as outstanding debts: the current report contract does not establish
paid/committed/outstanding obligation accounting. Missing-currency legacy rows
retain the existing USD convention, disclosed in the report; explicit unsupported
currencies and invalid amounts are excluded with a warning. USD and KHR are never
combined or converted.

Canonical routes covered by the integrations are `/app/events`,
`/app/events/:eventId/{guests,rsvp,gifts,budget,seating,check-in,reports,delivery,wishes,tickets/design}`,
`/app/{notifications,payments,organizations}` and
`/app/organizations/:organizationId`. The legacy budget component is also
retained and tested; current event-budget routing still uses the expense ledger.

## Component inventory and consolidation

| Component family | Canonical implementation / decision |
| --- | --- |
| Search | Improved `SearchInput`: clear, Escape, focus return, busy/result description; existing server debounce/stale-response handling retained. |
| Sort and filters | Feature-owned controls and native selects; supported fields only. Gifts require a single currency before offering amount order. Search/filter keys reset local pages. |
| Dropdown / searchable select | New `SearchableSelect` has combobox/listbox semantics, arrow/Enter/Escape handling, selected state, scrollable results and optional custom names. It expands inside form flow to avoid clipping. Native selects remain where appropriate. |
| Multi-selection / bulk actions | Existing guest page selection and feature bulk contracts retained; no second selection state or fabricated batch endpoint. |
| Pagination | New `Pagination` and `useCollectionPage`; first/previous/numbered/next/last, range/count, supported page sizes, empty/loading/boundary states, deletion clamping. Server pages are not repaged as if they were the whole database. |
| Tables | Existing `ResponsiveTable`, feature row layouts and selection. Report/payment/budget mobile rows have meaningful labels. Financial totals align by currency. |
| Buttons / inputs / money | Existing `LoadingButton`, `FormField`, native controls and theme tokens; scoped CRUD fields/actions. Shared minor-unit arithmetic retains up to two contract-supported decimals, including KHR. |
| Date / time | Existing `DatePicker`, `TimePicker` and native date controls retained; their unit coverage remains in the full suite. |
| Modal / drawer | Existing `Modal` is the sole dialog foundation; `CrudDialog` adds form behavior. Existing host/workspace drawers and complex Studio/onboarding/account authoring remain appropriate dedicated flows. |
| Confirmations / toasts | Existing `ConfirmDialog`, `FeedbackHost`, `ToastContainer`, `feedback` and `toast`; no competing alert library or CSS reset. |
| Tooltips / tabs | Existing labeled controls, native titles and `AnimatedTabs` retained; no new hover-only essential information. |
| Loading / empty / error | Existing `PageSkeleton`, `Skeleton`, `LoadingRegion`, `EmptyState`, `ErrorState` and access-failure surfaces retained; form failures stay with the draft. |
| Status / progress | Existing `StatusBadge`, `QuotaProgress`, seating capacity meter; report budget utilization uses actual data and numeric text. |
| Upload | Existing event photo, Studio upload, media and ticket-artwork controls retained; no upload or media entitlement contract changed. |
| Context menu | Guest disclosure actions retain keyboard/Escape/focus behavior and gain viewport positioning, scroll containment and action-error feedback. |

Obsolete guest inline editor and its implementation-only tests/styles were removed
after checking consumers. Its behavior is covered by dialog and browser tests.

## Evidence

All captures are real browser renders with explicitly synthetic HTTP data and
existing shipped assets. They are not production screenshots or owner acceptance.
The baseline was served from the exact checkpoint through a read-only Vite loader;
working files were not reset to make before images.

| Surface | Before | After |
| --- | --- | --- |
| Guests | [Checkpoint](evidence/v4-1/before-guests.png) | [Shared collection](evidence/v4-1/after-guests.png) |
| Reports | [Checkpoint](evidence/v4-1/before-reports.png) | [Financial workspace](evidence/v4-1/after-reports.png) |
| Ticket designer | [Checkpoint](evidence/v4-1/before-tickets-design.png) | [Ticket silhouette and full preview](evidence/v4-1/after-tickets-design.png) |

[Guest dialog](evidence/v4-1/after-guest-dialog.png) and
[actual four-page A4 PDF](evidence/v4-1/report-print.pdf) provide additional proof.
Local `output/modernization/` retains dark EN/mobile KM captures, exported ticket,
filtered CSV, raw logs, template parity, timing, print-layout data and earlier
failures. The ticket image mentioned in the brief was not present among the
attachments; the supplied attachment contained text only. The ticket follows the
written direction using shipped art; exact matching to that unavailable image
has not been verified.

Protected source paths, global theme/token styles and template assets have no
changes relative to the checkpoint. Rendered floral-gold and silk-heritage samples
match before/after pixels once fonts/renderers are ready. One Celestial capture
differed by 65 of 921,600 pixels, with a maximum channel difference of 2/255;
other repeated captures matched exactly. The final measured comparison is
retained in `verification.json`. This is three previews, not all template states.

## Verification

Final command outcomes are recorded in `evidence/v4-1/verification.json`.
The clean final run passed **2,003 unit tests in 262 files** and **8/8 Chromium
browser scenarios**. ESLint, dependency analysis, production build and whitespace
checks exited 0. Historical failed runs below are retained as corrective evidence.
Commands run from `apps/frontend-user` unless otherwise indicated:

```powershell
$env:RAYON_NUM_THREADS='1'
$env:UV_THREADPOOL_SIZE='2'
$env:NODE_OPTIONS='--max-old-space-size=768'
node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=json --outputFile=../../output/modernization/vitest-final-green.json
node node_modules/eslint/bin/eslint.js src tests/e2e/modernization.spec.js tests/e2e/support/modernizationFixtures.js playwright.modernization.config.js
npm run analyze:deps
$env:NODE_OPTIONS='--max-old-space-size=1024'
node node_modules/vite/bin/vite.js build
node node_modules/@playwright/test/cli.js test --config playwright.modernization.config.js
# Repository root
git diff --check
node output/modernization/inspect-pdf.mjs
```

The browser suite exercises failed-save recovery, repeated entry, dirty dismissal,
focus restoration, duplicate suppression, contributor identity retention, selected
collection contracts, actual QR decoding in preview and exported PNG, scoped Axe,
dark surfaces, CSV and print visibility. The five main surfaces run at all 13
requested widths (320 through 1920); dialogs also run at 320×480, 667×375,
390×360 and 1.25 zoom. This does not assert an exhaustive 13-width matrix for
every retained route. Axe is a scoped automated check, not complete WCAG
certification. Real mobile keyboards, touch hardware, camera scanning and live
backend/payment services were not exercised.

PDF.js rendered the generated PDF's first and final pages for inspection, after
an actual blank-print defect exposed conflicting visibility specificity. The
corrected rules show document contents, white margins, readable Khmer, totals,
repeated headers and page counters. The first rejected baseline captures showed
lazy loading and were recaptured after the actual template roots/fonts were ready.

Earlier unconstrained Windows processes exhausted memory. Bounded workers/heaps
and sequential builds recovered. Early unit failures expected removed inline
editors or old Save labels; those tests were updated to exercise the new workflows.
A read-only guest-action regression was fixed and its 8-test focused rerun passed.
An earlier collection sweep recorded 1,983 passing and 20 failing tests when the
attendance search migration removed an icon import still used by scanner/empty
states. Restoring that import made both affected attendance files pass (20/20).
The team tests passed 10/10, including role retry/identity and one-time code guards.
Raw failures include `Unable to find role="heading" and name "Owned wedding"`
from `checkIn.persistence.test.jsx`; stack traces are retained in
`vitest-release.json` and the final focused result in `vitest-attendance-final.json`.
The independent mobile reviewer found a custom contributor name disappearing
when leaving the field; the shared select now commits the typed draft immediately,
and the natural entry/save/search recheck passed. These historical failures remain
in local logs rather than being presented as passing runs.

Timing is local production-preview readiness with synthetic HTTP and warm caches,
recorded in `production-preview-timing.json`; it is not field Core Web Vitals or a
60fps certification. No dependencies were added. No production deployment,
workflow dispatch or CI polling was performed. Publishing the authorized commit
can run GitHub's existing push workflows; their outcomes are outside this handoff.

## Skills and research

The canonical `DESIGN.md` integration matrix and every listed collection's
description were considered at planning and review. Focused phases observed the
one-primary/two-support maximum: Koupreng Premium UX with Frontend Design/UI/UX
Pro Max for components; Emil design engineering with animation-performance and
Koupreng guidance for motion; Impeccable for Operate polish; Oil UI for independent
visual/UX review; Koupreng QA with Playwright/Oil UI for verification. Original
third-party skills were not modified.

- **Frontend Design / UI/UX Pro Max:** incumbent forest, ivory and gold identity,
  Khmer type, grouped fields, restrained dense operations and responsive actions.
- **Emil:** composited emblem motion, brief feedback and reduced motion. No
  claim of measured 60fps or studied unviewed reference animations.
- **Impeccable:** context/craft-floor/polish and a single changed-source detector
  pass (`[]`); the detector is not a visual quality score.
- **Oil UI:** independent rendered review and mobile gift walkthrough. Findings
  corrected KHR rounding, guest density, ticket clipping, search padding, channel
  grouping and typed-name loss. Review judgments do not replace owner acceptance.
- **GStack:** design-review guidance was consulted. Its Aside-specific runtime
  was not available through this host; actual local Playwright checks provide the
  stated browser evidence. No complete GStack runtime audit is claimed.
- **Awwwards companion/MCP:** index status was reachable but had zero sites and
  HTTP 403 indexing failure. No unavailable reference evidence was inferred.
- **Taste Skill:** operational craft was considered; a marketing scaffold or
  entirely new visual grammar would conflict with this continuation's boundaries.
- **Brand Identity:** retained logo, type and palette; no identity-kit replacement.
- **Stageshow:** faux-product demos are inapplicable to live record-management UI.
- **Dimensional Drawing / Motion:** drawing sheets and films are inapplicable to
  the requested working application and exports.

The [existing ten-library decisions](../frontend-user-v2/04-motion-reference-research.md)
were rechecked against current consumers: Animate UI timing, Lightswind focus,
Kokonut compact controls, Untitled spacing and shadcn dialog behavior inform
original implementation; Badtz, React Bits, Aceternity, Magic UI and Skiper remain
selective references rather than new dependencies. Existing licensed vendor
components are retained. No third-party source/assets were copied in this batch.

Public research included [60fps.design](https://60fps.design/),
[Laws of UX](https://lawsofux.com/), [shadcn Dialog](https://ui.shadcn.com/docs/components/dialog),
[Motion accessibility](https://motion.dev/docs/react-accessibility), React Bits,
Magic UI, Aceternity, Mobbin, 21st.dev and SweetAlert2's public presentation.
The owner's follow-up excludes SweetAlert2; the existing Motion library supplies
alert animation. Actual print counters use the browser facility described by
[Chrome](https://developer.chrome.com/blog/print-margins); PDF rendering was
inspected with [PDF.js](https://mozilla.github.io/pdf.js/web/viewer.html).

Owner review of the supplied evidence and real-device/live-service validation
remain open. No premium-quality score or production-readiness approval is claimed.
