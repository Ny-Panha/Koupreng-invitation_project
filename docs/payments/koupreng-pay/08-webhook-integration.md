# KoupReng Pay webhook delivery

KoupReng Pay can notify one deployment-configured HTTPS receiver about committed payment milestones. Delivery is disabled by default. The receiver cannot authorize or modify a KoupReng payment or entitlement. This integration uses the backend, MySQL, and an open-source HTTP client.

## Configuration

Add the settings to the backend runtime environment and apply Flyway V72 before enabling delivery. Keep secrets in the deployment's secret store. The receiver must have a TLS certificate valid for the configured hostname and an approved static public IPv4 address. Verify that the address belongs to the receiver before configuring it. The HTTP client binds the exact configured hostname to that address and keeps the hostname for TLS verification. It also disables redirects, proxies inherited from the environment, and automatic HTTP retries. [Apache HttpClient DNS resolver reference](https://hc.apache.org/httpcomponents-client-5.6.x/current/httpclient5/apidocs/org/apache/hc/client5/http/DnsResolver.html)

| Variable | Value |
| --- | --- |
| `KOUPRENG_PAY_WEBHOOK_ENABLED` | `false` by default. Set to `true` after the receiver is ready. |
| `KOUPRENG_PAY_WEBHOOK_ENDPOINT` | An HTTPS hostname and explicit path on port 443, such as `https://hooks.example.com/payments`. |
| `KOUPRENG_PAY_WEBHOOK_ALLOWED_IPV4` | The approved public IPv4 literal. Private, loopback, link-local, reserved, and IPv6 destinations are rejected. |
| `KOUPRENG_PAY_WEBHOOK_SIGNING_KEY_ID` | One to 32 letters, digits, underscores, or hyphens. |
| `KOUPRENG_PAY_WEBHOOK_SIGNING_SECRET` | Standard Base64 encoding of 32 to 64 random bytes. |
| `KOUPRENG_PAY_WEBHOOK_PREVIOUS_KEY_ID` | Optional previous key ID for rotation. |
| `KOUPRENG_PAY_WEBHOOK_PREVIOUS_SECRET` | Optional previous Base64 secret. Both previous key settings must be present together. |

A change to the receiver URL freezes queued deliveries for the old URL and starts a new receiver history. Restoring the prior URL resumes its queue. A new signing secret or approved IP for the same URL preserves the queue. All backend instances must use the same webhook settings for a given environment.

## Request and signature

Requests use `POST` and `Content-Type: application/json`. This payload is an example from the KoupReng contract.

```json
{
  "id": "ac8e63a2-2c13-43bc-8f72-0621a9df54f3",
  "type": "payment.completed",
  "apiVersion": "1",
  "livemode": true,
  "data": {
    "paymentId": "SUB_EXAMPLE_001",
    "orderCode": "SUB_EXAMPLE_001",
    "provider": "ABA_WEB_CHECKOUT",
    "amount": "13.00",
    "currency": "USD",
    "status": "PAID"
  }
}
```

The `KoupReng-Webhook-Id` header equals the payload `id`. `KoupReng-Webhook-Timestamp` is the UTC Unix time of the attempt in seconds. `KoupReng-Webhook-Signature` carries `keyId=signature`. During rotation it carries `currentKeyId=currentSignature,previousKeyId=previousSignature`. The signing input is the ASCII prefix `v1.<keyId>.<eventId>.<timestamp>.` followed by the exact UTF-8 JSON bytes. Each HMAC-SHA256 uses the decoded secret for its key ID and is encoded in URL-safe Base64 without padding.

Receiver processing

1. Limit the request size and require one canonical UUID and timestamp in the headers. Reject timestamps outside five minutes in either direction and reject malformed signatures.
2. Select an expected key ID for this receiver. Compute the signature from the raw bytes and compare the decoded tags in constant time. Verify the signed body `id` equals the header and check the API version, event type, and `livemode`.
3. In the same transaction as the receiver's downstream changes, insert the event ID under a unique constraint. A known, previously committed event should return success without repeating those changes. Timestamps limit replay age, while the persisted event ID handles retries and duplicates within that window.
4. Return a `2xx` status after the receiver commits the event. Prefer `204` with an empty body. Preserve event IDs across restarts and across your normal administrative retry window. Events can arrive out of order.

To rotate a key, configure the receiver to recognize both key IDs, then deploy the new active key alongside the previous key. After verifying delivery with the new key, remove the previous signing configuration and then retire it at the receiver. Current signatures apply to each attempt even when the event predates rotation.

## Delivery lifecycle

```mermaid
flowchart LR
    A[Payment transaction] --> B[Insert one event per milestone before commit]
    B -->|Commit succeeds| C[Pending]
    B -->|Transaction rolls back| X[Event is discarded]
    C --> D[Worker claims a 60-second database lease]
    D --> E[Signed HTTPS request]
    E -->|2xx| F[Delivered]
    E -->|Temporary failure| G[Retry with backoff and jitter]
    G --> C
    E -->|Permanent failure or attempts exhausted| H[Dead]
    H -->|Audited ADMIN retry| C
    D -->|Worker stops before recording result| I[Expired lease]
    I -->|Attempts remain| C
    I -->|Attempts exhausted| H
```

The outbox shares the originating payment transaction and deduplicates milestones by receiver, payment ID, and event type. The worker sends outside the transaction and records each attempt in a separate transaction. Multiple backend instances claim rows using `FOR UPDATE SKIP LOCKED`. A late worker result cannot overwrite a newer claim. Network errors, HTTP 408, 425, 429, and 5xx are retried up to six total attempts per run. The delay starts at 30 seconds and doubles with up to 25% jitter. Other 3xx and 4xx responses enter `DEAD`. The receiver body is never consumed by the application. HTTP header parsing and connection and request durations are bounded. [IANA IPv4 special-purpose registry](https://www.iana.org/assignments/iana-ipv4-special-registry)

The payment application emits `payment.created`, `payment.pending`, `payment.completed`, `payment.review_required`, `subscription.activated`, and `template.access_granted` where the corresponding milestone is published. `payment.expired` is emitted for an expired local hosted checkout. The contract reserves `payment.detected`, `payment.verifying`, and `payment.failed` for verified application transitions. `webhook.test` is an operator-triggered event with a generated reference, a zero amount and `livemode: false`. It creates a delivery fixture.

## Operator API

All operations require a signed-in administrator. Delivery history includes identifiers, timestamps, attempt counts, sanitized HTTP status and outcomes. It omits the payload, destination, secret and recipient response.

| Request | Purpose |
| --- | --- |
| `GET /api/v1/admin/payments/webhooks/deliveries?beforeId=` | Read up to 50 deliveries and detect whether a receiver is enabled. Use the last returned ID for the next page. |
| `GET /api/v1/admin/payments/webhooks/deliveries/{id}/attempts?beforeAttempt=` | Read up to 50 attempts for a delivery, newest first. |
| `POST /api/v1/admin/payments/webhooks/deliveries/{id}/retry` | Queue an audited retry for a dead delivery belonging to the current receiver. |
| `POST /api/v1/admin/payments/webhooks/test` | Queue an audited nonfinancial test event. |

For a deployment test, send `webhook.test` through the operator API, ensure its row reaches `DELIVERED`, and verify the receiver checked the signature and wrote the event ID. To test retries on a staging receiver, return HTTP 503 for the first attempt, then return 204. Check that both attempts have the same event ID and that the receiver applied the fixture once. Use the original receiver configuration to recover any previously queued endpoint-specific deliveries.
