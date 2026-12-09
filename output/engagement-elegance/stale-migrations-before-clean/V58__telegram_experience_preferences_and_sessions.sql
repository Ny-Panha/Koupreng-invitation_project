-- Additive Telegram V7.1 state. No payment, entitlement or historical evidence is changed.
CREATE TABLE telegram_account_preferences (
    user_id BIGINT NOT NULL,
    locale VARCHAR(2) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'km',
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Phnom_Penh',
    publication_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    rsvp_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    payment_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    countdown_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    daily_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    quiet_start TIME NULL,
    quiet_end TIME NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_telegram_account_preferences PRIMARY KEY (user_id),
    CONSTRAINT fk_telegram_account_preferences_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT chk_telegram_account_preferences_locale CHECK (locale IN ('km', 'en')),
    CONSTRAINT chk_telegram_account_preferences_quiet CHECK (
        (quiet_start IS NULL AND quiet_end IS NULL) OR (quiet_start IS NOT NULL AND quiet_end IS NOT NULL AND quiet_start <> quiet_end)
    )
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE telegram_identity_preferences (
    bot_context VARCHAR(5) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    telegram_user_id BIGINT NOT NULL,
    locale VARCHAR(2) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'km',
    language_chosen BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_telegram_identity_preferences PRIMARY KEY (bot_context, telegram_user_id),
    CONSTRAINT chk_telegram_identity_preferences_context CHECK (bot_context IN ('USER', 'ADMIN')),
    CONSTRAINT chk_telegram_identity_preferences_locale CHECK (locale IN ('km', 'en'))
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE telegram_mini_sessions (
    session_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    bot_context VARCHAR(5) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    user_id BIGINT NOT NULL,
    telegram_user_id BIGINT NOT NULL,
    init_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    client_nonce_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_telegram_mini_sessions PRIMARY KEY (session_id),
    CONSTRAINT fk_telegram_mini_sessions_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT uk_telegram_mini_sessions_init UNIQUE (bot_context, init_hash),
    CONSTRAINT chk_telegram_mini_sessions_context CHECK (bot_context IN ('USER', 'ADMIN')),
    INDEX idx_telegram_mini_sessions_expiry (expires_at),
    INDEX idx_telegram_mini_sessions_user (user_id, revoked, expires_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE notifications
    ADD COLUMN telegram_template_key VARCHAR(100) NULL,
    ADD COLUMN telegram_template_args JSON NULL;

