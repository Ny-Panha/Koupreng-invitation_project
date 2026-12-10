-- Preserve legacy agenda entries before future editor saves remove retired fields.
-- The archive has no application endpoint and follows the event's deletion lifecycle.
CREATE TABLE IF NOT EXISTS invitation_agenda_archive (
    invitation_id BIGINT NOT NULL PRIMARY KEY,
    schedule_json JSON NULL,
    program_days_json JSON NULL,
    archived_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_invitation_agenda_archive_event FOREIGN KEY (invitation_id)
        REFERENCES invitations(invitation_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO invitation_agenda_archive (invitation_id, schedule_json, program_days_json)
SELECT invitation_id, JSON_EXTRACT(content_json, '$.schedule'), JSON_EXTRACT(content_json, '$.programDays')
FROM invitations
WHERE JSON_CONTAINS_PATH(content_json, 'one',
    '$.schedule[*].location', '$.schedule[*].locationEn', '$.schedule[*].locationKm',
    '$.schedule[*].description', '$.schedule[*].descriptionEn', '$.schedule[*].descriptionKm', '$.schedule[*].desc',
    '$.programDays[*].items[*].location', '$.programDays[*].items[*].locationEn', '$.programDays[*].items[*].locationKm',
    '$.programDays[*].items[*].description', '$.programDays[*].items[*].descriptionEn',
    '$.programDays[*].items[*].descriptionKm', '$.programDays[*].items[*].desc') = 1;
