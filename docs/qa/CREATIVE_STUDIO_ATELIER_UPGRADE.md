# Creative Studio atelier upgrade

The upgrade covers the admin creation route and visual editor. The verified baseline was `a96cf261` on `main`. The previous release was `319425f7`. Unit and browser tests used localhost, a dedicated MySQL schema, and fictional events, guests and catalog records.

## Design and routes

The baseline put starter selection and every catalog input on a single screen. The new first step is an image-led, searchable starter gallery with art direction filters, tier labels and a persistent selection summary. The second step separates identity and catalog details. It preserves entered details when going back, validates the public slug and currency-dependent price, creates a private draft, and opens the real editor.

The editor uses ivory paper, warm ink, forest green and brass for workspace chrome. A muted charcoal palette supports dark mode. Georgia is used for English display text and Kantumruy Pro is used for Khmer and workspace controls. The invitation theme remains inside the preview document. The main layout keeps the canvas, component library and contextual inspector visible on larger screens and uses a pane switcher on compact screens.

| Workspace token | Light | Dark |
| --- | --- | --- |
| Paper | `#f5f1e9` | `#222522` |
| Ink | `#262b23` | `#f0ecdf` |
| Primary action | `#284c3d` | `#c8dfc2` |
| Brass detail | `#a98752` | `#d2b57f` |
| Canvas | `#e9e2d7` | `#1d211e` |

The canvas keeps its existing live iframe. Fit, pan, zoom to selection and the retry state use the same session. Selection measurements accept an approved block ID and bounded numeric geometry from that exact iframe, origin and session. Legacy preview messages retain their existing behavior. Components are grouped with type-specific icons. Layer movement works through drag and keyboard-operated actions. Responsive settings are grouped by spacing, alignment, typography, backgrounds and effects. The motion ruler displays the authored delay and duration and replays real tracks.

The Assets pane supports grid and list views, collection filtering, previews, rights details, favorites and insertion feedback. Bundled favorites persist in the current browser. Uploaded favorites and archive status remain server-owned. Preset thumbnails use bundled imagery or a synthetic component diagram. The library uses the existing upload and preset APIs.

## Research

Khmer-first category browsing and bilingual invitation presentation informed the starter discovery. Guests' invitations and publishing rules continue through Koupreng's existing flows. [iInvited customization](https://iinvited.io/invitation-template-customization/) · [Sar Serei](https://sarserei.com/) · [SAAMBOT templates](https://www.saambot.com/templates) · [Smart Invite](https://smartinvite.app/) · [Plan Essential](https://www.planessential.com/)

Research on Cambodian textiles guided the proportions, subdued weave and material treatments. The new artwork uses original contemporary compositions. [Ministry of Culture and Fine Arts on wedding attire](https://mcfa.gov.kh/have-you-ever-wondered-how-traditional-cambodian-wedding-attire-has-evolved-through-the-centuries/) · [Khmer Sbai workshop](https://mcfa.gov.kh/her-excellency-academician-phoeurng-sackona-presides-over-an-orientation-workshop-on-khmer-sbai-and-its-use-in-traditional-customs-and-khmer-weddings/) · [UNESCO on Krama](https://www.unesco.org/en/articles/unesco-congratulates-cambodia-kramas-inscription)

Inspector grouping and canvas navigation drew on the published editing guidance and usability heuristics. Awwwards browsing returned HTTP 403. The Ministry of Information article did not load through the research tool. The project reference recording informed the existing botanical art direction. [Webflow canvas](https://help.webflow.com/hc/en-us/articles/33961319255059-Webflow-canvas-overview) · [Webflow style panel](https://help.webflow.com/hc/en-us/articles/33961362040723-Style-panel-overview) · [Framer canvas](https://www.framer.com/help/articles/how-to-use-the-canvas/) · [Nielsen Norman Group heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

Frontend Design, Koupreng premium UX, ImageGen, and the repository's release and Playwright routing were applied. Emil Kowalski's restrained motion guidance informed the timeline and focus behavior. Brand Identity was outside the scope of the existing identity. Stageshow, Dimensional Drawing, Oil UI, Taste Skill and alternate preset styles were considered for routing. The requested verification used the actual product, a single project-owned design direction and live controls.

## Artwork

The 39 existing assets are preserved. The 20 new WebP files total 854,006 bytes. Fifteen have transparency. The original model outputs were reviewed as a collection before WebP export. No image generation dependency runs in the app. [Inventory and rights](../assets/CREATIVE_STUDIO_ASSETS.md) · [Contact sheet](creative-chief/atelier-contact-sheet.webp)

## Evidence

- [Creation before](creative-chief/before-creation.png)
- [Editor before](creative-chief/before-editor.png)
- [Starter gallery](creative-chief/admin-starter-covers.png)
- [Template details](creative-chief/admin-creation-identity.png)
- [Mobile creation](creative-chief/admin-creation-mobile.png)
- [Khmer creation](creative-chief/admin-creation-khmer.png)
- [Desktop editor](creative-chief/admin-free-desktop.png)
- [Tablet editor](creative-chief/admin-free-tablet.png)
- [Mobile editor](creative-chief/admin-free-mobile.png)
- [Dark editor with motion](creative-chief/admin-premium-dark.png)
- [Asset preview and rights](creative-chief/admin-asset-preview.png)
- [Preview recovery](creative-chief/admin-preview-retry.png)
- [Khmer ceremony preview](creative-chief/admin-premium-khmer-gate.png)
- [Personalized guest gate in motion](creative-chief/guest-premium-gate-opening.png)

## Verification

Run from the repository root unless the command names a working directory.

| Check | Result |
| --- | --- |
| `npm --prefix apps/frontend-user run test:e2e -- --config=playwright.creative.config.js` | Three passed in 50.2 seconds using actual draft, publish, catalog and guest APIs. |
| `npm --prefix apps/frontend-admin test -- --maxWorkers=2` | 222 passed in 40 files. |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | 2,114 passed in 276 files. |
| `npm --prefix <frontend> run lint -- --ignore-pattern "dist-telegram/**"` | Both passed. The exclusion covers pre-existing generated Telegram output. |
| `npm --prefix <frontend> run build` | Both production builds passed. |
| `npm --prefix <frontend> run analyze:knip` and `run analyze:deps` | Both frontends passed. |
| `npm --prefix <frontend> audit --omit=dev --audit-level=high` | Both reported zero production dependency vulnerabilities. |
| `./mvnw.cmd --offline --batch-mode "-Dtoolchains.skip=true" "-Dtest=CreativeTemplateContractTests,TemplateCatalogServiceTests,OpenApiIntegrationTests" test` | 27 passed from `apps/backend`, including OpenAPI parity. |
| `npx playwright test --config=playwright.batch12.config.js --grep 'failed template load blocks overwrite|/templates/new'` | Four passed from `apps/frontend-user`, including legacy recovery in Chromium, Firefox and WebKit. |
| `node --test scripts/qa/config-regression.test.mjs` | Five passed on Windows. The gateway test checks the restricted cross-origin preview separately from camera permissions on the main routes. |
| `node scripts/ci/sync-creative-contract.mjs --check` | The canonical and bundled manifests matched and all 59 WebP entries were verified. |
| `gitleaks git --staged --redact --no-banner` and `git diff --cached --check` | Passed. |

The creation journey checked starter search and filters, Khmer and English, focus transfer, invalid fields, retained input, and the real draft transition. The Free editor journey checked pointer drag, keyboard layer movement, iframe selection, data binding, responsive styles, motion, undo and redo, fit and selection zoom, save and reload, publication, Simple Mode and version pinning. The Premium test checked rights metadata, asset preview and focus return, favorites, visible upload progress and recovery from a simulated interruption, preset duplication and archive, entitlement denial and verified Advanced Mode, and a personalized guest loading the same artwork after library archive. It exercised the envelope, the ceremonial gate, skip, replay and reduced motion. A 75-component private draft exercised retry with a new live preview session and scrolling by pointer pan.

The prior `main` CI had four failures in the route and legacy recovery browser checks and a configuration assertion that rejected the safety restriction on the creative preview. The focused reruns above cover those reported failures. [Baseline CI](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/46892341460)

For the live suite, follow the isolated stack instructions in the prior acceptance report. Set `PUBLIC_UPLOAD_BASE_URL=http://127.0.0.1:5193/uploads` before starting the isolated backend so uploaded media resolves through the user app. This run found the missing archive and favorite fields in the client and corrected the requests to match the existing API. [Local acceptance setup](CREATIVE_STUDIO_ACCEPTANCE.md)

## Accessibility and performance

The creation gallery, Free guest and Premium gate passed their scoped WCAG-tagged Axe scans in local Chromium. Playwright used Enter, Escape and focus assertions for selected journeys. The creation page and editor had zero horizontal overflow at all seven requested viewports. [Viewport measurements](creative-chief/studio-viewports.json)

The guest production runtime remained 13.28 kB JavaScript and 5.16 kB gzip. The new editor bundle measured 85.03 kB JavaScript and 25.10 kB gzip, plus 27.48 kB CSS and 6.47 kB gzip. The 59 image files total 5,200,096 bytes and load individually. Navigation, upload and preview measurements come from individual localhost Chromium samples. [Guest timing](creative-chief/guest-navigation-lab.json) · [Upload timing](creative-chief/asset-upload-lab.json) · [75-component preview](creative-chief/large-draft-lab.json)

The verification covers the browsers and scenarios listed above. Physical devices and assistive technology still require review. Frame-level scrubbing, broad asset administration and reusable asset usage counts remain prior product limits. Local measurements do not establish production Core Web Vitals or frame rates.
