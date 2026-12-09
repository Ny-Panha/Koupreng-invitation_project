# Local startup recovery — 9 December 2026

The Windows stack failed after the merge because the configured development
database, `koupreng_db`, had already applied
`V60__register_engagement_elegance_template.sql`, checksum `-1232754423`.
Current main uses V60 for creative-template DDL, checksum `407447225`, and
registers Engagement Elegance at V68 with the original registration SQL.

The checksum failure caused the subsequent EntityManagerFactory, audit
repository, security-filter, and Tomcat errors. Maven's `BUILD SUCCESS` line
did not mean that the application had become ready. The launcher's readiness
check correctly rejected that failed application startup.

## Recovery performed

The original database and all 49 of its migration-history entries were left
unchanged. Recovery used a separate local schema,
`koupreng_db_main_20261209`, on the same localhost MySQL 8.0.44 instance.

1. Inspected the configured local endpoint and original history read-only.
   Confirmed that V52–V59 and the creative-template tables were absent.
2. Made a 76,460-byte transaction-consistent logical backup and copied all
   40 original tables into the new schema. Compared the copied records before
   making changes.
3. In the clone only, translated the engagement migration's identity from
   V60 to V68, changing its `version` and `script` fields. Its checksum,
   description, installation rank/time, and successful application were
   retained. The registration SQL is byte-identical to current V68 and the
   archived original source. No checksum was replaced with the creative
   migration's checksum.
4. Used the project's Flyway 12.4.0 runtime to apply the 16 missing official
   migrations, V52–V67, to the clone. Out-of-order execution was enabled for
   this recovery, matching the existing development configuration. Validation
   stayed enabled and Flyway clean was disabled.
5. Validated all 65 current migrations against their source filenames and
   checksums. Compared every original business record, using its original
   columns and primary key, with its counterpart in the migrated clone.
   No record mismatches were found across the 39 business tables. Rechecked
   all 40 original table checksums and its original migration history after
   application startup; the original database remained unchanged.
6. Updated only the ignored root `.env`: `DB_URL` now selects the recovered
   schema and `DEV_SAMPLE_DATA_ENABLED=false`. The latter prevents the dev
   initializer from rewriting existing demo account fields/passwords and
   invitation content on each restart. All other settings were preserved.

No applied SQL file, original database history, production database,
application source, or authorization behavior was changed. No blanket Flyway
repair, database drop/reset, disabled validation, or history baseline was used.

## Commands and observed results

The one-off recovery helpers, database dump, and private environment backups
are under `.git/local-flyway-recovery-20261209/`. They are local recovery
material and must not be published: the dump and environment backups contain
private data. The helpers have guards for this exact localhost schema,
original migration identity, and checksum; they are not general repair tools.

Commands actually executed from the repository root:

```powershell
mvn.cmd -q -f apps/backend/pom.xml dependency:build-classpath '-Dmdep.outputFile=D:/sana/Koupreng-invitation_project/.git/local-flyway-recovery-20261209/classpath.txt' '-DincludeScope=runtime'
python -X utf8 .git/local-flyway-recovery-20261209/recover.py prepare
java '@D:/sana/Koupreng-invitation_project/.git/local-flyway-recovery-20261209/java.args'
python -X utf8 .git/local-flyway-recovery-20261209/recover.py verify
python -X utf8 .git/local-flyway-recovery-20261209/recover.py switch
```

PASS: backup and clone, exact initial table copy, clone-only identity
translation, 16 migrations applied, Flyway validation of 65 migrations, and
post-migration record preservation checks. The verify command was run again
after full-stack startup and passed. Standalone migration output is saved
privately in `migration.log`; Flyway reported 0.759 seconds of migration
execution and successful validation afterward.

In `apps/frontend-user` and `apps/frontend-admin`, respectively:

```powershell
npm.cmd ci --no-audit --no-fund
```

PASS: 325 packages installed in 57 seconds and 258 packages in 56 seconds.
This synchronizes the original checkout's dependencies with the merged
lockfiles, including dependencies added by newer main commits.

Actual Windows launcher verification:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-local-stack.ps1 -NoNgrok -SkipInstall
```

PASS: the runner reached `ALL SERVICES RUNNING SUCCESSFULLY!`. Spring Boot
validated all 65 migrations, reported the schema up to date, and initialized
the JPA EntityManagerFactory successfully. Read-only HTTP probes returned:

| Probe | Result |
| --- | --- |
| `http://127.0.0.1:8080/actuator/health/readiness` | 200, `status: UP` |
| `http://127.0.0.1:5173/` | 200, HTML |
| `http://127.0.0.1:5174/` | 200, HTML |

The local configuration contains real Telegram credentials. A preflight
deliberately stopped before launch on detecting them. For verification only,
Telegram tokens, messaging features, and Telegram automatic settlement were
temporarily disabled. Once the stack passed readiness, the user's Telegram
settings were restored exactly in `.env`. The currently running processes
retain the disabled verification settings; a future normal launch loads the
user's restored settings. No Telegram worker or ngrok tunnel was started and
no external message was sent by this recovery.

The stack was left running. Startup output is private at
`.git/local-flyway-recovery-20261209/stack.log`. Existing non-blocking warnings
included Maven repository metadata HTTP 401 responses, Lombok Unsafe usage,
the configured MariaDB dialect against MySQL 8, and the development
out-of-order-mode notice. These did not prevent verified startup. No application
unit suite or production deployment was performed for this local database
recovery; verification used real MySQL migrations, record/hash comparisons,
Hibernate schema validation, and live launcher/readiness checks.

The first source-inspection command used a shell glob unsupported by ripgrep
on Windows; the subsequent inspection used `rg -g` and succeeded. This was an
inspection-command failure, not a migration or application test failure.

## Backup and rollback locations

- `original-database.sql`: complete private logical backup of the original
  database before recovery.
- `root.env.before`: private root configuration before any recovery change.
- `root.env.recovered`: recovered configuration, retaining the original
  messaging settings.
- `state.json`: original table counts, original-column/primary-key hashes,
  original table checksums, and verification state.

All paths above are relative to `.git/local-flyway-recovery-20261209/`.
The original `koupreng_db` is also still available and unchanged. Restoring
the old `DB_URL` selects that original database but also restores the known
V60 startup incompatibility with current main; it is not the recommended
development configuration.

Primary workflow: `koupreng-database-flyway`, with backend and QA guidance.
This is an environment/data recovery, not a UI phase or a production migration.
