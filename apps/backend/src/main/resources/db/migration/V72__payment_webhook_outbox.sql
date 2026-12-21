CREATE TABLE payment_webhook_outbox (
    id BIGINT NOT NULL AUTO_INCREMENT,
    event_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    receiver_key CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    payment_id VARCHAR(96) NOT NULL,
    event_type VARCHAR(48) NOT NULL,
    event_body TEXT NOT NULL,
    livemode BOOLEAN NOT NULL,
    status VARCHAR(16) NOT NULL,
    attempt_count INT NOT NULL DEFAULT 0,
    cycle_attempt_count INT NOT NULL DEFAULT 0,
    next_attempt_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_payment_webhook_event_id UNIQUE (event_id),
    CONSTRAINT uk_payment_webhook_milestone UNIQUE (receiver_key, payment_id, event_type),
    CONSTRAINT ck_payment_webhook_status CHECK (status IN ('PENDING', 'IN_FLIGHT', 'DELIVERED', 'DEAD')),
    INDEX idx_payment_webhook_claim (receiver_key, status, next_attempt_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payment_webhook_attempts (
    delivery_id BIGINT NOT NULL,
    attempt_no INT NOT NULL,
    started_at DATETIME(6) NOT NULL,
    finished_at DATETIME(6) NULL,
    outcome VARCHAR(32) NOT NULL,
    http_status SMALLINT NULL,
    PRIMARY KEY (delivery_id, attempt_no),
    CONSTRAINT fk_payment_webhook_attempt_outbox FOREIGN KEY (delivery_id)
        REFERENCES payment_webhook_outbox (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
