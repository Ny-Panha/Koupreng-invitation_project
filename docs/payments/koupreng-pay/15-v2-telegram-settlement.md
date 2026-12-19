# V2 Telegram settlement and payment recovery

## ABA capability check

The owner-supplied receipt contains the merchant name, payer name, three-digit account suffix, amount, currency, bank payment minute, transaction ID and approval code. It carries no order reference. The test fixture replaces payer and transaction identifiers while preserving the format.

Brave 159 returned HTTP 200 for the existing merchant link. Entering USD 0.01 displayed the expected merchant, amount, KHQR and countdown on ABA’s page. Neither the amount entry nor the QR view displayed an order-reference field. The view exposed no ABA Mobile deep link. The check ended before submitting a payment. ABA documents per-link merchant references and transaction lookup under its authorized merchant API. The public checkout still has no verified machine-readable order binding. [ABA Payment Link API overview](https://developer.payway.com.kh/payment-link/overview)

The Telegram read-only check confirmed a separate authorized payment bot, a registered webhook permitted to receive message updates, administrator membership in the configured group, and membership of the allowlisted sender. Telegram reported zero pending updates and no recent webhook error. The API did not expose a setting that proves Bot-to-Bot Communication Mode or delivery of an unsolicited PayWay alert. The owner-supplied text shows the receipt format. Actual delivery into the configured webhook is still unverified. [Telegram bot-to-bot communication](https://core.telegram.org/api/bots/bot-to-bot)

## Matching and recovery

- Hosted subscription and template orders reserve one open checkout per normalized payer name, three-digit suffix, server-calculated amount and currency. NFC normalization, case normalization and whitespace collapsing preserve exact matching without using phonetic or fuzzy comparisons. Distinct payer tuples can hold identical-price orders.
- A supported original alert is checked against the numeric allowlists and worker authentication. The backend parses the merchant, bank minute and receipt fields from the original text. V73 stores structured evidence. Transaction ID and Telegram chat/message uniqueness guard durable replays.
- A unique payer tuple is a candidate. The order stays unpaid when the alert carries no independent order reference. An unrelated transfer by that payer can carry the exact same tuple. A dedicated merchant destination would help only if ABA can establish that the received transaction belongs to a specific checkout. No such binding was verified.
- The buyer can submit the transaction ID and APV printed on their ABA receipt. The owner-scoped lookup persists those identifiers and checks arriving evidence against the saved payer tuple, currency, amount, merchant and checkout window. The checkout checks for updates every 12 seconds while visible and online. Late reopenings use the same saved lookup. Receipt lookup returns a status without revealing bank details or activating access.
- When an original alert contains the exact independently recorded checkout reference and passes the trusted payer, merchant, money and time checks, the gated path can mark the order paid, grant access and publish signed webhook events in one transaction. A pending staff action is unnecessary for this path. The existing reconciliation queue handles unresolved and late cases. Older hosted orders retain the existing support path and predate the V73 lookup records.

## Production gate

The automatic hosted flag remains off. A live acceptance test requires explicit approval of a specific USD 0.01 payment and a permitted ABA checkout that can tie an original alert to its unique order. The test must capture the genuine alert reaching the worker, exactly one settlement and entitlement, receipt issuance, and notification and webhook delivery where configured. Repeated account details, amount or buyer-entered receipt identifiers cannot substitute for the order binding.

## Verification

| Check | Result |
| --- | --- |
| Maven payment suite, using `RUN_FLYWAY_INTEGRATION=true` and disposable MySQL | 192 passed. Flyway applied 70 migrations through V73. Test cases cover exact-reference settlement and entitlement for both products, durable deduplication, concurrent same-payer checkouts, rejected credentials and mismatched fields, delayed evidence, scoped receipt lookup, and transactional webhook events. |
| `mvnw.cmd -o -f apps/backend/pom.xml verify` | 708 passed and 139 environment-gated tests skipped in the default run. Packaging, SpotBugs, PMD and the checked-in OpenAPI contract passed. |
| `python -m pytest apps/telegram-bot/tests -q` from the worker virtual environment | 114 passed. Targeted Ruff passed. |
| `npm run test:e2e -- tests/e2e/koupreng-pay.spec.js --project=desktop-chromium --workers=1` from `apps/frontend-user` | Five passed, including Khmer checkout, English recovery after expiry, and automated accessibility checks from 320px to 1440px. |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | 2,275 passed, with nonfatal happy-dom diagnostics. The frontend build and changed-file ESLint also passed. |
| `docker compose config --quiet` | Passed. |

The checkout used the existing Koupreng tokens and the repository’s premium UX, frontend design and Playwright workflows. The form uses the existing receipt and action hierarchy, keyboard focus, and reduced-motion preference. The check used product fixtures, so a design reference search, brand exploration, and motion specification drawings were unnecessary. [Mobile recovery screenshot](evidence/v2-expired-payment-recovery-en-mobile.png)

An incremental Maven run picked up mixed classes during a package move. A clean build resolved the class mismatch and all 192 focused tests passed. The subsequent full verifier passed after a PMD qualifier fix.
