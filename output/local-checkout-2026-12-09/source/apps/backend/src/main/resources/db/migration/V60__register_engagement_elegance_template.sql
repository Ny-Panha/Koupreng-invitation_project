-- Versions 52-59 are reserved by previously applied local migrations from another checkout.
-- Add a dedicated engagement design without changing existing template records or invitations.
INSERT INTO templates (name, code, category, description, thumbnail_url, preview_url,
    is_premium, price, currency, status, sort_order, created_at, updated_at)
SELECT 'Engagement Elegance / ពិធីភ្ជាប់ពាក្យប្រណិត', 'engagement-elegance', 'MINIMALIST',
    '{"presetId":"ENGAGEMENT_ELEGANCE","theme":"ENGAGEMENT_ELEGANCE","languageMode":"EN","primaryColor":"#25463c","secondaryColor":"#96713c","backgroundColor":"#f5f7f3","openingStyle":"joining-rings","enabledSections":{"family":true,"invitation":true,"couplePhoto":true,"countdown":true,"schedule":true,"map":true,"gallery":true,"closing":true,"rsvp":true,"music":true,"story":false,"faq":false,"dressCode":false,"gift":false,"party":false}}',
    '/invitations/engagement-elegance/preview.svg', '/templates/engagement-elegance/demo',
    FALSE, 0.00, 'USD', 'ACTIVE', 21, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM templates WHERE code = 'engagement-elegance');

INSERT INTO template_event_types (template_id, event_type)
SELECT t.template_id, 'ENGAGEMENT' FROM templates t WHERE t.code = 'engagement-elegance'
AND NOT EXISTS (SELECT 1 FROM template_event_types e WHERE e.template_id = t.template_id AND e.event_type = 'ENGAGEMENT');

INSERT INTO template_languages (template_id, language_mode)
SELECT t.template_id, l.language_mode FROM templates t
CROSS JOIN (SELECT 'KH' AS language_mode UNION ALL SELECT 'EN' UNION ALL SELECT 'BOTH') l
WHERE t.code = 'engagement-elegance'
AND NOT EXISTS (SELECT 1 FROM template_languages x WHERE x.template_id = t.template_id AND x.language_mode = l.language_mode);
