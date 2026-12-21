-- Register the original creative template and its first immutable catalog version.
START TRANSACTION;

SET @angkor_matcha_document = '{"schemaVersion":1,"rendererMode":"creative","navigation":true,"theme":{"background":"#faf5e8","color":"#29331f","accent":"#765526","font":"noto-serif-khmer"},"opening":{"enabled":true,"style":"matcha-silk","duration":4000,"title":"Wedding invitation","titleKm":"សិរីមង្គលអាពាហ៍ពិពាហ៍","label":"Open invitation","labelKm":"បើកសំបុត្រអញ្ជើញ","reducedMotionFallback":"instant","artwork":"/templates/angkor-matcha-silk/paper.webp","gateArtwork":"/templates/angkor-matcha-silk/curtain.webp","audioOnOpen":true},"host":{"font":true,"accent":true,"motion":true,"visibility":true},"components":[{"id":"matcha-hero","type":"HERO_COVER","stage":"content","props":{"text":"Our wedding","textKm":"សិរីមង្គលអាពាហ៍ពិពាហ៍","coverPhoto":true},"style":{"padding":0}},{"id":"matcha-save-date","type":"COUNTDOWN","hostCanHide":true,"props":{"text":"Save the Date","textKm":"សូមរក្សាទុកកាលបរិច្ឆេទ"},"style":{"padding":0}},{"id":"matcha-formal","type":"GROUP","props":{},"style":{"width":94,"gap":8},"children":[{"id":"matcha-families","type":"FAMILY","props":{},"style":{"padding":5}},{"id":"matcha-invitation-title","type":"HEADING","props":{"text":"Together with our families","textKm":"សូមគោរពអញ្ជើញ"},"style":{"padding":0}},{"id":"matcha-wording","type":"CUSTOM_TEXT","props":{"text":"Together with our families, we request the honour of your presence at our wedding ceremony and reception.","textKm":"យើងខ្ញុំសូមគោរពអញ្ជើញលោកអ្នកចូលរួមជាភ្ញៀវកិត្តិយសក្នុងពិធីសិរីមង្គលអាពាហ៍ពិពាហ៍ និងពិសាភោជនាហារជាមួយក្រុមគ្រួសារយើងខ្ញុំ។"},"style":{"padding":0,"leading":1.9}},{"id":"matcha-couple","type":"TITLE_LOCKUP","stage":"content","props":{},"style":{"padding":0}},{"id":"matcha-details","type":"EVENT_DETAILS","props":{"text":"The wedding day","textKm":"ថ្ងៃមង្គលការ"},"style":{"padding":0}}]},{"id":"matcha-program","type":"SCHEDULE","hostCanHide":true,"props":{"text":"Wedding programme","textKm":"កម្មវិធីសិរីមង្គលអាពាហ៍ពិពាហ៍"},"style":{"width":92}},{"id":"matcha-venue","type":"MAP","hostCanHide":true,"props":{"text":"Wedding location","textKm":"ទីតាំងកម្មវិធី","embed":true},"style":{"width":92}},{"id":"matcha-gallery","type":"GALLERY","hostCanHide":true,"props":{"text":"Our wedding album","textKm":"កម្រងរូបថតអាពាហ៍ពិពាហ៍","editorial":true},"style":{"width":92}},{"id":"matcha-story","type":"STORY","hostCanHide":true,"props":{"text":"The bride and groom","textKm":"កូនក្រមុំ និងកូនកំលោះ"},"style":{"width":89}},{"id":"matcha-rsvp","type":"RSVP","hostCanHide":true,"props":{},"style":{"width":90}},{"id":"matcha-gift","type":"BANK_QR","hostCanHide":true,"props":{"text":"Wedding gifts","textKm":"ចំណងដៃអាពាហ៍ពិពាហ៍"},"style":{"width":92}},{"id":"matcha-wishes","type":"WISHES","hostCanHide":true,"props":{"text":"Wedding wishes","textKm":"ពាក្យជូនពរ"},"style":{"width":92}},{"id":"matcha-closing","type":"CLOSING","props":{"text":"Thank you for bringing your warmth and blessings to our wedding day.","textKm":"សូមអរគុណចំពោះវត្តមាន និងពាក្យជូនពរដ៏កក់ក្ដៅក្នុងថ្ងៃមង្គលការរបស់យើងខ្ញុំ។"},"style":{"width":92}}]}';

INSERT INTO templates (name, code, category, description, thumbnail_url, preview_url,
    is_premium, price, currency, status, is_featured, sort_order, primary_color, secondary_color, background_color,
    creative_draft_json, creative_draft_name, creative_draft_revision, created_at, updated_at)
SELECT 'Angkor Matcha Silk', 'angkor-matcha-silk', 'LUXURY',
    '{"description":"ស្បៃមាសអង្គរ · សូត្រពណ៌បៃតង ប៉ាក់មាស និងក្របមេអំបៅ។","descriptionEn":"KoupReng Signature Originals. Matcha silk, gold embroidery and a cinematic butterfly-clasp opening."}',
    '/templates/angkor-matcha-silk/cover.webp', '/templates/angkor-matcha-silk/demo',
    TRUE, 0.00, 'USD', 'ACTIVE', TRUE, 2, '#465525', '#765526', '#faf5e8',
    @angkor_matcha_document, 'Angkor Matcha Silk', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM templates WHERE code = 'angkor-matcha-silk');

SET @angkor_matcha_id = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);

INSERT INTO creative_template_versions (template_id, version_number, name, document_json, published_at)
SELECT @angkor_matcha_id, 1, 'Angkor Matcha Silk', @angkor_matcha_document, NOW(6)
WHERE @angkor_matcha_id IS NOT NULL;

UPDATE templates t JOIN creative_template_versions v ON v.template_id = t.template_id AND v.version_number = 1
SET t.creative_active_version_id = v.id
WHERE t.template_id = @angkor_matcha_id;

INSERT INTO template_event_types (template_id, event_type)
SELECT @angkor_matcha_id, 'WEDDING' WHERE @angkor_matcha_id IS NOT NULL;

INSERT INTO template_languages (template_id, language_mode)
SELECT @angkor_matcha_id, available.language_mode
FROM (SELECT 'KH' AS language_mode UNION ALL SELECT 'EN' UNION ALL SELECT 'BOTH') available
WHERE @angkor_matcha_id IS NOT NULL;

SET @angkor_matcha_document = NULL, @angkor_matcha_id = NULL;
COMMIT;
