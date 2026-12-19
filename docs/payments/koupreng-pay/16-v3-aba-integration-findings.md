# V3 ABA integration findings

## Merchant checkout observed on December 12, 2026

The public payment link displayed **KOEURNG VIREAK** and accepted an editable USD amount. In Brave, entering USD 0.01 and continuing displayed a bank-hosted KHQR and a countdown. The browser observed one successful same-origin POST from the ordinary checkout interaction. The form and KHQR view exposed no visible order-reference input or verified ABA Mobile link. The probe ended at the QR screen, before any payment. [ABA merchant checkout](https://link.payway.com.kh/ABAPAYC8600402j)

| Capability | Public checkout for this merchant | Documented merchant integration |
| --- | --- | --- |
| Amount, currency and merchant | Customer enters the USD amount on the merchant page | Merchant credentials and a signed server request attest to the merchant and submit the exact amount and currency |
| Checkout URL and expiry | Reusable merchant URL and a countdown on the bank page | Payment Link API returns a generated URL, link identifier, merchant reference and expiry |
| KHQR and ABA Mobile | Bank-hosted KHQR observed. No programmatic output verified | ABA QR API documents the genuine QR string, QR image and ABA Mobile deep link |
| Session-to-transaction mapping | No supported machine-readable binding established | Payment Link documents a merchant-reference pushback and `tran_id`. QR integration documents a transaction ID, return parameters and payment-status checking |
| Authoritative status | No authorized programmatic status access established | ABA Check transaction uses a signed request with an ABA-issued merchant ID, API key and the specific `tran_id` |

[ABA Payment Link API](https://developer.payway.com.kh/payment-link/overview) · [ABA QR API](https://developer.payway.com.kh/aba-qr-api/overview) · [ABA Check transaction](https://developer.payway.com.kh/ecommerce-checkout/check-transaction)

The owner confirmed access to the public link only. There is no verified ABA agreement or issued credential for this merchant to create authenticated per-order sessions or check a transaction from the backend. PayWay's documented API is a candidate once ABA confirms the merchant's access, the correct QR or e-commerce product, allowed hosts, callback contract and exact identifier returned at each stage. Sandbox credentials permit a sandbox test for the enrolled merchant. Production access requires ABA's approval for the live merchant.

The existing `ABA_WEB_CHECKOUT` provider retains the bank-hosted handoff. In-app QR retrieval, bank-side expiry, authoritative status and exact bank session mapping are blocked. The same-origin customer page request establishes browser behavior only. The V3 source uses no ABA page automation and adds no payment service dependency. KHQRPay was reviewed through its public docs and OpenAPI for architecture. [KHQRPay docs](https://khqrpay.dev/docs) · [KHQRPay OpenAPI](https://khqrpay.dev/openapi.json)
