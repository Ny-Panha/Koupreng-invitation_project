# Main publication verification — 2026-12-19

The user authorized pushing all pending code to GitHub main. Local changes were
committed as `c46f21bd` (invitation categories and card balance, report navigation
and plan filters, stable filter layout, card accents, and existing auth UI work).
The fetched upstream main, `f2e63008`, was 58 commits ahead of the original local
base. It was merged without rewriting remote history.

Merge resolutions retained upstream mobile login spacing and neutral card
borders, the requested form logo and home link, and both sets of marketing tests.
The obsolete `scripts/qa/admin-reporting-harness.mjs` stayed deleted as upstream
intended; the new focused capture scripts are independent of it.

## Checks on the merged source

| Command | Observed result |
| --- | --- |
| `npm --prefix apps/frontend-admin test -- src/pages/auth/LoginPage.test.jsx src/layouts/AdminLayout.test.jsx src/features/reports/AdminReportOverview.test.jsx src/features/dashboard/components/DashboardFacts.test.jsx` | 4 files, 44 tests passed; 5.92 s. |
| `npm --prefix apps/frontend-user test -- src/features/auth/components/AuthEntryLayout.test.jsx src/features/marketing/HomeFeature.test.jsx src/features/templates/Phase09Templates.test.jsx src/features/templates/components/TemplateMarketplaceModernization.test.jsx src/features/templates/UnifiedTemplateEcosystem.test.jsx src/features/templates/model/templateFirstPagePreviews.test.js` | 6 files, 32 tests passed; final run 6.70 s. |
| `mvn -f apps/backend/pom.xml '-Dtest=AdminReportingTests,ArchitectureRulesTests' test` | 25 tests passed, zero failures/errors/skips; 1 min 17 s. |
| `npm --prefix apps/frontend-admin run build` | Passed; 1.30 s. |
| `npm --prefix apps/frontend-user run build` | Passed; 5.99 s. Existing chunk size warning remains. |
| `node scripts/qa/capture-admin-report-filter-layout.mjs after` | Passed 14 language/viewport cases: English and Khmer at 390, 768, 1280, 1440, 1536, 1600 and 1920 px. Filter height delta is zero in every case. Updated JSON records merged-source geometry. |
| `git diff --cached --check` and `git ls-files -u` | No whitespace errors or unresolved merges. |

Scoped ESLint passed separately in both frontend directories using:

```powershell
$changedScripts = @(git diff --name-only --relative origin/main -- src | Where-Object { $_ -match '\.jsx?$' })
& ./node_modules/.bin/eslint.cmd @changedScripts
```

The frontend tests emit existing Happy DOM iframe-loading warnings. Maven emits
existing Mockito/JDK dynamic agent warnings. These did not fail the checks.

## Environment and limits

`npm --prefix apps/frontend-user ci --no-audit --no-fund` initially failed with
Windows `EPERM` while unlinking a loaded Lightning CSS native module. Recovery
with `npm --prefix apps/frontend-user install --no-audit --no-fund` succeeded
(216 packages added, 103 changed; 52 s). A cleanup warning about a locked old
native module remained. The final user tests, lint and build passed after
recovery. No manifest or lockfile changes resulted from that install.

Raw command logs are local under ignored `output/github-main-*.log`. Generated
screenshots remain local under the repository ignore policy; structured QA JSON
and capture scripts are tracked. This is focused verification of the merged
changes, not a full monorepo suite or a production deployment.

## Publication outcome

`git push origin HEAD:main` was rejected with GitHub `GH013`: the protected main
branch requires a pull request. `git push origin
HEAD:refs/heads/codex/invitation-reports-2026-12-19` succeeded, and
[PR #86](https://github.com/KoeurngVireakk/Koupreng-invitation_project/pull/86)
targets main with all changes.

A normal merge through the GitHub connector was rejected with HTTP 405:
`Cannot update this protected ref. Waiting on code owner review from
KoeurngVireakk.` The active `main-owner-only` ruleset requires an approving code
owner review and approval of the latest push. The current account cannot bypass
it. Enabling auto-merge also failed. Main therefore remains at `f2e63008` pending
the owner's approval and merge. GitHub Actions started for the PR; their outcome
was not used as local test evidence. The local GitHub CLI was unavailable, so PR
creation and status checks used the connected GitHub tools.
