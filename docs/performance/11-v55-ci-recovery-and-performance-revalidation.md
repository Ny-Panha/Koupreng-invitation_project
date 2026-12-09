# Koupreng V5.5 engineering recovery

## Repository and CI baseline

The official repository is `KoeurngVireakk/Koupreng-invitation_project`. The primary checkout was on `main` at `df6214223de418b43d9a4e09f9d7608bd2f99397`. After `git fetch origin`, `origin/main` matched. Its uncommitted files belong to concurrent work. This recovery was developed on the separate `fix/v55-engineering-recovery` worktree. The recovery PR and GitHub Actions retain the publication commit, changed-file list, and final CI results.

| Baseline job | Observed result and recovery |
| --- | --- |
| Frontend User | 274 files and 2,101 tests passed. Knip identified an orphaned landing component and a real Telegram entry. Removed the orphan and declared the alternate Vite entry. |
| Frontend Admin | 39 files and 219 tests passed. Declared the real Admin Telegram entry in Knip. |
| Backend build and static analysis | Both jobs failed PMD. Made invalid legacy date and timezone fallbacks explicit and combined the nested admin-screen predicate. |
| Fresh MySQL and Flyway | The common JDBC URL failed the Telegram fixture's ownership guard, causing 44 errors. The workflow now runs that test class with a randomly named, job-owned schema and schema-scoped MySQL account. The generic suite runs separately. The unchanged guard requires loopback port 3306 and a 32-digit hexadecimal suffix. |
| Ticket V39 | The test deliberately causes and asserts a migration failure, then repairs and continues. The baseline test passed. |
| Telegram | Ruff reported eight long lines and two import-order errors. Formatting retains navigation, transport and payment behavior. |
| Dependency vulnerability audit | Both lockfiles independently reproduced one critical and three high findings through ESLint ? `cross-spawn`, `react-router-dom` ? `react-router`, and Happy DOM ? `ws`. `npm audit fix --package-lock-only --ignore-scripts --no-fund` patched to 7.1.2, 7.18.7 and 8.23.1 respectively. The dependency resolver also updated `set-cookie-parser` to 2.7.3. Both frontend manifests retain their existing constraints. The first recovered Java audit flagged three advisories against Connector/J 26.7.0, including CVE-2026-101768 at CVSS 8.1. The backend driver pin moves to Oracle’s 26.10.0 release. Audit thresholds and suppressions retain their existing configuration. |
| Secret Scan, real HTTP MySQL, Docker/configuration | Passed. |
| Browser E2E | Skipped because its two frontend prerequisites failed. The resumed local browser gate exposed outdated V5.2 test contracts. Updated route and guest tests to exercise the actual wizard, dated dashboard charts, RSVP row, currency tabs, seating assignment dialog, and guest dialogs. |
| CodeQL Advanced | All four languages passed. |

[Baseline CI logs](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46788999037) · [Baseline CodeQL](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46788998949) · [First recovery CI run](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46797435105) · [MySQL security advisory](https://dev.mysql.com/community/security/advisories/2026-10-20/) · [Connector/J release notes](https://dev.mysql.com/doc/relnotes/connector-j/en/news-26-10-0.html)

## Performance and reliability

- Guest paging now cancels superseded invitation, guest page, and overview reads. The generation guard still rejects late responses from transports that ignore cancellation. Mutations completing after filter changes refresh the current query. Intentional Axios cancellation bypasses network-error reporting. Owner reads retain their backend authority and the local filter remains immediate.
- Three rapid guest inputs caused one page request after the existing 250 ms debounce. The overlap test observed zero canceled reads at baseline versus two canceled reads after the change, with stale page and overview responses unable to overwrite the latest result. Unmount canceled a pending page as well. This measures client cancellation. Any database work already started may continue.
- Telegram V7.1 command registration could prevent the webhook worker from starting. With the provider mocked, a timeout, rate limit, invalid payload and rejected registration all blocked baseline startup. The worker now stays healthy and attempts the other locale after a failed registration. Startup security validation stays mandatory. Delivery still uses the existing overlap checks, completed-update cache and backend payment idempotency. Automatic retries for optional command registration were outside this change.
- RSVP statement-count verification now attaches a counter to the benchmark transaction’s Hibernate session. The original opt-in experiment observed 122 statements in a 120-statement round while counting on the shared factory. The scoped counter passed the same exact counts across every scenario and round. No application SQL changed.
- The V5.2 public template cache still deduplicates requests for 30 seconds, and catalog search stays local and URL-backed. Auth cache configuration remains at 60 seconds, with database fallback and after-commit invalidation. Studio retains the 1,500 ms persistence delay, 400 ms local recovery and explicit flush. QR scanning keeps its 120 ms animation-frame throttle. These values were rechecked in source. Scheduling accuracy under device and infrastructure load was not measured.

| Measurement | Baseline | Recovery |
| --- | ---: | ---: |
| Initial JS entry, raw / gzip | 231,668 / 62,340 B | 231,668 / 62,348 B |
| ECharts vendor, raw / gzip | 551,515 / 188,276 B | 551,515 / 188,276 B |
| Guests lazy chunk, raw / gzip | 50,894 / 14,921 B | 51,192 / 15,005 B |
| Dashboard readiness median | 1,374 ms | 1,227 ms |
| Budget readiness median | 1,279 ms | 1,188 ms |
| Studio preview readiness median | 2,303 ms | 1,829 ms |
| Template preview readiness median | 924 ms | 725 ms |
| Dashboard median layout-shift sum | 0.005982 | 0.018048 |
| Budget / Studio median layout-shift sum | 0 / 0.053462 | 0 / 0.053462 |
| Template median layout-shift sum | 0.001190 | 0.001379 |
| RSVP summary statements/call, legacy vs current SQL | 7 | 4 |
| RSVP summary p95 at 100,000 guests, legacy vs current SQL | 598.621 ms | 363.679 ms |
| LCP, INP, API p95, React render counts, media decode, Studio save latency | NOT MEASURED | NOT MEASURED |

Both builds used Node 22.23.5 and the same production build command. The readiness runs used the same Playwright 1.64.1 Chromium, fixture routes, selectors, viewport and HTTP cache settings on the Windows host. Each median contains three samples. Concurrent local checks add timing noise, and the patch does not target readiness on these four routes. The observed timing differences do not establish a speedup. The chart chunk stayed out of the initial HTML, and the captured browser request check passed for dashboard isolation.

The MySQL RSVP comparison used fixture sizes from zero to 100,000 guests, ten warmups, and three rounds of 30 calls per variant. The table uses the median of the three p95 samples at 100,000 guests. It revalidates the existing aggregation. The timing covers the service and its database calls against local MySQL, with HTTP latency outside the measurement.

[Raw build and workspace measurements](evidence/v55/frontend-metrics.json) · [SQL measurements](evidence/v55/rsvp-summary.json) · [Execution plans](evidence/v55/rsvp-summary.json.plans.json) · [Historical V5.2 evidence](../uxui/sss-plus-v3/evidence/v52/codex-audit/README.md)

## Local verification

Commands were run from the relevant application directories unless noted.

| Command | Observed result |
| --- | --- |
| `npm ci --no-fund`, `npm run lint`, `npm run analyze:knip`, `npm run analyze:deps`, `npm audit --audit-level=high`, `npm run build` | Both frontends passed. Each npm audit reported zero vulnerabilities. The User build still reports the existing size warning for lazy ECharts. |
| `npm run build -- --mode telegram` | Both alternate bundles built and emitted their own HTML entries. |
| Admin `npm test -- --maxWorkers=1` | 39 files, 219 passed. |
| User `npm test -- --maxWorkers=2` and focused rerun | First full local run had 2,100 passes and two failures. The guest paging mock needed to assert the new abort signal. The dashboard clipboard case timed out under local load. Both passed in the subsequent 37-test focused run covering guest authority, paging and persistence plus the dashboard. The final full rerun passed all 2,104 tests across 274 files. |
| `mvnw.cmd --batch-mode clean verify` | 752 tests reported, 639 passed, 113 skipped, zero failures or errors. |
| `mvnw.cmd --batch-mode -DskipTests compile spotbugs:check pmd:check dependency:analyze` | Passed. Maven still reports advisory dependency-usage warnings. |
| `mvnw.cmd --batch-mode '-Dtest=*MySqlTests,FreshDatabaseMigrationTests,!TelegramExperienceMySqlTests' test` | 106 reported, 72 passed, 34 skipped, zero failures or errors. Used a new loopback MySQL 8.0.39 instance on 3416. |
| `mvnw.cmd --batch-mode '-Dtest=Phase7CollaborationMySqlTests,Phase9MediaMySqlTests,Phase15PublishingAccessMySqlTests' test` | 28 reported, 26 passed, two skipped, zero failures or errors. Used another schema on the same disposable server. |
| `mvnw.cmd --batch-mode -Dtest=RsvpSummaryPerformanceMySqlTests test` with `RUN_RSVP_PERFORMANCE=true` | First run failed with `expected: <120> but was: <122>`. The isolated session counter passed on rerun, one test, with the disposable MySQL JDBC URL using `rewriteBatchedStatements=true`. |
| `python -m ruff check .`, `python -m pytest -q`, `python -m bandit -q -r main.py start.py`, `python -m compileall -q main.py start.py tests`, `python -m pip_audit -r requirements.txt` | Passed in the local Python 3.14 test environment. Pytest reported 112 passed and one upstream TestClient deprecation warning. Python audit found zero known vulnerabilities. |
| `node --test scripts/qa/*.test.mjs`, PyYAML workflow parsing, and `bash -n` on the new CI step | 18 repository tests passed. YAML parsed and shell syntax passed. |
| `node node_modules/@playwright/test/cli.js test -c playwright.signature.config.js --grep 'chart engine\|wizard gates\|failed studio autosave\|responsive bilingual\|readiness, layout shifts\|broken images\|keyboard FAQ'` with `SIGNATURE_SPEC=excellence.spec.js,marketing-landing.spec.js` | Five passed and two legacy marketing tests failed. Both tests failed when replayed against the independently built baseline. The old demo test stopped at the legacy renderer/open selector, and the photo test stopped at the retired `.kp-photo-fallback` selector on both builds. |
| The same Playwright config with `SIGNATURE_SPEC=v52-independent-audit.spec.js` and `--grep 'hero preview rejects'` | Current V5.2 broken-image rejection and retry passed. The scoped excellence matrix recorded 216 viewport/locale/theme observations with zero horizontal overflow and 28 Axe scans with zero reported violations. |
| `node node_modules/@playwright/test/cli.js test -c playwright.batch12.config.js --grep 'create-event\|: dashboard$\|: rsvp$\|: budget$\|: seating$\|template save roundtrip' --workers=2 --retries=0` | 22 passed across Chromium, Firefox and WebKit after refreshing route fixtures and building Admin with the CI preview URL. The first local Batch 12 run had 169 passed and 22 failures split between stale route contracts and the missing Admin build variable. |
| The same Playwright config with `SIGNATURE_SPEC=excellence.spec.js` and `--grep 'readiness, layout shifts'` | One pass per build. The baseline runner selected an alternate loopback port to keep the worktrees isolated. |

The disposable MySQL account could read its own schema and received MySQL error 1044 against the sibling CI schema. Port 3306 was unavailable for the local worktree. The first recovery CI run passed all 44 guard-bound Telegram tests. That run also hit an HTTP 429 from Maven Central while resolving Surefire in the separate real HTTP MySQL job. The tests had not started. Local Docker image builds were unavailable with the Docker daemon stopped. Secret scan, CodeQL, Docker builds, the Java dependency audit and the complete browser workflow are verified through GitHub Actions. The NVD selector confirmed a current official feed locally.

The local MySQL run covered auth, ownership, payment evidence, subscriptions and entitlement contracts. Mocked bot tests covered webhook authentication and delivery retry/deduplication. Applied migrations, authorization rules, payment settlement and deployment configuration retain their existing behavior. Visual acceptance remains `OWNER_VISUAL_ACCEPTANCE_PENDING`. The measured checks cover lab fixtures, with field performance, assistive technology and external provider behavior outside that evidence.

## Skill routing

The work used Koupreng QA and Release, Koupreng Database and Flyway, Vercel React best practices, Playwright, FastAPI and the repository Code Reviewer in their respective phases. The design integration matrix was considered for the guest workspace and browser checks. GStack overlaps the repository's existing browser and performance QA. Emil Kowalski, UI/UX Pro Max, Anthropic Frontend Design, Stageshow, Impeccable, Dimensional Drawing, Oil UI, Taste, Brand Identity and Awwwards research did not contribute implementation workflows because this patch changes request lifecycle, build analysis and reliability, without a design, motion or branding revision.
