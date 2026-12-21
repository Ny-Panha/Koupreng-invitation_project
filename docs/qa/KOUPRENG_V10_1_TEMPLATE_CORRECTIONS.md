# Koupreng V10.1 template corrections

Baseline verified on local and remote main at `a323f9c701854c005eb2683d08061348dff2582c`. The five annotated screenshots named in the brief were absent from the attachment directory. The reviewed baseline used the V10 source, its local Chromium evidence, and direct rendering.

| Area | Correction |
| --- | --- |
| Invitation access | Removed the Event Access QR component, its layout nodes, demo metadata and template controls. Guest-access signage continues through Event Dashboard → QR Code. The Studio channel retains its organizer-only navigation target. |
| Wedding gifts | The shared demo card uses the supplied image bytes on local Vite previews. The published path reads the owner's Gift QR. The production demo displays a non-payable fixture. |
| Demo libraries | Removed the fictional Memories album data and demo gallery rendering. Hero and family portraits remain part of individual template art direction. |
| Published Memories | Requires invitation read access, explicit invitation gallery enablement, and approved photos. Changes to event access and moderation are checked again on each image request. Invitation gallery metadata includes album, caption and photo ID. |
| Wedding menu | One Day 1 / Day 2 interface with food and drinks. Historical day/meal-period strings remain in records. Unscheduled legacy items belong to both days. Studio can upload a dish photo after the event has a saved ID. |
| Ending | Gift, Wishes and final Koupreng credit are rendered as invitation content. Existing organization actions remain available. Each template supplies its own palette, typography and decoration. |
| Owner Memories | Album names, caption and display order persist on a photo. Existing photos keep their newest-first ordering when no position is assigned. Upload progress, preview, moderation and confirmed deletion use the existing owner-authorized workflow. |

## Private demo image

The owner's JPEG was verified at 854 × 1618. A local jsQR decode recognized the EMV merchant-presented format. The image was copied byte-for-byte to `.local-demo/gift-qr.jpg`. This path is gitignored and denied by Vite's general filesystem middleware. The dedicated middleware requires a loopback client, a localhost Host header, and a same-origin image request. The image is served with private no-store caching. A failed local load reports that the image is unavailable. There is no payment or settlement claim in the demo.

Local browser results were HTTP 200 for the preview with identical image bytes, HTTP 404 for a direct request without image headers, and HTTP 403 for the raw Vite filesystem path. The production server did not return an image for the development endpoint. Browser screenshots in the evidence folder use the non-payable production fixture. The previously tracked Pink Palace sample also decoded as EMV and was removed from public build inputs. Earlier Git objects were outside this change.

## Storage and verification

V75 is a forward migration for display order. It keeps all existing albums, captions and images. The disposable MySQL 8.0.39 run applied 72 migrations through V75 and passed all 11 Welcome and Memories integration tests. The H2 and Java regression pass ran 57 tests covering Welcome and Memories, media, the template contract, content policy, and architecture rules.

See [visual acceptance](KOUPRENG_V10_1_TEMPLATE_VISUAL_ACCEPTANCE.md), [guest portal](KOUPRENG_V10_1_GUEST_PORTAL_UX.md), and [Khmer typography](KOUPRENG_V10_1_KHMER_TYPOGRAPHY.md).

## Local verification commands

| Check | Result |
| --- | --- |
| `npm run lint -- --quiet` in User and Admin | PASS |
| `npm run build` in User and Admin | PASS. Vite reported existing large-bundle warnings. |
| User `npm test -- --maxWorkers=2 --testTimeout=20000` | PASS, 2,313 tests across 295 files. |
| User `npm test -- --maxWorkers=1 TemplateMemoriesSection` | PASS, 2 additional gallery access and pagination tests. |
| Admin `npm test -- --maxWorkers=1 --testTimeout=20000` | PASS, 224 tests across 44 files. |
| Backend `mvnw.cmd -o clean test -Dtest=WelcomeAndMemoryIntegrationTests,MediaServiceTests,CreativeTemplateContractTests,InvitationContentPolicyTests,ArchitectureRulesTests` | PASS, 57 tests. |
| Backend `mvnw.cmd -o test -Dtest=WelcomeAndMemoryMySqlTests` against isolated MySQL with `RUN_FLYWAY_INTEGRATION=true` | PASS, 11 tests and Flyway at V75. |
| Local Gift QR Chromium matrix | PASS, 11 original-byte matches. The trace records status and equality only. |

The first parallel runs exposed test timeouts, two legacy selector expectations and a Studio mock-response regression. The affected assertions and rendering were corrected, then the frontend and focused backend suites were rerun. The initial Maven run also hit an inconsistent generated class directory. A clean wrapper run resolved it.
