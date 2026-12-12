# Payment threat model

| Boundary or risk | Current control and remaining test |
| --- | --- |
| Account and order ownership | Authenticated owner-scoped read, refresh, cancel and receipt. Admin namespaces enforce ADMIN authority. |
| Price, currency or merchant substitution | Backend catalog chooses exact amounts and eligible products. The enabled hosted link must equal the verified merchant link. Review checks exact amount and currency. |
| Forged payment or privilege escalation | Customer actions cannot settle. ABA callback cannot handle hosted orders. Admin attests to the official merchant record. |
| Replay and concurrent settlement | Owner-scoped idempotency key plus order locks, shared transaction evidence, unique Telegram message identity, and serialized user fulfillment. |
| Malicious webhook receiver | Fixed deployment configuration, HTTPS, approved public IPv4 pin, TLS hostname check, no redirects, bounded network timeouts and signature with timestamp and event ID. |
| Alert attribution and late payments | Original numeric sender and chat allowlist. Ambiguous or incomplete evidence is queued. Existing pending, expired and locally cancelled orders can be reconciled. |
| Secret handling | Real dotenv files remain ignored. Webhook config is injected at deployment. Secrets are excluded from provider health and delivery logs. |
| Denial of service and operations | Existing API rate limits, bounded background delivery and explicit admin retry. ABA is accessed by the customer browser only in hosted mode. |
| Financial evidence privacy | Do not record unneeded payer data. Existing evidence retains optional payer hints for review. A dedicated automated evidence retention policy is pending. |

Manual review requires independent order correlation. Shared payer names, account suffix collisions and unrelated transfers can remain ambiguous. Leave those transactions unresolved until sufficient official evidence is available.
