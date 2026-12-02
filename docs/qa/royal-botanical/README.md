# Royal Botanical Heritage release verification

## Using the starter

Open Admin Templates, select **Create template**, and choose **Royal Botanical Heritage**. Name the draft and set its catalog currency and price. In the editor, the **Sections** panel includes nine reusable Royal Botanical blocks. Use **Fonts** for grouped live specimens and **Motion → Preview opening** to try the guest sequence. The catalog still uses the existing server-owned access and checkout rules.

The invitation combines the lotus arch, wetland scene, oval monogram, ceremonial title, family invitation, calendar, schedule, map, gift, gallery, letter and RSVP. The opening is 4.3 seconds by default, with immediate skip and a reduced-motion path. The venue map loads on request. Host media and invitation data enter through the existing authoring and publication flow. [Reference analysis](../royal-botanical-reference.md) · [Asset register](../../assets/CREATIVE_STUDIO_ASSETS.md)

## Checks

| Command | Result |
| --- | --- |
| `npm.cmd test -- --maxWorkers=2` in frontend-admin | 229 passed across 44 files |
| `npm.cmd test -- --maxWorkers=2` in frontend-user | 2,114 passed across 276 files |
| `npm.cmd run lint` in frontend-admin | Passed |
| `npm.cmd run lint -- --ignore-pattern dist-telegram/**` in frontend-user | Passed. The excluded directory holds generated Telegram bundles. |
| `npm.cmd run build` in frontend-admin and frontend-user | Both passed. The user build reported the existing ECharts chunk size warning. |
| `mvn.cmd -f apps/backend/pom.xml -Dtest=CreativeTemplateContractTests,ArchitectureRulesTests test` | 10 passed |
| `node scripts/ci/sync-creative-contract.mjs --check` and `git diff --check` | Passed |
| `npm.cmd run test:e2e -- --config playwright.creative.config.js` in frontend-user | All four live Chromium scenarios passed. |
| `npm.cmd run test:e2e -- --config playwright.creative.config.js -g 'Royal Botanical Heritage\|Premium starter'` | Both Premium scenarios passed after the stricter fixture guard and map assertions were added. |
| `npm.cmd run test:e2e -- --config playwright.creative.config.js -g 'Royal Botanical Heritage'` | Passed after the final language-specific title adjustment. |

The local stack used the isolated `koupreng_royal_botanical_qa` MySQL schema and the fixture accounts. Chromium checked creation, editor and guest rendering, licensed assets, save and reload, published design versions, Free and Premium access, guest personalization, keyboard navigation and reduced motion. The older scenarios also cover 360–1920 px editor and creation widths, upload and archive, stale saves, rollback and the 75-component preview reconnect. The new opening passed a scoped Axe scan. Map requests used a local response fixture after asserting opt-in and the embed URL. Earlier verification attempts hit a dialog selector mismatch, the local Vite CORS port setting and a five-second preview timeout. The passing runs used the corrected test locators, loopback configuration and renderer waits. The staged whitespace check found trailing spaces in the downloaded font notices. Trimming those spaces preserved the license wording.

The 12 new WebP files total 771,416 bytes. The production build measured the lazy Creative Invitation JavaScript at 7.24 kB gzip and its stylesheet at 5.98 kB gzip. The font library declares 26 self-hosted families and one local-system family. The browser confirmed that the selected Khmer webfont loaded inside the editor preview. Production catalog release, live merchant settlement, physical-device performance and owner visual acceptance remain outside this local verification.

## Browser captures

| Surface | Evidence |
| --- | --- |
| Starter gallery | [Baseline](before-creation.png) · [Desktop](after-creation.png) · [Phone](after-creation-phone.png) |
| Studio | [Baseline](before-editor.png) · [Desktop](after-editor.png) · [Phone](after-editor-phone.png) |
| Studio tools | [Khmer fonts](after-editor-khmer-fonts.png) · [Dark workspace](after-editor-dark.png) · [Asset preview](after-editor-asset.png) |
| Personalized invitation | [Welcome](guest-welcome.png) · [Monogram](guest-monogram.png) · [Ceremonial title](guest-ceremonial-title.png) · [Gallery](guest-gallery.png) |

The baseline admin screenshots used source from `b62f8581`. The editor baseline shows an existing template because the Royal Botanical Heritage starter did not exist in that revision.

Koupreng Premium UX and Anthropic Frontend Design guided the invitation. ImageGen produced the new raster artwork. Emil Kowalski’s choreography and animation performance guidance informed the ceremony. The final review used the Koupreng QA and Playwright workflows with WCAG checks and rendered screenshots. GStack, UI/UX Pro Max, Impeccable, Oil UI and Taste Skill descriptions were considered against the existing admin design system and the signed-off brief scope. The supplied local recording supplied the motion reference. Independent public Awwwards research, a Stageshow demo, dimensional drawings and a new brand identity were outside this deliverable.
