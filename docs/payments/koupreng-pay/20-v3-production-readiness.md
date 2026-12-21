# V3 production readiness

## Capability assessment

| Capability | Status | Evidence or activation gate |
| --- | --- | --- |
| ABA merchant-hosted USD checkout and bank-hosted KHQR | VERIFIED LIVE | Public checkout displayed the expected merchant, exact USD amount and countdown. Stopped at the QR screen |
| Reuse public checkout as a server API | UNSUPPORTED | The public link provides the customer handoff. ABA documents separate merchant-authenticated interfaces |
| Genuine KHQR inside KoupReng, exact bank order binding and authoritative status | BLOCKED | ABA must confirm merchant enrollment and the supported contract |
| Actual original PayWay Telegram delivery | PARTIAL | Live Telegram registration, allowlists and group permissions verified. Receiving mode and original alert delivery unverified |
| Zero-touch settlement of exact-reference pending orders | IMPLEMENTED AND TESTED | Isolated MySQL subscription and template flows cover both prompt and delayed delivery, same-price isolation, deduplication, outbox and receipt |
| Receipt lookup and committed receipts | IMPLEMENTED AND TESTED | Owner-scoped recovery, unpaid receipt gating and paid receipts exercised on the application path |
| Signed webhook queue and Telegram notification | IMPLEMENTED AND TESTED | Existing application fixtures. Live receiver and payment notification remain unverified |
| USD 0.01 zero-touch financial acceptance | BLOCKED | Requires exact bank order binding and approval of the specific transaction |

The workspace began on a clean `main` at `29c983be`. After fetching, `main` and `origin/main` had zero divergent commits and both contained V2. V3 work stayed on `main` per the owner. No deployment was performed or inferred from the Git history.

## Environment configuration

The ignored root `.env` and `apps/telegram-bot/.env` already contain the necessary local settings. Both bot tokens, both webhook secrets, the shared `ADMIN_PAYMENT_SECRET`, and the numeric group and sender allowlists were present and consistent. `SPRING_API_BASE_URL` points to the standalone local backend and Compose supplies its container-network equivalent. The root merchant link and `ABA_PAYWAY_EXPECTED_MERCHANT` match the observed merchant checkout. The checked values required no edits.

Keep these existing controls off for live use until authorization, exact binding, live acceptance and owner activation approval are recorded.

```env
ABA_WEB_CHECKOUT_ENABLED=false
ABA_WEB_CHECKOUT_TELEGRAM_AUTO_SETTLE=false
SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE=false
KOUPRENG_PAY_WEBHOOK_ENABLED=false
```

The root webhook signing key settings are populated. The receiver URL and allowed IPv4 remain empty pending an approved HTTPS receiver. Provision its settings through the existing contract before activation. ABA API credential variables belong in the runtime secret configuration when an authorized adapter exists and ABA issues credentials. No new flags or payment infrastructure are needed for the current merchant-hosted handoff. [Webhook configuration](08-webhook-integration.md) · [ABA integration findings](16-v3-aba-integration-findings.md)

## Verification on December 12, 2026

| Command or check | Result |
| --- | --- |
| `mvnw.cmd -o -f apps/backend/pom.xml test -Dtest=KouprengPayMySqlTests,OpenApiIntegrationTests,*Payment*Tests,PayWaySubscriptionAlertTests,SubscriptionServiceTests,TemplateCatalogServiceTests,FlywayMigrationVersionTests,ArchitectureRulesTests` | 192 passed before changes. With `RUN_FLYWAY_INTEGRATION=true` and the disposable MySQL 8.4 schema, Flyway applied and validated 70 migrations through V73 |
| Same targeted Maven command plus `*Auth*Tests`, still using disposable MySQL | 251 passed with zero skipped after updating the template delay fixture to backdate the current payment-order table. The first run had one fixture failure, which passed after that correction |
| `mvnw.cmd -o -f apps/backend/pom.xml verify` | 708 passed, 139 environment-gated tests skipped, zero failures. Packaging, OpenAPI checks, SpotBugs and PMD passed |
| `apps/telegram-bot/.venv/Scripts/python.exe -m pytest apps/telegram-bot/tests -q` | 114 passed with one existing Starlette test-client deprecation warning |
| `npm --prefix apps/frontend-user test -- src/features/payments src/features/subscriptions --maxWorkers=2` | 49 passed before changes |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | 2,275 passed |
| `npm run test:e2e -- koupreng-pay.spec.js --workers=1` from `apps/frontend-user` | 10 passed across desktop and mobile Chromium using application fixtures |
| `npm --prefix apps/frontend-user run build` and `npm --prefix apps/frontend-admin run build` | Both production builds passed. Vite reported a user-bundle chunk size warning |
| `docker compose config --quiet` and filtered checks of the resolved configuration | Passed. Verified the credential and allowlist consistency, signing key format, intended merchant link and all four flags off |

The existing frontends did not require changes because the public merchant link offered no supported QR retrieval or order-binding contract to expose. The UI verification exercised the existing checkout, Khmer recovery, status polling and admin provider display. The disposable MySQL instance was stopped and its temporary password file removed. Its data directory and test logs remain in the local `.git` QA directory after the workspace policy blocked recursive deletion. [Live acceptance status](19-v3-live-acceptance.md)
