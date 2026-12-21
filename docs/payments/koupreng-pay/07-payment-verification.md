# Payment verification

| Source | Effect on hosted orders |
| --- | --- |
| ABA's merchant record reviewed by ADMIN | May settle after the reviewer independently links the bank record to the order and verifies the merchant, amount, currency and unreversed success. |
| Original authenticated PayWay Telegram alert | The gated verifier requires the per-order reference echoed in the original bank alert, merchant identity, currency, exact amount, approval code, a unique transaction ID and a valid checkout window. Subscriptions also require the same normalized full payer name and last three digits. |
| Order status poll, browser redirect, QR scan, reference supplied by the customer, or a screenshot | May guide support triage. Each leaves settlement unchanged. |

Every successful reconciliation locks the selected order, claims the shared transaction record, records the reviewer and rationale, activates the subscription or grants template access, and persists audit or configured outbox records in the transaction. The customer can then open a receipt. The settlement paths handle expired hosted orders and orders cancelled locally.

The verifier's reference format is a Koupreng integration contract tested with synthetic alerts. Before enabling it, confirm that the merchant has an authorized ABA payment surface where the payer can enter the checkout reference, and observe ABA preserving that value in an original authenticated alert. The observed public Open Amount flow exposed no remark field.
