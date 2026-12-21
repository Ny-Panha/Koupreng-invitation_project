-- Register the plan-entitled Angkor Olive Royale design and immutable version 1.
START TRANSACTION;

SET @angkor_olive_document = '{"schemaVersion":1,"rendererMode":"creative","navigation":true,"theme":{"background":"#f7f5ed","color":"#292d23","accent":"#41482c"},"opening":{"enabled":true,"style":"royal-silk","duration":6500,"title":"The Royal Silk Ceremony","titleKm":"ពិធីស្បៃសូត្ររាជវង្ស","label":"Play intro","labelKm":"ចាក់ឈុតបើក","reducedMotionFallback":"instant","artwork":"/templates/angkor-olive-royale/ivory-silk.webp","gateArtwork":"/templates/angkor-olive-royale/olive-silk.webp","audioOnOpen":false},"host":{"font":true,"accent":true,"motion":true,"visibility":true},"components":[{"id":"olive-hero","type":"HERO_COVER","props":{"text":"A Timeless Love Story","textKm":"សិរីសួស្តី","coverPhoto":true},"style":{"padding":0},"stage":"content"},{"id":"olive-save-date","type":"COUNTDOWN","props":{"text":"Save the date","textKm":"សូមរក្សាទុកកាលបរិច្ឆេទ"},"style":{},"hostCanHide":true},{"id":"olive-formal","type":"GROUP","props":{},"style":{},"hostCanHide":true,"children":[{"id":"olive-formal-heading","type":"HEADING","props":{"text":"Together with our families","textKm":"សូមគោរពអញ្ជើញ"},"style":{"padding":0}},{"id":"olive-families","type":"FAMILY","props":{},"style":{},"hostCanHide":true},{"id":"olive-wording","type":"CUSTOM_TEXT","props":{"text":"Together with our families, we invite you to celebrate our marriage.","textKm":"យើងខ្ញុំ និងក្រុមគ្រួសារ សូមគោរពអញ្ជើញលោកអ្នកចូលរួមក្នុងពិធីសិរីមង្គលអាពាហ៍ពិពាហ៍របស់យើងខ្ញុំ។"},"style":{"padding":0}}]},{"id":"olive-story","type":"STORY","props":{"text":"Our story","textKm":"រឿងរ៉ាវរបស់យើង"},"style":{},"hostCanHide":true},{"id":"olive-film","type":"EVENT_FILM","props":{"text":"Pre-wedding film","textKm":"វីដេអូមុនអាពាហ៍ពិពាហ៍"},"style":{},"hostCanHide":true},{"id":"olive-gallery","type":"GALLERY","props":{"text":"Wedding photographs","textKm":"កម្រងរូបថតអាពាហ៍ពិពាហ៍","editorial":true},"style":{},"hostCanHide":true},{"id":"olive-countdown","type":"COUNTDOWN","props":{"text":"Until we say I do","textKm":"រាប់ថយក្រោយដល់ថ្ងៃមង្គល"},"style":{},"hostCanHide":true},{"id":"olive-details","type":"EVENT_DETAILS","props":{"text":"The wedding day","textKm":"ថ្ងៃមង្គលការ"},"style":{}},{"id":"olive-dress-code","type":"DRESS_CODE","props":{},"style":{},"hostCanHide":true},{"id":"olive-program","type":"SCHEDULE","props":{"text":"Wedding program","textKm":"កម្មវិធីសិរីមង្គលអាពាហ៍ពិពាហ៍"},"style":{},"hostCanHide":true},{"id":"olive-venue","type":"MAP","props":{"text":"Wedding venue","textKm":"ទីតាំងប្រារព្ធពិធី","embed":true},"style":{},"hostCanHide":true},{"id":"olive-rsvp","type":"RSVP","props":{},"style":{},"hostCanHide":true},{"id":"olive-wishes","type":"WISHES","props":{"text":"Wedding wishes","textKm":"ពាក្យជូនពរ"},"style":{},"hostCanHide":true},{"id":"olive-gift","type":"BANK_QR","props":{"text":"Wedding gifts","textKm":"ចំណងដៃអាពាហ៍ពិពាហ៍"},"style":{},"hostCanHide":true},{"id":"olive-closing","type":"CLOSING","props":{"text":"Thank you for being part of our wedding day.","textKm":"សូមអរគុណដែលបានចូលរួមក្នុងថ្ងៃមង្គលការរបស់យើងខ្ញុំ។"},"style":{}}]}';

INSERT INTO templates (name, code, category, description, thumbnail_url, preview_url,
    is_premium, price, currency, status, is_featured, sort_order, primary_color, secondary_color, background_color,
    creative_draft_json, creative_draft_name, creative_draft_revision, created_at, updated_at)
SELECT 'Angkor Olive Royale', 'angkor-olive-royale', 'LUXURY',
    '{"description":"អង្គរអូលីវរាជវង្ស · សូត្រពណ៌ភ្លុក ក្បាច់ប៉ាក់ខ្មែរ និងវាំងននពណ៌អូលីវ។","descriptionEn":"A Timeless Love Story. Ivory silk, Khmer embroidery and a cinematic olive curtain opening."}',
    '/templates/angkor-olive-royale/catalog.webp', '/templates/angkor-olive-royale/demo',
    TRUE, 0.00, 'USD', 'ACTIVE', TRUE, 3, '#41482c', '#777b42', '#f7f5ed',
    @angkor_olive_document, 'Angkor Olive Royale', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM templates WHERE code = 'angkor-olive-royale');

SET @angkor_olive_id = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);

INSERT INTO creative_template_versions (template_id, version_number, name, document_json, published_at)
SELECT @angkor_olive_id, 1, 'Angkor Olive Royale', @angkor_olive_document, NOW(6)
WHERE @angkor_olive_id IS NOT NULL;

UPDATE templates t JOIN creative_template_versions v ON v.template_id = t.template_id AND v.version_number = 1
SET t.creative_active_version_id = v.id
WHERE t.template_id = @angkor_olive_id;

INSERT INTO template_event_types (template_id, event_type)
SELECT @angkor_olive_id, 'WEDDING' WHERE @angkor_olive_id IS NOT NULL;

INSERT INTO template_languages (template_id, language_mode)
SELECT @angkor_olive_id, available.language_mode
FROM (SELECT 'KH' AS language_mode UNION ALL SELECT 'EN' UNION ALL SELECT 'BOTH') available
WHERE @angkor_olive_id IS NOT NULL;

SET @angkor_olive_document = NULL, @angkor_olive_id = NULL;
COMMIT;
