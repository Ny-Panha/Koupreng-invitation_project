-- Update the catalog for new selections while retaining the immutable version pinned by existing invitations.
START TRANSACTION;

INSERT INTO creative_template_versions (template_id, version_number, name, document_json, published_at)
SELECT t.template_id, 2, v.name, JSON_SET(v.document_json, '$.components', JSON_ARRAY(
    JSON_EXTRACT(v.document_json, '$.components[0]'),
    JSON_EXTRACT(v.document_json, '$.components[2]'),
    JSON_EXTRACT(v.document_json, '$.components[1]'),
    JSON_EXTRACT(v.document_json, '$.components[4]'),
    JSON_EXTRACT(v.document_json, '$.components[3]'),
    JSON_EXTRACT(v.document_json, '$.components[5]'),
    JSON_EXTRACT(v.document_json, '$.components[6]'),
    JSON_EXTRACT(v.document_json, '$.components[7]'),
    JSON_EXTRACT(v.document_json, '$.components[8]'),
    JSON_EXTRACT(v.document_json, '$.components[9]'),
    JSON_EXTRACT(v.document_json, '$.components[10]')
)), NOW(6)
FROM templates t
JOIN creative_template_versions v ON v.id = t.creative_active_version_id AND v.version_number = 1
LEFT JOIN creative_template_versions next ON next.template_id = t.template_id AND next.version_number = 2
WHERE t.code = 'angkor-matcha-silk' AND next.id IS NULL
  AND t.creative_draft_revision = 1 AND JSON_LENGTH(v.document_json, '$.components') = 11
  AND JSON_UNQUOTE(JSON_EXTRACT(v.document_json, '$.components[0].id')) = 'matcha-hero'
  AND JSON_UNQUOTE(JSON_EXTRACT(v.document_json, '$.components[1].id')) = 'matcha-save-date'
  AND JSON_UNQUOTE(JSON_EXTRACT(v.document_json, '$.components[2].id')) = 'matcha-formal'
  AND JSON_UNQUOTE(JSON_EXTRACT(v.document_json, '$.components[3].id')) = 'matcha-program'
  AND JSON_UNQUOTE(JSON_EXTRACT(v.document_json, '$.components[4].id')) = 'matcha-venue';

UPDATE templates t
JOIN creative_template_versions next ON next.template_id = t.template_id AND next.version_number = 2
JOIN creative_template_versions previous ON previous.id = t.creative_active_version_id AND previous.version_number = 1
SET t.creative_active_version_id = next.id,
    t.creative_draft_json = next.document_json,
    t.creative_draft_revision = t.creative_draft_revision + 1,
    t.updated_at = NOW(6)
WHERE t.code = 'angkor-matcha-silk' AND t.creative_draft_revision = 1
  AND CAST(t.creative_draft_json AS JSON) = CAST(previous.document_json AS JSON);

COMMIT;
