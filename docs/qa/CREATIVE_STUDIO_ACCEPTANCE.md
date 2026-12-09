# Creative Studio acceptance

Verified on December 2, 2026 in a Windows development stack with local MySQL 8.0.39, Java 25.0.1, Node 26.12.1 and Playwright Chromium. The browser and API used a disposable schema and synthetic accounts, events and guest names. Admin, user and backend used ports 5194, 5193 and 8188.

## Browser evidence

| Journey | Observed result |
| --- | --- |
| Free no-code template | An administrator created a blank birthday template in the browser, composed it from library components, bound a heading to the authorized guest name, added a real photograph, saved, reloaded and validated. The draft slug returned 404 before publication. The catalog and demo loaded the active design after publication. |
| Free owner and guests | The existing non-wedding Invitation Studio showed Simple Mode and rendered the assigned design. Two guest tokens showed distinct names against the same published invitation. A request for a Free accent override returned 403 with the override policy error. |
| Version history | A stale draft save returned 409. Publishing V2 changed the version selected by new invitations. The previous invitation still reported V1. Activating V1 again moved the catalog pointer back to V1. |
| Premium | The Botanical starter ran through the live admin editor. The designer filtered the new butterfly collection and uploaded a CC0 WebP, inserted it and saved it as a preset. The verified catalog displayed its Premium USD price. The host was denied before the test entitlement and saw Advanced Mode after it. |
| Ceremonial opening | Admin preview rendered both the original envelope and the new gate. In the personalized guest page, the gate showed “សិរីសួរស្តី”, the event title and the guest name. The test opened it with Enter, verified the door animation, checked focus after opening, replayed, skipped and verified immediate reveal with reduced motion. |
| Authorization | The Free host’s request for the admin component contract was denied. The existing purchase and payment policy remained the server boundary for Premium access. |
| Accessibility | The 390 × 844 public Free invitation and Premium gate each recorded zero violations in their scoped WCAG-tagged Axe scans. The Chrome run exercised the 390 × 844 admin panes, the 1440 × 900 editor, light and dark workspace styles and English and Khmer preview. An initial Axe finding on the invitation focus target was fixed and retested. |

The first verification pass used the existing local proxy on port 8080. Its published synthetic test row was deactivated by exact ID and code. Subsequent tests checked application and API catalog parity on the dedicated ports before creating any fixtures.

## Actual screenshots

- [Starter covers](creative-studio/admin-starter-covers.png)
- [Free template editor](creative-studio/admin-free-desktop.png)
- [Free template editor, phone viewport](creative-studio/admin-free-mobile.png)
- [Premium editor, dark workspace and motion tracks](creative-studio/admin-premium-dark.png)
- [Khmer preview](creative-studio/admin-premium-khmer.png)
- [Khmer gate preview in Admin](creative-studio/admin-premium-khmer-gate.png)
- [Butterfly collection in Admin](creative-studio/admin-asset-collections.png)
- [Host Simple Mode](creative-studio/host-free.png)
- [Host Advanced Mode](creative-studio/host-premium.png)
- [Personalized Free guest invitation](creative-studio/guest-free-mobile.png)
- [Personalized Premium envelope](creative-studio/guest-premium-cover.png)
- [Personalized gate on a phone viewport](creative-studio/guest-premium-gate.png)
- [Gate reveal with falling lotus petals](creative-studio/guest-premium-gate-opening.png)

## Commands and observed results

| Command | Outcome |
| --- | --- |
| `npm --prefix apps/frontend-user run test:e2e -- --config=playwright.creative.config.js` | 2 passed, 38.0 s |
| `npm --prefix apps/frontend-admin test -- --maxWorkers=2` | 221 passed across 40 files |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | 2,113 passed across 276 files |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2 src/features/events/onboarding/EventDetails.test.jsx src/features/invitations/studio/studioTemplateProfile.test.js src/features/templates/creative/creativeDocument.test.js src/features/templates/experience/components/sections/TemplateRsvp.test.jsx` | 67 passed after integrating the general-event Studio |
| `npm --prefix <frontend> run lint -- --ignore-pattern "dist-telegram/**"` | Both source lint checks passed. The exclusion is for pre-existing generated Telegram builds. |
| `npm --prefix <frontend> run build` | Both production builds passed. The user build retained the existing large ECharts chunk warning. |
| `npm --prefix <frontend> run analyze:knip` and `run analyze:deps` | Both frontends passed. |
| `npm --prefix <frontend> audit --omit=dev --audit-level=high` | Both audits reported zero production dependency vulnerabilities. |
| `apps/backend/mvnw.cmd --offline --batch-mode "-Dtoolchains.skip=true" "-Dtest=FreshDatabaseMigrationTests,CreativeTemplateContractTests,ArchitectureRulesTests,TemplateCatalogServiceTests,TemplateCheckoutPolicyTests" test` | 19 passed, including a fresh Flyway migration through V60 and Hibernate schema validation. |
| `./mvnw.cmd --offline --batch-mode "-Dtoolchains.skip=true" "-Dtest=OpenApiIntegrationTests" "-Dopenapi.contract.update=true" test` | 15 passed from `apps/backend`. The monitored OpenAPI snapshot was refreshed with request examples and unique Creative Studio operation IDs. |
| `./mvnw.cmd --offline --batch-mode "-Dtoolchains.skip=true" "-Dlogging.level.root=ERROR" verify` | Backend build passed. 757 tests were discovered. 644 passed, 113 were skipped by environment gates, and there were zero failures or errors. SpotBugs and PMD passed. |
| `node scripts/ci/sync-creative-contract.mjs --check` | Passed. It checks schema parity and all 39 registered WebP files. |
| `docker compose config --quiet` | Passed configuration parsing. |
| `gitleaks git --staged --redact --no-banner` | Zero leaks in the staged change. |

The separate desktop regression run used `npm run test:e2e -- phase09-marketplace-catalog.spec.js phase25-template-studio-boundary.spec.js royal-garden-catalog.spec.js studio-tickets.spec.js --project=desktop-chromium --workers=1` from `apps/frontend-user`. It had 17 passes, two failures and one environment-gated skip. Both failures reproduced in a detached worktree built from `d2ea6de9`. They concern the legacy marketplace divider and the exact unavailable-design message in the Royal test.

## Performance observations

The user production build reported a 13.28 kB Creative Invitation JavaScript chunk (5.16 kB gzip) and 11.47 kB CSS (3.04 kB gzip). The admin workspace chunk was 66.63 kB (20.17 kB gzip). The 39 WebP files total 4,346,090 bytes and load individually. The gate, its border and the moving petal layer total 396,712 bytes. The browser does not request the library as a guest bundle.

The local Chrome/Vite guest sample recorded DOM content loaded at 289 ms and the load event at 292 ms at 390 × 844. It is a single lab observation with unthrottled desktop hardware and Vite development resources. [Navigation timing](creative-studio/guest-navigation-lab.json)

## Design review scope

The implementation uses Koupreng's premium UX guidance for Khmer typography and guest entry, Emil Kowalski's motion guidance for the gate, and the project's frontend and Playwright guidance for responsive review. The supplied recording informed the art direction. The representative screens and gate sequence are captures of the running application.

The collections for marketing sites, brand exploration, alternate styling and staged demos were considered during routing. The existing brand and Studio shell already defined this surface. That left Awwwards visual sourcing, Brand Identity, Oil UI, Taste Skill, Impeccable, Dimensional Drawing and Stageshow outside the implementation workflow for this release.

## Reproduce the live acceptance

Use an isolated MySQL database named `koupreng_creative_acceptance`. Start the backend from `apps/backend` with the dev profile, `DB_URL` set to that schema, `SERVER_PORT=8188`, `SERVER_ADDRESS=127.0.0.1`, local storage and dev sample data. Configure the four loopback origins for ports 5193 and 5194 in `CORS_ALLOWED_ORIGINS`. Keep messaging integrations disabled. Spring Boot’s `spring.devtools.restart.enabled=false` keeps the acceptance server available while Maven runs elsewhere.

Start the user and admin Vite apps with `BACKEND_PORT=8188`, `VITE_API_URL=/api` and explicit `--host 127.0.0.1 --strictPort`. Use ports 5193 and 5194 and point the admin `VITE_USER_APP_URL` at `http://127.0.0.1:5193`. Verify all three catalog reads match.

Export the admin and host dev fixture emails and passwords as `CREATIVE_ADMIN_EMAIL`, `CREATIVE_ADMIN_PASSWORD`, `CREATIVE_HOST_EMAIL` and `CREATIVE_HOST_PASSWORD`. The Premium scenario also uses `CREATIVE_MYSQL`, `CREATIVE_DB_USER` and `CREATIVE_DB_PASSWORD` for the explicit local entitlement fixture. Give the isolated Free package sufficient sample capacity for simultaneous V1 and V2 events. The recorded run used 60 invitations and 200 guests. Set `CREATIVE_EVIDENCE` to a local output directory and run the command above.

## Remaining verification and product scope

- Physical device, assistive-technology, real-user performance and production gateway checks remain release-environment work. The browser evidence covers local Chromium and synthetic data. The local Docker daemon was unavailable for a container smoke test.
- The timeline supports replaying ordered component tracks with triggers, durations and delays. Frame-level scrubbing, editable commercial scenes, advanced freeform layout and physics-based animation are future capabilities.
- The library supports archive and immutable version references. Per-asset usage counts, broad pagination, video-poster authoring and full collection administration remain extensions.
- Existing checkout authorizes specific server-defined offers. New Premium designs use verified existing access. A new standalone payment offer requires its own commercial authorization.
- Rich text styles, freeform overlays, exhaustive single-template backward migrations and a dedicated editable ticket block were outside the verified V1 implementation. Guest tickets remain available through the existing public ticket interaction.
