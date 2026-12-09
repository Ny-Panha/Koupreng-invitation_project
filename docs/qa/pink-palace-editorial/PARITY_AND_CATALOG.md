# Pink Palace Editorial verification

Windows, December 3, 2026, Phnom Penh. Admin ran on loopback port 5294, User on 5293 and the Spring Boot API on 8198. The tests used the disposable MySQL schema `koupreng_pink_palace_qa`, synthetic events and guest names, and a local upload directory. QA used a USD 12 sample price and an explicit test entitlement. The reference recording and production data were excluded from the test stack.

## Browser and lifecycle

| Surface | Observed result |
| --- | --- |
| Admin → Templates → New template | Created an independent Pink Palace draft with the Palace stage, art layers and editable section tree. |
| Admin Creative Studio | The editor rendered the real User iframe. Door swing angle was changed from 78° to 74°, saved, fetched and reloaded. Motion showed a 3D door transform at the Doors checkpoint. |
| Published catalog and version | Verified the exact `creative-pink-palace-editorial` catalog code in the disposable stack. It received ID 22 and published version ID 13 in this database. |
| Homepage, template landing, browse and event creation | Featured test version appeared through the live catalog on `/`, `/templates`, `/templates/browse` and `/app/events/new`. User and Admin ran on different origins. |
| Template demo | Palace architecture, art and live type loaded. Switched English to Khmer. Tested 360 × 800, 375 × 812, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1440 × 900 and 1920 × 1080 for horizontal overflow and a visible 44 px opening action. |
| Entitlement and public invitation | The API denied a non-entitled host. An entitled host created an event and personalized guest. The guest saw their name and actual event details. Music was paused before activation. The opening action focused Skip, then moved keyboard focus into the invitation. The reduced-motion path went directly to the details. |
| User Invitation Studio | The host opened the saved Pink Palace event, selected Design & Cover, and saw both saved English short names in their respective controls. |
| Gallery, frame and schedule | Chromium, Firefox and representative desktop Playwright WebKit each loaded eight sample images, rendered the agenda, and kept the frame at viewport y=0 before and after gallery scroll. No Pink Palace asset returned an HTTP error. Hosted guests did not receive the sample gallery. |
| Archive, duplicate and history | Draft copy had a different ID and the same authored document. Unused draft deletion passed. Stale revision write and published template deletion were denied. Republish pinned new events to the new version, the first invitation stayed on its prior version, rollback reactivated that version, and archive removed discovery while its active guest link still rendered. |
| Royal Botanical | The before and after existing catalog records in the Pink Palace scenario matched. No legacy migration or existing template art was edited. |

## Visual passes

1. Inspected ImageGen cutouts and the actual closed cover. Replaced the first floral export to remove the background halo, then generated the catalog cover from the real rendered demo.
2. Compared the live English and Khmer ceremony hierarchy, gallery proportions and phone layout. Short names, guest plaque and both opening scripts remain live text. Corrected ceremony grid alignment so the curved path follows its own column and leaves room for translated names.
3. Inspected the editor frame and the actual opening. Fixed the opening canvas width and used the time of the current CSS animations as the deterministic position for scrub, with a distinct hinge and withdrawal. Used the Chromium, Firefox and WebKit demos to check the shared reading frame and gallery.

The phone browser checks use emulated viewports. Physical iOS Safari, real-device frame pacing, production caching and owner visual approval remain open. A production activation was outside this QA run. The verified internationalized cover and local rendering are shown in the evidence below.

- [Khmer cover](evidence/khmer-cover.webp)
- [Admin doors checkpoint](evidence/admin-door.webp)
- [Admin name reveal checkpoint](evidence/admin-names.webp)
- [Personalized wedding details](evidence/guest-invitation.webp)
- [Editorial gallery](evidence/gallery.webp)
- [Ceremony schedule in WebKit](evidence/agenda-webkit.webp)

## Commands and results

| Command | Result |
| --- | --- |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | 2,125 passed in 278 files. The previously reported dashboard test failure did not reproduce. |
| `npm --prefix apps/frontend-admin test -- --maxWorkers=2` | 206 passed in 44 files. |
| Frontend `npm run lint`, `npm run build` and `npm run analyze:knip` | Passed in both apps. Build output included existing bundler timing notices. |
| `mvnw.cmd --offline --batch-mode -Dtoolchains.skip=true test` | 769 discovered with 654 passed and 115 skipped. The initial run found OpenAPI drift and a missing example for the existing Featured action. The regenerated contract and added example passed the rerun. |
| Backend `-Dtest=CreativeTemplateContractTests,CreativeEcosystemMySqlTests,TemplateCatalogServiceTests` with `RUN_FLYWAY_INTEGRATION=true` | 17 passed, including the real disposable MySQL and Flyway lifecycle. |
| `npx playwright test --config playwright.creative.config.js --grep 'Pink Palace Editorial'` | Passed in 49.1 seconds against the live local stack, including the cover Axe check and direct timeline checkpoints for doors, names and reset to cover. |
| Playwright Creative Studio live suite | One run passed five of six scenarios after registering the missing Royal Garden fixture locally and updating the Botanical test to use the current opening action. The Free test then passed on its own after the default starter and price were initialized from the same Blank entry. |
| Telegram `python -m pytest -q` | 112 passed with one dependency deprecation warning. |
| `node scripts/ci/sync-creative-contract.mjs --check` | Canonical contract, bundled contract and image integrity passed. |

The reference recording directly guided design and motion, so a separate public-site recreation or visual picker was not used. The original motion and Koupreng UX guides informed choreography, Khmer typography and layout. ImageGen provided the artwork. Playwright and Koupreng QA guided browser and release verification. [Design standard](../../../DESIGN.md)

## Cherry and fixed-frame refinement

The cover has a new guest plaque, opening-button artwork and live framed initials. The portraits, agenda and venue scroll within the palace aperture. The arch and paper stay pinned, and the matching paper masks fade the content at both edges. Khmer and English short names retain their authored fonts. [Khmer cover](evidence/refined-khmer-cover.webp) · [Mobile venue](evidence/refined-mobile-venue.webp)

- Playwright verified the catalog and personalized guest flow, preserved versions, Admin lifecycle, accessibility of the cover, reduced motion, and independent music and decorative-motion controls. The scroll regression assertion measured the frame and paper at the same positions while the reading column moved 400 px and returned. The first run failed at Admin log-in because the isolated backend omitted its local Admin origin. The rerun with the correct test-stack CORS origins passed in 38.2 seconds.
- Chromium, Firefox and Playwright WebKit rendered the updated cover, opening and reading frame. Chromium exercised Khmer and English at portrait phone widths from 320 to 430 px, at 844 × 390 in landscape and at desktop width. The passes checked touch-target size, overflow, menu focus, venue navigation and artwork responses. Chromium measured the venue heading at 57% opacity entering the viewport, 100% in the center and 50% as it left. Physical-phone motion and frame pacing remain unverified.
- In a two-second headless Chromium scroll at 390 × 844, 121 animation-frame intervals had a median of 16.7 ms and a 95th percentile of 16.8 ms.
- The focused User and Admin Vitest suites passed 20 and 2 tests respectively. The backend creative-contract suite passed 6 tests. ESLint on the changed frontend sources, both frontend production builds and `node scripts/ci/sync-creative-contract.mjs --check` passed. The User build reported the existing large-chunk warning.

## Cover flowers and wildlife refinement

The cover uses Moulpali for `សិរីមង្គលអាពាហ៍ពិពាហ៍`. Existing copies of the stock Khmer opening label display the requested `សូមគោរពអញ្ចើញ` in one line. The cherry artwork is the button's visible surface. Corner sprays and a bottom garland follow the owner's markup. Birds and butterflies play four wing poses and take staggered routes that visit the flowers or cross the invitation. [Current cover](../../../apps/frontend-user/public/creative-assets/pink-palace-poster.webp) · [Flight capture](evidence/garden-flight.webp)

Chromium verified the single-line label, the 46 px minimum observed button height, sprite playback and the fixed reading frame at 320 and 390 px phone widths, 844 × 390 landscape, and 1440 and 1600 px desktop widths. Firefox and WebKit verified those behaviors at 390 × 844. Chromium also verified the direct reduced-motion opening in Khmer and English. The supplied markup guided the art, so public design discovery, brand exploration and a product demo were outside this pass. Physical-device performance remains unverified.

`npx playwright test --config playwright.creative.config.js --grep 'Pink Palace Editorial'` passed the authoring, publication and personalized invitation flow in 42.3 seconds. The first run timed out before clicking the Admin starter while it was stabilizing. The rerun passed after the parallel browser checks finished. The focused User Vitest run passed 10 tests, the Admin Vitest run passed 2, and `mvnw.cmd --offline --batch-mode -Dtoolchains.skip=true -Dtest=CreativeTemplateContractTests test` passed 6.

## Mobile cover and flight pacing

Two proportional bouquets frame the lower corners of the default cover. At 390 × 844, the monogram group begins at 215 px and sits 118 px above the guest details. The opening button fits in the initial viewport. The fixed frame uses the same lower-corner treatment in the scrolling invitation. The Studio can still select the optional bottom garland. [Updated mobile cover](../../../apps/frontend-user/public/creative-assets/pink-palace-poster.webp)

Three birds and three butterflies circulate through ten paths each. The wings blend between poses with opacity animations, and flying creatures travel on separate, steady paths. A 3.5-second headless Chromium run at 390 × 844, device scale factor 2 and 4× CPU throttling measured 63 active decorative animations before and 24 after. Cover frames longer than 25 ms fell from 18 to 1, and the 95th percentile fell from 33.3 ms to 16.8 ms. During the sampled details scroll, frames longer than 25 ms fell from 9 to 2. These measurements describe the test browser and machine. Physical phone frame pacing remains unverified.

The mobile layout passed at 320 × 480 and 320 × 568 in Chromium, and at 390 × 844 in Chromium, Firefox and WebKit. The browser checks also covered 430 × 932 and 510 × 1100 in portrait, 844 × 390 in landscape, and desktop. The live Pink Palace Playwright scenario passed in 42.6 seconds. The two focused Vitest files passed 10 tests. ESLint, the User production build and `node scripts/ci/sync-creative-contract.mjs --check` passed. The User build reported the existing large-chunk warning.

## Cherry opening, formal details and agenda

The supplied `IMG_0709.MP4` was sampled in quarter-second intervals across the content arrival and then through the opening section. It presents the monogram and parent names, formal wording, couple names, divider and date in that order. The same live invitation is now pre-mounted beneath the opening and revealed during its final dissolve. The cherry tint stays on the paper inside the arch. [Handoff frame](evidence/cherry-handoff.webp) · [Formal details](evidence/cherry-details.webp)

The cover shows លោក រ៉ាន់ ខេវិន និងគ្រួសារ in Khmer, and the floral arch, column trails and bottom garland fade in before swaying. The details use 12 birds, 12 butterflies and 12 light glints with staggered timing, varied silhouettes and colors. A 3.5-second sample with 4× CPU throttling at 390 × 844 recorded a 16.8 ms 95th-percentile frame interval and zero frames over 25 ms during the tested details scroll. [Cover](../../../apps/frontend-user/public/creative-assets/pink-palace-poster.webp)

The doors swing into the cherry paper scene, then the camera moves through the arch. A warm halo and 10 staggered glints carry the final fade into the live details. Koulen sets the Khmer guest name. Moulpali sets the Khmer agenda title, day labels, ceremony times, and ceremony titles. One continuous Bézier path per day connects the ceremony markers and carries flowing highlights, including on the smallest one-column layout. [Mobile agenda](evidence/curved-agenda.webp)

The Gregorian date and time appear in one sentence. The invitation uses the full traditional Khmer line from the Gregorian date. The reference offers a full Buddhist Era label, a short `ព.ស.` variant, a calendar-card display with multiple eras and versions that include holidays. The invitation uses the full format and omits calendar holidays. The shared renderers handle waxing and waning phases, both leap lunar months and the traditional change of the animal year. The Pink Palace demo advances 20 days from the current Phnom Penh date. [Khmer Lunar Calendar](https://khmer-lunar-calendar.com/) · [MomentKH](https://github.com/ThyrithSor/momentkh)

The polished Pink Palace RSVP has large attendance options, a guest count stepper and the existing confirmation flow. The demo includes three sample wishes and shows the owner-approved live ABA payment QR with a demo label. [Mobile RSVP](evidence/mobile-rsvp.webp)

- `npm test -- --maxWorkers=2 src/features/invitations/PublicRsvpForm.test.jsx src/features/invitations/PublicRsvpForm.language.test.jsx src/features/templates/shared src/features/templates/layouts src/features/templates/creative src/features/templates/Phase10GuestRsvp.test.jsx` passed 532 tests across 43 files. Happy DOM reported its existing external iframe and stylesheet limitations.
- `npx playwright test --config playwright.creative.config.js --grep 'Pink Palace Editorial'` passed on a disposable MySQL-backed stack in 50.9 seconds. It covered the Admin preview and publication lifecycle, catalog surfaces, Premium access, demo RSVP and a published personalized invitation.
- The follow-up live suite passed Pink Palace again in 33.1 seconds. The native renderer and Royal Botanical scenarios initially failed because the disposable catalog lacked Royal Garden Cinematic and uploaded images used a URL that returned 401. After restoring the catalog fixture and setting the test stack's upload base to the User app's `/uploads` proxy, `npx playwright test --config playwright.creative.config.js --grep 'Royal Botanical Heritage|native invitations'` passed both in 1.1 minutes.
- Browser checks passed at 320, 390 and 1440 px in Chromium and at 390 px in Playwright WebKit. The 390 px scope included the opening timeline, continuous agenda path, and a focused RSVP axe audit. The original and 200 × 200 WebP decoded to the same QR payload with ZXing. No transaction was made. Physical phone testing remains open.
- `npm run lint` and `npm run build` passed in both frontends. The User build reported the existing large chart chunk. `node scripts/ci/sync-creative-contract.mjs --check` passed. `mvnw.cmd --offline --batch-mode -Dtoolchains.skip=true -Dtest=CreativeTemplateContractTests test` passed 6 tests.

## Opening photo, agenda spacing and closing credits

The owner-supplied Pich and Pisey photo is the opening default. It renders below live invitation text and enters with the doors. Hosts can replace or restore it in **Design & Cover** using the existing cover-media upload. The default soundtrack is `ស្នេហ៍ធម្មតា_.mp3`. The closing credits use the Koupreng mark and four static social icons after RSVP.

- The live fixture browser check uploaded a photo through Invitation Studio, saved and reopened the Studio, published through the fixture API, and loaded the photo on the guest page. It also tested restoring the default, playback starting on opening, and the order and interactivity of the closing credits. The first reset attempt used a Studio revision from before API publication. It passed after reloading Studio on the published revision.
- Chromium at 320, 390 and 1440 px and Playwright WebKit at 390 px rendered the opening, continuous agenda road and footer. Measured horizontal clearance between agenda icons and text ranged from about 24 to 33 px. The scoped footer axe scan passed at mobile width.
- The focused Studio, draft adapter and creative cover Vitest files passed 78 tests. ESLint passed on the touched frontend sources and the User production build included both the selected photo and soundtrack.

## Guest plaque, monogram and open button

The demo name fits on one line in Koulen at 320 px. The plaque measures 232 × 41 px at that viewport, and longer names wrap inside the artwork. The cover and wedding details share a transparent rose medallion around the live initials. The new artwork is available in the Creative Studio asset collection.

A white pointing hand and bilingual instruction sit beneath the Open invitation button. The button gives immediate press feedback. A gold beam rises along the center seam, and rays spread through the opening before the couple's names appear. The guest details prepare behind the scene after the doors have opened so their initial rendering does not compete with the press feedback.

- Chromium at 320, 390 and 1440 px and WebKit at 390 px verified the font, frame, long-name wrapping, opening sequence, audio and details. Pause effects disables the button shimmer. The reduced-motion preference skips the cinematic sequence in both browsers. Keyboard activation opened the invitation in WebKit.
- The final button and opening sequence recorded a 16.8 ms 95th-percentile frame interval at 390 × 844 during the press and door motion under 4× Chromium CPU throttling. Two frames before the gate and two during details preparation exceeded 25 ms. This was browser emulation.
- `npm test -- --maxWorkers=2 src/features/templates/creative src/features/invitations/studio/studioTemplateProfile.test.js src/features/invitations/studio/StudioUploadField.test.jsx src/features/wedding-builder/utils/invitationDraftAdapter.test.js` passed 85 tests. Targeted ESLint, the 7 backend contract tests, and `node scripts/ci/sync-creative-contract.mjs --check` passed.

The demo shows Battambang City Hall on the cover, in the wedding details and in the venue section. The map loads on request at the pin's coordinates. The directions link uses the owner's Google Maps URL. The calendar below the countdown highlights the live wedding date, and a cherry heart sits between the couple's names. [Google Maps pin](https://maps.app.goo.gl/E11t5659QEtD6HBfA)

- The map, countdown calendar and heart markers passed browser checks at 320, 390 and 1440 px in Chromium and 390 px in WebKit. The calendar and couple layout passed focused axe scans when in view. The expanded Creative, shared renderer and Studio Vitest run passed 388 tests across 20 files. Happy DOM logged its existing limitation on iframe loading.

The cover uses a new full-width garland with extra arrangements from the Pink Palace collection. On the wedding details, the two mid-column bouquets were removed, and the new flowers follow the lower columns and fill the bases. Both scenes use a staggered entrance, with the garland and lower trails swaying afterward. Four-pose wingbeats now play on seven birds and seven butterflies in each scene. Birds slow to hover near the flowers, while butterflies follow their own fluttering paths. Reduced motion shows the flowers at rest. With all garden motion active, a separate 4× CPU Chromium sample at 390 × 844 recorded 95th-percentile frame intervals of 33.4 ms on the cover and 50 ms in the details. Physical phone performance remains unverified.

The owner-supplied Khmer wording replaces the stock copy in the demo. Browser checks verified the exact paragraph and no horizontal overflow at 320 and 390 px. During the opening, the skip control sits next to the language switch and uses its dimensions. Its accessible name is localized and keyboard activation moves focus to the invitation content.
