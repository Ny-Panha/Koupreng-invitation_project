# Complete local-work publication — 9 December 2026

The user requested "push everything to github" after the application changes
had been integrated and published as `e17b3006`. This follow-up includes all
files that Git reported as modified or untracked and nonignored in the original
checkout, plus the integration browser evidence generated in the publication
checkout.

- Original local files: 1,155, consisting of 1,147 untracked files and 8 modified
  tracked files. The untracked files total approximately 103.48 MiB.
- Integration browser evidence: 18 files, preserved under
  `output/engagement-elegance/integrated-main-review/`.
- Screenshots, browser snapshots, logs, localization backups, and review scripts
  retain their original locations where they do not conflict with integrated
  application code.
- Exact versions of the original local application, migration, documentation,
  and setup files are preserved under `source/`. Their integrated equivalents
  are already present in the active application on main. The original patch
  is also available as `working-tree.patch`.

`manifest.json` maps every original file to its published location and records
its SHA-256 and size. The historical source snapshot is archival: its V60 SQL
is outside the active Flyway migration directory. The active engagement
registration remains V68. Original and integrated versions of browser artifacts
are retained separately. No newer application source, applied migration,
database, local environment, or original checkout file is overwritten.

Files ignored in the original checkout, such as dependency folders, build
products, and private `.env` files, were not selected. Some selected historical
logs and Playwright artifacts are ignored by the newer main checkout; the user's
explicit follow-up authorizes including those reviewed files. Staging uses an
explicit NUL-delimited path manifest, rather than force-adding the workspace.
Git attributes preserve original bytes and historical whitespace in evidence.

## Verification and commands

The inventory and copy commands use Python 3.11 and NUL-delimited output from
`git ls-files -z --others --exclude-standard` and `git diff --name-only -z`.
The first PowerShell inventory encountered Git-quoted Unicode filenames; the
first Python output encountered Windows cp1252 encoding. The corrected commands
use UTF-8 and completed successfully. Every copied file was checked against its
original SHA-256.

Secret-pattern checks covered the selected text files and the contents of
`output/localization-baseline.tar`. No private-key, GitHub-token, or AWS-key
patterns, or private environment/key filenames in the archive were found.
Generic secret-assignment matches were reviewed: they were localized UI labels
and deterministic test fixtures. The mock access token in the localization
browser setup uses `alg: none`, contains only an expiration claim, and has no
signature.

Publication commands, from `D:/sana/Koupreng-publish-20261209`:

```powershell
git add -f --pathspec-from-file=D:/sana/Koupreng-invitation_project/.git/codex-everything-paths --pathspec-file-nul
git add -- .gitattributes docs/qa/local-main-publication-2026-12-09.md output/local-checkout-2026-12-09/README.md
git diff --cached --check
git commit -m "chore: publish remaining local artifacts and source snapshot"
git push origin HEAD:main
git ls-remote origin refs/heads/main
```

Staged blobs are compared with the manifest hashes before commit, and the
published SHA is compared with the GitHub main SHA after push. Application
source is unchanged by this follow-up; no additional application test run is
needed. The initial code publication's 72 tests, both frontend builds, lint,
and browser results are documented in
`docs/qa/local-main-publication-2026-12-09.md`. Historical tests and scripts in
the archived localization checkout are retained as evidence, not newly
executed or certified against current main.
