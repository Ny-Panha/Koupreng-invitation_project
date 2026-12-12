# ABA Web Checkout feasibility

Checked on 2026-12-12 in Asia/Phnom_Penh. The owner-supplied link opened in Brave (Chromium 159.0.8154.59) using a clean desktop context and a mobile viewport. The bank displayed **KOEURNG VIREAK**, the **Entertainment & Art** merchant category, and an editable amount with a **USD** label. The merchant display name alone does not identify the settlement account or establish API access. [Owner-supplied ABA Payment Link](https://link.payway.com.kh/ABAPAYC8600402j)

Entering USD 0.01 and choosing **Continue** rendered a bank-hosted ABA KHQR panel with the same merchant name and exact displayed amount. In the mobile viewport, the bank rendered the code on a 160 × 160 canvas and showed a countdown that moved from 02:56 to 02:52. After the timer elapsed, the QR panel closed and displayed **Session Expired** with a **Try Again** action. The browser made a same-origin checkout request and received HTTP 200. The audit captured the request method, origin, resource type and status. No payment was scanned or submitted. The audit retained no bank session identifiers, QR contents, bank response bodies, screenshots of the QR, or account credentials.

## Capability matrix

| # | Question | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Open Amount link | VERIFIED | The supplied link opened with an editable amount field. |
| 2 | Merchant identity | PARTIALLY_VERIFIED | ABA publicly displays `KOEURNG VIREAK`. The official merchant ID and settlement account were outside the public audit. |
| 3 | Currency | VERIFIED | The supplied link displays USD on the amount entry and QR screens. No currency selector was visible. |
| 4 | Customer-entered amount | VERIFIED | USD 0.01 entered on the form appeared as USD 0.01 on the bank's QR screen. |
| 5 | Unique checkout session | PARTIALLY_VERIFIED | Opening the QR triggered a browser checkout request. ABA did not expose a session identifier or uniqueness guarantee through an authorized integration for this link. |
| 6 | Dynamic KHQR | PARTIALLY_VERIFIED | The ABA-hosted page displayed a time-limited ABA KHQR after amount entry. Bank API access and the QR payload were outside the public audit. |
| 7 | Unique transaction ID | UNVERIFIED | No transaction ID was visible before payment. No bank payment completed during the audit. |
| 8 | Merchant order reference or remark | UNSUPPORTED | No remark or order field was offered in the observed customer flow. ABA documents merchant reference numbers for links created through its credentialed Payment Link API. |
| 9 | Recipient and amount in the QR payload | PARTIALLY_VERIFIED | The QR panel displayed the expected name and amount. The audit did not decode the QR or cross-check its recipient account. |
| 10 | QR expiration | PARTIALLY_VERIFIED | The page displayed a countdown near three minutes. An absolute expiration timestamp or supported application API was unavailable. |
| 11 | ABA Mobile deep link | UNVERIFIED | The observed mobile layout offered scan or download instructions. A supported app-launch link for this hosted checkout was unavailable. |
| 12 | Scan versus successful payment | UNVERIFIED | The code rendered. The audit did not scan, transfer funds, or observe a scan status event. |
| 13 | Reliable payment status | BLOCKED | ABA's documented status API requires an ABA merchant ID, transaction ID, and signed request. Access for this link was unverified. The ABA Merchant Portal remains the manual verification source. |
| 14 | Correlation with original PayWay Telegram alert | UNVERIFIED | Bot and webhook checks succeeded. An original alert carrying independent correlation to a KoupReng order was not observed. |
| 15 | Limits and restrictions | PARTIALLY_VERIFIED | The official Check Transaction API documents its own limits. The public checkout has no documented machine-to-machine rate limit for this use. |
| 16 | Merchant authorization to automate | BLOCKED | ABA documents credentialed automation. The owner's specific agreement and bank authorization for a production wrapper were unavailable. |
| 17 | Distinguishing simultaneous identical amounts | BLOCKED | The observed link does not carry an order reference. An identical amount and currency cannot establish which order received payment. |
| 18 | Checkout expiry | VERIFIED | The countdown ended and the bank replaced the QR with **Session Expired** and a **Try Again** action. Bank-side acceptance of an expired code was outside the public audit. |
| 19 | Payment just before expiration | UNVERIFIED | The audit did not make a payment near expiration. A trusted official record would still need reconciliation against the original order. |
| 20 | Effect of restarting checkout on previous QR | UNVERIFIED | Whether ABA invalidates a previous QR on reopening the link requires an authorized provider contract or controlled live acceptance. |

## Provider decision

KoupReng can open the configured ABA Payment Link as a hosted checkout. KoupReng owns the order ID, catalog price, supported currency, local timeout, and receipt and entitlement decisions. The customer enters the exact amount on ABA's page. The checkout response should provide a hosted URL and leave bank QR, deep link, status polling, and cancellation capabilities unsupported for this adapter. Local expiration records the KoupReng checkout state. ABA controls the payment link and its on-page timer. [ABA Payment Link](https://www.payway.com.kh/payment-link/)

ABA documents credentialed APIs for link creation, dynamic QR, and transaction verification. The Payment Link API requires merchant credentials and an ABA-provided RSA key. The Check Transaction API also requires a signed request. A customer-facing page can render a QR through ordinary browser activity without granting KoupReng the right or credentials to perform those operations. ABA's published general terms describe processing through the hosted page unless the merchant terms agree otherwise and restrict copying customer payment details. The owner's specific merchant terms require separate confirmation before production automation. [Payment Link API](https://developer.payway.com.kh/payment-link/create-payment-link) · [ABA QR API](https://developer.payway.com.kh/aba-qr-api/overview) · [Check Transaction API](https://developer.payway.com.kh/ecommerce-checkout/check-transaction) · [ABA PayWay terms, section 6](https://www.ababank.com/fileadmin/user_upload/Announcements/News/PayWay_Mobile/PayWay_Mobile_Terms_and_Conditions.pdf#page=12)

Route hosted payments to existing evidence and official-record review until independent correlation is available. Match the official merchant record to the specific order before issuing a receipt or granting access. Treat amount-only matches as ambiguous, including identical-price orders, template and subscription collisions, and other transfers to the same merchant. Test transitions with an isolated mock provider. Keep live automatic settlement gated on the approved bank-to-order evidence chain.

## Read-only Telegram checks

Telegram `getMe` and `getWebhookInfo` confirmed two distinct authorized bot identities with configured webhooks, zero queued updates, and no reported webhook delivery error at the time of the check. Each webhook included message or channel-post update types. Local worker configuration includes a numeric merchant sender and an allowed numeric chat. `getChatMember` reported the Admin Payment Bot as administrator and the configured sender as a member in that chat. No token, bot or chat identifier, private endpoint, or webhook secret was recorded. No webhook or chat configuration was changed. [Telegram Bot API](https://core.telegram.org/bots/api)

Actual delivery of an original ABA alert and its order-reference fields remains unverified. Telegram documents Bot-to-Bot Communication Mode and additional requirements for unsolicited bot messages in groups. Membership, webhook subscription, and administrator status do not establish whether that mode is enabled or ABA emits a compatible update. [Telegram bot-to-bot communication](https://core.telegram.org/api/bots/bot-to-bot)

## Reference material

Bakong provides the Cambodia KHQR payment-system context. The KHQRPay documents illustrate payment objects, signing, and asynchronous delivery as product references. The research called no KHQRPay payment API. [National Bank of Cambodia Bakong](https://bakong.nbc.gov.kh/) · [KHQRPay docs](https://khqrpay.dev/docs) · [Payments](https://khqrpay.dev/docs/payments) · [Webhooks](https://khqrpay.dev/docs/webhooks) · [OpenAPI specification](https://khqrpay.dev/openapi.json)
