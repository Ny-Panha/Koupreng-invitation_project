# Authentication illustration controls — 11 December 2026

Removed the visible Pause/Play and Replay controls from the admin login and
shared customer login/registration illustrations, as requested. Removed their
unused state, icons, replay keys, data attributes, and CSS. The previous
form-side admin logo change remains in place.

Both illustrations retain their entrance animations, form-focus pause, mobile
fallbacks, and reduced-motion behavior. Ambient motion now plays once and
settles within five seconds, including delays, so removing playback controls
does not leave perpetual decorative movement. No asset, dependency, font,
authentication handler, authorization, or continuation contract changed.

The existing bilingual `AuthEntryLayout` integration test now verifies stable
artwork and absent playback buttons while switching forms, including during a
delayed registration module load. No additional test files were added.

## Commands and results

From `apps/frontend-admin`:

```powershell
npx.cmd --no-install eslint src/pages/auth/AdminLoginScene.jsx
npm.cmd test -- src/pages/auth/LoginPage.test.jsx
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4186 --strictPort
```

PASS: lint; **8 tests in 1 file**, 2.01s; build, **1.37s**.

From `apps/frontend-user`:

```powershell
npx.cmd --no-install eslint src/features/auth/components/LoginInvitationScene.jsx src/features/auth/components/AuthEntryLayout.test.jsx
npm.cmd test -- src/features/auth/LoginFeature.test.jsx src/features/auth/RegisterFeature.test.jsx src/features/auth/components/AuthEntryLayout.test.jsx
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4185 --strictPort
```

PASS: **27 tests in 3 files**, 15.84s; build, **15.20s**, with the existing
large-chunk warning and an informational plugin-timing advisory. The first
lint run failed with `'screen' is defined but never used` after removing the
old pause-button test interaction. Removed that unused import; the repeated
lint command passed, exit 0.

From the repository root:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-scene-controls open http://127.0.0.1:5173/login --browser=msedge
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-scene-controls run-code --filename=output/playwright/auth-scene-controls/before.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-scene-controls goto http://127.0.0.1:4186/login
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-scene-controls run-code --filename=output/playwright/auth-scene-controls/review.js | Tee-Object -FilePath output/playwright/auth-scene-controls/review.log
npx.cmd --yes --package @playwright/cli playwright-cli -s=auth-scene-controls run-code --filename=output/playwright/auth-scene-controls/capture.js
git diff --check
```

PASS: **14 browser cases and 14 axe scans**, zero violations with WCAG 2 A/AA,
2.1 AA, 2.2 AA, and best-practice tags. Coverage: both apps, English/Khmer,
320/390px mobile, 1440px desktop, 1024×640 short desktop, dark theme, and
reduced motion. No horizontal overflow or uncaught page errors were recorded.
Every scene has zero playback buttons; mobile/reduced-motion scenes have no
active animations. Normal motion naturally completed in both apps; every
animation has one iteration and an end time at or below 5,000ms. The customer
scene and composition retain DOM identity through login/register/login.

Evidence: `output/playwright/auth-scene-controls/before-{user,admin}.png`,
`after-*.png`, and `review.log`. Desktop customer/admin and registration
captures were visually inspected. The final registration capture waits for
the existing heading entrance to settle. Browser API responses are fixtures;
no account was submitted or changed. Existing Google local-origin rejection,
403/CORS errors, and an axe external-style preload warning were observed in
the browser; live provider authentication is outside this visual check.

## Handoff

Build phase: `frontend-design`, with existing UI/UX and React guidance.
Verification: `koupreng-qa-release` and `playwright`. The `DESIGN.md` collections
were reconsidered: Frontend Design and UI/UX Pro Max apply; GStack, Emil
Kowalski, Stageshow, Impeccable, Dimensional Drawing, Oil UI, Taste Skill, and
Brand Identity original packages remain unavailable in this session. Awwwards
research and new brand/art exploration are inapplicable to this control
removal; no Awwwards MCP tools are available. No unavailable workflow was run.

No real-device/Core Web Vitals certification, commit, push, or deployment is
claimed. Isolated previews and the review browser were stopped; existing user
development services were preserved. The previous uncommitted admin logo
work was preserved. Roll back this request by restoring the two scene
components, their stylesheets, and the shared-layout test changes.
