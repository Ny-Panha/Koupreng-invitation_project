ALTER TABLE template_event_types DROP CONSTRAINT ck_template_event_types_type;
ALTER TABLE template_event_types
    ADD CONSTRAINT ck_template_event_types_type CHECK (event_type IN ('WEDDING','ENGAGEMENT','BIRTHDAY','ANNIVERSARY','CORPORATE','HOUSEWARMING','OTHER'));

INSERT INTO templates (name, code, category, description, thumbnail_url, preview_url,
    is_premium, price, currency, status, sort_order, created_at, updated_at)
SELECT 'វិមានមាសឡើងផ្ទះថ្មី / Golden Residence', 'housewarming-golden-residence', 'LUXURY',
    '{"presetId":"GOLDEN_RESIDENCE","theme":"GOLDEN_RESIDENCE","languageMode":"KH","primaryColor":"#D4AF37","secondaryColor":"#F7F1E3","backgroundColor":"#12382C","openingStyle":"golden-residence-door","gateStyle":"golden-residence-door","coverImage":"/templates/golden-residence/cover-preview.webp","houseImage":"/templates/golden-residence/house.png","backgroundAsset":"/templates/golden-residence/background.webp","doorFrameImage":"/templates/golden-residence/door-frame.png","doorLeftImage":"/templates/golden-residence/door-left.png","doorRightImage":"/templates/golden-residence/door-right.png","keyImage":"/templates/golden-residence/golden-key.png","flowersImage":"/templates/golden-residence/flowers.png","lanternImage":"/templates/golden-residence/lantern.png","invitationFrameImage":"/templates/golden-residence/invitation-frame.png","nightHouseImage":"/templates/golden-residence/house-night.webp","bgMusicUrl":"/templates/golden-residence/background-music.mp3","unlockSoundUrl":"/templates/golden-residence/unlock.mp3","doorOpenSoundUrl":"/templates/golden-residence/door-open.mp3","enabledSections":{"hero":true,"invitation":true,"hosts":true,"countdown":true,"schedule":true,"gallery":true,"map":true,"rsvp":true,"wishes":true,"gift":true,"closing":true,"music":true}}',
    '/templates/golden-residence/cover-preview.webp', '/templates/housewarming-golden-residence/demo',
    FALSE, 0.00, 'USD', 'ACTIVE', 2, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM templates WHERE code = 'housewarming-golden-residence');

INSERT INTO template_event_types (template_id, event_type)
SELECT t.template_id, 'HOUSEWARMING' FROM templates t WHERE t.code = 'housewarming-golden-residence'
AND NOT EXISTS (SELECT 1 FROM template_event_types e WHERE e.template_id = t.template_id AND e.event_type = 'HOUSEWARMING');

INSERT INTO template_languages (template_id, language_mode)
SELECT t.template_id, l.language_mode FROM templates t
CROSS JOIN (SELECT 'KH' AS language_mode UNION ALL SELECT 'EN' UNION ALL SELECT 'BOTH') l
WHERE t.code = 'housewarming-golden-residence'
AND NOT EXISTS (SELECT 1 FROM template_languages x WHERE x.template_id = t.template_id AND x.language_mode = l.language_mode);
