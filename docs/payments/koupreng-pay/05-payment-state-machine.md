# Payment lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: Catalog order and local checkout
    PENDING --> REVIEW_REQUIRED: Review requested or matching evidence
    PENDING --> EXPIRED: Local order window ends
    PENDING --> CANCELLED: Buyer closes hosted order locally
    REVIEW_REQUIRED --> PAID: Official bank record and independent match
    PENDING --> PAID: Verified official record or authenticated referenced alert
    EXPIRED --> PAID: Verified late reconciliation
    CANCELLED --> PAID: Verified late reconciliation
```

The unified API reports `REVIEW_REQUIRED` when the template status is `PAID_PENDING_REVIEW` or the subscription is pending review. The persisted financial status is the authority for receipts and access. Payment evidence can remain in the review queue without changing any specific order.

The hosted ABA page displayed its own approximately three-minute QR countdown during the audit. The Koupreng countdown applies to the local order. Local cancellation does not make the ABA URL unavailable or reverse money already received. Admin reconciliation can still claim a paid transaction after local expiry or cancellation. Scanned and provider-status states are unavailable for hosted checkout.
