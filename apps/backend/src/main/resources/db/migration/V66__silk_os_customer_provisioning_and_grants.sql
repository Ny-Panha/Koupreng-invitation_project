-- Koupreng V10.0 (SILK OS): Customer provisioning provenance, credential expiry,
-- explicit subscription grant source/audit columns, and admin operation idempotency.

ALTER TABLE users
    ADD COLUMN account_source VARCHAR(30) NOT NULL DEFAULT 'SELF_REGISTERED',
    ADD COLUMN must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN temp_password_expires_at DATETIME(6) NULL,
    ADD COLUMN created_by_admin_id BIGINT NULL,
    ADD INDEX idx_users_account_source (account_source);

ALTER TABLE subscriptions
    ADD COLUMN grant_source VARCHAR(30) NOT NULL DEFAULT 'PAID_ORDER',
    ADD COLUMN grant_reason VARCHAR(240) NULL,
    ADD COLUMN granted_by_admin_id BIGINT NULL,
    ADD COLUMN revoked_at DATETIME(6) NULL,
    ADD COLUMN revoked_by_admin_id BIGINT NULL,
    ADD COLUMN revoke_reason VARCHAR(240) NULL,
    ADD INDEX idx_subscriptions_grant_source (grant_source);

UPDATE subscriptions
   SET grant_source = 'ADMIN_GRANT'
 WHERE confirm_source = 'DEMO_ADMIN_GRANT';

CREATE TABLE IF NOT EXISTS admin_idempotency_keys (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    scope VARCHAR(64) NOT NULL,
    idempotency_key VARCHAR(120) NOT NULL,
    actor_user_id BIGINT NOT NULL,
    resource_id BIGINT NULL,
    response_json TEXT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_admin_idempotency_scope_key UNIQUE (scope, idempotency_key)
);
