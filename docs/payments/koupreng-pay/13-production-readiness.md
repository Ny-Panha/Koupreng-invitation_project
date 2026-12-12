# Production readiness

The owner confirmed that the merchant has the public ABA link only. The target is automatic activation for ordinary successful payments. The hosted handoff remains disabled because the public link does not provide trusted success evidence tied to a unique Koupreng order. Existing review tools are available for exceptions and historical orders.

| Capability | State |
| --- | --- |
| ABA Open Amount USD and bank-hosted KHQR | VERIFIED in Brave without a payment. |
| Hosted checkout, server pricing and shared first-party API | Implemented. The local feature flag defaults off. |
| Manual bank-record reconciliation, receipt and entitlement | Implemented and exercised with isolated MySQL fixtures. A real financial acceptance test remains pending. |
| Direct ABA dynamic QR or transaction API, in-app bank expiry and ABA Mobile deep link | BLOCKED. Merchant API access and an authorized order-correlation contract were not established. |
| Telegram evidence and automatic settlement | PARTIAL. Existing bots and configuration checked. The gated reference verifier is implemented. Genuine original alert delivery with an intact checkout reference is unverified. |
| Buyer-assisted lookup | Implemented for V2 orders. A matching receipt lookup keeps the transaction unpaid until independent verification is available. |
| Signed webhooks | Implemented and verified with isolated MySQL and local HTTPS fixtures. A live receiver and its approved IP are pending. |
| Khmer and English checkout and admin UI | Implemented. Browser fixture evidence covers the requested localized and responsive states listed in the test report. |
| Payment operations | PARTIAL. Order status, currency totals, evidence queue, delivery activity and provider configuration are available. Live provider failure rates and verified provider polling require a supported provider contract. |
| Mock scenarios | Available with the local admin sandbox profile. In-app mock dynamic KHQR display and mock settlement against production orders are unavailable. |
| Production activation | BLOCKED pending an authorized bank interface with independently verifiable per-order correlation, successful local and live acceptance, and explicit approval of a specific live test payment. |

A live acceptance proposal must name the exact amount, currency, merchant and order before any funds move. Identify the independent official evidence the administrator will use, then validate exactly one committed settlement, entitlement and receipt. Record the Telegram step separately if the original merchant alert fails to arrive.
