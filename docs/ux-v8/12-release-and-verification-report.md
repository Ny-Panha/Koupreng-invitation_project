# V8.1 Release & Verification Report

This report records the final post-edit automated and live loopback verification for the V8.1 Multi-Stage Invitation Composer and Khmer Celestial / native renderer parity updates. See [07-release-and-verification-report.md](07-release-and-verification-report.md) for the earlier V8.0 modal & Admin baseline checks.

## Automated Checks Run After Final Application Edit

| Suite / Command | Observed Result | Scope & Notes |
| --- | --- | --- |
| `node scripts/ci/sync-creative-contract.mjs --check` | Passed (exit `0`) | Contract synced across backend resources and user frontend |
| `npm.cmd --prefix apps/frontend-admin run lint` | Passed (exit `0`) | Zero ESLint errors across Admin app |
| `npm.cmd --prefix apps/frontend-admin test -- --maxWorkers=2` | Passed (`44` files, `207` tests) | Includes `CreativeStudio.test.jsx` multi-stage & overview tests and `AdminDashboardPage.test.jsx` |
| `npm.cmd --prefix apps/frontend-admin run build` | Passed (`819ms`, exit `0`) | Production Vite bundle |
| `npm.cmd --prefix apps/frontend-admin run analyze:knip` | Passed (exit `0`) | Dead-code / dependency audit |
| `npm.cmd --prefix apps/frontend-user run lint -- --ignore-pattern dist-telegram/**` | Passed (exit `0`) | Zero ESLint errors across User app |
| `npm.cmd --prefix apps/frontend-user test -- --maxWorkers=2` | Passed (`278` files, `2138` tests) | Includes `creativeDocument.test.js` (`7/7`) and `KhmerCelestialLayout.test.jsx` (`22/22`) |
| `npm.cmd --prefix apps/frontend-user run build` | Passed (`2.78s`, exit `0`) | Production Vite bundle (emits expected `vendor-echarts` >500 kB chunk warning) |
| `npm.cmd --prefix apps/frontend-user run analyze:knip` | Passed (exit `0`) | Dead-code / dependency audit |
| `.\apps\backend\mvnw.cmd -f apps/backend/pom.xml test` | `770` run, `0` failures, `0` errors (`115` skipped) | H2 controller/unit suite; Flyway MySQL integration tests skipped without `RUN_FLYWAY_INTEGRATION` |
| `.\apps\backend\mvnw.cmd -f apps/backend/pom.xml test -Dtest=CreativeEcosystemMySqlTests,RoyalGardenCatalogMySqlTests,FreshDatabaseMigrationTests,FlywayMigrationVersionTests,CreativeTemplateContractTests,ArchitectureRulesTests` (`RUN_FLYWAY_INTEGRATION=true`) | Passed (`18` run, `0` failures, `0` skipped) | Real MySQL 8 Flyway migration, catalog, contract & ArchUnit verification |
| `apps/telegram-bot/.venv/Scripts/pytest.exe apps/telegram-bot/tests` | Passed (`112` passed, `1` warning in `1.40s`) | Python Telegram bot regression suite |

## Dynamic Publication & Catalog Propagation (Loopback Stack)
- Creating a draft (`Atelier V81 Botanical mdpt1`, `code: creative-atelier-v81-botanical-mdpt1`) from Royal Botanical Heritage in Studio, editing all 3 stages, saving, and publishing:
  - Public catalog `GET /api/v1/templates/browse?size=50` returned `id: 16`, `status: ACTIVE`.
  - User public route `/templates` and live guest route `/templates/creative-atelier-v81-botanical-mdpt1` rendered the published design (`ci-open` trigger verified).
  - Authenticated host route `/templates/browse` (`demo@koupreng.local`) displayed `"Atelier V81 Botanical mdpt1"`.
  - Multi-stage Journey preview preserved the single Studio URL (`journeyUrlSame: true`).

## Remaining Limitations & Scope Boundaries
- All live UI, Axe, modal-coordinate, and MySQL checks ran on local Windows loopback (`127.0.0.1`). Staging/production deployment, multi-browser Safari/Firefox runs, physical mobile motion profiling, and owner visual sign-off remain outside this local session.
- `RoyalGardenCinematicLayout` parity was verified in headless Vitest and `RoyalGardenCatalogMySqlTests`; the local `dev` sample seeder did not include a seeded `royal-garden-cinematic` row in `koupreng_v81_qa`, so that specific code was skipped in the live loopback parity loop.
- An unauthenticated Step 1 check on `/app/events/new` before selecting an event category did not list Step 2 templates directly on initial mount.
