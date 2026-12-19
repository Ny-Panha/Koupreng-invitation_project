# V3 order correlation and recovery

The existing checkout code generates a local order from the server-owned subscription or template price. While the exact-reference path is gated on, it reserves the payer tuple and issues an opaque checkout reference tied to that one order. The public ABA checkout does not have a verified way to carry this reference into a bank transaction.

The payer name, account suffix, amount, currency, merchant and time identify candidate orders. The transaction ID and approval code identify a bank transaction. An unrelated transfer by the same payer can match all checkout fields. Unreferenced evidence remains unbound even when a customer enters matching receipt identifiers and there is one pending candidate. Buyer-scoped recovery can surface the evidence status. Fulfillment requires a trustworthy order binding.

| Order binding | Application behavior |
| --- | --- |
| Merchant-authorized ABA session and signed status | Blocked until the enrolled merchant can establish which verified payment belongs to a locally saved checkout session. The intended integration checks the bound transaction, merchant, amount, currency and eligible terminal status before invoking the existing settlement services |
| Original Telegram transaction independently tied to a bank session | Blocked by the same enrollment and mapping. A Telegram alert can supply an evidence or verification trigger once bank-side linkage exists |
| Original Telegram alert with the exact stored checkout reference | Existing feature-gated subscription and template path. The backend parses and compares the reference and receipt fields, validates merchant, payer and purchase details, and checks the order window |
| Missing reference, expired local order or insufficient evidence | Preserved evidence and customer lookup where applicable. Existing exceptional reconciliation can resolve verified bank records |

V3 removes the separate five-minute limit on transport delay for exact-reference hosted settlement. The bank minute must still agree with the original Telegram post time, and the order must still be pending and unexpired when processed. The MySQL fixtures cover a six-minute delivery delay for subscriptions and templates, rejected mismatches, duplicate delivery and the same-price second order staying pending. Late recovery after local expiry and unknown bank-side session status still require independently verifiable bank data or exceptional reconciliation.

The existing order locks and durable uniqueness for the bank transaction and Telegram chat/message protect subscription activation and template grants against duplicate processing. Paid state, access changes and configured outbox records commit together. The buyer's existing status polling and receipt access follow committed state. [Payment verification](07-payment-verification.md) · [Signed webhooks](08-webhook-integration.md)
