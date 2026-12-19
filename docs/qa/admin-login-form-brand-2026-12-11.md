# Admin login form-side logo — 11 December 2026

The user requested moving the admin login logo to the form side, matching the
customer login. This is a bounded layout adjustment, not a master-scope phase.
The authentication and admin requirements from phases 08 and 24, global
accessibility requirements, and current customer `AuthLayout` were reviewed.

`LoginPage.jsx` now renders one official `BrandLogo` above the admin form and
replaces the mobile icon/wordmark with a localized Back to home link. The logo
uses the same auth variant and 24px bottom spacing as the customer layout:
200px wide on desktop and 176px below 768px. `LoginPage.css` centers the logo,
allows the top bar to wrap, and removes its obsolete logo rules. Existing
semantic colors, Khmer/English typography, illustration, form behavior, admin
role boundary, recovery, and safe continuation are retained.

## Verification

Commands run from `apps/frontend-admin`:

```powershell
npx.cmd --no-install eslint src/pages/auth/LoginPage.jsx
npm.cmd test -- src/pages/auth/LoginPage.test.jsx
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4186 --strictPort
```

PASS: lint, exit 0. PASS: **8 tests in 1 file**, 17.69s, including bilingual
fields, visibility, expired session, rejected credentials, admin-only access,
safe continuation, and password recovery. PASS: build, **8.24s**. Vite printed
an informational plugin-timing advisory; the build succeeded.

Commands run from the repository root:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-brand-form open http://127.0.0.1:5174/login --browser=msedge
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-brand-form run-code --filename=output/playwright/admin-brand-form/before.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-brand-form goto http://127.0.0.1:4186/login
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-brand-form run-code --filename=output/playwright/admin-brand-form/review.js | Tee-Object -FilePath output/playwright/admin-brand-form/review.log
git diff --check
```

PASS: **17 browser cases and 17 axe scans**, zero violations with WCAG 2 A/AA,
2.1 AA, 2.2 AA, and best-practice tags; zero horizontal overflow or uncaught
page errors. Cases cover 320, 390, 768, 959, 960, 1024, and 1440px; both
languages; dark theme; reduced motion; short desktop; expired/unauthorized
notices; and forgot/reset forms. Every case verifies exactly one loaded logo,
centered inside the form pane above the header, and visible keyboard focus.
Password visibility, mocked loading/401 feedback, and recovery return with
the entered identifier also passed.

The first browser run stopped at the forgot view with `Brand keyboard focus
missing: 320-km-forgot`. The harness had used programmatic focus after a mouse
click, which does not activate `:focus-visible`. The corrected harness uses
Tab/Shift+Tab before checking the outline; all cases then passed without any
application changes. The first output remains in
`output/playwright/admin-brand-form/first-keyboard-focus-failure.log`.
An exploratory `rg` command with a Windows path wildcard also reported an
invalid filename; a directory search with `-g` and a subsequent source search
completed successfully.

Before screenshots: `output/playwright/admin-brand-form/before-1440.png` and
`before-390.png`. Final screenshots: `after-*.png` in that directory; full
results: `review.log`. Desktop, narrow desktop, mobile, short desktop, dark
theme, and Khmer recovery screenshots were visually inspected.

The existing responsive WebP logo loads once per document: 13,046 bytes in
the mobile cases and 19,870 bytes in the larger cases at the review browser's
pixel density. No new asset, dependency, font, or animation was added. These
observations are not a Core Web Vitals or real-device performance certification.
The browser's single console error is the intentionally mocked 401; successful
live authentication and live reset delivery were not tested. Unit tests use
fixtures. No backend changes, commits, pushes, or deployment were performed.

## Design workflow and handoff

Build phase: `frontend-design`, supported by `ui-ux-pro-max` and
`vercel-react-best-practices`. The first targeted UX search returned mixed
results; the narrower `responsive horizontal overflow` search verified the
applicable responsive guidance. Verification phase: `koupreng-qa-release`
with `playwright`. No additional test files were added for this layout move.

All `DESIGN.md` collections were considered during planning and final review.
Frontend Design and UI/UX Pro Max were used. GStack, Emil Kowalski, Stageshow,
Impeccable, Dimensional Drawing, Oil UI, Taste Skill, and Brand Identity original
packages are unavailable in this session's skill inventory and checked user
skill directories. Awwwards companion research/motion workflows and alternate
brand exploration are inapplicable to matching this existing login layout;
no Awwwards MCP tools are available. No execution of unavailable workflows is
claimed. Existing local artwork and the customer layout supplied the reference.

The isolated preview and review browser were stopped after verification;
existing user development services were preserved. Rollback consists of
reverting the changes in `LoginPage.jsx` and `LoginPage.css`.
