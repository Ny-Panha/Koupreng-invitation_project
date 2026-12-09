-- Publish the original Palace design as a featured Premium plan benefit.
-- An existing catalog record keeps its draft, active version, placement, and access settings.
START TRANSACTION;

SET @pink_palace_document = '{
  "schemaVersion": 1,
  "rendererMode": "creative",
  "navigation": true,
  "theme": {
    "background": "#f5e9e7",
    "color": "#4d3235",
    "accent": "#67263e",
    "font": "noto-serif-khmer"
  },
  "opening": {
    "enabled": true,
    "style": "palace-editorial",
    "duration": 8000,
    "title": "The Wedding Invitation",
    "titleKm": "សិរីមង្គលអាពាហ៍ពិពាហ៍",
    "label": "Open invitation",
    "labelKm": "សូមគោរពអញ្ជើញ"
  },
  "host": {
    "accent": true,
    "font": true,
    "visibility": true,
    "motion": true
  },
  "components": [
    {
      "id": "palace-stage",
      "type": "PALACE_STAGE",
      "props": {
        "perspective": 860,
        "doorAngle": 78,
        "doorTravel": 62,
        "doorStart": 18,
        "doorEnd": 42,
        "nameStart": 43,
        "nameHold": 71,
        "easing": "ease-in-out",
        "caption": "Save the Date",
        "captionKm": "សូមរក្សាទុកកាលបរិច្ឆេទ",
        "guestLabel": "With honor, we invite",
        "guestLabelKm": "សូមគោរពអញ្ជើញ",
        "englishFont": "great-vibes",
        "khmerFont": "moulpali",
        "musicEnabled": true,
        "musicOnOpen": true,
        "musicLoop": true,
        "musicVolume": 45,
        "musicTitle": "Petals in the Courtyard",
        "musicArtist": "Koupreng"
      },
      "style": {
        "color": "#67263e"
      },
      "children": [
        {
          "id": "palace-paper",
          "type": "PALACE_LAYER",
          "props": {
            "slot": "paper",
            "asset": "/creative-assets/pink-palace-pink-wash.webp"
          },
          "style": {}
        },
        {
          "id": "palace-door-left",
          "type": "PALACE_LAYER",
          "props": {
            "slot": "door-left",
            "asset": "/creative-assets/pink-palace-door-left.webp"
          },
          "style": {}
        },
        {
          "id": "palace-door-right",
          "type": "PALACE_LAYER",
          "props": {
            "slot": "door-right",
            "asset": "/creative-assets/pink-palace-door-right.webp"
          },
          "style": {}
        },
        {
          "id": "palace-arch",
          "type": "PALACE_LAYER",
          "props": {
            "slot": "arch",
            "asset": "/creative-assets/pink-palace-ivory-arch.webp"
          },
          "style": {}
        },
        {
          "id": "palace-crest",
          "type": "PALACE_LAYER",
          "props": {
            "slot": "crest",
            "asset": "/creative-assets/pink-palace-floral-crest.webp"
          },
          "style": {}
        },
        {
          "id": "palace-flowers-left",
          "type": "PALACE_LAYER",
          "props": {
            "slot": "flowers-left",
            "asset": "/creative-assets/pink-palace-bouquet-left.webp"
          },
          "style": {}
        },
        {
          "id": "palace-flowers-right",
          "type": "PALACE_LAYER",
          "props": {
            "slot": "flowers-right",
            "asset": "/creative-assets/pink-palace-bouquet-right.webp"
          },
          "style": {}
        },
        {
          "id": "palace-monogram",
          "type": "PALACE_MONOGRAM",
          "props": {
            "layout": "intertwined",
            "flourish": "laurel",
            "englishFont": "great-vibes",
            "khmerFont": "moulpali",
            "secondOffset": 8,
            "firstRotation": -8,
            "secondRotation": 9
          },
          "style": {
            "color": "#67263e"
          }
        }
      ]
    },
    {
      "id": "palace-invitation",
      "type": "GROUP",
      "props": {},
      "style": {
        "width": 88,
        "padding": 8,
        "color": "#67263e",
        "gap": 13
      },
      "children": [
        {
          "id": "palace-intro-title",
          "type": "HEADING",
          "props": {
            "text": "Wedding Invitation",
            "textKm": "សិរីមង្គលអាពាហ៍ពិពាហ៍"
          },
          "style": {
            "padding": 0,
            "font": "moulpali"
          }
        },
        {
          "id": "palace-family",
          "type": "FAMILY",
          "props": {
            "text": "Together with our families",
            "textKm": "តាងនាមគ្រួសារយើងខ្ញុំ"
          },
          "style": {
            "padding": 0
          }
        },
        {
          "id": "palace-wording",
          "type": "CUSTOM_TEXT",
          "props": {
            "text": "We request the honor of your presence at the celebration of our marriage.",
            "textKm": "យើងខ្ញុំសូមគោរពអញ្ជើញលោកអ្នកចូលរួមជាភ្ញៀវកិត្តិយសក្នុងពិធីអាពាហ៍ពិពាហ៍របស់យើងខ្ញុំ។"
          },
          "style": {
            "padding": 0,
            "leading": 1.85
          }
        },
        {
          "id": "palace-date-divider",
          "type": "DIVIDER",
          "props": {},
          "style": {
            "padding": 2,
            "color": "#a46176"
          }
        },
        {
          "id": "palace-event-date",
          "type": "EVENT_DETAILS",
          "props": {
            "text": "The wedding day",
            "textKm": "ថ្ងៃមង្គលការ"
          },
          "style": {
            "padding": 7
          }
        }
      ]
    },
    {
      "id": "palace-countdown",
      "type": "COUNTDOWN",
      "props": {
        "text": "Counting Down to the Big Day",
        "textKm": "រាប់ថយក្រោយដល់ថ្ងៃមង្គលការ",
        "completed": "We’re married!",
        "completedKm": "យើងបានរៀបអាពាហ៍ពិពាហ៍ហើយ!"
      },
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      },
      "motion": {
        "preset": "rise",
        "duration": 510,
        "trigger": "scroll",
        "easing": "ease-out"
      },
      "hostCanHide": true
    },
    {
      "id": "palace-gallery",
      "type": "GALLERY",
      "props": {
        "text": "Captured Moments",
        "textKm": "រូបភាពអនុស្សាវរីយ៍",
        "editorial": true,
        "asset": "/creative-assets/pink-palace-memory-1.webp",
        "assetTwo": "/creative-assets/pink-palace-memory-2.webp",
        "assetThree": "/creative-assets/pink-palace-memory-3.webp",
        "assetFour": "/creative-assets/pink-palace-memory-4.webp",
        "assetFive": "/creative-assets/pink-palace-memory-5.webp",
        "assetSix": "/creative-assets/pink-palace-memory-6.webp",
        "assetSeven": "/creative-assets/pink-palace-memory-7.webp",
        "assetEight": "/creative-assets/pink-palace-memory-8.webp"
      },
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      },
      "motion": {
        "preset": "rise",
        "duration": 510,
        "trigger": "scroll",
        "easing": "ease-out"
      },
      "hostCanHide": true
    },
    {
      "id": "palace-agenda",
      "type": "SCHEDULE",
      "props": {
        "text": "The Wedding Schedule",
        "textKm": "កម្មវិធីមង្គលការ"
      },
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      },
      "motion": {
        "preset": "rise",
        "duration": 510,
        "trigger": "scroll",
        "easing": "ease-out"
      },
      "hostCanHide": true
    },
    {
      "id": "palace-venue",
      "type": "MAP",
      "props": {
        "text": "The Venue",
        "textKm": "ទីតាំងកម្មវិធី",
        "label": "Get directions",
        "labelKm": "បើកផែនទី",
        "embed": true
      },
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      },
      "motion": {
        "preset": "rise",
        "duration": 510,
        "trigger": "scroll",
        "easing": "ease-out"
      },
      "hostCanHide": true
    },
    {
      "id": "palace-gift",
      "type": "BANK_QR",
      "props": {
        "text": "Wedding Gifts",
        "textKm": "ចំណងដៃ",
        "caption": "Your presence is our greatest gift.",
        "captionKm": "វត្តមានរបស់លោកអ្នកជាកិត្តិយសដ៏ធំធេងសម្រាប់យើងខ្ញុំ។"
      },
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      },
      "motion": {
        "preset": "rise",
        "duration": 510,
        "trigger": "scroll",
        "easing": "ease-out"
      },
      "hostCanHide": true
    },
    {
      "id": "palace-letter",
      "type": "CLOSING",
      "props": {
        "text": "Thank you for sharing this day with us.",
        "textKm": "សូមអរគុណដែលបានចូលរួមក្នុងថ្ងៃដ៏ពិសេសរបស់យើងខ្ញុំ។"
      },
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      },
      "motion": {
        "preset": "rise",
        "duration": 510,
        "trigger": "scroll",
        "easing": "ease-out"
      },
      "hostCanHide": true
    },
    {
      "id": "palace-wishes",
      "type": "WISHES",
      "props": {},
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      },
      "motion": {
        "preset": "rise",
        "duration": 510,
        "trigger": "scroll",
        "easing": "ease-out"
      },
      "hostCanHide": true
    },
    {
      "id": "palace-rsvp",
      "type": "RSVP",
      "props": {},
      "style": {
        "width": 88,
        "padding": 18,
        "color": "#67263e"
      }
    }
  ]
}';

INSERT INTO templates (name, code, category, description, thumbnail_url, preview_url,
    is_premium, price, currency, status, is_featured, sort_order, primary_color, secondary_color, background_color,
    creative_draft_json, creative_draft_name, creative_draft_revision, created_at, updated_at)
SELECT 'Pink Palace Editorial', 'creative-pink-palace-editorial', 'LUXURY',
    '{"description":"ក្លោងទ្វារពណ៌ភ្លុក ផ្កាកុលាប និងលំដាប់បើកទ្វារវិមានបីវិមាត្រ។","descriptionEn":"Carved ivory architecture, garden roses and a dimensional palace-door opening."}',
    '/creative-assets/pink-palace-poster.webp', '/templates/creative-pink-palace-editorial',
    TRUE, 0.00, 'USD', 'ACTIVE', TRUE, 0, '#67263e', '#4d3235', '#f5e9e7',
    @pink_palace_document, 'Pink Palace Editorial', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM templates WHERE code = 'creative-pink-palace-editorial');

SET @pink_palace_template_id = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);

INSERT INTO creative_template_versions (template_id, version_number, name, document_json, published_at)
SELECT @pink_palace_template_id, 1, 'Pink Palace Editorial', @pink_palace_document, NOW(6)
WHERE @pink_palace_template_id IS NOT NULL;

UPDATE templates t
JOIN creative_template_versions v ON v.template_id = t.template_id AND v.version_number = 1
SET t.creative_active_version_id = v.id
WHERE t.template_id = @pink_palace_template_id;

INSERT INTO template_event_types (template_id, event_type)
SELECT @pink_palace_template_id, 'WEDDING' WHERE @pink_palace_template_id IS NOT NULL;

INSERT INTO template_languages (template_id, language_mode)
SELECT @pink_palace_template_id, l.language_mode
FROM (SELECT 'KH' AS language_mode UNION ALL SELECT 'EN' UNION ALL SELECT 'BOTH') l
WHERE @pink_palace_template_id IS NOT NULL;

COMMIT;
