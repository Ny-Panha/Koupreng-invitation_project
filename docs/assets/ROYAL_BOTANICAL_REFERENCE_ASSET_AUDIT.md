# Royal Botanical Heritage reference asset audit

Baseline `b63c12ba`. The tables cover the three shipped asset roots, their marketing derivatives, and identified shared files. “No direct consumer found” flags static-search limits and potential retirement candidates. Runtime-only host uploads and third-party map URLs are outside the static inventory. Raster metadata was read from the files, SVG dimensions are their viewBox, and video dimensions were probed with FFmpeg.

## Rendering and data inventory

| Design | Renderer, scenes and data |
| --- | --- |
| Khmer Floral Gold | `KhmerFloralGoldLayout`, `floralModel`, `FloralArtwork`, `FloralAmbience`, gallery and program components. Burgundy and ivory cover, live Khmer display, gold oval scroll, ambient effects, flexible section order, date, program, map, gallery, gift and RSVP. Public catalog seed in V51. Demo portraits and music differ from host-owned data. |
| Royal Garden Cinematic | `RoyalGardenCinematicLayout`, versioned scene styles and `royalGardenPresentation`. Dark navy, ivory and gold, optional curtain, entrance, film, details and closing. Dedicated calendar, map, gallery, gifts and RSVP. `register-royal-garden.py` supplies the catalog row. The demo film is available only with demo data. |
| Khmer Celestial | `KhmerCelestialLayout`, `CelestialOpening`, `CelestialLiveGarden`, `CelestialHeritage`, `CelestialGallery` and typography/motion models. Burgundy bokeh, guest banner, open button, stage, family, date, story, schedule, venue, gallery, gift and RSVP. V22/V23 and the static catalog define the theme/sample assets. Bayon and project Khmer fallback fonts shape the original copy. |

## Reuse decisions

Floral Gold’s CC0 glint now has a shared Studio entry pointing to the shipped file. Royal Botanical also retains the existing sunbird, lantern, petals and demo photographs of its own decorative objects. Identifiable wedding photography, legacy brand marks and Royal Garden’s sample film retain their template-specific audience. Unverified cross-template artwork remains in its existing renderer.

## Static inventory

### Khmer Floral Gold (89 paths)

| Asset ID | Role | Measured size | Alpha | Consumer evidence | Provenance or issue | Editable source / action |
| --- | --- | --- | --- | --- | --- | --- |
| `/fonts/silk-heritage/CormorantGaramond.woff2` | Typeface | — | — | `khmer-floral-gold.css` | SIL OFL family; bundled project font | Retain renderer asset |
| `/fonts/silk-heritage/KantumruyPro.woff2` | Typeface | — | — | `khmer-floral-gold.css` | SIL OFL family; bundled project font | Retain renderer asset |
| `/fonts/silk-heritage/Moul-Regular.woff2` | Typeface | — | — | `khmer-floral-gold.css` | SIL OFL family; bundled project font | Retain renderer asset |
| `/images/marketing/previews/khmer-floral-gold-en-390.webp` | Floral art | 390 × 844 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/khmer-floral-gold-en-780.webp` | Floral art | 780 × 1688 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/khmer-floral-gold-km-390.webp` | Floral art | 390 × 844 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/khmer-floral-gold-km-780.webp` | Floral art | 780 × 1688 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/templates/khmer-floral-gold/blessing.webp` | Renderer media / decoration | 1200 × 800 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/botanical.svg` | Renderer media / decoration | 0 0 600 430 | vector | No direct consumer found | Reuse rights unverified | SVG source; retain |
| `/templates/khmer-floral-gold/bride.webp` | Renderer media / decoration | 640 × 960 | no | `khmerFloralGoldTemplate.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/couple-1280.webp` | Demo portrait | 1280 × 1920 | no | `FloralArtwork.jsx` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/couple-480.webp` | Demo portrait | 480 × 720 | no | `FloralArtwork.jsx` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/couple-960.webp` | Demo portrait | 960 × 1440 | no | `FloralArtwork.jsx`, `khmerFloralGoldTemplate.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/cover-preview-320.webp` | Preview derivative | 320 × 560 | no | No direct consumer found | Project-generated preview derivative | Retain renderer asset |
| `/templates/khmer-floral-gold/cover-preview-640.webp` | Preview derivative | 640 × 1120 | no | `khmerFloralGoldTemplate.js` | Project-generated preview derivative | Retain renderer asset |
| `/templates/khmer-floral-gold/cover-preview-960.webp` | Preview derivative | 960 × 1680 | no | No direct consumer found | Project-generated preview derivative | Retain renderer asset |
| `/templates/khmer-floral-gold/demo-map.svg` | Venue art | 0 0 700 520 | vector | `khmerFloralGoldTemplate.js` | Reuse rights unverified | SVG source; retain |
| `/templates/khmer-floral-gold/effects/blue-butterfly.webp` | Animated butterfly | 160 × 140 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/blush-floral-border-bottom.webp` | Border | 960 × 226 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/blush-floral-border-top.webp` | Border | 960 × 280 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/blush-heart.webp` | Renderer media / decoration | 96 × 68 | yes | No direct consumer found | Kenney Particle Pack, CC0 | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/gold-star.webp` | Renderer media / decoration | 96 × 89 | yes | No direct consumer found | Kenney Particle Pack, CC0 | Register existing file for Studio reuse |
| `/templates/khmer-floral-gold/effects/golden-butterfly.webp` | Animated butterfly | 160 × 120 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/lotus-petal.webp` | Animated petal | 45 × 128 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/pink-butterfly.webp` | Animated butterfly | 160 × 101 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/blossom-branch.webp` | Renderer media / decoration | 1536 × 1024 | yes | `FloralAmbience.jsx` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/butterfly-amber.webp` | Animated butterfly | 707 × 453 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/butterfly-blue.webp` | Animated butterfly | 685 × 456 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/butterfly-ivory.webp` | Animated butterfly | 668 × 476 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/butterfly-violet.webp` | Animated butterfly | 656 × 452 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/petal-1.webp` | Animated petal | 459 × 417 | yes | `FloralAmbience.jsx (indexed particles)` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/petal-2.webp` | Animated petal | 442 × 464 | yes | `FloralAmbience.jsx (indexed particles)` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/petal-3.webp` | Animated petal | 466 × 426 | yes | `FloralAmbience.jsx (indexed particles)` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/petal-4.webp` | Animated petal | 478 × 430 | yes | `FloralAmbience.jsx (indexed particles)` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/petal-5.webp` | Animated petal | 429 × 445 | yes | `FloralAmbience.jsx (indexed particles)` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/petal-6.webp` | Animated petal | 477 × 407 | yes | `FloralAmbience.jsx (indexed particles)` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/white-blossom-paper.jpg` | Paper texture | 1600 × 1067 | no | `FloralAmbience.jsx` | Eva Bronzini / Pexels, preparation manifest | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/white-green-border-bottom.webp` | Border | 1536 × 512 | yes | `KhmerFloralGoldLayout.jsx`, `khmer-floral-gold.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/realistic/white-green-border-top.webp` | Border | 1536 × 512 | yes | `KhmerFloralGoldLayout.jsx`, `khmer-floral-gold.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/effects/violet-butterfly.webp` | Animated butterfly | 101 × 160 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/floral-watercolor.webp` | Floral art | 1200 × 800 | yes | `khmer-floral-gold.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/groom.webp` | Renderer media / decoration | 640 × 800 | no | `khmerFloralGoldTemplate.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/memories.webp` | Renderer media / decoration | 1200 × 800 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/paper-grain.svg` | Paper texture | 0 0 180 180 | vector | `khmer-floral-gold.css` | Reuse rights unverified | SVG source; retain |
| `/templates/khmer-floral-gold/phone-preview-440.webp` | Preview derivative | 440 × 860 | no | No direct consumer found | Project-generated preview derivative | Retain renderer asset |
| `/templates/khmer-floral-gold/phone-preview-880.webp` | Preview derivative | 880 × 1720 | no | No direct consumer found | Project-generated preview derivative | Retain renderer asset |
| `/templates/khmer-floral-gold/preview.svg` | Preview derivative | 0 0 420 560 | vector | `V51__register_khmer_floral_gold_template.sql`, `templatesData.js` | Reuse rights unverified | SVG source; retain |
| `/templates/khmer-floral-gold/regal-scroll-gold-480.webp` | Renderer media / decoration | 480 × 480 | yes | `FloralArtwork.jsx`, `khmer-floral-gold.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/regal-scroll-gold.webp` | Renderer media / decoration | 960 × 960 | yes | `FloralArtwork.jsx` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/regal_scroll_frame_08_4k.webp` | Frame | 4096 × 4096 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-01-480.webp` | Demo gallery | 480 × 720 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-01-thumb.webp` | Demo gallery | 144 × 216 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-01.webp` | Demo gallery | 960 × 1440 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-02-480.webp` | Demo gallery | 480 × 320 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-02-thumb.webp` | Demo gallery | 144 × 96 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-02.webp` | Demo gallery | 960 × 640 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-03-480.webp` | Demo gallery | 480 × 320 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-03-thumb.webp` | Demo gallery | 144 × 96 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-03.webp` | Demo gallery | 960 × 640 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-04-480.webp` | Demo gallery | 480 × 320 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-04-thumb.webp` | Demo gallery | 144 × 96 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-04.webp` | Demo gallery | 960 × 640 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-05-480.webp` | Demo gallery | 480 × 720 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-05-thumb.webp` | Demo gallery | 144 × 216 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-05.webp` | Demo gallery | 960 × 1440 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-06-480.webp` | Demo gallery | 480 × 720 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-06-thumb.webp` | Demo gallery | 144 × 216 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-06.webp` | Demo gallery | 960 × 1440 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-07-480.webp` | Demo gallery | 480 × 320 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-07-thumb.webp` | Demo gallery | 144 × 96 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-07.webp` | Demo gallery | 960 × 640 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-08-480.webp` | Demo gallery | 480 × 320 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-08-thumb.webp` | Demo gallery | 144 × 96 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-08.webp` | Demo gallery | 960 × 640 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-09-480.webp` | Demo gallery | 480 × 320 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-09-thumb.webp` | Demo gallery | 144 × 96 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-09.webp` | Demo gallery | 960 × 640 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-10-480.webp` | Demo gallery | 480 × 720 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-10-thumb.webp` | Demo gallery | 144 × 216 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-10.webp` | Demo gallery | 960 × 1440 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-11-480.webp` | Demo gallery | 480 × 720 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-11-thumb.webp` | Demo gallery | 144 × 216 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-11.webp` | Demo gallery | 960 × 1440 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-12-480.webp` | Demo gallery | 480 × 720 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-12-thumb.webp` | Demo gallery | 144 × 216 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romantic-12.webp` | Demo gallery | 960 × 1440 | no | `floralDemoMedia.js / FloralArtwork.jsx (responsive variants)` | Jin Wedding / Pexels demo credit | Retain renderer asset |
| `/templates/khmer-floral-gold/romduol-kbach-guest-frame.webp` | Personalization | 2158 × 491 | yes | `khmer-floral-gold.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/romduol-kbach-open-button.webp` | Opening control | 2148 × 360 | yes | `khmer-floral-gold.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/khmer-floral-gold/together.webp` | Renderer media / decoration | 1200 × 800 | no | `templatesData.js` | Reuse rights unverified | Retain renderer asset |

### Royal Garden Cinematic (75 paths)

| Asset ID | Role | Measured size | Alpha | Consumer evidence | Provenance or issue | Editable source / action |
| --- | --- | --- | --- | --- | --- | --- |
| `/images/marketing/catalog/royal-garden-cinematic-320.webp` | Renderer media / decoration | 320 × 569 | no | `catalog seed or responsive card` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/catalog/royal-garden-cinematic-640.webp` | Renderer media / decoration | 640 × 1138 | no | `catalog seed or responsive card`, `register-royal-garden.py`, `templatesData.js` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/catalog/royal-garden-cinematic-960.webp` | Renderer media / decoration | 960 × 1707 | no | `catalog seed or responsive card` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/royal-garden-cinematic-en-390.webp` | Renderer media / decoration | 390 × 844 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/royal-garden-cinematic-en-780.webp` | Renderer media / decoration | 780 × 1688 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/royal-garden-cinematic-km-390.webp` | Renderer media / decoration | 390 × 844 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/royal-garden-cinematic-km-780.webp` | Renderer media / decoration | 780 × 1688 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/templates/royal-garden/golden-calligraphy-960.webp` | Title ornament | 960 × 540 | yes | `template.json` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/golden-calligraphy.webp` | Title ornament | 1600 × 900 | yes | `royalGardenDemo.js`, `royalGardenPresentation.js`, `template.json`, `templatesData.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/ivory.svg` | Renderer media / decoration | 0 0 900 1600 | vector | `template.json` | Reuse rights unverified | SVG source; retain |
| `/templates/royal-garden/kbach-pattern.svg` | Renderer media / decoration | 0 0 180 210 | vector | `royal-garden-cinematic.css`, `royal-garden-scenes.css`, `royal-garden-v4.css`, `template.json` | Reuse rights unverified | SVG source; retain |
| `/templates/royal-garden/timeline-curve.svg` | Renderer media / decoration | 0 0 100 100 | vector | `royal-garden-cinematic.css`, `template.json` | Reuse rights unverified | SVG source; retain |
| `/templates/royal-garden/v3/effects/butterfly.webp` | Animated butterfly | 160 × 160 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/information/background-640.webp` | Backdrop | 640 × 1138 | no | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/information/background.webp` | Backdrop | 1200 × 2133 | no | `royalGardenPresentation.js`, `template.json` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/opening/arch-640.webp` | Opening art | 640 × 1137 | no | `royal-garden-scenes.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/opening/arch.webp` | Opening art | 941 × 1672 | no | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/opening/calligraphy-640.webp` | Title ornament | 640 × 360 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/opening/calligraphy.webp` | Title ornament | 1100 × 619 | yes | `royalGardenDemo.js`, `royalGardenPresentation.js`, `template.json`, `templatesData.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/opening/demo-portrait-640.webp` | Renderer media / decoration | 640 × 853 | no | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/ornaments/guest-frame.webp` | Personalization | 960 × 320 | yes | `royalGardenPresentation.js`, `template.json` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/video/footer.webp` | Renderer media / decoration | 960 × 320 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/video/poster.webp` | Renderer media / decoration | 576 × 1024 | no | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3/video/pre-wedding-demo.mp4` | Video | 576 × 1024 | no | `royalGardenPresentation.js` | User-supplied catalog demo only | Retain renderer asset |
| `/templates/royal-garden/v3-1/demo-portrait-480.webp` | Renderer media / decoration | 480 × 640 | no | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/guest-frame-480.webp` | Personalization | 480 × 160 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/monogram-128.webp` | Renderer media / decoration | 128 × 128 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/monogram-256.webp` | Renderer media / decoration | 256 × 256 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/monogram-512.webp` | Renderer media / decoration | 512 × 512 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/open-button-480.webp` | Opening control | 480 × 160 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/open-button-960.webp` | Opening control | 960 × 320 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/opening-calligraphy-320.webp` | Title ornament | 320 × 180 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/opening-calligraphy-800.webp` | Title ornament | 800 × 450 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/opening-frame-1200.webp` | Frame | 1200 × 2133 | yes | `royalGardenPresentation.js`, `template.json` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/opening-frame-480.webp` | Frame | 480 × 853 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/opening-frame-640.webp` | Frame | 640 × 1138 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/video-calligraphy-480.webp` | Opening film/poster | 480 × 164 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v3-1/video-calligraphy-960.webp` | Opening film/poster | 960 × 328 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/burgundy-velvet.webp` | Renderer media / decoration | 480 × 1200 | no | `royal-garden-v4.css` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/ceremonial-title-1100.webp` | Title ornament | 1100 × 619 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/ceremonial-title-640.webp` | Title ornament | 640 × 360 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/guest-kbach-1200.webp` | Personalization | 1200 × 400 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/guest-kbach-600.webp` | Personalization | 600 × 200 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/heritage-frame-640.webp` | Frame | 640 × 960 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/heritage-frame.webp` | Frame | 1024 × 1536 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-01-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-01-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-02-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-02-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-03-1280.webp` | Renderer media / decoration | 1280 × 1920 | no | `royalGardenDemo.js`, `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-03-480.webp` | Renderer media / decoration | 480 × 720 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-03-640.webp` | Renderer media / decoration | 640 × 960 | no | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-04-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-04-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-05-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-05-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-06-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-06-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-07-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-07-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-08-1280.webp` | Renderer media / decoration | 1280 × 1920 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-08-480.webp` | Renderer media / decoration | 480 × 720 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-09-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-09-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-10-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-10-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-11-1280.webp` | Renderer media / decoration | 1280 × 1920 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-11-480.webp` | Renderer media / decoration | 480 × 720 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-12-1280.webp` | Renderer media / decoration | 1280 × 853 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/pich-pisey/photo-12-480.webp` | Renderer media / decoration | 480 × 320 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/video-footer-1280.webp` | Opening film/poster | 1280 × 426 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/video-footer-1920.webp` | Opening film/poster | 1920 × 640 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/royal-garden/v4/video-footer-640.webp` | Opening film/poster | 640 × 213 | yes | `royalGardenPresentation.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/silk-heritage/portrait.webp` | Renderer media / decoration | 960 × 1280 | no | `RoyalGardenCinematicLayout.jsx`, `royalGardenPresentation.js`, `templatesData.js` | Reuse rights unverified | Retain renderer asset |
| `/templates/silk-heritage/together.webp` | Renderer media / decoration | 960 × 1280 | no | `RoyalGardenCinematicLayout.jsx`, `templatesData.js` | Reuse rights unverified | Retain renderer asset |

### Khmer Celestial (20 paths)

| Asset ID | Role | Measured size | Alpha | Consumer evidence | Provenance or issue | Editable source / action |
| --- | --- | --- | --- | --- | --- | --- |
| `/images/marketing/catalog/khmer-celestial-1280.webp` | Renderer media / decoration | 1280 × 1705 | no | `catalog seed or responsive card` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/catalog/khmer-celestial-320.webp` | Renderer media / decoration | 320 × 426 | no | `catalog seed or responsive card` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/catalog/khmer-celestial-640.webp` | Renderer media / decoration | 640 × 852 | no | `catalog seed or responsive card` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/khmer-celestial-en-390.webp` | Renderer media / decoration | 390 × 844 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/khmer-celestial-en-780.webp` | Renderer media / decoration | 780 × 1688 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/khmer-celestial-km-390.webp` | Renderer media / decoration | 390 × 844 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/images/marketing/previews/khmer-celestial-km-780.webp` | Renderer media / decoration | 780 × 1688 | no | `templateFirstPagePreviews.js (localized card derivatives)` | Project-generated preview derivative | Retain renderer asset |
| `/invitations/khmer-celestial/botanical-frame.jpg` | Frame | 999 × 1575 | no | `khmer-celestial.css`, `khmerCelestialAssets.js`, `templatesData.js` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/burgundy-bokeh-poster.webp` | Opening film/poster | 720 × 1280 | no | `khmerCelestialAssets.js` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/burgundy-bokeh.mp4` | Opening film/poster | 720 × 1280 | no | `V23__enable_khmer_celestial_opening_video.sql`, `khmerCelestialAssets.js` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/butto_invitation.webp` | Renderer media / decoration | 2172 × 724 | yes | `khmerCelestialAssets.js` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/ceremonial-corners.webp` | Renderer media / decoration | 736 × 1308 | no | `khmerCelestialAssets.js` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/ceremonial-folio.webp` | Renderer media / decoration | 900 × 1600 | no | `khmerCelestialAssets.js` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/fonts/bayon.ttf` | Typeface | — | — | `khmer-celestial.css` | SIL OFL (bundled notice) | Retain renderer asset |
| `/invitations/khmer-celestial/guest-name-banner1.webp` | Personalization | 2172 × 724 | yes | `khmerCelestialAssets.js` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/koupreng-gold-mark.webp` | Renderer media / decoration | 768 × 512 | yes | `khmer-celestial.css` | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/royal-khmer-crest.png` | Renderer media / decoration | 116 × 80 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/royal-location-frame.png` | Frame | 310 × 74 | yes | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `/invitations/khmer-celestial/royal-stage-backdrop.jpg` | Backdrop | 566 × 1024 | no | No direct consumer found | Reuse rights unverified | Retain renderer asset |
| `src/assets/music/ថ្ងៃដែលរង់ចាំ.mp3` | Demo audio | — | — | `khmerCelestialAssets.js`, `templatesData.js` | Reuse rights unverified | Retain renderer asset |

See [browser evidence](../qa/royal-botanical-reference-recreation/README.md) for baseline and current renderer captures.
