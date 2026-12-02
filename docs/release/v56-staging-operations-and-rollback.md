# KOUPRENG V5.6 staging operations and rollback

The owner confirmed that the repository on their computer is the current test environment. Stage target, User and Admin HTTPS origins, provider, and deployment mechanism are unassigned. Deployment status is **NOT DEPLOYED — APPROVAL REQUIRED**. Use the local evidence to prepare the deployment record below.

## Prepare the candidate

1. Record the exact candidate commit, independent staging HTTPS origins and non-secret resource IDs, registry image digests, operator, test window, rollback operator, and agreed downtime. The services under review are Frontend User, Frontend Admin, the backend, a staging-only MySQL 8.4 instance, staging-only Redis, media storage, and the private edge and monitoring. Keep Telegram disabled or connect only to a mock. Payment uses fixture endpoints and records only.
2. Validate the declared resources with `python scripts/qa/check-staging-plan.py PATH_TO_NON_SECRET_PLAN.json`. Use canonical resource identifiers from inventory. The checker makes zero network calls and validates declarations only. A second operator must compare those identifiers with the actual infrastructure and archive the verified plan privately. Use `python -m unittest discover -s scripts/qa -p test_check_staging_plan.py -v` for the checker tests.
3. Select separate secret storage and synthetic accounts and data. Establish read-only inventory access, a migration account scoped to the staging schema, a narrower runtime DB account, and reviewed Redis, media, and backup ACLs. Set a unique staging issuer and signing key and two explicit allowed HTTPS origins. Keep the OAuth and Telegram provider configuration empty or test-only if they are outside the authorized rehearsal.
4. Qualify the edge configuration with the actual provider. Require direct origin isolation, TLS and renewal, unknown-host rejection, private health and metrics, sanitized proxy headers, authenticated-cache bypass, and verified streaming and body limits. The checked-in development Compose and Nginx examples need target-specific adaptation before use.
5. Resolve the existing production profile's real PayWay requirements before projecting it onto staging. Keep live provider links from both API responses and seeded package records, block outbound payment and Telegram traffic, and make payment evidence ingress and Telegram webhook/worker unavailable except on isolated fixture paths. Browser client links require separate verification because the browser has its own network access. Keep payment auto-confirm and auto-settle off. Test missing/forged or repeated inputs using the existing local fixtures and check that no live link or entitlement can cross environments. Avoid enabling the development profile or relaxing the production validator to satisfy this step.
6. Perform a backup/restore rehearsal against a dedicated schema and known synthetic object. Record elapsed time, Flyway applied versions and checksums, row counts, hashes, and asset retrieval. Compare the existing schema to the migration plan before starting the candidate. Preserve the pre-change version of every changed binary/config and record staging-only restore references.
7. Capture the evidence and get explicit owner approval for the host, exact SHA and service set, migrations, downtime window, and side effects. The staging rollout is expected to interrupt the rehearsal DB/app if a schema change requires a restart. Quantify downtime with the chosen provider and stored data before asking for approval.

The checker accepts this shape. All values here are examples for the offline checker. Use an inventory file outside Git for a real plan.

```json
{
  "commit": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "staging": {
    "user_origin": "https://stage.example.test",
    "admin_origin": "https://admin.stage.example.test",
    "mysql": "stage/mysql",
    "redis": "stage/redis",
    "media": "stage/media",
    "backups": "stage/backups",
    "secrets_scope": "stage/secrets"
  },
  "production": {
    "user_origin": "https://prod.example.test",
    "admin_origin": "https://admin.prod.example.test",
    "mysql": "prod/mysql",
    "redis": "prod/redis",
    "media": "prod/media",
    "backups": "prod/backups",
    "secrets_scope": "prod/secrets"
  },
  "mysql_version": "8.4.9",
  "payment_mode": "fixture-only",
  "telegram_mode": "disabled"
}
```

## Variables to map from the existing application

| Surface | Names and acceptance checks |
| --- | --- |
| User and Admin build | `VITE_API_URL` uses the same-origin `/api` gateway. `VITE_PUBLIC_APP_URL` and `VITE_USER_APP_URL` must agree with the assigned User HTTPS origin. Verify deep links, no indexing, safe canonical and Open Graph URLs, and that no production API or analytics collector is requested. |
| Backend environment | `SPRING_PROFILES_ACTIVE`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `FLYWAY_ENABLED`, `FLYWAY_VALIDATE_ON_MIGRATE`, `FLYWAY_BASELINE_ON_MIGRATE`. Use a verified TLS JDBC connection and preserve validation/checksums. Document the actual pool and request/shutdown settings. |
| Auth and perimeter | `JWT_SECRET`, `JWT_ISSUER`, `CORS_ALLOWED_ORIGINS`, `HTTPS_REQUIRED`, `HSTS_ENABLED`, `WAF_ENABLED`, `WAF_AUDIT_ONLY`, `DEV_MONITOR_ENABLED`, `CLIENT_ADDRESS_FORWARDED_HEADERS_ENABLED`. Verify cookie scope and flags, CSRF, privileges, and removal/normalization of untrusted forwarding headers at the boundary. |
| Redis | `SPRING_DATA_REDIS_HOST`, `SPRING_DATA_REDIS_PORT`, Redis credentials and TLS configured by the chosen service, `RATE_LIMIT_BACKEND`, `RATE_LIMIT_REDIS_KEY_PREFIX`, `RATE_LIMIT_FAIL_CLOSED`. Verify staging-only access, explicit memory and eviction policy, recovery, and rate-limit behavior through the gateway during a staging-only outage drill. |
| Storage | Choose private staging volume or dedicated provider resource. Where Cloudinary is selected, map `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`. Confirm ACLs, private download protection, cache and CORS, lifecycle and deletion. |
| Payment | Review `PAYMENT_PROVIDER_MODE`, `ABA_PAYWAY_STATIC_LINK`, `ABA_SUBSCRIPTION_BASIC_LINK`, `ABA_SUBSCRIPTION_PRO_LINK`, `ABA_SUBSCRIPTION_PREMIUM_LINK`, `ABA_PAYWAY_EXPECTED_MERCHANT`, `ADMIN_PAYMENT_SECRET`, `AUTO_CONFIRM_TELEGRAM_DETECTED`, `SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE` and seeded package links during profile qualification. No real values, credentials or transactions in this plan. |
| Telegram | Leave `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_USER_WEBHOOK_SECRET`, `TELEGRAM_ADMIN_WEBHOOK_SECRET` outside the disabled environment. Verify `TELEGRAM_EXPERIENCE_ENABLED`, `TELEGRAM_MINI_APP_ENABLED`, `TELEGRAM_CONFIGURE_COMMANDS`, and `TELEGRAM_DAILY_RSVP_ENABLED` are disabled. Mock-only allows use of `TELEGRAM_BOT_INTERNAL_URL` on a private mock network after verifying every outbound path. |
| Observability | `MANAGEMENT_ENDPOINTS_WEB_EXPOSURE_INCLUDE`, `MANAGEMENT_HEALTH_PROBES_ENABLED`, `MANAGEMENT_ENDPOINT_HEALTH_SHOW_DETAILS`, `API_LOGGING_ENABLED`, `API_LOGGING_INCLUDE_QUERY_STRING`. Keep health detail, metrics, dashboard, artifacts, alerts and alert sinks private. Verify deploy revision, latency, 4xx/5xx, pool pressure, Redis errors, payment/outbox lag, media errors, restart count, disk/memory, TLS expiry, and backup freshness. |

## Verification after an approved rollout

1. Verify the image digests and stage-only resources before starting services. Keep external ingress closed during startup and migration. Check Flyway validation with the staging migration account, run the approved migrations once, and verify current schema before opening the smoke-test gate.
2. Verify TLS/DNS and gateway from a nonprivileged client. Expect private Actuator, observability links, private uploads, and forbidden admin endpoints to be inaccessible. Verify SPA refresh, asset cache TTL and compression, request correlation, rate limits, and the absence of production requests.
3. Run the target-dependent checks in the [test matrix](v56-staging-test-matrix.md) using dedicated accounts and synthetic events. Verify public sharing links and media stay scoped. Verify fixture-only payment and Telegram isolation before testing their synthetic workflows. Isolate telemetry and logs.
4. Record image and backup IDs, monitoring and smoke results, owner visual decision, and remaining blockers. Keep approvals and external validation results with the exact candidate.

## Rollback

- Stop the staging rollout and gate ingress on failed startup/migration, unexpected provider traffic, authorization regression, data-integrity divergence, or an agreed error-budget breach. Capture redacted logs and timestamps. Pause workers before inspecting queued work.
- For an asset or app rollback, restore the previous image digest and edge config if they remain compatible with the migrated schema. Bypass or invalidate only staging caches. Confirm old build hashes, health, permission checks, and fixture paths before reopening ingress.
- For a migration or database rollback, retain the failed clone for inspection and redirect only staging to a fresh instance restored from the matching predeploy snapshot. Verify Flyway checksums, synthetic controls, and the media-to-row relationship. Restore matching storage only if the deployment changed it. Keep original applied migrations and audit evidence intact. If only forward repair is safe, keep staging isolated and approve the repair separately.
- For service failure, handle backend restart, pool saturation and DB access first. Confirm Redis failure is safe before restart/reconnect. Disable failed Telegram or media providers, preserve outbox/upload state, and check retries on restoration. For expired TLS, renew staging-only certificates and recheck origin enforcement. On rollback failure, leave ingress closed, preserve backups and escalate to the staging operator.
- A completed rollback requires an independent smoke check with the previous release, agreed restore point, restored visibility/authorization, and reviewed redacted logs. The local SQL restore measures the rehearsal environment only.
