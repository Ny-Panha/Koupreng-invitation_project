CREATE TABLE creative_template_versions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    template_id BIGINT NOT NULL,
    version_number INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    document_json LONGTEXT NOT NULL,
    published_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_creative_template_versions_number UNIQUE (template_id, version_number),
    CONSTRAINT fk_creative_versions_template FOREIGN KEY (template_id) REFERENCES templates(template_id)
);

ALTER TABLE templates
    ADD COLUMN creative_draft_json LONGTEXT NULL,
    ADD COLUMN creative_draft_name VARCHAR(255) NULL,
    ADD COLUMN creative_draft_revision BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN creative_active_version_id BIGINT NULL,
    ADD CONSTRAINT fk_templates_creative_active_version
        FOREIGN KEY (creative_active_version_id) REFERENCES creative_template_versions(id);

ALTER TABLE invitations
    ADD COLUMN creative_template_version_id BIGINT NULL,
    ADD CONSTRAINT fk_invitations_creative_version
        FOREIGN KEY (creative_template_version_id) REFERENCES creative_template_versions(id);

CREATE TABLE creative_template_presets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(80) NOT NULL,
    description VARCHAR(500) NULL,
    component_json LONGTEXT NOT NULL,
    favorite BOOLEAN NOT NULL DEFAULT FALSE,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL
);

CREATE TABLE creative_template_assets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(180) NOT NULL,
    kind VARCHAR(12) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    file_url VARCHAR(1000) NOT NULL,
    storage_key VARCHAR(1000) NOT NULL,
    storage_provider VARCHAR(40) NOT NULL,
    collection VARCHAR(80) NULL,
    tags VARCHAR(255) NULL,
    source VARCHAR(500) NOT NULL,
    author VARCHAR(180) NOT NULL,
    license VARCHAR(180) NOT NULL,
    attribution VARCHAR(500) NULL,
    commercial_use BOOLEAN NOT NULL,
    redistribution BOOLEAN NOT NULL,
    favorite BOOLEAN NOT NULL DEFAULT FALSE,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    INDEX idx_creative_assets_kind (kind, archived)
);
