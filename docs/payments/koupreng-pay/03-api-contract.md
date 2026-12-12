# API contract

The first-party endpoints use the repository's normal bearer or session authentication and API response envelope. Owner-scoped gateway routes use the order code as both `paymentId` and `orderCode`. A hidden order returns 404. An order must be paid to issue its receipt.

| Method and path | Behavior |
| --- | --- |
| `POST /api/v1/payments/checkout` | Requires `Idempotency-Key` with 16–128 ASCII letters, digits, underscores or hyphens. Body accepts `purpose` (`TEMPLATE` or `SUBSCRIPTION`) and positive `productId`. Both hosted purchase types require the full ABA account name and the last three digits. |
| `GET /api/v1/payments/capabilities` | Hosted and static checkout availability. |
| `GET /api/v1/payments/{code}` and `/{code}/status` | Returns the local checkout view and timestamps. |
| `POST /api/v1/payments/{code}/refresh` | Reads the latest local state. |
| `POST /api/v1/payments/{code}/cancel` | Cancels an open hosted order locally. |
| `GET /api/v1/payments/{code}/receipt` | Returns the existing paid-order receipt. |
| `POST /api/v1/payments/{code}/recovery` | Saves a buyer’s ABA receipt `transactionId` and `approvalCode` for an owned V2 hosted order. |
| `GET /api/v1/payments/{code}/recovery` | Returns the owned lookup state. An evidence match still requires independent verification to settle. |
| `GET /api/v1/admin/payments/providers` and `/providers/health` | Returns configured capabilities to ADMIN. |
| `GET /api/v1/admin/payments/reconciliation?page=0&size=20` | Paged unresolved evidence for ADMIN, with a maximum page size of 100. |
| `POST /api/v1/admin/payments/{code}/reconcile` | Existing bank-record confirmation contract. ADMIN submits `amount`, `paywayTransactionId`, and `bankRecord` with `currency`, `merchant`, `notes`, and `successfulAndUnreversed`. |

Reusing a key for the same product and actor returns the original order's current state. Changing the purpose or product with the same key returns 409. Each actor owns their own key namespace. A rejected creation rolls its key reservation back and can be retried. Use a new key for a deliberately new checkout after the old one expires.

A hosted result contains `productName`, `provider`, `purpose`, an exact decimal string `amount`, `currency`, local `status`, `merchantName`, `paymentNote`, and `checkout`. The note carries the per-order reference when hosted Telegram verification is enabled. Checkout contains `checkoutUrl` while pending and `expiresAt` for the local order. Bank QR and deep-link fields are null. A template purchase is available only for an eligible product and an account without access.

The repository OpenAPI route includes the new controllers when documentation is enabled. Scoped integration keys and public webhook registration are future work.
