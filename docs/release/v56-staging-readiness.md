# KOUPRENG V5.6 staging readiness and production validation

**Decision — NOT READY.** The Windows rehearsal verified the current main builds and the repaired landing assertions. The owner confirmed there is no deployed staging target. The deployment profile, payment isolation, infrastructure, credentials, and owner approval are pending. Deployment status is **NOT DEPLOYED — APPROVAL REQUIRED**. Visual acceptance is **OWNER_VISUAL_ACCEPTANCE_PENDING**.

The official repository is [KoeurngVireakk/Koupreng-invitation_project](https://github.com/KoeurngVireakk/Koupreng-invitation_project). At the local audit checkpoint, main and origin/main resolved to `d7b87135f93e96f91f5f0795d4c568c87acf9a2c` after fetch. The primary checkout and existing worktrees were left to their owners. V5.6 work is in `D:/koupreng-v56-readiness` on `qa/v56-staging-readiness`. Git worktree isolation avoided staging or stashing existing work. The rehearsal used synthetic payments and Telegram mocks. Deployment remains subject to separate approval.

The V5.6 patch covers six files. The marketing Playwright spec, staging-plan checker and its tests, and the three release reports are the complete patch. Application runtime source, Flyway migrations, and the V5.2 test file match the tested main commit.

## P0 progress

- Verified PR #58 merged at `570f3173873c031c339b24f1a783dc8d88a425d9` from `b2cebefd5786c43b1fc8eef4d6ae8874ce035396`. It is an ancestor of current main. All 28 paths introduced or changed by V5.5 are identical at the merge and current main. The later main commit includes unrelated Frontend User changes. [V5.5 pull request](https://github.com/KoeurngVireakk/Koupreng-invitation_project/pull/58)
- Current main's CI finished successfully with 11 successful jobs. CodeQL completed for four languages. The newer main run executed the browser contract job with 191 passing cases, 12 critical journeys, 44 route smoke cases, 92 combined Studio/template/guest/ticket cases with two skips, and four mobile purchase cases. It also completed the reporting verification. [CI run 46801284753](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46801284753) ? [CodeQL 46801284758](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46801284758)
- The merge CI run had 10 successful jobs and one canceled Browser E2E job. The raw logs place the cancellation at the cross-engine step. The preceding PR run had 11 passing jobs. The fresh local equivalent on current main returned 191 passed in 7.5 minutes. [Merge CI run 46800107694](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46800107694) ? [Canceled job 143186256171](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46800107694/job/143186256171) ? [PR run 46798172228](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46798172228)

### Landing tests

| Original test | Before on current main | Repair and after |
| --- | --- | --- |
| `real invitation opens on demand and keyboard FAQ works with reduced motion` | Both profiles failed on the missing `.kfg-invitation` inside the hero frame. The slug fixture returned 404, which the demo correctly treats as unavailable. Supplying a valid slug exposed another stale assertion requiring zero frames. Since V5.1, a passive inert frame renders the actual first page. `HomeFeature.test.jsx` verifies that behavior. | A slug-specific fixture supplies the active Khmer Floral Gold design without extending the fixture collection. The test now verifies a passive inert frame, keyboard opt-in, the production iframe URL, readiness, rendering and opening the envelope, Escape and restored focus, and keyboard FAQ under reduced motion. Desktop and mobile both passed. |
| `broken images and 200 percent CSS zoom preserve readable actions` | Both profiles failed because the legacy Silk portrait interruption never affected the current Khmer Floral Gold hero, and `.kp-photo-fallback` is retired. The first-page cards now use responsive WebP posters. | Intercepts both sizes of current Khmer Floral Gold and Silk Heritage posters and requires a 404 for each. Verifies the two visible fallbacks and correct card destination, no horizontal page overflow at CSS zoom 2, keyboard activation and actual catalog navigation. Desktop and mobile both passed. |

The original V5.2 hero recovery test at `v52-independent-audit.spec.js:107` remains unchanged. In the combined baseline it passed on desktop. Running it under Pixel 7 revealed a test-harness scope mismatch. The first device figure is the inert page preview, while the mobile failure and retry controls are mounted in the dialog. The added mobile case verifies failed image and retained poster, no ready frame, retry through a working iframe, and close/focus restoration in the dialog. It passed on Pixel 7. Its desktop instance is skipped because the desktop V5.2 test covers the inline surface.

## P1 staging audit and implementation

| Area | Current source and rehearsal outcome | Readiness gate |
| --- | --- | --- |
| Frontend | Docker builds use Node 22, Vite and unprivileged Nginx. Both bundles built locally. Same-origin API and valid stage canonical links depend on build inputs and an isolated edge. | Stage-specific origins, direct refresh, headers, caching, compression, no indexing, asset maps and private error reporting need target verification. |
| Backend | Java 25 container and multi-profile Spring Boot. Dev Compose starts the dev profile. The production profile enables HTTPS/HSTS, WAF, a database TLS configuration check and fail-closed rate limiting. The backend exposes Actuator health/info/Prometheus subject to gateway/network restrictions. | Qualify the actual stage profile, readiness, right-sized pools and timeouts, log redaction, monitored graceful shutdown and private Actuator. Do not turn production defaults into a fixture payment profile. |
| MySQL | Compose and the current MySQL CI service jobs use `mysql:8.0`. Oracle specifies MySQL 8.4+ for Connector/J 26.10.0. Local verification used a separate MySQL 8.4.9 data directory bound only to loopback after confirming the server and schema identities. | Pin a supported 8.4 release on the selected stage and add a matching CI lane or migrate existing CI deliberately. Preserve Flyway versions, use separate runtime/migration identities, validate TLS and rehearse the actual stage snapshot. [Oracle release notes](https://dev.mysql.com/doc/relnotes/connector-j/en/news-26-10-0.html) |
| Redis | Dev Compose uses private Redis 7.4. Auth cache uses a bounded TTL and invalidates on commit, with DB fallback. Production rate limiting has its own fail-closed configuration. | Stage credentials, ACLs, TLS, instance/namespace isolation, eviction/persistence policy and real outage behavior remain unverified. |
| Media and auth | Repository has local volume and Cloudinary configuration. Backend tests cover media ownership, principal and cookie boundaries. Proxy caching and forward-header trust depend on host setup. | Separate media, test protected reads through the real proxy, inspect logging and deletion behavior, enforce upload maximums, and verify CDN cache/CORS. |
| TLS and proxy | Dev Compose bypasses DB TLS. The gateway accepts forwarding headers, and the example host config exposes health. Admin streaming has an unbuffered proxy route. | Establish a trusted ingress path with DNS/TLS ownership, clean client headers, no public metrics, private-response cache bypass and authenticated origin access. Keep production DNS and configuration out of the stage changes. |
| Payment and Telegram | The production validator expects static approved PayWay links, and repository defaults and seeded payment plans can reference a live merchant. Dev Compose expects a Telegram token. Local checks used fixture payment records and Python Telegram mocks. | Build and verify effective stage fixture-only payment routing, seeded link isolation and blocked external egress. Keep Telegram disabled or on a private mock. These are blockers for a remote rollout. |
| Preflight | Added a read-only checker for an explicit deployment plan. It rejects reused declared resources, mismatched modes and unsupported database version. Seven tests passed, and a missing plan exited 1. | Supply real non-secret resource identifiers and verify actual configuration independently. The checker does not contact infrastructure or authorize deployment. |

## P2 regression, visual and performance evidence

The [test matrix](v56-staging-test-matrix.md) maps the executed checks and outstanding stage checks. Local traces contain synthetic fixtures and stay out of Git. Local timings have no WAN, stage TLS or external services. Record actual target latency and resources before production review.

The owner's local evidence index at `D:/koupreng-v56-evidence/README.md` covers all five surfaces with 20 representative captures across desktop and mobile, Khmer and English, and light and dark. It includes before/after traces as screenshots for the landing checks. A focused six-tab Studio run obtained the two desktop captures after the initial capture harness timed out. The dark Khmer Studio guest-experience control labels appear low-contrast in the capture. Verify them in the owner review and repeat the incomplete scoped accessibility checks. Owner acceptance still requires manual review.

## Reproduction commands and outcomes

Run the frontend replay from `apps/frontend-user` after both `npm ci --no-fund` runs and `npm run build` runs. The builds used Node 22 and the loopback User build URLs. Playwright CLI commands used `node ./node_modules/@playwright/test/cli.js` rather than a global install.

```powershell
git fetch origin --no-tags
git rev-parse origin/main
git merge-base --is-ancestor 570f3173873c031c339b24f1a783dc8d88a425d9 origin/main
gh run list -R KoeurngVireakk/Koupreng-invitation_project --branch main --limit 5 --json databaseId,headSha,status,conclusion,workflowName,url
gh run view 46801284753 -R KoeurngVireakk/Koupreng-invitation_project --job 143189617275 --log
node ./node_modules/@playwright/test/cli.js test --config=playwright.batch12.config.js --workers=2 --retries=0
node ./node_modules/@playwright/test/cli.js test tests/e2e/critical-routes.spec.js --workers=2 --retries=0 --reporter=list
node ./node_modules/@playwright/test/cli.js test tests/e2e/route-smoke.spec.js --workers=2 --retries=0 --reporter=list
node ./node_modules/vitest/vitest.mjs run src/features/templates/registry/phase12ContractMatrix.test.jsx --maxWorkers=1
node ./node_modules/@playwright/test/cli.js test tests/e2e/guest-workspace.spec.js tests/e2e/studio-tickets.spec.js tests/e2e/next-studio-ux.spec.js tests/e2e/phase12-matrix.spec.js --workers=2 --retries=0 --reporter=list
node ./node_modules/@playwright/test/cli.js test tests/e2e/next-studio-ux.spec.js tests/e2e/phase12-matrix.spec.js --project=desktop-chromium --grep 'six Studio tabs retain|contextual Premium video offers|the-digital-yes-wedding approved bilingual' --workers=1 --retries=0 --reporter=list
node ./node_modules/@playwright/test/cli.js test tests/e2e/package-purchase-ux.spec.js --project=mobile-chromium --workers=2 --retries=0 --reporter=list
node ./node_modules/@playwright/test/cli.js test tests/e2e/v52-independent-audit.spec.js --project=desktop-chromium --grep 'live hero preview rejects' --workers=2 --retries=0 --reporter=list
node ./node_modules/@playwright/test/cli.js test tests/e2e/marketing-landing.spec.js tests/e2e/v52-independent-audit.spec.js --grep 'real invitation opens on demand|broken images and 200|live hero preview rejects' --retries=0 --workers=2 --reporter=list
node ./node_modules/@playwright/test/cli.js test --config=test-results/v56-focused.config.mjs tests/e2e/marketing-landing.spec.js --grep 'real invitation opens on demand|broken images and 200|mobile landing dialog' --retries=0 --workers=2 --reporter=list
```

The penultimate command ran before editing. The last command used a temporary derivative of the checked-in config with ports 4263/4264 because the local replay owned 4173/4174. Use the stock config with free ports for routine reproduction. The final attachment run repeated that command with one worker and passed 5 with a compact-only desktop skip. The default raw trace paths were redirected to isolated folders. `PHASE12_WRITE_MATRIX=true` was set for the template contract pass.

| Windows local replay | Actual outcome |
| --- | --- |
| Three-engine release contracts | 191 passed in 7.5 min. |
| Critical and all-route smoke | 12 and 44 passed, respectively. |
| Template locale and renderer unit contract | 24 passed. Two more unit files covering the Home and poster contracts passed all eight tests. |
| Guest, Studio, ticket and locale browser group | 89 passed, 3 failed and 2 skipped on the first no-retry run. The three desktop failures were two Studio iframe readiness timeouts and Digital Yes still displaying its loading state at the assertion. All three passed in a fresh one-worker desktop rerun with zero retries. The current GitHub Linux run completed the same group with 92 passed and 2 skips. |
| Mobile package flows | 4 passed. |
| V5.2 recovery, Desktop Chrome | 1 passed in the dedicated replay. The untouched baseline test has a separate mobile locator mismatch recorded above. |
| Landing fixes and mobile recovery | 5 passed, 1 compact-only skip on Desktop Chrome. The two original tests ran in both projects. |
| Admin reporting | `AdminReportingTests` passed 19. The browser report and workspace scripts both exited 0 with zero page errors. `node scripts/qa/admin-reporting-browser.mjs`, `node scripts/qa/admin-reports-workspace.mjs` and `python scripts/qa/inspect-admin-reporting-pdfs.py` were the exact report checks. Native workbook/CSV checks and all three PDFs passed independent inspection. The 5-, 21- and 18-page PDFs retained selectable Khmer text with zero outside-paper blocks. |
| Local configuration and policies | `node --test scripts/qa/config-regression.test.mjs scripts/qa/security-policy.test.mjs` passed 7. Compose interpolation was checked with fixture variables. Runtime Docker and Redis remained unavailable. |

The relevant landing test, hero, first-page stage and demo-route source were compared with the V5.5 merge and matched before test edits. A second independent on-device build of the older merge was not run. The current-main builds also include later V5.3 changes.

Backend commands ran from `apps/backend`. Set `RUN_FLYWAY_INTEGRATION=true` for database tests. Set `RUN_RSVP_PERFORMANCE=true` with `rewriteBatchedStatements=true` and an `RSVP_PERFORMANCE_OUTPUT` file for the benchmark. Set the documented `FLYWAY_TEST_DB_URL`, `FLYWAY_TEST_DB_USERNAME` and `FLYWAY_TEST_DB_PASSWORD` only from the disposable fixture configuration.

```bat
mvnw.cmd --batch-mode dependency:tree -Dincludes=com.mysql:mysql-connector-j
mvnw.cmd --batch-mode -Dtest=FreshDatabaseMigrationTests,MigrationUpgradeMySqlTests,PaymentEvidenceIntegrityMySqlTests,AuthIntegrityMySqlTests,MediaIntegrityMySqlTests,SubscriptionIntegrityMySqlTests,Phase7CollaborationMySqlTests,Phase9MediaMySqlTests,Phase15PublishingAccessMySqlTests,RsvpSummaryPerformanceMySqlTests,ProductionSecurityValidatorTests,CookieCsrfSecurityTests,UserAuthCacheServiceTests,UploadSecurityFilterTests,PaymentConfirmationSecurityTests,AuthEndpointSecurityTests,InvitationAccessSecurityTests,AdminReportingTests test dependency:tree -Dincludes=com.mysql:mysql-connector-j
mvnw.cmd --batch-mode -Dtest=Phase7CollaborationMySqlTests,Phase9MediaMySqlTests,Phase15PublishingAccessMySqlTests,AuthRateLimitFilterTests,PublicRsvpRateLimitFilterTests,WafFilterTests test dependency:tree -Dincludes=com.mysql:mysql-connector-j
```

The dependency tree resolved `com.mysql:mysql-connector-j:26.10.0` and exited 0. The first exploratory MySQL 8.0 run had 57 passes and 40 errors. Several tests lacked the required `FLYWAY_TEST_DB_USERNAME`, and the three older suites require their recognized ownership URL. The MySQL 8.4.9 suite with the correct username passed 110 of 117 with seven ownership-guard errors in those three suites. Fresh MySQL startup and all five migration upgrade/validation cases passed. The targeted rerun used a separate server at the recognized `127.0.0.1:3416/phase7_disposable` location with `RUN_PHASE7_MYSQL=true`. It passed 38 of 40 with two opt-in cases skipped. The guard was preserved.

The SQL rehearsal used a single-transaction logical dump off an isolated MySQL 8.4.9 test schema, followed by import into an empty, separate restore schema. The 123,954-byte dump took 1.206 s and the restore 7.458 s. Both schemas contained 49 tables. The synthetic control row matched, and all 56 ordered Flyway version, checksum and success records matched. The SQL snapshot stays outside the repository. Local service accounts and storage differ from the future staging target.

Python commands used the existing project virtual environment with the isolated V5.6 working directory. In `apps/telegram-bot`, `python -m ruff check .`, `python -m pytest -q`, `python -m bandit -q -r main.py start.py` and `python -m compileall -q main.py start.py tests` passed. At repository root, `python -m pytest -q scripts/qa/test_telegram_webhook_gateway.py` passed 15 mock webhook cases. The app suite passed 112 with a pre-existing Starlette TestClient deprecation warning. Neither suite was connected to Telegram.

## Local performance measurements

The transaction-scoped RSVP benchmark passed on MySQL 8.4.9 and Connector/J 26.10.0. It used a single worker, 10 warmups, 30 measured iterations and three rounds at each synthetic guest size under concurrent workstation activity. Old/current statement counts were 7/4 in every round. The 100,000-guest scenario measured median-of-round p50 of 1,566/687 ms, p95 of 3,117/1,745 ms and p99 of 4,152/2,051 ms. Current p95 ranged from 1,535 to 5,414 ms. The previous V5.5 timings came from a different environment, so use this round-to-round spread when interpreting the results. Measured values belong to a local DAO/service test and exclude HTTP or real user load.

In cold-cache Chromium at 1440×1000, using local fixture responses and three samples, median route readiness and maximum observed CLS were dashboard 1,884 ms / 0.018, budget 1,540 ms / 0.086, Studio 3,996 ms / 0.054, and template preview 2,480 ms / 0.0014. The current fixture-based dashboard request observations placed chart-engine bundles only on the dashboard among those routes. Two separate supplemental `excellence.spec.js` cases timed out before their assertions completed. Its capture and performance cases passed. The historical V5.3 evidence script captured landing and catalog, then timed out waiting for a `main` landmark on a later marketing route. These supplemental failures do not disappear from the local evidence.

Hosted latency, RPS, production capacity and field Core Web Vitals are **NOT MEASURED**. Rehearse data and asset rollback on actual staging and collect latency plus request failure rates before a production decision.

## P3 operations and owner handoff

Follow the [operations and rollback runbook](v56-staging-operations-and-rollback.md) once the provider, staging origins and deployable revision exist. That document contains the scope, required environment-variable names, gates, backup and rollback mechanics, verification, and the evidence required to request owner approval. Approval for a future exact staging deployment and the later visual review are both pending.
