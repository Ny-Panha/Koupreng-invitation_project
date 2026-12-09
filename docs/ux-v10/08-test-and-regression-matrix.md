# Test and regression matrix

| Gate | Observed evidence |
| --- | --- |
| Frontend Admin | 200 Vitest tests passed in 43 files. Builds and ESLint passed. |
| Frontend User | Full run passed 2,181 tests in 281 files, including temporary-password activation. Build, ESLint and Knip passed. |
| Backend and MySQL | Full Maven run reported 812 tests, 778 passed, 34 skipped, zero failures. The subsequent 44-test scoped run passed with the expanded customer, grant, report, architecture and Creative Studio checks. |
| Telegram | 112 Python tests passed. The suite reported a TestClient deprecation warning. |
| Creative contract | `node scripts/ci/sync-creative-contract.mjs --check` passed. |
| Playwright | All 124 targeted Admin route contracts passed across Chromium desktop/mobile, Firefox and WebKit. Full discovery found 2,410 cases after restoring the generated template matrix and correcting config matching. The broader run reached a 24-failure cap with 144 passes and included historical editor, notification and package accessibility assertions. |
| Customer browser journey | Admin created an email-only customer and assigned complimentary Premium. Frontend User activated the credential, signed in with a new password and received real Premium entitlement from the isolated API. [Journey result](evidence/customer-journey.json) |
| Accessibility | Chromium axe scans found zero violations on the sampled Dashboard, customer directory, Report Center and Studio. The settled Create Customer dialog stayed within 0.01 CSS px of center across all seven sampled widths. Manage Plan was checked at 1440 px and 390 px. Physical devices, full manual conformance and field performance remain unverified. |
| Responsive layout | 35 core route and viewport checks across seven widths. The 1024 px Report Center overflow was reproduced and corrected. [Geometry and route results](evidence/after/responsive-matrix.json) |

Frontend commands are `npm.cmd test -- --maxWorkers=2`, `npm.cmd run lint` and `npm.cmd run build` for each app. The backend command was `mvnw.cmd test` with isolated build output, `RUN_FLYWAY_INTEGRATION=true` and a short-lived database. Telegram ran `python -m pytest -q tests`.
