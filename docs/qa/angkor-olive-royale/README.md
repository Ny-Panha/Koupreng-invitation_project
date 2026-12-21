# Angkor Olive Royale

Angkor Olive Royale is a Khmer and English wedding invitation built around ivory stationery, olive silk and an editorial couple portrait. The 6.5-second Royal Silk Ceremony is available from the cover. Guests can read immediately, play or skip the opening, and replay it after it has been seen.

The local reference environment used Windows, MySQL 8.0.39, Java 25.0.1, Node 26.12.1 and disposable development data on ports 5193, 5194 and 8188.

## Direction and references

- Cambodian ceremonial garments and weaving informed the diagonal sbai, embroidery, lotus and fabric treatments. The photographic compositions are original generated interpretations. The ceremony schedule and family details come from the hosts. [Traditional Khmer wedding](https://ich.unesco.org/en/RL/traditional-khmer-wedding-02325) · [Traditional weaving in Cambodia](https://ich.unesco.org/en/RL/krama-traditional-weaving-in-cambodia-02115) · [Royal Embassy of Cambodia](https://www.cambodiaembassyuk.org/cambodia/)
- The cover uses a portrait and broad text inset on large screens. Mobile places the portrait above the names. Visible controls, proximity of related content and progressive disclosure informed the page, film, directions and gallery. [60fps.design](https://60fps.design/) · [Laws of UX](https://lawsofux.com/) · [Nielsen’s heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [Awwwards mobile guidelines](https://www.awwwards.com/mobile-excellence-guidelines.pdf)
- The local Moul, Noto Serif Khmer, Kantumruy Pro and Cormorant Garamond subsets come with the project’s bundled SIL Open Font License texts. Khmer uses whole words and grapheme-safe initials. [Bundled type licenses](../../../apps/frontend-user/public/fonts/creative/)
- A GSAP timeline coordinates the silk, paper, lighting and four opening beats. One optional ScrollTrigger movement animates the date textile. A lazy Three.js scene renders the two butterfly wings using the timeline’s updates. Capability and data-saving checks choose between WebGL and a flat image. Reduced motion uses the static invitation. Native scrolling keeps anchors, forms and browser gestures available. [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) · [React Three Fiber performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) · [Lenis](https://github.com/darkroomengineering/lenis) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

### Skill routing

Koupreng Premium UX and Anthropic Frontend Design guided the invitation. Awwwards Inspiration supported source selection. Emil Kowalski’s design engineering guidance informed the timeline and focus behavior. ImageGen supplied the photographic assets. Koupreng Database and Flyway guided catalog registration. Koupreng QA Release and Playwright guided browser and integration evidence.

The original descriptions for GStack, UI/UX Pro Max, Impeccable, Stageshow, Dimensional Drawing, Oil UI, Taste Skill and Brand Identity were consulted. The work used the repository’s live QA stack and the supplied identity. A marketing mockup, dimensional spec sheet and alternate identity package were outside the invitation deliverable. The Awwwards MCP returned HTTP 403. The two requested Cambodian design sites could not be retrieved through the research tool. The cultural sources above were reachable.

## Implementation and integration

| Surface | Implementation |
| --- | --- |
| Catalog and marketplace | Flyway V80 registers an active, featured, Premium wedding design with immutable V1, Khmer and English metadata and a catalog WebP. Plan and template entitlements stay server-owned. The zero catalog price denotes plan access. |
| Creative Studio | The starter creates the same document as V80. The opening inspector exposes title, artwork, curtain, duration and replay. The invitation component tree drives content and ordering. |
| Invitation Studio | The pinned document supplies supported sections and advanced appearance. The existing editors cover names, family, story, schedule, gallery, video, calendar, RSVP, wishes and ticket visibility. |
| Guest invitation | The public adapter retains authorized guest identity and the pinned design. The renderer uses existing calendar export, RSVP submission, wishes moderation, gifts and tickets. Unconfigured story, film, gifts and family content are omitted. |
| Media | The catalog sample uses fictional portraits and a silent film made from the sample photographs. Hosted invitations use configured media. Owner and public film loaders retain the existing access checks. |

The maintained code is in the [Olive renderer](../../../apps/frontend-user/src/features/templates/creative/olive/), the [Creative Studio starter](../../../apps/frontend-admin/src/features/templates/creative/angkorOliveRoyale.json), the [shared contract](../../../apps/backend/src/main/resources/creative/contract-v1.json) and the [V80 migration](../../../apps/backend/src/main/resources/db/migration/V80__register_angkor_olive_royale.sql). Integration changes connect the renderer to the existing canvas, preview, owner profile, public invitation and closing primitives. Existing GSAP and Three.js packages supply animation. Both frontends move from Vite 8.3.5 to 8.3.8 to address the development-server advisory. [Vite advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7)

## Asset manifest

All paths below are relative to the [template’s public asset directory](../../../apps/frontend-user/public/templates/angkor-olive-royale/). Pillow resized and compressed the WebPs. FFmpeg produced the H.264 clip with faststart and no audio track. The shared contract records image dimensions, byte counts, localized alternative text and demo-only restrictions. [OpenAI image output terms](https://openai.com/policies/terms-of-use/)

| File | Use and source | Dimensions | Bytes |
| --- | --- | --- | ---: |
| olive-silk.webp | ImageGen olive silk panel with embroidered selvage | 720 × 1080 | 87,972 |
| ivory-silk.webp | ImageGen natural silk, frangipani, lotus and embroidered trim | 975 × 650 | 105,530 |
| stationery.webp | ImageGen embossed paper, ribbon, olive wax seal and gold foil | 990 × 660 | 98,854 |
| catalog.webp | WebP crop of the original stationery composition | 680 × 850 | 96,638 |
| butterfly.webp | Transparent ImageGen butterfly with ivory wings and champagne tips | 240 × 180 | 13,814 |
| portrait.webp | ImageGen fictional Cambodian wedding portrait | 820 × 1040 | 148,150 |
| portrait-small.webp | Responsive crop of the same portrait | 420 × 532 | 44,080 |
| hands.webp | ImageGen wedding attire and embroidered silk detail | 630 × 810 | 90,314 |
| sample-film.mp4 | Silent montage from portrait, hands and stationery images | 536 × 670 | 460,128 |

ImageGen prompts specified a fictional adult Cambodian couple in ivory ceremonial clothing against shaded sandstone, an olive silk panel lit from the selvage, an ivory silk and lotus still life, a wax-and-ribbon stationery still life, one butterfly with translucent ivory wings, and a detail of joined hands and Khmer embroidery. The supplied palette guided the outputs. No host or guest media was used to create the artwork.

## Visual evidence

- Mobile [opening](01-opening-mobile.jpg), [English hero](02-hero-mobile-en.jpg), [Khmer hero](03-hero-mobile-km.jpg), [Save the Date](04-save-the-date.jpg), [gallery](05-gallery.jpg) and [countdown](06-countdown.jpg).
- Guest chapters [ceremony details](07-details.jpg), [directions](08-map.jpg), [RSVP](09-rsvp.jpg), [wishes](10-wishes.jpg), [closing](11-closing.jpg) and [film](14-film-poster.jpg).
- [Khmer tablet](12-khmer-tablet.jpg), [English desktop](13-english-desktop.jpg), [Creative Studio](15-admin-creative-studio.jpg), [Invitation Studio](16-owner-invitation-studio.jpg) and [published guest](17-published-guest.jpg).
- [Existing Matcha comparison](00-matcha-comparison.jpg), [monogram](18-opening-monogram.jpg), [curtain reveal](19-opening-reveal.jpg) and [rendered WebGL butterfly](20-opening-butterfly.jpg).

## Creative review

| Area | Score / 100 | Observation |
| --- | ---: | --- |
| Khmer cultural authenticity | 84 | The Khmer copy, woven textiles and garment treatment reference Cambodian ceremonial traditions. An independent cultural review is pending. |
| Luxury aesthetic | 89 | The stationery and portrait share a restrained ivory and olive palette. Metallic accents are concentrated in the artwork. |
| Originality | 88 | A split editorial cover and architectural portrait give the page a different silhouette from Matcha Silk. |
| Typography | 88 | Cormorant Garamond and Khmer ceremonial faces are self-hosted. The 320px review caught and corrected Khmer and date-layout issues. |
| Color harmony | 91 | Dark olive and warm ink carry most text. Champagne is reserved for decoration. |
| Composition | 87 | The asymmetric gallery, stationery and dark closing provide a clear change in pace as guests scroll. |
| Material realism | 84 | The generated panels show fine weave and natural folds. Curtain movement uses layered photography. |
| Cinematic storytelling | 85 | Four beats lead from texture through the monogram to the couple. The film sample uses three stills. |
| Motion craftsmanship | 85 | One timeline drives the opening with a skippable handoff and a static fallback. |
| Mobile usability | 90 | The portrait and copy stack at phone widths. Navigation and form controls remain directly accessible. |
| Accessibility | 87 | Keyboard focus, reduced motion and scoped Axe scans cover the new presentation. Assistive-technology device checks are pending. |
| Performance | 84 | The sample artwork is compressed, the film is user-loaded and the optional GPU scene starts during the opening. |
| Engineering quality | 87 | The pinned document and shared, validated catalog contract reduce distinct authoring paths. |
| Platform integration | 88 | Catalog, Creative Studio, owner Studio and personalized guest routes use the shared template. Production acceptance is pending. |

## Verification and release

The work was implemented on local main from bab74cb3. The commit containing this report records the version delivered to GitHub.

### Test record

| Command or check | Result |
| --- | --- |
| npm run lint and npm run build, from both frontend directories | Passed with Vite 8.3.8. The user build retained large-chunk notices for shared vendors. |
| npm --prefix apps/frontend-admin test -- --maxWorkers=2 | 234 passed across 44 files. |
| Focused frontend-user Vitest run covering Creative Invitation, registry, event dates, Studio, preview, the guest route and marketing | 251 passed across 18 files. |
| npm --prefix apps/frontend-user test -- --maxWorkers=2 | The full run recorded 2,332 passes and two Silk Heritage assertion failures. Both assertions also failed in a detached checkout of the starting main commit. |
| mvnw.cmd test with FreshDatabaseMigrationTests, CreativeTemplateContractTests, TemplateCatalogServiceTests, ArchitectureRulesTests and TemplateCheckoutPolicyTests | 28 passed with a fresh disposable MySQL migration and Hibernate schema validation. |
| mvnw.cmd test for the full backend | 877 discovered. 727 passed, two OpenAPI assertions failed, two development fixture tests errored during local payment configuration, and 146 were skipped. Both OpenAPI failures reproduced on the starting main commit. The development fixture tests passed on that checkout without the workspace's local environment file. |
| npm run test:e2e -- --config=playwright.olive.config.js --workers=2 | 10 passed across Chromium, Firefox and WebKit. Two staff journeys were intentionally scoped to Chromium. |
| node scripts/ci/sync-creative-contract.mjs --check | Passed. It verifies the mirrored contract and registered WebP byte counts. |
| npm audit --omit=dev --audit-level=high in each frontend | Found zero vulnerabilities after the Vite patch. |
| git diff --cached --check and gitleaks git --staged --redact --no-banner | Passed. |

### Performance and accessibility

The test suite exercises 14 viewports from 320px to 2560px with localized content. It checks deep links, keyboard navigation, a 44px language control, reduced motion and scoped WCAG Axe rules. Local lab examples also exercised a missing curtain and unavailable WebGL. The Chromium graphics run drew the butterfly through WebGL and removed its canvas after four replay-and-skip cycles. Event Timing recorded a longest observed scripted interaction of 120ms. This is a local interaction sample. [Interaction measurements](interaction-lab.json)

The initial automatic opening held the portrait behind the curtain for roughly six seconds. The cover now exposes the portrait immediately and makes the ceremony guest-initiated. The demo portrait has an early route-specific preload, while GSAP, ScrollTrigger and Three.js load as the guest reaches their respective interactions.

The Chromium staff journey covered homepage and catalog discovery, the authenticated browse page, event setup, Creative Studio editing and publication of an isolated copy, Premium access denial, authorized event creation, Invitation Studio, personalized publishing, RSVP, a ready digital ticket and approval of a consented wish. Tests shared a loopback stack with a disposable MySQL schema. The QA server used a local rate limit of 400 requests per minute after overlapping browser runs reached the default limit. Application rate-limit configuration and access checks are preserved.

Lighthouse 13.9.1 on the production preview recorded a mobile performance score of 50, simulated LCP of 6.08s, observed LCP of 2.20s, CLS of 0.00013, total blocking time of 1.57s and 1.67 MB total transfer. The initial navigation requested no curtain, Three.js or sample-video payload. The simulated mobile LCP and total transfer exceed the brief's targets. The route-specific renderer built to 7.76 kB of gzipped JavaScript and 3.30 kB of gzipped CSS. [Lighthouse measurement](lighthouse-lab.json)

The principal text combinations measured 12.88:1 for warm ink on ivory, 8.79:1 for deep olive on ivory, and 9.60:1 for white on deep olive. The scoped browser Axe checks passed after the wishes colors were adjusted.

### Remaining acceptance

Physical iOS Safari, assistive-technology acceptance, field Core Web Vitals and independent cultural review remain open. The implementation uses photographic curtain plates and lightweight wing animation. It includes no offline cloth simulation and no native 3D models. No standalone payment offer was registered. Runtime authorization continues to use the existing entitlement, invitation and ticket APIs.

If the catalog entry needs to be withdrawn after V80 is applied, deactivate Angkor Olive Royale in Admin and retain its pinned version for existing invitations. Publish a replacement design through version history or ship a forward fix. Keep the applied migration in source and in Flyway history.
