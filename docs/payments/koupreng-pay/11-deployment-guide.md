# Deployment configuration

The implementation is configured with existing Spring and Compose conventions. Deploy the backend and both frontends together after database backup and change review so the shared checkout contract and CORS configuration arrive with the user interface.

| Setting | Value or purpose |
| --- | --- |
| `ABA_WEB_CHECKOUT_ENABLED` | Defaults to false. Creates USD hosted orders when enabled and eligible. |
| `ABA_WEB_CHECKOUT_MERCHANT_LINK` | `https://link.payway.com.kh/ABAPAYC8600402j`. Startup validates it when hosted mode is enabled. |
| `ABA_WEB_CHECKOUT_TELEGRAM_AUTO_SETTLE` | Defaults to false. Enable only after verified transport of the exact per-order reference through ABA and the original PayWay Telegram alert. |
| `SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE` | Keep false for a shared-merchant hosted pilot. |
| `CORS_ALLOWED_HEADERS` | Include `Idempotency-Key` when using a custom value and cross-origin frontend. |
| `KOUPRENG_PAY_WEBHOOK_ENABLED` | Defaults to false. Enable only after configuring and testing the approved receiver. |
| `KOUPRENG_PAY_WEBHOOK_ENDPOINT`, `KOUPRENG_PAY_WEBHOOK_ALLOWED_IPV4` | Approved HTTPS receiver and its public IPv4 pin. |
| `KOUPRENG_PAY_WEBHOOK_SIGNING_KEY_ID`, `KOUPRENG_PAY_WEBHOOK_SIGNING_SECRET` | Receiver's matching key ID and a base64 key of 32–64 random bytes. |
| `KOUPRENG_PAY_WEBHOOK_PREVIOUS_KEY_ID`, `KOUPRENG_PAY_WEBHOOK_PREVIOUS_SECRET` | Optional key-rotation overlap. |
| `PAYMENT_ORDER_EXPIRY_MINUTES` | Local checkout window. ABA sets its own QR session window. |

### Deploy or rehearse

1. Run `docker compose config --quiet` and verify the exact values using a secure local session.
2. Back up the target database and verify Flyway history. Apply any pending payment migrations through V73. Confirm schema validation and check `/actuator/health/readiness`.
3. Exercise the existing fixed-link flow with safe fixtures while hosted checkout remains disabled.
4. Verify admin provider and webhook capability labels. Keep hosted creation disabled until the owner can enable automatic activation with verified bank-to-order evidence. Keep webhook delivery disabled until an approved receiver is ready.

```mermaid
flowchart LR
    Gateway[Gateway proxy] --> React[User and admin builds]
    Gateway --> Spring[Spring Boot]
    Spring --> DB[(MySQL + Flyway)]
    Spring --> Redis[(Redis rate limits)]
    Spring --> Python[Existing Telegram worker]
    Spring -->|Opt-in signed HTTPS| Receiver[Approved receiver]
    React -->|Customer follows link| ABA[ABA public checkout]
```

For a deterministic local status fixture, start the backend with the additional `payment-sandbox` Spring profile and use ADMIN `GET /api/v1/admin/payments/sandbox/{scenario}`. Example scenarios are `PENDING`, `SUCCESS`, `LATE_PAYMENT`, and `PROVIDER_DOWNTIME`. The sandbox controller is excluded from prod, production and staging and has no persistence or entitlement access.
