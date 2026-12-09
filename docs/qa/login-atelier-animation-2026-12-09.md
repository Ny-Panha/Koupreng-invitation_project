# Login and registration invitation illustration — 9 December 2026

The user requested replacing the text-heavy green login panel with an animated
image that feels interesting and fits Koupreng. This is a bounded login visual
change, not completion of a master-scope phase. Relevant preservation guidance:
master-scope motion/accessibility foundations and Phase 08 authentication UX.

Follow-up authorization: the user subsequently requested "change register also".
Registration now shares this illustration with its own English/Khmer caption.
The initial login evidence below describes the first implementation; current
registration verification is recorded in the follow-up section at the end.

## Design and implementation

The login panel now presents an ivory wax-sealed envelope, rising invitation,
lotus blossom, foliage, and two drifting petals. One short localized caption
replaces the large promotional text box. Original project artwork supplies the
paper texture and Khmer-inspired seal, rather than a new generic interface
mockup. The composition uses depth, a single paper entrance, and a restrained
continuous float. It has pause/resume and replay controls and automatically
pauses while the authentication form has focus.

Palette: existing forest `#17352c`, deep green `#0c1d18`, ivory paper `#f8f2e5`,
champagne gold `#d8b875`, green ink `#30473c`, and the lotus artwork's pink.
Typography retains Koupreng's existing display face, Noto Serif Khmer,
Kantumruy Pro, and shared UI font roles. The composition is centered in the
existing left pane; the existing login form, logo, and preferences retain
their placement. A stand-alone stationery composition was selected instead
of keeping another rounded promotional container around the illustration.

Changed implementation files:

- `apps/frontend-user/src/features/auth/components/AuthLayout.jsx`: mounts
  the illustration only for `variant="login"`; makes its functional controls
  available to assistive technology. The ordinary editorial panel remains
  in place for registration and other variants.
- `LoginInvitationScene.jsx`: isolated decorative image layers, localized
  caption and controls, local pause/replay state. Replay does not reset the
  surrounding login form.
- `LoginInvitationScene.css`: scoped composition, responsive sizing, transform
  animations, keyboard focus, and reduced-motion rules. OS reduced motion
  shows the finished still composition and omits animation-only controls.

The existing 980px split-layout boundary is retained. Below that width the
form has the available space, scene animation is disabled, and `<picture>`
media sources select a tiny inline placeholder instead of downloading the
desktop illustration. No dependency, font, canvas, or WebGL engine was added.

## Artwork provenance and cost

Reused unchanged from `apps/frontend-user/public/creative-assets/`:
`sealed-envelope.webp`, `carved-lotus.webp`, `lotus-foliage.webp`,
`pink-lotus-blossom.webp`, and `single-lotus-petal.webp`. The petals share one
image request. These are original project ImageGen assets documented in
`docs/assets/CREATIVE_STUDIO_ASSETS.md` and the canonical creative asset
contract; no new raster generation or third-party image redistribution was
needed.

The five distinct existing WebP files total **292,324 bytes (285.5 KiB)**.
The browser matrix verified that all scene image sources are inline data on
the mobile side of the breakpoint. Observed AuthLayout production assets:

| Build artifact | Before | After |
| --- | ---: | ---: |
| AuthLayout JavaScript, minified | 5,525 bytes | 9,979 bytes |
| AuthLayout JavaScript, gzip | 2,251 bytes | 3,534 bytes |
| New scene stylesheet, minified / gzip | — | 5,724 / 1,850 bytes |

The baseline is the prior published worktree build; these are artifact sizes,
not a controlled cold-load benchmark. No Lighthouse score, mobile-network LCP,
or real-device performance certification is claimed.

## Verification

From `apps/frontend-user`:

```powershell
npx.cmd --no-install eslint src/features/auth/components/AuthLayout.jsx src/features/auth/components/LoginInvitationScene.jsx
npm.cmd test -- src/features/auth/LoginFeature.test.jsx src/features/auth/RegisterFeature.test.jsx src/features/auth/components/SocialAuthButtons.test.jsx
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4185 --strictPort
```

PASS: targeted lint, exit 0. PASS: **31 tests in 3 files**, 19.44 seconds,
including existing credential submission, safe continuation, activation,
validation, password visibility, and bilingual behavior coverage. Happy DOM
logged its existing external Google script-loading limitation while provider
tests passed. PASS: production build, **5.30 seconds**; existing large-chunk
warnings remain unrelated to this illustration.

From the repository root, using installed Microsoft Edge through Playwright CLI:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=login-atelier open http://127.0.0.1:5173/login --browser=msedge
npx.cmd --yes --package @playwright/cli playwright-cli -s=login-atelier run-code --filename=output/playwright/login-atelier/review.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=login-atelier run-code --filename=output/playwright/login-atelier/screenshots.js
git diff --check
```

PASS: **14 responsive/locale cases** at 320, 390, 768, 979, 980, 1024, and
1440px, in English and Khmer, with no horizontal overflow. The boundary cases
verify both visibility and image-source selection. PASS: **16 axe scans**,
zero violations using WCAG 2 A/AA, WCAG 2.1 AA, and best-practice tags. No
uncaught browser page errors were recorded.

Behavior checks passed: all illustration motion pauses/resumes; focus in the
form pauses decorative motion; replay restarts the paper entrance without
clearing entered credentials; replay has visible keyboard focus; mocked
401 login feedback remains accessible. Dark theme, fully static reduced
motion, 1024×640 short viewport, and the unchanged registration panel passed.

Before evidence: `output/playwright/login-atelier/before/login-km-1440.png`.
Final result JSON: `output/playwright/login-atelier/browser-review.json`.
Final screenshots: `output/playwright/login-atelier/after/`, including both
locales, breakpoint states, dark/reduced motion, short desktop, and registration.
The final screenshot pass waits for the existing form heading's blur entrance
to finish; illustration screenshots use the finished paper entrance and the
real pause control to capture a stable composition. Screenshots were visually
inspected at wide desktop, narrow desktop, and mobile.

An initial post-edit development navigation returned connection refused after
the prior dev services stopped. A fresh Vite process and an isolated production
preview were used for verification. The first browser behavior run checked
Web Animations state immediately after clicking Pause, before the browser
committed the pause state. Inspection confirmed the actual animations were
paused; the harness now waits for that state and passed. The initial report
is retained as `browser-review-first-timing-failure.log`. No application change
was needed for that test-timing correction.

Public API calls in the production browser harness were fixtures; the failed
login case is intentionally mocked. Google showed an existing disallowed-local-
origin error in the baseline and subsequent browser visits. No real provider
sign-in, account change, message, or live successful authentication is claimed.
The backend was unavailable during the isolated visual review. Authentication
logic and backend source were not modified.

## Design workflow and boundaries

Build phase: `frontend-design`, with `ui-ux-pro-max` and existing React
performance guidance. The targeted UI/UX search returned reduced-motion,
limited simultaneous animation, and context-dependent timing guidance.
Verification phase: repository risk-based QA and Playwright CLI.

The `DESIGN.md` collection matrix was considered in planning and final review.
Frontend Design and UI/UX Pro Max are available and used. GStack, Emil
Kowalski, Impeccable, Taste, Oil UI, Dimensional Drawing, Stageshow, and the
Brand Identity original skill packages are not installed in this session;
no execution of them is claimed. A separate brand redesign, alternative art
direction campaign, dimensional drawing deliverable, and showcase reel were
not applicable to this bounded panel change. The marketing-site Awwwards
build workflow is outside this scope. No Awwwards MCP tools were available;
the public wedding category URL was inaccessible through web research.
[60fps](https://60fps.design/) supplied public motion calibration; the
project's own asset register supplied artwork and provenance. No external
implementation or artwork was copied.

The prior database-recovery handoff and private environment were preserved.
No migration, payment, entitlement, draft/preview protocol, or provider
configuration was changed. Rollback consists of reverting the AuthLayout
login branch and removing the two new scene files. The other auth panels
remain available throughout.

## Registration follow-up

`AuthLayout` now selects the existing illustration for both login and register
variants. The shared scene accepts a variant prop; registration uses
"Your story starts here." / "ចាប់ផ្ដើមរឿងរ៉ាវរបស់អ្នក" and a short invitation-
creation caption. Login retains its original caption. The same artwork,
breakpoint, pause/replay, form-focus pause, and reduced-motion behavior are
reused. No assets, styles, dependencies, or registration logic were added.

Commands from `apps/frontend-user`:

```powershell
npx.cmd --no-install eslint src/features/auth/components/AuthLayout.jsx src/features/auth/components/LoginInvitationScene.jsx
npm.cmd test -- src/features/auth/LoginFeature.test.jsx src/features/auth/RegisterFeature.test.jsx
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4185 --strictPort
```

PASS: lint exit 0; **25 tests across 2 files**, 2.90 seconds; production build
**4.09 seconds**, with the existing unrelated large-chunk warning.

Browser command from the repository root:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=register-atelier run-code --filename=output/playwright/register-atelier/review.js
git diff --check
```

PASS: **10 registration browser cases and axe scans**, zero violations or
horizontal overflow: 1440/980px in English and Khmer, 390px in both languages,
320px English, 1440px dark English, 1440px reduced-motion Khmer, and 1024×640
short desktop. Typing pauses illustration motion, and replay preserves full
name, phone, password, and confirmation. Login's caption remains intact.
No uncaught page errors or non-GET API submissions occurred. API calls in the
browser harness are fixtures; no account was created or provider login claimed.

Baseline: `output/playwright/register-atelier/before/register-1440-en.png`.
Final screenshots and browser results:
`output/playwright/register-atelier/after/` and
`output/playwright/register-atelier/browser-review.json`. Desktop and mobile
screenshots were visually inspected. The prior login harness's final
registration assertion now checks the newly authorized shared illustration.
The original login run's saved log preserves its earlier assertion and result.
The design direction and collection applicability remain as documented above.

## Persistent animation follow-up

The user clarified that switching between login and registration should change
only the form side and leave the animation side the same. This supersedes the
registration-specific illustration caption described in the preceding section.

`AuthEntryLayout` now owns the shared `AuthLayout` above both routes, with a
local Suspense boundary around the form outlet. Login and registration features
render their forms inside that persistent layout. The scene, preferences, logo,
caption, pause state, and animation elements are no longer remounted when those
two routes change. Both use the original “A beautiful beginning.” caption and
its Khmer translation. Desktop artwork occupies a sticky viewport-height pane
so the taller registration form does not reposition it. Form fields and their
authentication behavior remain in their respective features; forgot/reset
password continue using their existing layouts.

The shared layout is lazy-loaded with the authentication routes. No image,
dependency, animation keyframes, backend, authorization, or continuation rules
were changed. Reduced motion and the existing 980px visibility/image-source
boundary are preserved. This is a route-lifecycle correction under the existing
art direction, rather than a new visual design or master-scope phase.

Commands from `apps/frontend-user`:

```powershell
npx.cmd --no-install eslint src/app/routes/authRoutes.jsx src/app/routes/lazyRoutePages.js src/features/auth/LoginFeature.jsx src/features/auth/RegisterFeature.jsx src/features/auth/components/AuthEntryLayout.jsx src/features/auth/components/AuthLayout.jsx src/features/auth/components/LoginInvitationScene.jsx src/features/auth/components/AuthEntryLayout.test.jsx src/features/auth/LoginFeature.test.jsx src/features/auth/RegisterFeature.test.jsx
npm.cmd test -- src/features/auth/LoginFeature.test.jsx src/features/auth/RegisterFeature.test.jsx src/features/auth/components/AuthEntryLayout.test.jsx src/app/router.test.jsx
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4185 --strictPort
```

PASS: focused lint, exit 0. PASS: **28 tests across 4 files**, 2.71 seconds.
The two new bilingual integration cases verify stable scene/composition nodes,
unchanged captions and pause state, safe `next` links in both directions, and
artwork retention while the registration route module is unresolved. The first
run had 26 passed and 2 failed because the new test expected a loading fallback
immediately. React Router can retain the old form during that transition; the
test now waits for the delayed module request and verifies the actual required
behavior. Its first failure output is retained in
`output/playwright/auth-switch/first-unit-loading-assertion.log`. The changed
test file was linted again successfully after that correction.

PASS: production build, **5.19 seconds**, with the existing large-chunk warning.
Build and test logs: `.git/auth-switch-build.log` and
`.git/auth-switch-tests.log` (local, untracked). The backend was not required
for these targeted tests.

Browser commands from the repository root:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-switch open http://127.0.0.1:5173/login --browser=msedge
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-switch run-code --filename=output/playwright/auth-switch/before.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-switch run-code --filename=output/playwright/auth-switch/review.js
git diff --check
```

The baseline observed `sameArtwork: false` after changing from login to
registration. The production review verifies actual DOM and Web Animation
object identity, a non-resetting playback timeline, identical captions,
unchanged pane bounds, and retained pause state when returning to login.
The 11-case matrix covers both languages, 1440px wide/short screens,
980/979px boundary states, 390px mobile, dark mode, and reduced motion.
Each registration state receives an axe scan using WCAG 2 A/AA, WCAG 2.1 AA,
and best-practice tags. Public API responses are fixtures; no real account
submission or provider authentication is part of this review.

PASS: **11 browser cases and 11 axe scans**, zero violations, horizontal
overflow, or uncaught page errors. Browser Back and Forward also retained the
same artwork. Four final viewport captures additionally verified that all
subtree animation objects survive the form switch and the finished invitation
remains visible. Wide/short desktop and mobile results were visually inspected.

Evidence: `output/playwright/auth-switch/before.log`, `before-login.png`,
`before-register.png`, `review.log`, `review.json`, and `after/`. Final rendered
screenshots explicitly allow animations and wait for the form heading's blur
entrance to finish. `capture.js` / `capture.log` contain the final four viewport
captures. Full-page capture across the short-height media boundary disturbed
paused CSS animation state (`first-fullpage-capture.log`); viewport capture
with animations allowed passed, preserving the real viewport and animation
objects. An exploratory probe also timed out because it waited for the
1,800ms finite entrance's time to exceed 2,000ms. That diagnostic condition
was discarded. The artwork's keyframes were not changed for either issue.

Build-phase primary skill: `vercel-react-best-practices`, with its targeted
Suspense-boundary guidance. Verification follows `koupreng-qa-release` and
Playwright CLI. The design collection applicability remains as recorded above;
this follow-up preserves the chosen visual system. Admin illustration work,
the previous database recovery, environment settings, and user-owned development
services were preserved. No commit, push, or deployment was performed.
The isolated production preview and review browser session were stopped after
verification; the user's development servers were left running.
