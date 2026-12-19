ALTER TABLE payment_evidence
    ADD COLUMN reported_merchant VARCHAR(120),
    ADD COLUMN bank_transaction_at DATETIME(6);

CREATE TABLE hosted_payment_intents (
    order_code VARCHAR(50) PRIMARY KEY,
    payer_fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    active_fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin,
    created_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    lookup_transaction_id VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin,
    lookup_approval_code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin,
    CONSTRAINT uk_hosted_payment_active_payer UNIQUE (active_fingerprint),
    INDEX idx_hosted_payment_candidate (payer_fingerprint, created_at, expires_at)
);
