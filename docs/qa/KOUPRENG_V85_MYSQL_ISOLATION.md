# KOUPRENG V8.5 — MYSQL SUBSCRIPTION & HOSTED PAYMENT ISOLATION REPORT

**Branch:** `codex/v85-v86-signature-pwa`  
**Stabilization Commit:** `8f4e62e9`  
**Environment Verified:** Local Windows + MySQL `MySQL80` (`127.0.0.1:3306`) using disposable schemas (`koupreng_v85_sub_qa`, `koupreng_v85_combined_qa`, and class-owned isolated test schemas).

---

## Independent audit, 2026-12-13

MySQL 8.0 ran in a disposable loopback instance on port 34086. At `5d6d7dcd`, Surefire ran hosted payments before subscriptions in a shared fresh schema and reproduced the three failures below. The total was 27 passed and 3 failed out of 30. With distinct test-owned schemas and explicit `FLYWAY_TEST_DB_*` and `SUBSCRIPTION_TEST_DB_*` inputs, hosted payments passed 9/9 twice and subscriptions passed 21/21 twice. The combined command passed 30/30 twice with `-Dsurefire.runOrder=alphabetical` and twice with `-Dsurefire.runOrder=reversealphabetical`. The test logs record the actual class order. CI now invokes both classes together against separately provisioned schemas. The independent revision uses CI-provisioned schemas to make isolation explicit and avoid silently falling back after an automatic schema-creation failure.

The `ABA_WEB_CHECKOUT` history guard and production reconciliation implementation are unchanged. The regression test intentionally keeps a legacy alert in `REVIEW_REQUIRED` when durable hosted history exists. These are real MySQL results using synthetic provider evidence.

The original implementation report follows.

## 1. Original Three Failures (Reproduced Deterministically)

Running standalone `SubscriptionIntegrityMySqlTests` on a clean schema (`koupreng_v85_sub_qa`) passed `20/20`. Running combined `-Dtest=KouprengPayMySqlTests,SubscriptionIntegrityMySqlTests` on a shared schema (`koupreng_v85_combined_qa`) reproduced the exact three `REVIEW_REQUIRED` failures (`17 passed, 3 failed`):

1. `SubscriptionIntegrityMySqlTests#directOriginalAlertAutoSettlesExactNameOnceAmongSameAmountAndSuffix` — expected `PAID`, actual `REVIEW_REQUIRED`
2. `SubscriptionIntegrityMySqlTests#automatedSettlementRequiresCheckoutAtOrBeforeTheStartOfTheBankMinute[1]` — expected `PAID`, actual `REVIEW_REQUIRED`
3. `SubscriptionIntegrityMySqlTests#automatedSettlementRequiresCheckoutAtOrBeforeTheStartOfTheBankMinute[2]` — expected `PAID`, actual `REVIEW_REQUIRED`

(While `KouprengPayMySqlTests` passed `9/9` in the same combined run.)

---

## 2. Exact Root Cause & Production Guard Invariant

In [`SubscriptionService.java`](../../apps/backend/src/main/java/com/koupreng/backend/subscription/application/SubscriptionService.java) (lines 312–317), `reconcileDirectPayWayAlert()` executes an intentional production safety guard:

```java
!subscriptionRepository.existsByProvider("ABA_WEB_CHECKOUT")
    && !templatePaymentOrderRepository.existsByProvider("ABA_WEB_CHECKOUT")
```

When ANY prior hosted checkout order (`provider = "ABA_WEB_CHECKOUT"`) exists in the shared database schema, legacy static PayWay auto-settlement is disabled so alerts remain in `REVIEW_REQUIRED` for manual verification.

- `KouprengPayMySqlTests` commits real `ABA_WEB_CHECKOUT` fixture rows (`template_payment_orders`) into the active datasource.
- `SubscriptionIntegrityMySqlTests` did not isolate its own schema lifecycle and assumed zero pre-existing `ABA_WEB_CHECKOUT` rows.
- **Safety Invariant Preserved:** The production `existsByProvider("ABA_WEB_CHECKOUT")` guard in `SubscriptionService` was NOT weakened or altered.

---

## 3. Remediation Applied (`8f4e62e9`)

Updated [`SubscriptionIntegrityMySqlTests.java`](../../apps/backend/src/test/java/com/koupreng/backend/subscription/application/SubscriptionIntegrityMySqlTests.java):

1. Added per-class localhost disposable MySQL schema provisioning (`CREATE DATABASE` with unique test schema name) + `@AfterAll` cleanup (`dropIsolatedSchema()`), honoring explicit `SUBSCRIPTION_TEST_DB_*` overrides when supplied.
2. Added `templateOrder(...)` helper and new regression test `hostedTemplateHistoryKeepsLegacyAlertsInReviewEvenWithoutAnOverlappingOrder()`, proving that once an `ABA_WEB_CHECKOUT` order exists, legacy alerts deliberately stay `REVIEW_REQUIRED` even without an overlapping order window.

---

## 4. Verification Matrix

| Execution Order | Schema Mode | Command / Class | Result |
|---|---|---|---|
| Standalone | `koupreng_v85_sub_qa` | `SubscriptionIntegrityMySqlTests` (with new regression test) | **21 / 21 PASSED** (`BUILD SUCCESS`) |
| Combined (`KouprengPayMySqlTests` then `SubscriptionIntegrityMySqlTests`) | `koupreng_v85_combined_qa` (isolated per-class schema inside `SubscriptionIntegrityMySqlTests`) | `KouprengPayMySqlTests,SubscriptionIntegrityMySqlTests` | **30 / 30 PASSED** (`9/9 + 21/21`, `BUILD SUCCESS`) |

---

## 5. Gate Verdict

- **V8.5.1 Financial Isolation Gate (Local MySQL):** **PASS** (zero unexplained failures, zero weakened `REVIEW_REQUIRED` guards).
- **Live Bank / Sandbox Provider Settlement Gate:** **BLOCKED / NOT RUN** (no live ABA PayWay merchant sandbox credentials exercised; synthetic bank alert fixtures only).
