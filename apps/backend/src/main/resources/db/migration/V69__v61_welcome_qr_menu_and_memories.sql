-- Koupreng V6.1: Event Welcome QR, Moderated Event Memories Gallery, Photographer Passes, and Optional RSVP Meal Preference

CREATE TABLE IF NOT EXISTS event_welcome_qr (
    invitation_id BIGINT NOT NULL PRIMARY KEY,
    welcome_token VARCHAR(80) NOT NULL,
    seat_lookup_mode VARCHAR(30) NOT NULL DEFAULT 'VERIFIED',
    memories_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    guest_uploads_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    auto_approve_photographer BOOLEAN NOT NULL DEFAULT TRUE,
    revoked_at DATETIME(6) NULL,
    rotated_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_event_welcome_qr_token UNIQUE (welcome_token),
    CONSTRAINT fk_event_welcome_qr_invitation FOREIGN KEY (invitation_id) REFERENCES invitations(invitation_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS event_memories (
    memory_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invitation_id BIGINT NOT NULL,
    uploaded_by_user_id BIGINT NULL,
    uploader_role VARCHAR(30) NOT NULL,
    uploader_name VARCHAR(150) NULL,
    album_name VARCHAR(120) NULL,
    caption VARCHAR(500) NULL,
    storage_key VARCHAR(255) NOT NULL,
    storage_provider VARCHAR(40) NOT NULL DEFAULT 'local',
    mime_type VARCHAR(60) NOT NULL,
    file_size BIGINT NOT NULL,
    width INT NULL,
    height INT NULL,
    moderation_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    moderated_by_user_id BIGINT NULL,
    moderated_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_event_memories_invitation FOREIGN KEY (invitation_id) REFERENCES invitations(invitation_id) ON DELETE CASCADE,
    CONSTRAINT fk_event_memories_uploader FOREIGN KEY (uploaded_by_user_id) REFERENCES users(user_id) ON DELETE SET NULL,
    CONSTRAINT fk_event_memories_moderator FOREIGN KEY (moderated_by_user_id) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_event_memories_inv_status_created (invitation_id, moderation_status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS event_photographer_passes (
    pass_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invitation_id BIGINT NOT NULL,
    label VARCHAR(120) NOT NULL,
    token_hash VARCHAR(128) NOT NULL,
    token_prefix VARCHAR(16) NOT NULL,
    created_by_user_id BIGINT NULL,
    revoked_at DATETIME(6) NULL,
    expires_at DATETIME(6) NULL,
    last_used_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_photographer_pass_hash UNIQUE (token_hash),
    CONSTRAINT fk_photographer_pass_invitation FOREIGN KEY (invitation_id) REFERENCES invitations(invitation_id) ON DELETE CASCADE,
    CONSTRAINT fk_photographer_pass_creator FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_photographer_pass_inv (invitation_id, revoked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE rsvps
    ADD COLUMN meal_preference VARCHAR(255) NULL;
