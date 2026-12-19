# Telegram evidence

The dedicated admin payment bot uses the existing Telegram webhook, numeric chat and bot sender allowlists, the webhook secret, and backend service authentication. The existing user bot remains responsible for buyer messages. An original eligible alert can enter review without a payer suffix when it contains a bank transaction ID, amount and currency. Forwarded and edited payment notifications are ignored.

```mermaid
flowchart TD
    Alert[Original ABA merchant alert] --> Worker[Telegram webhook and numeric sender checks]
    Worker --> Dedup[Update ID processing cache]
    Dedup --> Evidence[Spring evidence store]
    Evidence --> Unique[Unique chat message and transaction]
    Unique -->|Verified hosted order reference| Commit[Committed entitlement and notification]
    Unique -->|Requires investigation| Review[ADMIN official bank reconciliation]
    Review --> Commit
```

Read-only Bot API checks confirmed distinct User and Admin bots with configured webhooks. The admin bot was an administrator of the allowlisted merchant chat and the configured bank sender was a member. Actual delivery of an unsolicited original ABA alert and the bot-to-bot mode remain unverified. See [the feasibility record](01-aba-checkout-feasibility.md) for sources and limits.

When hosted checkout creates orders on the shared merchant account, the legacy fixed-link Telegram auto-settlement path is blocked. A historical hosted order also keeps that guard in effect after hosted creation is disabled. The distinct hosted verifier checks the original alert and the exact per-order reference before it can settle. The bank transaction ID and chat/message keys provide durable deduplication after the worker's in-memory update cache expires.
