# Engagement template startup correction — 8 December 2026

Historical local verification. For GitHub publication on 9 December 2026,
the registration was added as a new V68 migration because current main already
uses V60–V67. The original checkout, its applied V60 file, and database history
were left unchanged. Current integration verification is recorded in
`docs/qa/local-main-publication-2026-12-09.md`; the database used below was not
validated against current main and needs separate reconciliation before use.

The reported startup failed because Flyway found two V52 migrations in
`apps/backend/target/classes/db/migration`. The payment migration and V53–V59
were generated resources from an older checkout, absent from current source.
The initial source-only uniqueness test did not detect those files.

Read-only inspection confirmed that the recovered local schema already applied
payment V52 and V53–V59. The newly created engagement migration had not applied.
Only that new migration was renumbered to **V60**; its test and handoff reference
were updated. Existing applied SQL and Flyway history were not modified.
Copies of stale generated resources were retained outside the classpath in
`output/engagement-elegance/stale-migrations-before-clean/` before cleanup.

The Windows and WSL branches in `scripts/maintenance/dev/dev.ps1` now invoke
`clean spring-boot:run`. Maven's ordinary resource copy leaves obsolete SQL in
`target/classes`; cleaning generated output prevents Flyway from running SQL
that is absent from the active checkout. The existing local ignore-missing
setting and checksum validation were preserved.

`FlywayMigrationVersionTests` now checks that runtime migration resources match
the current source set, including duplicate resource detection. This guards the
actual Flyway classpath rather than relying solely on source filenames.

## Verification

Commands run from the repository root:

```powershell
mvn -f apps/backend/pom.xml test '-Dtest=FlywayMigrationVersionTests'
```

Expected failure before cleanup: 2 tests, 1 failure. The new check reported
`Runtime migrations differ from source. Run Maven clean to remove stale resources from another checkout.`
Duration: 14.402 seconds. Full failure output:
`output/engagement-elegance/stale-runtime-regression.log`.

```powershell
mvn -f apps/backend/pom.xml clean test '-Dtest=FlywayMigrationVersionTests,EngagementEleganceMigrationTests,TemplateCatalogServiceTests,TemplateRecommendationServiceTests'
node --test --test-name-pattern='Windows launcher|Windows dev runner|frontend dev startup' scripts/qa/config-regression.test.mjs
```

PASS: 13 backend tests, zero failures/errors/skips, 26.515 seconds.
PASS: 3 launcher checks, zero failures, 0.567 seconds.
Backend test log: `output/engagement-elegance/startup-fix-tests.log`.

```powershell
.\run-local-stack.ps1 -SkipInstall -NoNgrok
```

PASS: actual Windows launcher completed all readiness checks and was left
running. It cleaned generated output, compiled the backend, and applied the
current migration set through V60 on the configured development MySQL schema
`koupreng_db`, which was initially empty. It then started both frontends.
No data from the separate recovered schema was copied, reset, or modified.

Read-only probes at 23:09 Asia/Bangkok:

- `http://127.0.0.1:8080/actuator/health/readiness`: HTTP 200.
- `http://127.0.0.1:5173/`: HTTP 200.
- `http://127.0.0.1:5174/`: HTTP 200.
- `/api/v1/templates/slug/engagement-elegance`: ACTIVE, ENGAGEMENT,
  KH/EN/BOTH compatibility, actual database ID 8.
- MySQL V60 history entry: successful. Recovered-schema V52–V59 checksums and
  success flags matched the values inspected before the fix.

Evidence: `output/engagement-elegance/startup-verification.json` and
`migration-history-verification.txt`. `git diff --check` passed.

The first read-only history query found no Flyway table in the initially empty
configured schema; the recovered-schema inspection then established the reserved
versions. An attempted PTY launch was refused by the execution environment;
the normal non-PTY launcher worked. Maven printed repository metadata HTTP 401
warnings but still built and started successfully. These warnings were not the
Flyway failure. WSL execution was not available for a live check; both command
branches received the same clean-build correction.

No database history repair, checksum change, disabled validation, commit, push,
production deployment, or external messaging was performed. Unrelated source
changes were preserved.
