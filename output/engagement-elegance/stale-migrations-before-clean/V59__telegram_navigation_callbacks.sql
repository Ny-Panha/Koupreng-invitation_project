-- Keep the already-applied V58 checksum stable. Navigation state is additive.
CREATE TABLE telegram_navigation_callbacks (
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    bot_context VARCHAR(5) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    telegram_user_id BIGINT NOT NULL,
    route_json JSON NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    INDEX idx_telegram_navigation_expiry (expires_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
