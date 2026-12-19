CREATE TABLE web_push_subscriptions (
    id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    endpoint_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    user_id BIGINT NOT NULL,
    token_version BIGINT NOT NULL,
    audience VARCHAR(8) NOT NULL,
    encrypted_subscription VARBINARY(4096) NOT NULL,
    category_mask INT NOT NULL,
    language CHAR(2) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    last_seen_at DATETIME(6) NOT NULL,
    revoked_at DATETIME(6) NULL,
    last_test_at DATETIME(6) NULL,
    CONSTRAINT uk_web_push_endpoint UNIQUE (endpoint_hash),
    CONSTRAINT fk_web_push_subscription_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_web_push_account (user_id, audience, revoked_at)
);

CREATE TABLE web_push_deliveries (
    notification_id BIGINT NOT NULL,
    subscription_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    next_attempt_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    finished_at DATETIME(6) NULL,
    PRIMARY KEY (notification_id, subscription_id),
    CONSTRAINT fk_web_push_delivery_notification FOREIGN KEY (notification_id) REFERENCES notifications(notification_id) ON DELETE CASCADE,
    CONSTRAINT fk_web_push_delivery_subscription FOREIGN KEY (subscription_id) REFERENCES web_push_subscriptions(id) ON DELETE CASCADE,
    INDEX idx_web_push_due (finished_at, next_attempt_at)
);
