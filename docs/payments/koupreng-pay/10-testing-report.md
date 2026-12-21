# Testing report

Checks ran on December 12, 2026 in Phnom Penh, with Java 25.0.1 and disposable MySQL 8.4.9. The database was bound to loopback and isolated from the application database.

| Scope | Command or check | Outcome |
| --- | --- | --- |
| Backend baseline | `mvnw.cmd -f apps/backend/pom.xml test -Dtest=*Payment*Tests,SubscriptionServiceTests,ArchitectureRulesTests` | 114 passed and 5 MySQL-only tests skipped before changes. |
| Full backend | `mvnw.cmd -o -f apps/backend/pom.xml verify` | 707 passed, 137 integration and environment-gated cases skipped. OpenAPI comparison, packaging, SpotBugs and PMD passed. |
| Payment backend and MySQL | `mvnw.cmd -o -f apps/backend/pom.xml verify -Dtest=KouprengPayMySqlTests,*Payment*Tests,SubscriptionServiceTests,TemplateCatalogServiceTests,FlywayMigrationVersionTests,ArchitectureRulesTests` | 169 passed. Fresh Flyway applied and validated 69 scripts through V72. Boot package, SpotBugs and PMD passed. |
| Final payment integration and API | `mvnw.cmd -o -f apps/backend/pom.xml test -Dtest=KouprengPayMySqlTests,OpenApiIntegrationTests,*Payment*Tests,PayWaySubscriptionAlertTests,SubscriptionServiceTests,TemplateCatalogServiceTests,FlywayMigrationVersionTests,ArchitectureRulesTests` | 189 passed, zero skipped. Synthetic PayWay alerts settled each correctly referenced product. Conflicting references, a request without the internal secret, duplicate alerts and a distinct same-price order were checked. |
| Webhook isolation | `mvnw.cmd -Dtest=PaymentWebhookSecurityTests,PaymentWebhookTransportTests,PaymentWebhookOutboxMySqlTests,ArchitectureRulesTests,FlywayMigrationVersionTests test` | 42 passed on an isolated Maven build and MySQL schema. Local TLS tests exercised pinning, hostname verification, exact UTF-8 signature and redirect rejection. |
| User and admin frontend | `npm --prefix apps/frontend-user test -- --maxWorkers=2` and the corresponding admin command | 2,275 user and 204 admin tests passed. Both production builds and targeted ESLint passed. |
| Browser | `npm run test:e2e -- tests/e2e/koupreng-pay.spec.js --project=desktop-chromium --workers=1` from `apps/frontend-user` | Four hosted journeys passed with automated accessibility checks between 320px and 1440px. Three legacy payment journeys also passed. A historical 390px static subscription screenshot mismatch reproduced byte-for-byte against the original main revision. |
| Telegram | `apps/telegram-bot/.venv/Scripts/python.exe -m pytest apps/telegram-bot/tests -q` | 113 passed. Targeted Ruff and Python compilation passed. The worker reported a test-client deprecation warning. |
| Dependency advisory scan | Maven `-Pdependency-security -DskipTests -DautoUpdate=false dependency-check:check` | Passed with the cached December 2 advisory database. Gitleaks, Semgrep, OSV-Scanner, and CodeQL CLI were unavailable locally. |
| Compose | `docker compose config --quiet` | Passed. The Docker Desktop engine was unavailable for a Compose runtime build. |

The MySQL checkout tests cover concurrent replay, same-price independent orders, owner and ADMIN authorization, a shared bank transaction claim across both product types, locally cancelled and expired checkout reconciliation, receipts, entitlement changes, and partial original Telegram evidence kept for review. The first MySQL pass exposed concurrent visibility under REPEATABLE READ. The gateway now uses READ COMMITTED for the checkout transaction, and the concurrent replay check passed on the rerun.

The first no-fixture backend run surfaced a stale checked-in OpenAPI contract and an absent checkout example. The contract was regenerated through the integration test, examples were added through the repository's example registry, and the full verifier passed. The browser suite picked up a stale baseline preview on the first rerun. After stopping that preview, the current frontend passed all four journeys including the automatic reference instructions at 320px.

## UI evidence

- [English template checkout, desktop](evidence/template-hosted-en-desktop.png)
- [Khmer subscription checkout, dark mobile](evidence/subscription-hosted-km-mobile-dark.png)
- [English payment control center, desktop](evidence/admin-koupreng-pay-en-desktop.png)

All three captures use nonfinancial fixtures. The browser tests intercept creation and settlement responses and block ABA navigation. No test transferred actual funds or delivered a live bank alert.

Design review used the existing Koupreng tokens and the relevant frontend, UX, accessibility and browser skills. External inspiration covered Laws of UX, WCAG status messages and 60fps.design commerce patterns. Awwwards MCP returned HTTP 403. Stageshow, Dimensional Drawing, Oil UI and custom identity exploration did not fit the scoped checkout and management changes.

The inspected main revision was `e04e1499dbb004787ee6f0d45a883055fe3a22e3`. Main is protected. Its existing CI run failed before this change. Local commits have no remote workflow result. [Baseline CI run](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/48558431759)
