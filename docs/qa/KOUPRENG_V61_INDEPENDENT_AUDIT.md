# Koupreng V6.1 independent audit

Reviewed December 10, 2026 on `main`. The implementation under review was `c2fd2f41e08abfb1c6b57cb4e46a3ad6d7549b58`, with parent `19d1de3e25724509123e023b36d8088f62a41a59`. The implementation changed 135 files. The audit also inspected the separate CI checkout and reused relevant, independently checked hardening from `dce90f8d40e8bd19d3cd36fda3959c0f5740eb14` and `c0f8597011a958ebae71871a13a911678b7c9f72`. The original commits and separate checkout stayed intact.

## Findings and coverage

| Requirement | Evidence and result | Status |
| --- | --- | --- |
| Continuous Studio | `InvitationForm` mounts the active profile's sections together. The scrollspy accounts for the navigation only where it overlaps the editor. Desktop and mobile fixtures assert that a manual scroll updates the active section and that choosing a section brings it into view. | Implemented and verified within the browser fixture scope |
| Contextual preview | `previewFollowRegistry` maps Studio sections and agenda row IDs to presentation anchors. Input changes use the existing debounce. The iframe listener cancels obsolete focus retries and cleans up on navigation. The follow toggle and manual-scroll pause are present. | Implemented but not fully verified across every field and renderer |
| Media and opening | `PreWeddingVideoEditor` uses controlled owner playback, the upload library, progress, and poster IDs. `MediaService` enforces the 50 MB video limit, validates format and signature, and protects saved poster and ticket image references from direct deletion. Tests cover the deletion guard, validation and rollback. | Implemented but not fully verified across signed Cloudinary playback and the full browser upload flow |
| Agenda | The active invitation and customization responses remove obsolete row fields in flat and nested schedules. Global venue data, titles, dates and time remain. V70 archives legacy program data before the next edit can discard deprecated fields. | Implemented and verified with migration and contract tests |
| Event portrait | The creation wizard accepts an optional photo. `COVER_IMAGE` is the default ticket portrait and an authorized event image can override it. Local upload and the resulting public ticket use the same stored image. | Implemented with bounded verification. Browser creation and focal-point derivatives have partial coverage |
| Tickets and check-in | `TicketService` resolves a guest token inside its event and applies persisted design and display settings. The controller rate-limits public ticket reads. The scanner uses the existing guest invitation identity, with stable results for duplicate check-in. Seven presets and five font entries are present. | Implemented but not fully verified for print/PDF, individual token rotation, and physical scanners |
| QR separation | Public invitation and guest ticket have distinct QR types in `QrCodeService`. The Welcome token has its own route, configuration and regeneration flow. Diagnostic targets redact the Welcome and photographer query credentials. | Implemented and verified through controller/service and browser coverage |
| Seat lookup | `WelcomeHubService` requires a full name plus the last four phone digits or the complete invite code. It uses event-scoped queries, handles Khmer digits, returns no candidates or phone hints, and requires a complete invitation code when duplicate names share the same suffix. Failed verification is throttled. Old name-only settings now use verification. | Implemented and verified |
| Floor plan and program | Seating uses persisted assignments. Stage and entrance markers use authored coordinates. Public directions require real table and entrance positions. An overview of tables has a separate label when venue coordinates are absent. The program uses the published event date and agenda allowlist. | Implemented with bounded verification. Large layouts, all timezones and assistive technology remain open |
| Menus | `EventMenuEditor` writes `eventMenuV1`; the server validates its shape. The Welcome endpoint projects enabled dishes and approved menu fields. The public invitation adapters render one menu before RSVP in the bundled presentations listed below. | Implemented and verified for the renderer matrix and a live published event |
| Menu SVGs | The component test renders 44 distinct SVG geometries with unique semantic IDs, Khmer and English labels, and a 24 × 24 viewBox. The browser opens the actual picker. | Implemented and verified for distinctness and use. Formal provenance and licensing review remains open |
| Memories | Real MySQL tests cover pending guest uploads, approval, approved-only reads, photographer upload, pass revocation, and owner authorization. Public images use `no-store`. Storage cleanup follows database commit or rollback. Owner and guest controls consume the existing page metadata and are exercised in Chromium. | Implemented but not fully verified for Cloudinary, load, and an EXIF corpus |
| Dark mode | Desktop and mobile browser fixtures exercise the Studio, menu picker, and ticket surface. The invitation uses its saved palette. | Implemented with partial control-level and accessibility coverage |
| Admin | V6.1 did not change the Admin frontend or introduce new Admin UI. Its full component suite and bundle were checked. | Verified for regression scope |

Retired row keys are `location`, `locationEn`, `locationKm`, `description`, `descriptionEn`, `descriptionKm`, and the legacy alias `desc`. V70 adds `invitation_agenda_archive` with an event foreign key. It copies the agenda arrays from affected events and leaves the active invitation rows and previously applied migrations intact. In the disposable V69 schema, running the V70 SQL preserved the seeded nested `desc` in both the active legacy row and the archive. A separate migration-backed test confirmed a successful Flyway history through V70 and Hibernate schema validation. Review the archive and use a database backup for recovery. Values removed before V70 require a prior backup.

## Preview follow coverage

| Editor area | Current landing point | Verification |
| --- | --- | --- |
| Groom, bride, event title, and date/time | Shared hero selectors and the renderer's heading fallback | Source reviewed. Individual field interactions and dates in each renderer remain open |
| Agenda rows | The matching program row ID, with a schedule-section fallback | Unit test resolves a specific ceremony row. Add, edit, and delete in each preview remain open |
| Schedule and venue | Schedule and map anchors | Source reviewed. Studio section navigation passed on desktop and mobile |
| Video, poster, and opening | Opening anchors and the Royal Garden video scene | Source reviewed. End-to-end playback and poster replacement remain open |
| Cover and appearance | Cover or hero, depending on the control | Source reviewed. Complete renderer coverage remains open |
| Menu | Shared menu anchor | Rendered menu observed in the dark Studio preview. The slot is covered by the template matrix |
| Tickets and QR | The Studio preview follows to RSVP. Ticket design opens its own live ticket canvas | Ticket canvas and exports verified. A dedicated QR target in the embedded invitation preview is missing |

## Template coverage

Each row below represents two component cases, one English and one Khmer, through the public invitation adapter and presentation renderer. The checks require one menu, the correct language, an omitted disabled dish, and DOM order before the RSVP slot. For Bliss Editorial, the test opens the RSVP dialog before checking order. The cases do not assert layout parity for every custom document or exercise each RSVP form against HTTP.

| Bundled presentation | Khmer | English |
| --- | --- | --- |
| `housewarming-golden-residence` | Pass | Pass |
| `engagement-elegance` | Pass | Pass |
| `silk-heritage` | Pass | Pass |
| `royal-garden-cinematic` | Pass | Pass |
| `khmer-floral-gold` | Pass | Pass |
| `khmer-celestial` | Pass | Pass |
| `the-digital-yes-wedding` | Pass | Pass |
| `emerald-canva-luxe-wedding` | Pass | Pass |
| `withjoy-modern-portal` | Pass | Pass |
| `bliss-editorial-wedding` | Pass | Pass |
| `royal-khmer-wedding` | Pass | Pass |
| `cover-khmer-golden-wedding` | Pass | Pass |
| `khmer-golden-canva-inspired-wedding` | Pass | Pass |
| `event-essential` | Pass | Pass |

The fresh MySQL catalog returned eight products, including the two creative starters. Their publication and access paths are covered by the Creative Ecosystem MySQL suite. A complete bilingual menu and RSVP journey for every dynamic document is still open.

## Runtime and release evidence

| Command or check | Observed result |
| --- | --- |
| `npm --prefix apps/frontend-user test -- --maxWorkers=2` | 2,242 passed across 289 files on the Gemini revision. The final audit revision passed 2,270 across 289 files in 149.37 seconds |
| `npm --prefix apps/frontend-admin test -- --maxWorkers=1` | 204 passed across 43 files |
| `npm --prefix apps/frontend-admin run build` | Passed in 8.88 seconds |
| `npm test -- --maxWorkers=1` for InvitationForm, V6.1 Studio, the template contract matrix, and ticket tests | 96 passed across six files |
| `npm --prefix apps/frontend-user run analyze:knip` and targeted ESLint | Passed |
| `npm run build` from `apps/frontend-user` | Passed in 3.11 seconds |
| Maven wrapper `test` for Welcome, FreshDatabaseMigration, Creative Ecosystem, Ticket, CheckIn, Upload, Media, InvitationContentPolicy, OpenAPI and ArchUnit | 106 passed, 0 failures, 0 errors, 0 skips. The MySQL subset included 14 tests: 7 Welcome/Memories, 3 Creative Ecosystem, 2 Media Integrity, 1 fresh Flyway, and 1 ticket migration recovery |
| Broad Maven wrapper `test` and an isolated `-Dtest=ArchitectureRulesTests` rerun | The broad fork wrote 142 Surefire reports with 674 passes, 126 environment-gated skips, and no assertion failures or test errors. It was stopped during the final architecture class after its 768 MB heap saturated. The isolated final architecture run passed 5 of 5 in a fresh JVM |
| `mvnw.cmd --offline --batch-mode -Dtoolchains.skip=true compile pmd:check` | Passed |
| `node ./node_modules/@playwright/test/cli.js test v61-studio-welcome-qr.spec.js studio-tickets.spec.js --grep 'Koupreng V6.1\|decodable QR\|modal restores focus' --workers=1` | Six passed in 43.3 seconds, three each on desktop Chromium and Pixel 7 emulation. The ticket test decodes both PNG scales for each of the seven layouts |
| `V61_LIVE_BASE_URL` set to the isolated user application, then `node ./node_modules/@playwright/test/cli.js test --config=playwright.v61-live.config.js --workers=1` | Two passed in 8.9 seconds against real HTTP, MySQL and local media storage. The scenario uploads a portrait, checks guest-specific ticket data and QR types, verifies a Khmer guest's seat, checks program and menu, displays the approved photo, runs a scoped axe scan, and verifies entrance QR rotation |
| `gitleaks git --log-opts=c2fd2f41^..c2fd2f41 --redact=100` and `gitleaks git --staged --redact=100` | Zero findings in the V6.1 commit and the staged audit changes |

The first MySQL run needed a nonempty password and disposable schema grants. A subsequent run overlapped two Maven classpaths and produced a `NoSuchMethodError`; the sequential run resolved it. The duplicate-name test fixture initially reused a phone number prohibited by MySQL's uniqueness constraint. The passing test uses two different numbers with the same suffix and keeps the original assertion. The V39 migration recovery test deliberately exercises Flyway's failure and repair path.

An initial Chromium run of the broader Studio and ticket fixture suite passed 15 of 16 tests. Its mobile ticket modal case hit Windows `ERR_NO_BUFFER_SPACE` before navigation and passed on retry. A later export run exhausted the Windows system drive. The final focused browser run used the workspace drive for artifacts and completed both device projects.

GitHub's starting CI identified an unused Studio file, a PMD violation in the removed lookup branch, and two previously tracked unsigned QA tokens. The audit removes the unused file and generates the QA tokens at runtime with the same test-only expiration semantics. GitHub also reported artifact quota failures. Local verification cannot clear an account-level storage quota.

The checks used Windows, Java 25.0.1, MySQL 8.4.9, Node 26.12.1, local storage and Playwright Chromium. The live tests registered synthetic users and enabled seating and QR benefits only in the disposable `koupreng_v61_final` schema. The built user frontend ran at loopback port 5196 and proxied API and media traffic to the backend on port 8189. The V70 Flyway migration completed on the live stack. The browsers reported zero axe violations in the scoped seat form. Screenshots are in the local audit output under `output/playwright/v61-audit/screens` and `output/playwright/v61-audit/release-live`.

The user bundle reported 5.73 kB gzip for the Welcome Hub JavaScript chunk, 5.69 kB for Ticket Designer, and 5.95 kB for food icons. The unthrottled loopback logs recorded 7–13 ms for the two Welcome Hub responses and 11–32 ms for four seat verification responses. These measurements cover the local fixture requests. Physical-device timings, load ceilings, API performance under contention and full WCAG conformance require further evidence.

The supplied brief and a matching 11.72-second vertical entrance recording were reviewed. The recording shows the entrance QR, seat search, floor plan, menu and program. The five still-image references were unavailable for exact comparison. The scoped design followed the repository premium and accessibility guidance and retained its wedding palette and Khmer typography. Awwwards public research, brand exploration, alternate style directions, component drawings and staged demos were unnecessary for these defect fixes. The installed implementation and both real-browser sizes are the visual references for the audit.
