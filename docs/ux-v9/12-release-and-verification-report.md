# Koupreng V9.0 — Release & Verification Report

## Automated Checks Run After Final Edits

| Suite / Check | Scope | Result | Notes & Pre-existing Origin/Main Limits |
| :--- | :--- | :--- | :--- |
| `scripts/setup-ai-skills.ps1 -VerifyOnly` | Bundled agent skills | **Pass** (`58` skills verified) | Restored accidentally deleted root docs (`AGENTS.md`, `CLAUDE.md`, `CODEX.md`, `DESIGN.md`, `GEMINI.md`) from `0182ea44` |
| `python scripts/validate-agent-routing.py` | Routing, hashes, markdown links | **Pass** (`0` errors, `58` skills, `49` links) | Clean |
| `node scripts/ci/sync-creative-contract.mjs --check` | Frontend/backend creative contract parity | **Pass** (`0`) | Clean |
| `npm.cmd --prefix apps/frontend-admin run lint` | ESLint + React Compiler rules | **Pass** (`0` errors, `0` warnings) | Clean |
| `npm.cmd --prefix apps/frontend-admin test -- --maxWorkers=2` | Admin Vitest suite | **Pass** (`45/45` files, `210/210` tests, `18.58s`) | Clean; includes updated `AdminLayout`, `CreativeStudio`, and `ApiMonitorFeature` coverage |
| `npm.cmd --prefix apps/frontend-admin run build` | Production Vite build | **Pass** (`5.42s`) | Clean |
| `npm.cmd --prefix apps/frontend-admin run analyze:knip` | Dead files & dependencies | **Pass** (`0` issues) | Clean after removing orphan `AdminTemplateEditFeature.jsx` |
| `npm.cmd --prefix apps/frontend-user run lint -- --ignore-pattern dist-telegram/**` | User app ESLint | **Pass** (`0` errors) | Clean; zero V9.0 edits in `frontend-user` |
| `npm.cmd --prefix apps/frontend-user test -- --maxWorkers=2` | User Vitest suite | **Partial** (`277/281` files, `2171/2179` tests pass; `4` files / `8` tests fail) | Pre-existing `origin/main` teammate regressions in `batch11RouteInventory.test.jsx` (`113` vs `112` due to `/templates/birthday/la-vie`), `phase06ShellInventory.test.jsx`, `studioTemplateProfile.test.js` (`housewarming-golden-residence`), and `templatePresentation.test.js` (`TEMPLATES[0]` order) |
| `npm.cmd --prefix apps/frontend-user run build` | User Vite build | **Pass** (`2.75s`) | Clean |
| `npm.cmd --prefix apps/frontend-user run analyze:knip` | User dead code analysis | **1 pre-existing finding** | `src/features/templates/birthday/la-vie/components/MusicControl.jsx` unused file from `origin/main` |
| `.\apps\backend\mvnw.cmd -f apps/backend/pom.xml test` | Backend unit/controller suite | **Partial** (`773` run, `0` errors, `115` skipped, `2` fail) | `115` skipped without MySQL flag; `2` pre-existing `origin/main` housewarming failures (`AdminManagementServiceTests.platformReportIncludesAllSixEventCategoriesAndExplicitPrivacySuppression` and `OpenApiIntegrationTests.checkedInOpenApiContractMatchesRuntimeDocument`) |
| `.\apps\backend\mvnw.cmd -f apps/backend/pom.xml test "-Dtest=FreshDatabaseMigrationTests,FlywayMigrationVersionTests,GoldenResidenceMigrationTests,CreativeEcosystemMySqlTests,RoyalGardenCatalogMySqlTests,CreativeTemplateContractTests,ArchitectureRulesTests"` (`RUN_FLYWAY_INTEGRATION=true`) | MySQL 8 Flyway clean migration + Golden Residence + Creative Ecosystem + ArchUnit | **Pass** (`19/19`, `0` failures, `0` skipped) | Verifies Flyway `V64` & `V65` collision fix and `HOUSEWARMING` constraint update against MySQL 8 |
| `apps/telegram-bot/.venv/Scripts/python.exe -m pytest apps/telegram-bot/tests` | Telegram Bot suite | **Pass** (`112/112`, `1.43s`) | Clean |
| Playwright QA Suite (`capture-v90-qa.mjs after` + `check-axe-monitor.mjs`) | 12 routes + Studio + Dark + Khmer + 6 viewports + Modals + Axe | **Pass** (`0` page errors, `0` console errors, `0` failed requests, `23/23` `0`px overflow, `2/2` modals `deltaX=0,deltaY=0`, `0` Axe violations in settled scans) | Ran against disposable `koupreng_v90_qa` MySQL schema + dev Vite/Spring Boot servers (subsequently stopped & dropped) |

## Remaining Items & Environmental Limits
- Four pre-existing `origin/main` `frontend-user` test files (`la-vie` route inventory and `GoldenResidence` template profile/presentation order), one unused `la-vie/components/MusicControl.jsx` file, and two pre-existing `origin/main` backend tests (`AdminManagementServiceTests` 6-vs-7 event category expectation and stale `openapi.json` snapshot) predate V9.0 changes and were intentionally preserved untouched outside V9.0 Admin/Studio scope rather than silently altered.
- Live visual acceptance requires owner inspection of `docs/ux-v9/evidence/after/` and running the application directly; automated suites do not constitute owner sign-off.
