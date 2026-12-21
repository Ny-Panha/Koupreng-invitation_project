-- Register the original Khmer Grand Hall 3D cinematic wedding template idempotently
-- without modifying any existing template records or invitations.
INSERT INTO templates (name, code, category, description, thumbnail_url, preview_url,
    is_premium, price, currency, status, sort_order, created_at, updated_at)
SELECT 'Khmer Grand Hall 3D / សាលមង្គលការ ៣ឌី', 'khmer-grand-hall-3d', 'LUXURY',
    '{"presetId":"KHMER_GRAND_HALL_3D","theme":"KHMER_GRAND_HALL_3D","motionTier":"Cinematic","languageMode":"KH","primaryColor":"#7A1E2B","secondaryColor":"#D4AF37","backgroundColor":"#FBF6EC","openingStyle":"khmer-grand-hall-3d","gateStyle":"khmer-grand-hall-3d","coverImage":"/templates/khmer-grand-hall-3d/cover-preview.svg","enabledSections":{"hero":true,"invitation":true,"family":true,"countdown":true,"schedule":true,"story":true,"gallery":true,"map":true,"rsvp":true,"gift":true,"wishes":true,"closing":true,"music":true}}',
    '/templates/khmer-grand-hall-3d/cover-preview.svg', '/templates/khmer-grand-hall-3d',
    FALSE, 0.00, 'USD', 'ACTIVE', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM templates WHERE code = 'khmer-grand-hall-3d');

INSERT INTO template_event_types (template_id, event_type)
SELECT t.template_id, 'WEDDING' FROM templates t WHERE t.code = 'khmer-grand-hall-3d'
AND NOT EXISTS (SELECT 1 FROM template_event_types e WHERE e.template_id = t.template_id AND e.event_type = 'WEDDING');

INSERT INTO template_languages (template_id, language_mode)
SELECT t.template_id, l.language_mode FROM templates t
CROSS JOIN (SELECT 'KH' AS language_mode UNION ALL SELECT 'EN' UNION ALL SELECT 'BOTH') l
WHERE t.code = 'khmer-grand-hall-3d'
AND NOT EXISTS (SELECT 1 FROM template_languages x WHERE x.template_id = t.template_id AND x.language_mode = l.language_mode);
