# Royal Botanical Heritage asset register

The contract declares display names, dimensions, alpha, byte size, credit and usage rights. Studio loads each layer from the same URL as the invitation renderer. [Creative Studio contract](../../apps/backend/src/main/resources/creative/contract-v1.json)

| Asset ID under `/creative-assets/` | Size | Alpha | Studio role |
| --- | --- | --- | --- |
| `botanical-heritage-mountain-garden.webp` | 960 × 1440 | No | Cover window, full-bleed date scene and starter thumbnail |
| `botanical-heritage-carved-frame.webp` | 760 × 950 | Yes | Carved ivory ornament over the cover photograph |
| `botanical-heritage-carved-frame-mask.webp` | 760 × 950 | Yes | Image aperture derived from the transparent center of the frame |
| `botanical-heritage-gilded-gate.webp` | 1170 × 585 | Yes | Foreground gate and crimson planting |
| `botanical-heritage-damask-paper.webp` | 760 × 1140 | No | Opening paper and editorial invitation texture |
| `botanical-heritage-woven-lattice.webp` | 720 × 1080 | No | Sage monogram backdrop |
| `botanical-heritage-relief-medallion.webp` | 508 × 640 | Yes | Gilded oval around the live initials |
| `botanical-heritage-gold-flourish.webp` | 620 × 183 | Yes | Ornament above and below the live ceremonial title |

The built-in ImageGen workflow produced the landscape, carved frame, gate, paper, lattice, medallion and flourish. The original PNGs are in the local ImageGen output under `01a23ab1-c81b-7482-88bd-becdb9494916`. The registered WebP layers are the editable design inputs in Studio. The frame mask is a separate alpha layer derived from the framed aperture. [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/)

## Image generation prompts

- **Mountain garden.** A portrait antique-oil and realistic editorial landscape with a central stone path, blue-green mountain lake, tall cypresses, dense crimson flowers and illuminated clouds. Leave the center available for live gold lettering.
- **Gate.** A straight-on openwork antique gold garden gate with carved stone posts, lotus finials, olive foliage and crimson flowers. Isolate the structure and planting on transparency.
- **Frame.** A straight-on thin layered carved ivory frame with a symmetrical scalloped portrait opening, a fine brass inner filament and a transparent aperture and background.
- **Paper.** A flat scan of pale sage-ivory fibrous stationery with quiet olive damask, paisley filigree and a pale dusty-pink wash. Keep the center light for burgundy copy.
- **Lattice.** A flat scan of matte woven sage stationery with an ivory diamond trellis and small four-point flowers.
- **Medallion.** A straight-on sculpted champagne-gold oval floral relief with a transparent center and background.
- **Flourish.** A centered horizontal lotus and curling vine ornament rendered as antique gold metal relief on transparency.

The existing garnet lotus, sunbird, petal effect, brass lantern, gallery sample art and letter divider stay available in Studio. The invitation reuses Floral Gold’s CC0 Kenney glint from `/templates/khmer-floral-gold/effects/gold-star.webp`. The library serves that file by its existing path. [Floral Gold license](../../apps/frontend-user/public/templates/khmer-floral-gold/effects/KENNEY_LICENSE.txt)

Live Khmer display text uses Moul over the bundled Khmer serif family, with English set in Cormorant Garamond and Great Vibes where the design calls for script. Font choices remain editable. Published galleries use the event’s uploaded gallery. Gift QR images and map details come from the event. [Bundled font notices](../../apps/frontend-user/public/fonts/creative/)

The reference gallery uses seven Pich and Pisey photographs from the supplied folder. All 12 originals were matched to the existing responsive Royal Garden derivatives by decoded image comparison. The demo uses photo IDs 08, 01, 12, 11, 02, 09 and 03, with the original marks preserved. The gallery inspector can reorder or replace these samples. Preview tiles use the 480-pixel variants and the lightbox uses the 1280-pixel variants. The registration limits these photos to demo galleries. [Existing photo derivatives](../../apps/frontend-user/public/templates/royal-garden/v4/pich-pisey/)

The ceremonial logo uses live groom and bride names with Moul for Khmer and Great Vibes for English. Noto Serif Khmer and Cormorant Garamond carry the invitation text. The gold faces, depth and traveling reflection render in CSS, so a name change appears in both Studio and guest views. [Moul](https://fonts.google.com/specimen/Moul) · [Great Vibes](https://fonts.google.com/specimen/Great+Vibes) · [Noto Khmer](https://notofonts.github.io/khmer/) · [Cormorant](https://github.com/CatharsisFonts/Cormorant)

## Cover and ceremony artwork

Two original transparent ImageGen atlases supplied thirteen transparent WebP layers in `apps/frontend-user/public/creative-assets`. The cover prompt requested a blank garnet and antique-gold Khmer lotus cartouche, a blank matching opening plate, and two matching bougainvillea and jasmine branches with real foliage. The ceremony prompt requested a set of nine original antique-brass miniatures for offerings, rings, fruit, blessing, hair cutting, wrist tying, meal, celebration, and guest gathering.

The cover and button keep their guest data and bilingual labels as live text. The ceremony imagery is decorative and the itinerary retains the host’s actual times, dates, titles, and ordering. [Artwork mapping](../../apps/frontend-user/src/features/templates/creative/botanicalArtwork.js)

The one-second review of `IMG_0702.MP4` covered frames 0–102. The opening carries the cover image into the landscape at 7–10 s, introduces warm glints and the date at 10–14 s, and uses a vertical light sweep into the gate at 15–17 s. A second sweep introduces the gold name seal around 22–23 s, with the full invitation visible at 34–35 s. The remaining frames show the family introduction, countdown, programme, map, gifts, gallery, and section menu.
