# Telegram V7.1 verification checkpoint — 2026-11-29

This is a partial rollout checkpoint, not production or live-bank certification. Local implementation began at `7677fe6b`; unrelated frontend work advanced `main` to `c19dcc00` during the session. Test results below describe their recorded runs, not unexecuted CI or later concurrent changes.

## Recorded automated checks

| Check | Passed | Failed / errors | Skipped | Boundary |
| --- | ---: | ---: | ---: | --- |
| Full backend Maven suite | 639 | 0 | 113 | 752 total; opt-in MySQL/live cases are separate |
| Isolated MySQL Telegram/payment regression | 86 | 0 | 0 | Fresh owned schema, simulated financial fixtures |
| Python worker, gateway and launcher suite | 151 | 0 | 0 | Fresh pre-publication run includes the additional configuration regression |
| User Telegram and route-inventory focused run | 16 | 0 | 0 | Includes ngrok transport and Khmer-date regressions |
| Admin Telegram and route-inventory focused run | 16 | 0 | 0 | Shared presentation contract |
| Full Admin frontend run | 218 | 0 | 0 | Recorded before the final date regression was added |
| Full User frontend run | 1991 | 1 | 0 | `PublicTemplateCard.test.jsx` accessible-name whitespace assertion outside the Telegram changes |
| Public locked-route Playwright smoke | 4 | 0 | 0 | User/Admin, desktop/mobile; fictional read-only fixtures |
| Responsive/theme/locale browser matrix | 40 | 0 | 0 | Simulated SDK, legitimate QA website cookie, actual isolated backend; no signed Telegram auth claim |
| Current HTTPS ingress / bot metadata audit | 30 | 0 | 0 | Includes simulated invalid-secret and forged-session inputs |

Counts overlap between broad and focused runs and must not be added into a unique-test total. Both ordinary website builds and dedicated `--mode telegram` builds succeeded. Targeted ESLint passed in both apps. `npm audit --omit=dev --json` reported zero advisories for both frontends. Semgrep and Gitleaks were unavailable; no complete SAST certification or remote CI result is claimed.

Before publication, the catalog synchronization check passed at 244 keys and `TelegramContractTests,TelegramMigrationChecksumTests` passed 20/20. Publication excludes local `.env` files, raw caches/logs, generated class/report outputs and unrelated frontend edits.

The initial metadata audit reported 29/30 because its probe incorrectly required disabled privacy for the private-only User Bot. That observation is retained in `evidence/live-metadata-and-ingress-initial-2026-11-29.json`. The corrected contract preserves User Bot privacy and separately requires the merchant Admin Bot's administrator status and disabled privacy. No BotFather privacy setting was weakened to make the probe pass.

## Reproduction commands

```powershell
python scripts/telegram/sync-contract.py --check
apps/telegram-bot/.venv/Scripts/python.exe -m pytest apps/telegram-bot/tests scripts/telegram/test_gateway.py scripts/telegram/test_configure_local_env.py scripts/launchers/test_run.py scripts/qa/test_telegram_webhook_gateway.py -q
python scripts/telegram/isolated-maven.py
apps/backend/mvnw.cmd -f .cache/telegram-v7.1/maven/pom.xml "-DargLine=-Xmx512m -XX:+UseSerialGC -XX:MaxMetaspaceSize=256m -XX:ReservedCodeCacheSize=96m -Dspring.test.context.cache.maxSize=2" test
npm --prefix apps/frontend-user test -- src/features/telegram/MiniApp.test.jsx src/app/batch11RouteInventory.test.jsx src/app/phase06ShellInventory.test.jsx --maxWorkers=1
npm --prefix apps/frontend-admin test -- src/features/telegram/MiniApp.test.jsx src/app/batch11RouteInventory.test.jsx src/app/phase06ShellInventory.test.jsx --maxWorkers=1
npm --prefix apps/frontend-user run test:e2e -- tests/e2e/batch12-route-content.spec.js --grep telegram-mini-app --workers=1
```

The MySQL run explicitly opted in `TelegramExperienceMySqlTests`, `SubscriptionIntegrityMySqlTests`, `TelegramContractTests`, `PaymentNotificationDispatcherTests` and `PaymentNotificationServiceTests` using `RUN_FLYWAY_INTEGRATION=true` and an owned `koupreng_telegram_qa_<uuid>` schema. Credentials came from local environment variables and were not published. Do not run fixture tests against an application database.

An initial full backend attempt stopped after 90 cases because Windows could not allocate native JVM memory. A bounded heap/metaspace/context-cache rerun finished; two dev-profile errors then exposed quoted booleans imported from `.env` as Java properties. The configuration helper was corrected and the final full run passed. Earlier fixture-path, OpenAPI example, route-inventory, feature-flag isolation and microsecond-expiry failures were corrected without disabling their checks.

## Real Telegram and simulated payment evidence

- Both identities passed `getMe`, use distinct tokens/secrets, and had verified temporary webhook routes with zero pending updates at audit time.
- Fresh `/start` replies were observed in both native chats. A scheduled daily report for an explicitly labelled QA event was observed in Telegram Desktop.
- Both Mini Apps opened through the real Telegram Desktop menu with signed identity and authorized QA data. The User ngrok bootstrap initially failed and passed after adding the documented API header. Admin date text was observed in Khmer after the WebView ICU fallback fix.
- `evidence/after/admin-mini-km-live-telegram-desktop.png` is genuine client evidence. Files ending `-browser.png` are browser evidence with a simulated SDK and authenticated website fallback. The two `evidence/before/` images show the earlier native baseline.
- Six earlier rich KM/EN previews were accepted by the Telegram API using synthetic fixtures. The preceding live integration delivered 15 clearly labelled simulation messages across seven automation categories; historical evidence is retained in `../qa/telegram-live-2026-11-28.md`.
- The merchant Admin Bot's group administrator status, disabled privacy and configured PayWay bot membership were verified. No new genuine ABA bank notification or real bank reconciliation was verified. No real bank payment or real subscription activation was performed.
- Computer Use recovered from its earlier kernel failure, then the user stopped it with physical Escape. Full four-surface interactive journeys and iOS/Android client testing remain incomplete.

| Original automation | Evidence and limit |
| --- | --- |
| Invitation publication | Preserved enqueue/delivery path; earlier live delivery of simulated event |
| RSVP reply | Preserved owner notification and localization; simulated guest reply |
| Payment/subscription status | Simulated status events and payment-integrity regression; no live-bank proof |
| Wedding countdown 7/3/1 | Earlier live simulation and rich previews; current stale/date guards tested |
| Daily RSVP report | Fresh actual scheduled QA report observed in Desktop; browser/native localized output |
| Opt-in guest reminder | Consent challenge and delivery tests; earlier consenting-account live simulation |
| Localized commands and preferences | All command render paths exercised in KM/EN; fresh native home and signed Mini launches; complete live journey coverage pending |

## Trust boundaries and rollout

Private data requires verified linking or existing website authentication. Admin views additionally require the configured operator allowlist and active database ADMIN role. Opaque callbacks bind bot context and actor, expire, and never settle a payment. Signed Mini sessions enforce bot-specific HMAC, freshness, duplicate-field rejection, nonce-bound replay handling, durable expiry/revocation and JWT API-path isolation. USD and KHR remain separate; bank transaction references remain exact.

Payment sender/group/forwarding/replay/matching/ambiguity and manual reconciliation controls remain in the existing payment services and worker. A detected merchant message is not bank verification. Launcher processes force both automatic-settlement switches off. Native and Mini financial screens provide status/support and authenticated handoffs; they do not add digital-goods ABA purchasing inside Telegram.

Ngrok targets a default-deny loopback gateway exposing only the two webhook routes, dedicated Mini assets, public template thumbnails and authenticated experience APIs. MySQL, Vite internals, general Admin/internal APIs, Swagger and actuator routes are denied. Sessions and raw `initData` are not stored in browser persistent storage or published evidence.

V58's already-applied checksum is preserved at `-1318392531`; callback state is additive V59. Local MySQL validated 56 migrations at version 59. No Flyway `repair`, checksum-history edits, data resets or financial-table changes were used to resolve the reported startup failure.

Temporary webhook/menu snapshots are ignored local files. Launcher stop/restore was exercised earlier; the final overall session restoration is still pending after the user stopped Computer Use. Do not infer restoration from an earlier cleanup run. `Run-Project.cmd stop` restores the launcher snapshot and stops only owned processes; the earlier V7.1 baseline snapshot is a distinct restoration layer. Deployment requires completed cleanup, current CI/security checks, production HTTPS/origin configuration, physical-client verification and explicit approval. Automatic settlement remains disabled.
