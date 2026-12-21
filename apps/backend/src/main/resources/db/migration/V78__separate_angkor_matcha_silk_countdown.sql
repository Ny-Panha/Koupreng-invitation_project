-- Give the countdown its own chapter, retaining immutable versions used by existing invitations.
START TRANSACTION;

INSERT INTO creative_template_versions (template_id, version_number, name, document_json, published_at)
SELECT t.template_id, 3, v.name, JSON_ARRAY_INSERT(v.document_json, '$.components[6]', JSON_OBJECT(
    'id', 'matcha-countdown', 'type', 'COUNTDOWN', 'hostCanHide', TRUE,
    'props', JSON_OBJECT('text', 'Wedding countdown', 'textKm', 'រាប់ថយក្រោយដល់ថ្ងៃមង្គលការ'),
    'style', JSON_OBJECT('padding', 0)
)), NOW(6)
FROM templates t
JOIN creative_template_versions v ON v.id = t.creative_active_version_id AND v.version_number = 2
LEFT JOIN creative_template_versions next ON next.template_id = t.template_id AND next.version_number = 3
WHERE t.code = 'angkor-matcha-silk' AND next.id IS NULL
  AND t.creative_draft_revision = 2 AND JSON_LENGTH(v.document_json, '$.components') = 11
  AND JSON_UNQUOTE(JSON_EXTRACT(v.document_json, '$.components[2].id')) = 'matcha-save-date'
  AND JSON_UNQUOTE(JSON_EXTRACT(v.document_json, '$.components[5].id')) = 'matcha-gallery';

UPDATE templates t
JOIN creative_template_versions next ON next.template_id = t.template_id AND next.version_number = 3
JOIN creative_template_versions previous ON previous.id = t.creative_active_version_id AND previous.version_number = 2
SET t.creative_active_version_id = next.id,
    t.creative_draft_json = next.document_json,
    t.creative_draft_revision = t.creative_draft_revision + 1,
    t.updated_at = NOW(6)
WHERE t.code = 'angkor-matcha-silk' AND t.creative_draft_revision = 2
  AND CAST(t.creative_draft_json AS JSON) = CAST(previous.document_json AS JSON);

COMMIT;
