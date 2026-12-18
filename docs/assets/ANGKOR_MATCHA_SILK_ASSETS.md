# Angkor Matcha Silk artwork and verification

## Cinematic rebuild

`IMG_0900.MP4` was reviewed as 88 one-second frames. The cover occupies seconds 0–4. A light dissolve introduces fully closed silk at 5 seconds. The panels gather toward the sides at 6–9 seconds, then the portrait and Save the Date hold at about 10–13 seconds. By seconds 14–17 the portrait dissolves into a dim photographic reading surface. The formal invitation and welcome lead to the venue at about 24 seconds, the two-day programme at 27–31 seconds, and the gallery at 32–69 seconds. The countdown appears at 71–72 seconds, followed by the QR ticket, RSVP, wishes and closing through second 87. The new design uses these interaction beats with the supplied photography, warm olive silk and original raster artwork.

V79 registers the rebuilt version. The agenda, welcome, RSVP, wishes and other detail sections share a single photographic backdrop. The real couple’s source media and the supplied transcription are available in the owner draft and the opt-in loopback demo. The local demo preserves the printed English ordinal and bracketed Khmer omission marker. The development-only media bridge reads from `KOUPRENG_MATCHA_LOCAL_DEMO_DIR` when bound to localhost. The production catalog displays an original stationery cover with neutral sample data. Approved guest tickets continue to use the existing permission-gated QR flow. The printed map is shown without an inferred directions URL.

The rebuilt artwork collection uses 23 new WebP assets. The matching 3840-pixel-long-edge masters are exported from the generated material artwork and saved outside Git. The browser serves responsive derivatives. The real H.264 film is 33.50 seconds with zero audio streams. Its mobile derivative is 720 × 1280, sourced from the original 1080 × 1920 recording. The reduced-motion setting skips the curtain sequence and opens directly onto the details.

The rebuilt version passed six Playwright checks across Chromium, WebKit and Firefox and fit all 17 tested widths from 320 through 2560 CSS pixels. Four focused Vitest files passed 37 tests and four backend suites passed 28 tests. The final Playwright run followed an initial Chromium startup timeout. Both production builds passed. A Rolldown memory error during the parallel Admin build cleared when rerun with two worker threads. The live MySQL and API walkthrough verified V79, version pinning, personalized access, RSVP, moderated wishes and the authorized ticket QR. A private-browser check verified the 12 ceremony rows, exact Khmer omission marker, lazy loading and muted inline playback. Physical-device and in-app browser performance remain unverified.

### Earlier implementation record

The feature ships a reusable premium wedding design and a fictional marketplace demo. The organizer’s real wedding is an unpublished local draft. Its source media, content checklist, generated personal lettering and credentials are outside Git.

## Artwork, sources and rights

The asset register in `apps/backend/src/main/resources/creative/contract-v1.json` records each WebP’s source, rights, dimensions, alpha, byte count and Khmer and English alt text. The renderer uses generated raster artwork for decorative compositions.

| Asset | OpenAI ImageGen direction |
| --- | --- |
| `paper.webp`, `cover.webp` | Deep olive cotton and silk paper with blind embossing. An original folded wedding envelope photographed on ivory paper with a gold butterfly clasp. |
| `butterfly.webp`, `hearts.webp`, `name-flourish.webp` | Antique champagne filigree butterfly, two intertwined foil hearts, and a thin engraved gold leaf flourish with a four-petal ruby setting. |
| `curtain.webp`, `valance.webp` | Matcha silk with long folds, embroidered ruby rosettes, and a draped fringe valance photographed straight on. |
| `embroidery.webp`, `corner.webp` | Gold and ivory thread, ruby four-petal motifs and an open floral corner, inspired by the bride’s sbai and the print invitation. |
| `offerings.webp`, `union.webp`, `blessing.webp` | Original embossed Khmer wedding offering tray, wedding bands with blessing threads, and a lotus. |
| `ceremony-areca.webp`, `ceremony-procession.webp`, `ceremony-meal.webp`, `ceremony-hair.webp`, `ceremony-rings.webp`, `ceremony-union.webp` | Six original photographed-style Khmer ritual still lifes using gilded metal, ruby details, ceremonial offerings, scissors, rings, candles and wrist-tying threads. Cropped and optimized as individually selectable raster illustrations. |
| `demo-hero.webp`, `demo-sunset.webp` | Original fictional couple in Cambodian ceremonial clothes at Angkor, seen at dawn and sunset. Scoped to the marketplace demonstration. |

Generated artwork follows the [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/). The private wedding photos and film were supplied by the organizer. Their use is limited to the local wedding preview unless the organizer authorizes distribution. The supplied reference videos, competitor branding and printed map QR are reference material.

Moul, Moulpali, Noto Serif Khmer, Kantumruy Pro, Cormorant Garamond and Pinyon Script are self-hosted with their bundled SIL Open Font License notices. The lettering masters use real Khmer font shaping and generated foil ornaments. The application renders names, monograms and headings as editable text. The animation uses the [GSAP Standard License](https://gsap.com/community/standard-license/) and [GSAP’s React integration](https://gsap.com/resources/React/). It loads after the opening gesture. The gallery uses the shared Koupreng lightbox.

## Reference decisions

- `IMG_0903.JPG` and `IMG_0904.JPG` informed the olive and gold palette, embossed paper and butterfly seal. `IMG_0905.JPG` and the transcription informed the parents, invitation wording and event information. `IMG_0906.JPG` and the supplied transcription supplied the two-day programme. The QR scan of `IMG_0907.JPG` produced no result.
- FFmpeg sheets for `IMG_0900.MP4` (88.47 seconds) and `IMG_0439.MP4` (144.83 seconds) were reviewed locally. The primary opening reference was sampled at one frame per second for its first 16 seconds and at four-second intervals across the full duration. Approximate observed timing: portrait cover and guest plate at 0–4 s, silk opening at 5–10 s, held photographic Save the Date and transition at 10–15 s, formal invitation at 16–23 s, map at 24 s, schedule at 28 s, gallery at 32 s, photo viewer at 36–60 s, gallery continuation at 64–68 s, QR at 72 s, wishes at 76–80 s, and closing at 84 s. The countdown uses the master brief’s separate composition. The reference’s gallery and bottom dock informed guest interactions.
- The `IMG_0895.JPG` through `IMG_0899.JPG` materials guided the link between garment embroidery and border scale. The new crest reference guided dimensional gold, a ruby center and the relationship between butterflies, names and hearts.
- The team’s design workflow used Koupreng Premium UX, Anthropic Frontend Design, Awwwards inspiration, Emil Kowalski choreography, ImageGen and Koupreng QA with Playwright. Awwwards MCP returned HTTP 403. Stageshow mockups and Dimensional Drawing specifications were unnecessary with the recorded working app and existing editor. Product design, visual taste, critique and motion checks focused on the standalone invitation, keeping global and GStack tooling outside the feature branch.

## Private source inventory

The updated source directory contained 27 JPG photographs and one MOV. All were inventoried with dimensions and orientation. The private `Source review` directory includes the media manifest, photo contact sheets, reference timeline and representative video frames. Sharp created eighteen responsive WebP derivatives from nine selected photographs, plus a cropped venue sketch from the printed card. The source files were preserved. The 33.50-second, 1080 × 1920 HEVC source had one audio stream. The optimized H.264 derivatives are 1080 × 1920 (48.31 MB) and 720 × 1280 (10.35 MB). FFprobe verified zero audio streams in both. The mobile version and a film poster are used in the current unpublished draft. The printed map remains a reference image until an organizer confirms the navigation destination.

## Local verification

- MySQL 8.0.39 applied V76 through V78. V77 retained the first immutable version and V78 gave the countdown its own chapter after the gallery, retaining earlier invitation versions. The API returned the premium template at creative version 5 in the isolated database.
- The final focused Vitest runs reported 174 user tests passing across eight files (155 plus 19 draft-adapter tests). Six admin tests passed during the initial implementation. Twenty-seven backend content policy, contract, catalog and checkout tests passed. Both production Vite builds passed, including the final user build. The user build retained existing large-chunk warnings. `node scripts/ci/sync-creative-contract.mjs --check` verified contract parity and asset registration.
- The Playwright spec `angkor-matcha-silk-live.spec.js` passed on Chromium, WebKit and Firefox. It exercises the opening animation, skip and replay, reduced motion, both locales, 17 screen widths from 320 through 2560 CSS pixels, keyboard gallery navigation and focus recovery. The cover passed the scoped WCAG-tagged Axe scan.
- Against the loopback API, a Free owner was denied the premium template. An entitled fixture owner created, published and unpublished a synthetic invitation. RSVP submission, moderated wishes, token-based ticket access, an issued QR and authorization denial without a token were exercised. The private wedding draft preview loaded the real portrait and eight gallery images, the printed programme and an H.264 film with no audio stream. The private draft’s anonymous API returned 404.
- Browser checks found the template on Home, Templates, details, authenticated Browse, the event picker, Admin Templates and the new Creative Studio template picker. The private invitation opened in the organizer’s Studio and preview.
- In the final Chromium production-build sample, desktop LCP was 0.80 s and CLS was 0.0013. At 428 × 926 with 4× CPU slowdown, LCP was 1.05 s and CLS was 0.0019. The opening interaction measured 24 ms on desktop and 40 ms at the phone viewport. The opening animation's 95th-percentile frame interval was 16.7 ms on both, with maxima of approximately 33.4 ms. Initial encoded resources totalled about 1.39 MB, above the earlier 1 MB goal. These lab values do not establish field INP, device performance or production delivery.

### Final verification commands

- `node scripts/ci/sync-creative-contract.mjs --check` and `git diff --check` passed.
- From `apps/frontend-user`, `vitest run` for `CreativeInvitation.cover.test.jsx`, `creativeDocument.test.js`, `studioTemplateProfile.test.js`, `v61StudioFeatures.test.jsx`, `program.test.js`, `eventDateTime.test.js`, and `Phase10CodexRegression.test.jsx` passed 155 tests. The focused `invitationDraftAdapter.test.js` run passed another 19. ESLint passed on the updated renderer, editor, adapter and browser spec.
- `apps/backend/mvnw.cmd -o -f apps/backend/pom.xml test -Dtest=InvitationContentPolicyTests,CreativeTemplateContractTests,TemplateCatalogServiceTests,TemplateCheckoutPolicyTests` passed 27 tests. The initial backend restart encountered a stale class-loading error. The offline recompile and restart resolved it without editing applied migrations.
- `npm run build` from both frontend directories passed. The final Playwright `angkor-matcha-silk-live.spec.js` run used the local stack at port 5193 and the temporary `matcha.config.cjs`, with six passing tests over Chromium, WebKit and Firefox. The private preview initially included an extra film poster in the album. The album adapter was corrected and verified with a focused regression test and the real saved draft.
- Local owner/API verification created a private draft using the latest catalog version, saved the real data and eight selected photographs, and reloaded it in the authenticated preview. A separate fictional fixture exercised publication, personalized RSVP, moderated wishes, ticket QR and access denial, then returned to draft status. The original printed map is visible in the private preview without an inferred directions link.

Responsive screenshots, the Playwright opening recording, performance JSON and the private media manifest are retained under the local owner's `Koupreng/Angkor Matcha Silk` directory in LocalAppData. The personal files are excluded from the repository.

The demo runs locally at `http://127.0.0.1:5193/templates/angkor-matcha-silk/demo`. The actual wedding requires an authorized local owner session and a confirmed map destination before it can be distributed. Physical iPhone, Samsung and iPad testing, in-app browser testing and real-world QR scanning were outside the completed verification.
