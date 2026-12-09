# Royal Botanical Heritage local acceptance

The work starts from `b63c12ba` and runs on a loopback Spring Boot, MySQL and Vite stack with a disposable catalog and synthetic hosts. The source recording is `IMG_0702.MP4`. The reviewer extracted 51 checkpoints across the approximately 103-second video and inspected the opening, long invitation, map, gallery, letter and floating navigation. [Asset inventory](../../assets/ROYAL_BOTANICAL_REFERENCE_ASSET_AUDIT.md) · [Asset register](../../assets/ROYAL_BOTANICAL_ASSET_REGISTER.md)

## Implementation

- Royal Botanical keeps its existing starter identity. The revised design adds a carved ivory frame over the landscape, a move from the window to the full-bleed date scene, a sage gate scene, and a two-line gold-relief logo driven by the couple’s names. Moving birds, butterflies, petals and glints accompany the outdoor scene. Lantern sway, a light transition and a traveling reflection mark the gate and logo scenes. Skip stays reachable during the sequence, and reduced motion goes directly to the invitation.
- The long invitation uses a continuous sage and blush paper, family columns, a date and calendar, a grouped program, an opt-in map, event gift media, the event gallery and a letter. The gallery uses alternating paired and wide crops and the shared keyboard lightbox. The section menu keeps the browser’s anchor history and returns focus to the target.
  The demo gallery uses the seven selected Pich and Pisey wedding photographs. Hosted galleries derive from event-owned uploads.
- The native template defect came from converting the original layout into generic Creative blocks when the Admin opened a draft. Khmer Celestial, Khmer Floral Gold and Royal Garden Cinematic now resolve to the dedicated layout in Studio and through the same versioned runtime for previews and guests. Native Studio exposes the section visibility settings that those layouts support. Older generic draft fields stay private when the native version is published.
- Creative Studio can create and edit Royal Botanical, duplicate the saved version of its draft, delete an unused draft, and archive a published template. The public catalog uses existing publication state and featured curation. Event entitlement and pinned publication continue through the server APIs.

## Visual refinement

1. The baseline had a simple timber-wetland cover, a flattened heading stack and a short introduction. The rebuilt cover uses the new carved frame with a matching image aperture and a realistic mountain garden. Decorative assets, titling and buttons render independently.
2. The opening was checked at phone width. The date scene entered too slowly for the artwork to be readable at its start. The shorter crossfade now settles before the date and monogram hold. The gate and the title flourish use transparent raster relief layers.
3. Guest inspection caught an oversized corner accent and a loopback upload base URL that went to the default backend port. The final QA stack serves uploads at its own relative URL. The browser checks gallery image decoding in addition to the lightbox UI.

## Existing starters and records

Create a draft with **Royal Botanical Heritage** in Admin **Templates → Create template**. On an older Royal Botanical design, **Settings → Apply Royal Botanical reference artwork** replaces the previous default cover, frame, backdrop and ceremony artwork where recognized. The operation preserves unrelated components and custom artwork, stays in the private draft, and can be undone before publication.

## Evidence

| Surface | Local screenshots |
| --- | --- |
| Royal Botanical | [Previous cover](screenshots/before-botanical.webp), [Khmer cover](screenshots/botanical-khmer-cover.webp), [Landscape](screenshots/guest-landscape.webp), [Gate](screenshots/guest-monogram.webp), [Khmer name logo](screenshots/botanical-khmer-title.webp), [English guest name logo](screenshots/guest-ceremonial-title.webp), [Khmer invitation](screenshots/botanical-khmer-invitation.webp), [Menu](screenshots/guest-section-menu.webp), [Pich–Pisey demo gallery](screenshots/botanical-demo-gallery.webp), [Hosted gallery](screenshots/guest-gallery.webp) |
| Admin and catalog | [Studio](screenshots/after-editor.webp), [Homepage](screenshots/botanical-home.webp), [Templates](screenshots/botanical-catalog.webp), [Browse](screenshots/botanical-browse.webp), [Event selector](screenshots/botanical-event-selection.webp) |
| Native Studio | [Celestial baseline](screenshots/before-studio-khmer-celestial.webp), [Celestial Studio](screenshots/native-studio-khmer-celestial.webp), [Floral Gold Studio](screenshots/native-studio-khmer-floral-gold.webp), [Royal Garden Studio](screenshots/native-studio-royal-garden-cinematic.webp) |
| Pinned native invitation | [Published Khmer Celestial guest](screenshots/native-guest-khmer-celestial.webp) |

The controlled opening captures use Chromium, reduced motion, English and a 390 × 760 CSS-pixel viewport. The comparison crops one row from the iframe screenshot to align browser rounding. The metric counts pixels whose red, green or blue values differ by more than eight levels. Khmer Celestial differs at 1.37% of pixels, Floral Gold at 0.28%, and Royal Garden at 0.32%. The same run exercises actual draft changes and publishing. [Celestial comparison](screenshots/parity-studio-khmer-celestial.webp) · [Celestial public preview](screenshots/parity-preview-khmer-celestial.webp) · [Floral Gold comparison](screenshots/parity-studio-khmer-floral-gold.webp) · [Floral Gold public preview](screenshots/parity-preview-khmer-floral-gold.webp) · [Royal Garden comparison](screenshots/parity-studio-royal-garden-cinematic.webp) · [Royal Garden public preview](screenshots/parity-preview-royal-garden-cinematic.webp)

## Checks

| Command | Result |
| --- | --- |
| `node scripts/ci/sync-creative-contract.mjs --check` and `git diff --check` | Passed |
| `npm.cmd run lint -- --ignore-pattern dist-telegram/**` and `npm.cmd run build` in Frontend User | Passed. Vite reported its large-chunk warning. |
| `npm.cmd test -- --maxWorkers=2 src/features/templates/creative src/features/templates/registry src/features/templates/UnifiedTemplateEcosystem.test.jsx src/features/wedding-builder/utils src/features/invitations/studio` in Frontend User | 277 tests passed in 28 files |
| `npm.cmd test -- --maxWorkers=2` in Frontend User | 2,117 passed and one Dashboard assertion failed in the earlier full run. `npm.cmd test -- --maxWorkers=1 src/features/dashboard/Phase12_1DashboardTruthfulness.test.jsx` then passed all three dashboard tests. |
| `npm.cmd test -- --maxWorkers=2`, `npm.cmd run lint`, and `npm.cmd run build` in Frontend Admin | Full run passed 206 tests. The final targeted template run passed 5 tests. Lint and build passed. |
| `mvnw.cmd -o -f apps/backend/pom.xml test -Dtest=CreativeTemplateContractTests,LegacyTemplateMigrationServiceTests,TemplateCatalogServiceTests,TemplateRecommendationServiceTests,AdminManagementServiceTests,ArchitectureRulesTests,CreativeEcosystemMySqlTests,RoyalGardenCatalogMySqlTests` | 36 passed with the disposable MySQL integration tests enabled |
| `playwright.cmd test --config playwright.creative.config.js --grep 'Royal Botanical Heritage\|native invitations'` in Frontend User | Both live scenarios passed in 1.4 minutes. They cover the three native renderers and the Botanical Studio, catalog, eligibility, guest and lifecycle flow. |

The live browser checks cover the homepage, `/templates`, authenticated `/templates/browse`, the demo route, the selected design in `/app/events/new`, and real event and guest records in the local database. The map embed uses a local response fixture after asserting that it only loads on request. The Botanical opening passed a scoped Axe check. Keyboard controls, reduced-motion skip and the gallery lightbox were exercised in Chromium. The isolated test profile uses a higher loopback request allowance for repeated browser fixtures and a relative upload URL for the Vite proxy.

The final User build reports 10.03 kB gzip of Creative Invitation JavaScript and 9.32 kB gzip of its CSS. Below-fold photos use lazy loading and the demo grid uses thumbnail derivatives. The local catalog record is a demonstration fixture. Owner visual approval, other browsers, physical-device motion profiling, staging and production rollout remain pending.

Koupreng Premium UX, Anthropic Frontend Design and Emil Kowalski’s choreography guided the visual implementation. ImageGen supplied original artwork. Koupreng backend and interface guidance informed the additive version contract. The Playwright and Koupreng QA workflows supplied the browser checks. GStack, UI/UX Pro Max, Impeccable, Oil UI and Taste Skill were considered against the existing design system. The supplied recording made Awwwards inspiration unnecessary. A new brand identity, motion drawings and a Stageshow product reel fell outside the requested invitation work.

## V8.1 Gate-Parity & Multi-Stage Studio Verification

- Fixed [KhmerCelestialLayout.jsx](../../../apps/frontend-user/src/features/templates/layouts/KhmerCelestial/KhmerCelestialLayout.jsx) to honor `previewStartClosed` and `previewGateCommand`, and updated [KhmerFloralGoldLayout.jsx](../../../apps/frontend-user/src/features/templates/layouts/KhmerFloralGold/KhmerFloralGoldLayout.jsx) so `'welcome'` advances cleanly to `'content'` during Studio preview without stealing parent focus.
- Wired multi-stage (`01 Cover`, `02 Opening Animation`, `03 Invitation Content`), Overview triptych, and single-URL Full Journey switching through [CreativeCanvas.jsx](../../../apps/frontend-user/src/features/templates/creative/CreativeCanvas.jsx) and [CreativeStudioCanvas.jsx](../../../apps/frontend-admin/src/features/templates/creative/CreativeStudioCanvas.jsx).
- Side-by-side loopback captures (`1440x900` Studio vs `390x760` Guest): [Khmer Celestial Studio cover](screenshots/crop-studio-khmer-celestial-cover.png) vs [Khmer Celestial guest cover](screenshots/guest-khmer-celestial-cover.png) · [Khmer Celestial Studio content](screenshots/crop-studio-khmer-celestial-content.png) vs [Khmer Celestial guest content](screenshots/guest-khmer-celestial-content.png).
- Full V8.1 report and post-edit verification ledger: [12-release-and-verification-report.md](../../ux-v8/12-release-and-verification-report.md).
