# Engagement Elegance — design and handoff

Publication integration, 9 December 2026: the GitHub `main` branch already
contains migrations V60–V67. The published registration is therefore a new
`V68__register_engagement_elegance_template.sql`, with the original SQL content
preserved. References to V60 and earlier test results below describe the original
local checkout. Its files and database history were preserved separately; that
local database requires a separate reconciliation before use with current main.
See `docs/qa/local-main-publication-2026-12-09.md` for current integration checks.

Built 8 December 2026 for the engagement invitation request. This is a bounded new
template, not a claim that the full UX/UI master program is complete.

## Preview and editing

- Demo: `/templates/engagement-elegance/demo`.
- Embedded editor preview: `/templates/engagement-elegance/preview` with the existing
  trusted preview session parameters. The cover starts closed; the editor controls
  it with `TOGGLE_GATE`.
- Stable code: `engagement-elegance`; preset: `ENGAGEMENT_ELEGANCE`.
- Layout and behavior: `apps/frontend-user/src/features/templates/layouts/EngagementElegance/EngagementEleganceLayout.jsx`.
- Scoped styling: `engagement-elegance.css` in the same directory.
- Tokens, cover and section manifest: `template.json` in the same directory.
- Demonstration text and media: `apps/frontend-user/src/features/templates/data/engagementEleganceTemplate.js`.

The visual direction uses porcelain (#f5f7f3), forest (#25463c), champagne
(#96713c), sage (#e3e9df), and muted green (#57675d). Local Cormorant Garamond,
DM Sans, Moul and Kantumruy Pro provide the Latin/Khmer pairing. Original SVG
rings and paper artwork live in `public/invitations/engagement-elegance/`.
The preview SVG is also provided in the admin public directory because the admin
catalog displays relative thumbnail paths on its own origin.

The opening joins two rings, lifts the paper, and reveals the couple. It lasts
1.05 seconds and has an immediate skip, replay, and reduced-motion path. The
hero enters once; there are no continuous particle loops or additional animation
dependencies. Shared cover media, program/calendar, gallery modal, branding,
music control and real RSVP children retain the application's existing contracts.

Sample names, date, venue and photographs are demonstration content. Photos reuse
the existing local Khmer Floral Gold `romantic-01`, `romantic-03`, and
`romantic-04` files; no new stock imagery or music was downloaded. Their existing
project provenance applies. Owner invitations render authored media, and blank
messages/media stay blank. No demo soundtrack is played. No RSVP submission is
fabricated by the template.

## Catalog integration and remaining environment step

`V60__register_engagement_elegance_template.sql` registers a new free MINIMALIST
design for `ENGAGEMENT` with KH/EN/BOTH language compatibility. It obtains its
numeric ID from the database, does not overwrite an existing Admin template,
and does not change existing invitations. Registry aliases and capabilities
were added without repointing another renderer.

The migration was tested in an isolated H2 database in MySQL mode, including
repeated execution and preservation of an existing Admin record. At the initial
design handoff the backend was unavailable. The subsequent startup correction
successfully applied V60 through normal Flyway startup on the configured local
MySQL database. The public API now returns the active engagement template with
KH/EN/BOTH compatibility. An actual create/publish/RSVP journey remains unverified.
The demo also works independently through the existing static demonstration lookup.

Startup correction: the new, unapplied registration was moved from V52 to V60
after read-only inspection confirmed older local migrations already used 52–59.
The Windows/WSL runner now executes `clean spring-boot:run` so generated SQL from
other checkouts cannot remain on Flyway's classpath. Applied history was not edited.
See `docs/qa/engagement-elegance-startup-fix.md` for current verification.

## Route and state coverage

| Surface | Evidence |
| --- | --- |
| Demo, closed and open | Edge browser checks, Khmer/English, 320/390/768/1440px, no horizontal overflow |
| Animation and reduced motion | Real browser opening completion; immediate reduced-motion opening and focus transfer; unit skip/timer test |
| Calendar | Downloaded ICS has `DTSTART:20270214T020000Z`, matching 09:00 in Phnom Penh |
| Gallery | Actual modal navigation, Escape dismissal, focus restoration; images loaded before screenshots |
| Directions | Correct Google Maps URL; no external navigation or message dispatch |
| Embedded preview | Actual parent/iframe handshake, trusted edits and gate toggles; incorrect session ignored; long names reflow |
| Owner draft | Unit coverage through `draftToTemplate` and `buildTemplateContent`; authored names/message retained; no sample venue/media leakage |
| RSVP and visibility | Real authorized child rendered; disabled sections and removed gallery honored; no fake success state |
| Catalog/entitlements | Existing regression tests plus actual allocated ID mapping; server premium/price fields remain authoritative |
| Published invitation | Shared public adapter retained; no live publication or RSVP submission performed |

## Commands and observed results

From `apps/frontend-user`:

```powershell
npx vitest run src/features/templates/layouts/EngagementElegance/EngagementEleganceLayout.test.jsx src/features/templates/registry/templateRegistry.test.jsx src/features/templates/templateResolution.test.js src/features/templates/model/catalogPolicy.test.js src/features/wedding-builder/utils/draftToTemplate.test.js
```

PASS: 39 tests across 5 files; final run 3.69 seconds.

```powershell
npx eslint src/features/templates/layouts/EngagementElegance/EngagementEleganceLayout.jsx src/features/templates/layouts/EngagementElegance/EngagementEleganceLayout.test.jsx src/features/templates/data/engagementEleganceTemplate.js src/features/templates/data/templatesData.js src/features/templates/registry/templateRegistry.js src/features/templates/registry/templateCapabilities.js
```

PASS: exit 0, no warnings or errors on the final run. An initial hook dependency
warning was corrected by using the stable pause callback.

From the repository root:

```powershell
npm --prefix apps/frontend-user run build
mvn -f apps/backend/pom.xml test '-Dtest=FlywayMigrationVersionTests,TemplateCatalogServiceTests,TemplateRecommendationServiceTests'
mvn -f apps/backend/pom.xml test '-Dtest=EngagementEleganceMigrationTests,FlywayMigrationVersionTests'
node scripts/qa/review-engagement-elegance.mjs http://127.0.0.1:4173
git diff --check
```

- Build PASS, final build 3.55 seconds. Saved output: `output/engagement-elegance/build.log`.
- Backend catalog/version tests PASS: 10 tests, 12.024 seconds.
- Seed execution/version tests PASS: 3 tests, 16.812 seconds. The version test is
  repeated between these commands; there are 12 distinct backend tests in total.
- Production browser review PASS, 26.3 seconds: all four viewport sizes, both
  languages and all 16 accessibility scans have zero reported violations using
  WCAG 2 A/AA, WCAG 2.1 AA and axe best-practice tags. No browser page errors.
- `git diff --check` PASS. Admin/user preview SVG SHA-256 hashes match.

The browser review ran against `vite preview`, started using:

```powershell
npm --prefix apps/frontend-user run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Before evidence: `output/engagement-elegance/before/unregistered-desktop.png`.
Final screenshots and machine-readable results:
`output/engagement-elegance/after/cover-<width>-<locale>.png`,
`open-<width>-<locale>.png`, and `browser-review.json`.

Initial browser attempts using bundled Chromium failed because its executable
is missing; installed Microsoft Edge worked. An initial axe invocation required
an explicit browser context; the harness was corrected. The first full review
found timeline text contrast at 4:1 on tablet; removing inherited opacity fixed
it. That failed report is retained as `browser-review-first-failure.json`.
A subsequent review expected an embedded cover to start open; the test was
corrected to issue the editor's real gate command. That report is retained as
`browser-review-preview-fixture-failure.json`. Final production review passed.

The new lazy layout chunk is 5.94 kB gzip and scoped CSS 4.09 kB gzip. Local,
unthrottled Edge LCP observations for the final production run range from
728–888ms; these are lab observations, not mobile-network or real-device
performance certification. No iOS/Android in-app browser or persistent MySQL
integration certification is claimed.

Unrelated pre-existing Admin source edits were preserved. No commit, push,
deployment, existing migration rewrite, or external message was performed.
