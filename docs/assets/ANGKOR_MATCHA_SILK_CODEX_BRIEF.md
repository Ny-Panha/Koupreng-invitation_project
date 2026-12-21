# Codex prompt for Angkor Matcha Silk

Design and implement an original premium Khmer wedding e-invitation named **Angkor Matcha Silk · ស្បៃមាសអង្គរ** in Koupreng. Use the slug `angkor-matcha-silk`, the wedding event type, and the existing premium catalog and entitlement rules. For a fresh checkout, register a versioned Creative Studio template. On the existing feature branch, improve the current renderer and authored document in place.

## Read the source material

- `IMG_0903.JPG` and `IMG_0904.JPG` establish the identity. Match the printed card’s olive matcha, fine embossed paper, champagne foil, floral corners, scalloped flap and butterfly clasp.
- `IMG_0905.JPG`, `IMG_0906.JPG`, `IMG_0907.JPG` and `wedding_invitation_transcription.txt` establish the information hierarchy and the wedding facts. Preserve the wording and two-day programme from the transcription. Use `Asia/Phnom_Penh` and `2027-02-12T16:00:00+07:00` for the countdown. Flag an unclear source detail for review. Show a map destination only when verified.
- Study `IMG_0900.MP4` for the portrait welcome, opening gesture, silk curtain, cinematic reveal and compact navigation. Study `IMG_0439.MP4` for photo sequencing and gallery gestures. Read `IMG_0895.JPG` through `IMG_0899.JPG` for how embroidery becomes an invitation border and how formal type sits over a photo. Develop original assets and compositions grounded in the couple’s physical stationery and clothing.
- Use the organizer’s updated `wedding photo&video prewedding` folder in the private wedding preview. Keep the actual photos’ colors and proportions. Inspect every supplied file, create a private media manifest and process `IMG_0605.MOV` as mobile-compatible H.264 MP4 derivatives with the audio stream removed. Verify both derivatives using FFprobe and keep inline playback muted.

## Art direction and sequence

1. Open on a full-height portrait cover with a matcha-toned photograph, gold floral corners, the couple’s foil name lockup and a clear guest-name plate. Give the gold butterfly clasp visual emphasis. Keep Open Invitation and Skip reachable without precision tapping.
2. Release the butterfly, then part photoreal matcha silk curtains underneath an embroidered valance. Let the photograph settle in the frame. Finish the opening in approximately four seconds and move keyboard focus to the invitation. Support replay and immediate reduced-motion entry.
3. Reveal the couple inside a repeated gold-thread sbai border using ruby four-petal accents drawn from the bride’s actual clothing. Support the silent pre-wedding film and a slow photographic sequence. Keep a usable portrait whenever playback is unavailable.
4. Use full-width photo chapters, a bordered formal card with both families and full names, a Save the Date chapter, the printed venue sketch and verified directions, the two-day programme, the photo gallery, its own countdown chapter, eligible guest tickets, RSVP, wishes and the closing. Use the existing APIs for responsive feedback, consent, authorization, ticket QR and seating.
5. Make Khmer and English complete, independently readable views. Shape **ចវិ ឡាលី**, **វ ល**, **សូមរក្សាទុកកាលបរិច្ឆេទ** and **សិរីមង្គលអាពាហ៍ពិពាហ៍** as exact Unicode. Art-direct embossed gold variants with intertwined hearts and butterflies and export transparent PNG or WebP. Start with Moulpali or Moul for ceremonial display, Noto Serif Khmer for formal Khmer copy, Kantumruy Pro for controls, Cormorant Garamond for English headings and Pinyon Script for English names. Render editable names and wording as real text.
6. Generate the butterfly, intertwined hearts, fabric, frame and embroidery as natural-looking raster artwork. Optimize for web delivery and preserve transparency where the design requires it.

## Integrate and verify

Use the existing catalog, home and landing template sections, Templates tab, browse route, product page, demo, event template picker and Invitation Studio. Use one Creative renderer for admin, organizer, guest and catalog previews. Preserve editable language content, names, date, venue, photos, video, programme, typography, optional sections and order. Keep the real wedding unpublished in local development. Use fictional names, portraits and venue information in the market-facing demo.

Test widths from 320 through 2560 CSS pixels, including 428 × 926, tablet portrait and landscape. Check reduced motion, focus return, safe areas, long Khmer names, failure recovery and video-on-interaction. Run Chromium, WebKit and Firefox. Identify physical-device and field performance checks separately. Deliver the feature branch, local URLs, screenshots, an opening recording, asset provenance and a concise unresolved-items list.
