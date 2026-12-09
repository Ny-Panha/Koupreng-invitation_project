# Admin login illustration — 9 December 2026

The user requested an admin-appropriate version of the animated login and
registration panels. This is a bounded visual change to the admin `/login`
route, rather than implementation of an entire master-scope phase. The relevant
authentication, localization, accessibility, and motion requirements remain
applicable.

## Result and scope

An original SVG management scene replaces the SILK OS promotional copy and
technical footer: an invitation catalog, a customer directory card, an arched
invitation, and a brass lock emblem on an emerald plinth. Anonymous illustration
rows contain no real customer data, financial amounts, or live status claims.
Existing Koupreng branding, forest/ivory/gold colors, and management typography
are retained. The background lattice is quieter so the artwork has priority.

English caption: “Your platform, in focus.” Khmer captions and animation
controls are included. CSS supplies a short upward entrance, gentle float,
and subtle signal pulse. Pause/resume and replay are keyboard accessible;
form focus also pauses motion. The artwork remains visible during its entrance,
including when paused immediately. Reduced motion presents a still scene and
omits animation controls. Below the existing 960px desktop boundary, the scene
is hidden and its animations are disabled.

Implementation files:

- `apps/frontend-admin/src/pages/auth/LoginPage.jsx`: replace the old showcase
  copy with the isolated `AdminLoginScene` component.
- `LoginPage.css`: lower lattice opacity and widen the existing scene area.
- `AdminLoginScene.jsx`: original decorative SVG, localized caption, native
  reduced-motion subscription, and local pause/replay state.
- `AdminLoginScene.css`: scoped artwork sizing, motion, focus, and responsive rules.

The credential form, password visibility, loading/error feedback, session
storage, safe continuation, and admin-role checks were preserved. Customer
login/register work and the earlier database recovery were not modified.
No dependencies, bitmap requests, fonts, animation timers, migrations,
payment logic, entitlements, or provider configuration were added or changed.
The existing Lucide icons are reused. SVG/UI drawing was appropriate here;
no image-generation service or external artwork was required.

## Commands and results

From `apps/frontend-admin`:

```powershell
npx.cmd --no-install eslint src/pages/auth/LoginPage.jsx src/pages/auth/AdminLoginScene.jsx
npm.cmd test -- src/pages/auth/LoginPage.test.jsx src/app/providers/AdminAuthProvider.test.jsx src/app/guards/RequireAdmin.test.jsx
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4186 --strictPort
```

PASS: focused ESLint, exit 0. PASS: **21 tests in 3 files**, 10.42 seconds.
These include bilingual presentation, invalid credentials, non-admin rejection,
successful ADMIN continuation, and unsafe redirect fallback. The test process
logged a connection-refused diagnostic for localhost:3000; its tests and process
still passed. No live backend authentication is inferred from those results.

PASS: initial production build, 1.55 seconds; final build after the entrance
visibility correction, **1.08 seconds**. The final lint run also passed.
Final build log: `.git/admin-login-atelier-build.log` (local, untracked).

From the repository root, using the existing Playwright CLI Edge session:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-atelier run-code --filename=output/playwright/admin-login-atelier/review.js
python output/playwright/admin-login-atelier/measure.py
git diff --check
```

PASS: **15 browser cases and 15 axe scans**, zero violations with WCAG 2 A/AA,
WCAG 2.1 AA, and best-practice tags. Widths: 320, 390, 768, 959, 960, 1024,
and 1440px. Coverage includes English/Khmer, the desktop boundary, a 1024×640
viewport, dark theme, reduced motion, expired session, and unauthorized access.
No horizontal overflow or uncaught page errors were recorded. Wide, narrow,
short, mobile, dark, and still compositions were visually inspected.

PASS: pause/resume, form-focus pause, visible keyboard focus, replay preserving
entered credentials, and password visibility. Two intercepted login fixtures
verified invalid-credential feedback and non-admin rejection without storing
an admin session. The browser's expected 401 console entry belongs to the
invalid-login fixture. No live sign-in, account update, or external message
was performed. PASS: `git diff --check`.

The first harness run reported `Wrong illustration breakpoint: 960-en` because
it measured before the route component mounted. The harness now waits for the
scene to attach. The original log is retained as
`browser-review-first-timing-failure.log`. Visual review then caught that
immediate pause could retain zero entrance opacity. Removing the entrance's
opacity animation keeps the artwork visible; the final matrix includes a
paused-opacity assertion and passed after rebuilding. The upward entrance
and continuous motion remain.

Evidence under `output/playwright/admin-login-atelier/` (ignored local output):

- Before: `before/login-1440-km.png`.
- Final screenshots: `after/admin-*.png`.
- Final results: `browser-review.json` and `browser-review.log`.
- Bundle comparison: `asset-sizes.json`.

## Performance and design review

Production route asset comparison against the existing published worktree:

| LoginPage asset | Before bytes / gzip | After bytes / gzip |
| --- | ---: | ---: |
| JavaScript | 7,993 / 2,763 | 15,945 / 5,087 |
| CSS | 6,487 / 1,865 | 8,941 / 2,480 |

The combined gzip increase is **2,939 bytes**, with no new image downloads.
These are build artifact measurements, not cold-load or real-device benchmarks.
No Lighthouse score or full accessibility certification is claimed.

Build phase used `frontend-design`, supported by `ui-ux-pro-max` and React
performance guidance; verification used `koupreng-qa-release` and `playwright`.
The `DESIGN.md` collection descriptions were considered during planning and
final review. Frontend Design and UI/UX Pro Max are available. GStack, Emil
Kowalski, Impeccable, Taste, Oil UI, Dimensional Drawing, Stageshow, and Brand
Identity original packages are absent in this session. The Awwwards marketing
site workflow, a brand redesign, concept campaign, and showcase reel are
inapplicable to this small management-login illustration. Awwwards MCP tools
were unavailable. The preceding authentication illustration handoff documents
the public motion calibration and project artwork research; this admin scene
uses original repo-native drawing and existing icons.

Rollback: restore the two LoginPage edits and remove the two new scene files.
No commit, push, deployment, or change to the user's running development
services was performed for this follow-up. The isolated preview and browser
session used for verification were stopped afterward.

## Centering follow-up

The user requested centering the admin illustration. The showcase's inner
container now spans the available pane width; the existing 540px width limit
belongs to `.admin-scene`, with automatic inline margins. This centers the
artwork, caption, and controls together while preserving the logo position.
The short-screen 430px limit and mobile visibility boundary remain in place.
Only `LoginPage.css` and `AdminLoginScene.css` changed for this follow-up.
The existing design direction and collection applicability above still apply;
no new visual system, assets, dependencies, or animation behavior was introduced.

Commands from `apps/frontend-admin`:

```powershell
npm.cmd test -- src/pages/auth/LoginPage.test.jsx
npm.cmd run build
```

PASS: **7 tests in 1 file**, 1.46 seconds; production build **985ms**.
Logs: `.git/admin-center-tests.log` and `.git/admin-center-build.log`.

Commands from the repository root:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-center open http://127.0.0.1:5174/login --browser=msedge
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-center run-code --filename=output/playwright/admin-center/before.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=admin-center run-code --filename=output/playwright/admin-center/review.js
git diff --check
```

PASS: **6 layout cases** at viewport widths 960, 1440, 1920, 2560, and 390px,
including 1920×640 and both languages. Before: the scene center was 133.99px
left of the pane center at 1920×1080. After: every visible scene is within
0.51px of the pane center (the 1px border accounts for the half-pixel offset).
The logo retains its original coordinates, and there is no horizontal overflow.
PASS: **2 axe scans**, zero violations; no uncaught browser errors. No form
submission was made. PASS: `git diff --check`. The wide result was visually
inspected. Evidence is in `output/playwright/admin-center/` (ignored local
output), including `before.png`, `before.log`, `after-*.png`, and `review.log`.
The review session was closed; the existing development server was preserved.
