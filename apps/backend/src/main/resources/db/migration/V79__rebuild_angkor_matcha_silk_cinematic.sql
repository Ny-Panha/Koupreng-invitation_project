-- Retain earlier versions and publish the redesigned cinematic presentation for new invitations.
START TRANSACTION;

INSERT INTO creative_template_versions (template_id, version_number, name, document_json, published_at)
SELECT t.template_id, 4, v.name, JSON_SET(v.document_json,
    '$.theme.background', '#35452B', '$.theme.color', '#FAF5E8', '$.theme.accent', '#C8A35B',
    '$.opening.duration', 10500,
    '$.opening.artwork', '/templates/angkor-matcha-silk/cinematic-paper.webp',
    '$.opening.gateArtwork', '/templates/angkor-matcha-silk/cinematic-curtain-left.webp'), NOW(6)
FROM templates t
JOIN creative_template_versions v ON v.id = t.creative_active_version_id AND v.version_number = 3
LEFT JOIN creative_template_versions next ON next.template_id = t.template_id AND next.version_number = 4
WHERE t.code = 'angkor-matcha-silk' AND next.id IS NULL
  AND t.creative_draft_revision = 3;

UPDATE templates t
JOIN creative_template_versions next ON next.template_id = t.template_id AND next.version_number = 4
JOIN creative_template_versions previous ON previous.id = t.creative_active_version_id AND previous.version_number = 3
SET t.creative_active_version_id = next.id,
    t.creative_draft_json = next.document_json,
    t.creative_draft_revision = t.creative_draft_revision + 1,
    t.thumbnail_url = '/templates/angkor-matcha-silk/cinematic-catalog.webp',
    t.background_color = '#35452B',
    t.secondary_color = '#C8A35B',
    t.updated_at = NOW(6)
WHERE t.code = 'angkor-matcha-silk' AND t.creative_draft_revision = 3
  AND CAST(t.creative_draft_json AS JSON) = CAST(previous.document_json AS JSON);

COMMIT;
