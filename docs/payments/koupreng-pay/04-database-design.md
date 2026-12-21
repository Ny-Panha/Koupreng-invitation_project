# Database design

MySQL remains the source of truth. V71 adds the checkout idempotency table. V72 adds the external delivery outbox. Existing V33 and V52 evidence constraints and verification fields remain the settlement authority.

| Migration or table | Integrity rule |
| --- | --- |
| `V71__koupreng_pay_checkout_idempotency.sql` | A composite primary key binds the case-sensitive request key to its owner. The reservation and order commit together. The owner FK cascades on deletion. |
| `V72__payment_webhook_outbox.sql` | Unique event and delivery identity, lease state, retry scheduling, and delivery history. |
| `V73__hosted_payment_recovery.sql` | Shared active payer fingerprint for hosted purchases, one saved receipt lookup per order, and structured merchant and bank-time evidence. |
| `payment_evidence` | One bank transaction ID across all products. The chat/message unique key blocks altered replays using the same Telegram message. |
| `subscriptions` | Server-owned amount and benefit snapshot. An active-subscription uniqueness constraint serializes entitlement activation with user locking. |
| `template_payment_orders`, `user_template_access` | Purchase and financial history. Order and user locks serialize purchase confirmation and access grant. |

```mermaid
erDiagram
    USERS ||--o{ PAYMENT_CHECKOUT_KEYS : owns
    USERS ||--o{ SUBSCRIPTIONS : owns
    USERS ||--o{ TEMPLATE_PAYMENT_ORDERS : owns
    TEMPLATE_PAYMENT_ORDERS ||--o| USER_TEMPLATE_ACCESS : grants
    PAYMENT_CHECKOUT_KEYS }o..o| SUBSCRIPTIONS : references_by_order_code
    PAYMENT_CHECKOUT_KEYS }o..o| TEMPLATE_PAYMENT_ORDERS : references_by_order_code
    PAYMENT_EVIDENCE }o..o| SUBSCRIPTIONS : claims_by_order_code
    PAYMENT_EVIDENCE }o..o| TEMPLATE_PAYMENT_ORDERS : claims_by_order_code
```

Order codes in shared evidence and idempotency records are polymorphic references. Each actual order keeps its existing payment and entitlement relations. The technical requirements are a MySQL transaction for all writes, exact decimal comparisons, independent USD and KHR reporting, and durable event enqueue before commit. The gateway creates idempotency reservations at READ COMMITTED so a concurrent replay sees the committed order after obtaining the key lock.
