# Local changes integrated for GitHub main — 9 December 2026

The user explicitly requested publishing their changed code to GitHub `main`.
The original checkout was at `53896aa7`, 178 commits behind the fetched
`origin/main` at `6717bfbc`. Integration was performed in the separate worktree
`D:/sana/Koupreng-publish-20261209`, on `codex/publish-local-20261209`.
The original checkout and its uncommitted files were left unchanged.

Follow-up: the user then requested "push everything to github". The remaining
artifacts and exact original source versions are included in a subsequent
publication. See `output/local-checkout-2026-12-09/README.md` and its hash manifest.
The exclusions described below apply to the initial code publication only.

## Included work and integration decisions

- Engagement Elegance renderer, data, assets, registry, capabilities, tests,
  review script, and the original handoff documents.
- Admin breadcrumb removal and removal of the catalog's new-template buttons,
  adapted to the current sidebar shell and catalog. Existing newer admin
  functionality and template editing were retained. The existing catalog test
  was updated to expect the removed button to be absent.
- The development runner's clean-build correction, runtime migration-resource
  regression check, and new Windows setup script.
- Existing Golden Residence registration and creative renderer behavior were
  preserved when resolving the three template integration conflicts.
- Generated browser snapshots, output logs, archives, screenshots, and scratch
  scripts in the original checkout were not selected for publication.

### Database history

Current GitHub main already contains V60–V67. The engagement registration is
added as a **new V68** in the publication worktree. Its SQL bytes match the
original local V60 exactly, SHA-256:
`206ceac2a63bd0697524188b73d6f748fffa8b5b0763b1ee66b546291b73fd3a`.
The migration test references V68. No existing migration on GitHub main was
modified, renamed, or deleted. The original local V60 file and the local
database were left unchanged.

The original local database has a different applied V60 identity, according
to its earlier handoff. It must be reconciled separately before it is used
with current main. No Flyway repair, database history mutation, startup against
that database, production migration, or deployment was performed here.

## Commands and observed results

Commands below ran from the publication worktree root unless a directory is
explicitly named. These are current results; older handoff counts remain
historical.

```powershell
git fetch origin main
git worktree add -b codex/publish-local-20261209 D:/sana/Koupreng-publish-20261209 origin/main
git apply --3way D:/sana/Koupreng-invitation_project/.git/codex-publish-20261209.patch
```

Fetch and worktree creation succeeded. The patch applied cleanly to the backend
test and runner, and reported conflicts in `templatesData.js`,
`templateCapabilities.js`, and `templateRegistry.js`. Both registrations were
retained when resolving those conflicts. Admin edits were adapted directly to
the current source instead of copying the old versions over the newer files.

In each of `apps/frontend-user` and `apps/frontend-admin`:

```powershell
npm.cmd ci --no-audit --no-fund
npm.cmd run build
```

Both installs and builds passed. User build: 11.88 seconds; admin build:
6.53 seconds. The user build warned about the unset local
`VITE_PUBLIC_APP_URL`, existing large chunks, and build plugin timings. No
production environment files were copied into this checkout.

From `apps/frontend-user`:

```powershell
npm.cmd test -- src/features/templates/layouts/EngagementElegance/EngagementEleganceLayout.test.jsx src/features/templates/registry/templateRegistry.test.jsx src/features/templates/templateResolution.test.js src/features/templates/model/catalogPolicy.test.js src/features/wedding-builder/utils/draftToTemplate.test.js src/features/templates/layouts/GoldenResidence/GoldenResidenceLayout.test.jsx
npx.cmd --no-install eslint src/features/templates/layouts/EngagementElegance/EngagementEleganceLayout.jsx src/features/templates/layouts/EngagementElegance/EngagementEleganceLayout.test.jsx src/features/templates/data/engagementEleganceTemplate.js src/features/templates/data/templatesData.js src/features/templates/registry/templateRegistry.js src/features/templates/registry/templateCapabilities.js
```

PASS: 44 tests in 6 files, 10.74 seconds; lint exit 0. Happy DOM logged that
external stylesheet loading is disabled for the existing Golden Residence
Google Fonts link; the tests passed.

From `apps/frontend-admin`:

```powershell
npm.cmd test -- src/layouts/AdminLayout.test.jsx src/features/templates/AdminTemplatesFeature.test.jsx
npx.cmd --no-install eslint src/layouts/AdminLayout.jsx src/features/templates/AdminTemplatesFeature.jsx src/features/templates/AdminTemplatesFeature.test.jsx
```

PASS: 9 tests in 2 files, 8.35 seconds; lint exit 0.

```powershell
mvn.cmd -f apps/backend/pom.xml clean test '-Dtest=FlywayMigrationVersionTests,EngagementEleganceMigrationTests,TemplateCatalogServiceTests,TemplateRecommendationServiceTests'
node --test --test-name-pattern='Windows launcher|Windows dev runner|frontend dev startup' scripts/qa/config-regression.test.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File ./setup-local-stack.ps1 -Help
node --check scripts/qa/review-engagement-elegance.mjs
git diff --check
git diff --cached --check
```

PASS: 16 backend tests, zero failures/errors/skips, 37.035 seconds. The new
registration runs idempotently in isolated H2 MySQL mode and preserves an
existing Admin record; runtime migration resources and source versions match.
Maven logged Lombok Unsafe and Mockito dynamic-agent warnings. PASS: 3 launcher
checks, 646.8865 ms; setup help, JavaScript syntax, and diff checks exit 0.
PowerShell's AST parser also reported zero errors in `setup-local-stack.ps1`
and `scripts/maintenance/dev/dev.ps1`. Staged path checks and common private
key/GitHub-token/AWS-key pattern checks found no matches.

Production browser verification:

```powershell
# From apps/frontend-user, for the duration of the review:
npm.cmd run preview -- --host 127.0.0.1 --port 4183 --strictPort
# From the worktree root:
node scripts/qa/review-engagement-elegance.mjs http://127.0.0.1:4183
```

The initial review exited 1 with `AssertionError [ERR_ASSERTION]: The input did
not match the regular expression /SUMMARY:Our engagement/` at the review
script's line 58. The local API supplies the seeded catalog title, `Engagement
Elegance / ពិធីភ្ជាប់ពាក្យប្រណិត`, whereas the static demo uses `Our engagement`.
The review script now unfolds ICS lines and accepts those two exact titles;
the exported date assertion was retained. No application behavior changed for
this fixture correction. The failed JSON remains locally at
`output/engagement-elegance/integrated-main-review/browser-review-calendar-fixture-failure.json`.

Final review PASS, 22.650 seconds: 320/390/768/1440px, Khmer and English,
16 axe scans with zero violations, no horizontal overflow or browser page
errors, calendar download, gallery navigation and focus restoration, animated
opening, and trusted iframe sync with wrong-session rejection. Local LCP
observations were 428–680 ms, without network or CPU throttling. Raw final
results and screenshots remain locally under
`output/engagement-elegance/integrated-main-review/`. These generated artifacts
are included by the subsequent "push everything" request. Original checkout
evidence remains at `output/engagement-elegance/after/`.

## Scope and limits

Primary skill: `koupreng-qa-release`; supporting guidance:
`koupreng-database-flyway` and the existing Playwright review workflow.
`DESIGN.md` was inspected. Its art direction, brand, motion exploration,
dimensional drawing, alternative UI, demo storytelling, external research, and
design collection workflows were inapplicable to this bounded Git publication
and merge task. Existing designs were retained; no new design phase was opened.

The full monorepo suites, live create/publish/RSVP submission, production
database migration, and deployment were not run. Admin source integration was
covered by targeted tests, lint, and build; no fresh authenticated admin visual
review is claimed. Publication uses a normal push to main, preserving remote
history, followed by comparison of the remote main SHA with the new commit.
