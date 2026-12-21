CREATE TABLE payment_checkout_keys (
    user_id BIGINT NOT NULL,
    request_key VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    purpose VARCHAR(16) NOT NULL,
    product_id BIGINT NOT NULL,
    order_code VARCHAR(50),
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (user_id, request_key),
    CONSTRAINT fk_payment_checkout_keys_user FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE CASCADE
);
