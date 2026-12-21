# Koupreng V5.1 — Gemini Hydrogen Implementation Handoff (for Codex Audit)

**Status:** `LOCAL ONLY — NOT COMMITTED OR PUSHED` | `OWNER_VISUAL_ACCEPTANCE_PENDING`  
**Role:** Agent 1 (Gemini Hydrogen — design research & implementation). Codex is the independent reviewer, corrective implementer, and release agent.

---

## 1. Git & Working Tree State

- **Branch:** `main...origin/main`
- **Starting / Current HEAD SHA:** `c50ca4981272c28208ea0af6dbf9febffe444357` (identical; zero commits created)
- **Remotes:**
  - `origin`: `https://github.com/KoeurngVireakk/Koupreng-invitation_project.git`
  - `legacy-origin`: `https://github.com/Ny-Panha/Koupreng-invitation_project.git` (push disabled)
- **Changes attribution:** All working-tree modifications and untracked additions below were made by Gemini Hydrogen cleanly on top of `c50ca4981272c28208ea0af6dbf9febffe444357`. Historical V4.3–V5.0 evidence folders remain untouched at `HEAD`.
- **Modified tracked files (32 files):**
  - `apps/frontend-user/src/features/dashboard/DashboardFeature.jsx`
  - `apps/frontend-user/src/features/dashboard/DashboardFeature.test.jsx`
  - `apps/frontend-user/src/features/dashboard/EventCommandCenter.css`
  - `apps/frontend-user/src/features/events/onboarding/EventDetails.jsx`
  - `apps/frontend-user/src/features/events/workspace/EventWorkspace.css`
  - `apps/frontend-user/src/features/invitations/InvitationForm.jsx`
  - `apps/frontend-user/src/features/invitations/InvitationForm.test.jsx`
  - `apps/frontend-user/src/features/invitations/studio/StudioFields.css`
  - `apps/frontend-user/src/features/invitations/studio/TemplateChooser.jsx`
  - `apps/frontend-user/src/features/marketing/ContactFeature.jsx`
  - `apps/frontend-user/src/features/marketing/MarketingPages.css`
  - `apps/frontend-user/src/features/marketing/PricingFeature.jsx`
  - `apps/frontend-user/src/features/marketing/components/InvitationDemo.css`
  - `apps/frontend-user/src/features/marketing/components/InvitationDemo.jsx`
  - `apps/frontend-user/src/features/marketing/components/InvitationShowcase.jsx`
  - `apps/frontend-user/src/features/marketing/components/LandingHero.jsx`
  - `apps/frontend-user/src/features/templates/components/PublicTemplateCard.jsx`
  - `apps/frontend-user/src/features/templates/components/PublicTemplateDevicePreview.jsx`
  - `apps/frontend-user/src/features/templates/components/TemplateGrid.jsx`
  - `apps/frontend-user/src/features/templates/components/templates.css`
  - `apps/frontend-user/src/features/templates/pages/BrowseTemplatesFeature.jsx`
  - `apps/frontend-user/src/layouts/components/Header.jsx`
  - `apps/frontend-user/src/layouts/components/HostNav.css`
  - `apps/frontend-user/src/layouts/components/MarketingChrome.css`
  - `apps/frontend-user/src/shared/charts/ChartRenderer.jsx`
  - `apps/frontend-user/src/shared/charts/VisualizationBoundary.test.js`
  - `apps/frontend-user/src/shared/styles/workspace-ui.css`
  - `apps/frontend-user/src/shared/ui/Modal.css`
  - `apps/frontend-user/src/shared/ui/Skeleton.css`
  - `apps/frontend-user/src/shared/ui/Toast.css`
  - `apps/frontend-user/tests/e2e/excellence.spec.js`
  - `apps/frontend-user/tests/e2e/support/studioNavigationActions.js`
- **Untracked new source, assets, tests & evidence:**
  - `apps/frontend-user/scripts/generate-template-posters.mjs`
  - `apps/frontend-user/public/images/marketing/previews/` (`manifest.json` + 24 WebP posters across 12 canonical templates in `km` and `en`)
  - `apps/frontend-user/src/features/templates/model/templateFirstPagePreviews.js`
  - `apps/frontend-user/src/features/templates/model/templateFirstPagePreviews.test.js`
  - `apps/frontend-user/src/features/templates/components/TemplateFirstPageStage.jsx`
  - `apps/frontend-user/src/features/templates/components/TemplateFirstPageStage.css`
  - `apps/frontend-user/src/features/templates/components/TemplateQuickPreviewModal.jsx`
  - `apps/frontend-user/src/features/templates/components/TemplateQuickPreviewModal.css`
  - `apps/frontend-user/src/features/dashboard/DashboardAnalytics.jsx`
  - `apps/frontend-user/tests/e2e/v51-redesign.spec.js`
  - `docs/uxui/sss-plus-v3/evidence/v51/` (`baseline/`, `after/`, `GEMINI_IMPLEMENTATION_HANDOFF.md`)

---

## 2. Phase A–H Requirement Matrix

| Phase | Scope | Status | Primary Source Paths | Remaining / Notes |
| --- | --- | --- | --- | --- |
| **A (P0)** | Real first-page template presentation pipeline outside protected paths | `IMPLEMENTED` | `scripts/generate-template-posters.mjs`, `public/images/marketing/previews/*`, `features/templates/model/templateFirstPagePreviews.js`, `components/TemplateFirstPageStage.jsx`, `PublicTemplateDevicePreview.jsx`, `TemplateChooser.jsx` | All 12 canonical templates + uppercase/legacy aliases resolve KM/EN WebP posters + interactive `/templates/:slug?embed=demo&lang=...` stage. |
| **B** | Home cinematic signature landing & hero multi-template showcase | `IMPLEMENTED` | `LandingHero.jsx`, `InvitationDemo.jsx`, `InvitationDemo.css`, `InvitationShowcase.jsx` | Multi-template switcher defaulting to `khmer-floral-gold`, real poster, pointer tilt, live demo iframe/modal, `InvitationShowcase` real Silk Heritage stage. |
| **C** | Templates discovery, filters, card framing, Quick Preview modal | `IMPLEMENTED` | `TemplateGrid.jsx`, `templates.css`, `PublicTemplateCard.jsx`, `BrowseTemplatesFeature.jsx`, `TemplateQuickPreviewModal.jsx` | Added Language filter, active filter chips, exact `"Reset filters"` control, URL query sync, `Folio`/`Device` 390/844 real aspect framing toggle, Quick Preview modal. |
| **D** | Packages (`/pricing`) & Contact (`/contact`) refinement | `IMPLEMENTED` | `PricingFeature.jsx`, `ContactFeature.jsx`, `MarketingPages.css` | Current authenticated subscription badge via `subscriptionService.current`; redundant helper copy removed on Contact without altering server pricing/checkout contracts. |
| **E** | Signature Navbar, Host Nav, Event Sidebar & Global Primitives | `IMPLEMENTED` | `Header.jsx`, `MarketingChrome.css`, `HostNav.css`, `EventWorkspace.css`, `Modal.css`, `Toast.css`, `Skeleton.css`, `workspace-ui.css` | Framer Motion `MotionConfig reducedMotion="user"` + spring `layoutId` indicators, active sidebar indicator bar, semantic dark-mode surface/contrast fixes. |
| **F (P0)** | Studio V3.1 flat continuous scrollable forms (no nested accordions / no ordinary context modals) | `IMPLEMENTED` | `InvitationForm.jsx`, `StudioFields.css`, `EventDetails.jsx`, `studioNavigationActions.js` | Removed `StudioSectionPanel` accordions, chevrons, `expandedSections`, and ordinary-section `contextEdit` modal; added flat `studio-flat-group` sections, fixed semantic heading order (`h1`→`h2`→`h3`→`h4`), direct preview-to-field scroll/focus, fixed `languageMode` label association, fixed dark-mode contrast. Preserved Guided-removal and 5-step Event Creation Wizard (`EventCreatePage`). |
| **G** | Main Dashboard iconic analytics (Dashboard-only charts, strict USD/KHR truth) | `IMPLEMENTED` | `DashboardFeature.jsx`, `DashboardAnalytics.jsx`, `EventCommandCenter.css`, `ChartRenderer.jsx` | Added guest milestone funnel bar chart + strictly separated USD & KHR comparison bar charts alongside RSVP donut & `Prepare your celebration` progress bar. Added `splitNumber: 4` and `hideOverlap: true` to bar `xAxis`. |
| **H** | Product-wide dark-mode/contrast completion, verification & evidence | `IMPLEMENTED` (Owner visual acceptance pending) | `v51-redesign.spec.js`, `excellence.spec.js`, `docs/uxui/sss-plus-v3/evidence/v51/` | All automated Vitest, ESLint, dependency boundary, build, responsive, Axe, and protected-checksum checks pass locally. Owner visual sign-off (`OWNER_VISUAL_ACCEPTANCE_PENDING`) and cross-device/real-backend QA remain open for Codex/Owner. |

---

## 3. Research, Reference Limitations & Skill Routing

- **Inspected live public sites via Playwright headless Chromium:** `https://goevent.online/`, `https://goevent.online/explore`, and `https://60fps.design/`. Adapted floating top pill chrome, crisp template card framing, clean filter bars, and restrained micro-interaction timing.
- **Recorded tool / asset limitations:**
  - `awwwards` MCP returned HTTP `403 Forbidden` (`Awwwards is blocking requests`).
  - Browser subagent Chrome DevTools MCP failed on this Windows host (`DevToolsActivePort` ENOENT); all browser inspection and capture used the repo's local `@playwright/test` Chromium binary cleanly.
  - Owner attachment bundles (`Invitation studio UX to get inspried.zip`, `Record_2026_11_30_21_38_48_688.mp4`, `Screenshot 2026-11-05*`, `image(10).png`, `image.webp`, `dashboard.webp`) were not present on disk in the Windows workspace; written requirements from the brief were executed directly and missing visual matching is explicitly marked unverified.
- **Skills consulted per `.agents/ROUTER.md` (1 primary + max 2 supporting per phase):**
  - Primary domain contracts: `koupreng-premium-ux`, `koupreng-qa-release`
  - Supporting implementation/polish skills: `frontend-design`, `ui-ux-pro-max`, `emil-design-eng`

---

## 4. Architecture Notes: Posters, Charts & Studio

- **First-page preview coverage & manifest:** [apps/frontend-user/public/images/marketing/previews/manifest.json](../../../../apps/frontend-user/public/images/marketing/previews/manifest.json) lists 24 WebP posters (`390×844` + `@2x`) rendered from real `/templates/:slug?embed=demo&lang={km|en}` routes across 12 canonical templates (`khmer-floral-gold`, `khmer-celestial`, `royal-garden-cinematic`, `silk-heritage`, `withjoy-modern-portal`, `emerald-canva-luxe-wedding`, `cover-khmer-golden-wedding`, `bliss-editorial-wedding`, `the-digital-yes-wedding`, `event-essential`, `khmer-royal-minimal`, `sunset-garden`) with zero protected files altered.
- **Chart isolation & data truthfulness:** `ChartRenderer.jsx` and `DataChart.jsx` remain exclusively imported under `src/features/dashboard/` (`RsvpComposition.jsx`, `DashboardAnalytics.jsx`), verified by `VisualizationBoundary.test.js` and Playwright network request interception (`0` `ChartRenderer` requests outside `/app/events/:id`). Missing integers are omitted (never coerced to `0`), and `USD` vs `KHR` charts never mix or sum currencies.
- **Studio direct-form & publish contracts:** `InvitationForm.jsx` preserves existing `useStudioPersistence` draft/recovery, `PublishReview` modal flows, and canonical payload adapters while removing ordinary-section accordions and `contextEdit` modals.

---

## 5. Comparable Before / After Evidence

- **Baseline (`output/v51-baseline` build):** `docs/uxui/sss-plus-v3/evidence/v51/baseline/` (`manifest.json` + 14 PNG captures across `home`, `templates`, `pricing`, `contact`, `dashboard`, `studio`, `wizard` in `en light 1440` and `km dark 390`).
- **After (`output/v51-after` & `dist` builds):** `docs/uxui/sss-plus-v3/evidence/v51/after/` (`manifest.json` + matching 14 PNG captures + `dashboard-full-en-light-1440.png` verifying multi-chart alignment and non-overlapping `xAxis` labels).
- **Capture command:**
  - `cd apps/frontend-user; $env:SIGNATURE_SPEC='v51-redesign.spec.js,excellence.spec.js'; node ./node_modules/@playwright/test/cli.js test -c playwright.signature.config.js`

---

## 6. Verification Results (Observed After Final Edits)

- **Protected files integrity (`docs/uxui/sss-plus-v3/evidence/v50/protected-files.sha256`):**
  - `touchedProtected: []` (0 of 1,890 protected paths appear in `git status --porcelain`).
  - Note on Windows checkout: `rawMatches: 1805`, `lfMismatches: []` after normalizing CRLF↔LF on the remaining 85 untouched HEAD files.
- **Dependency boundary check (`npm run analyze:deps`):** Exit code `0` (0 unlisted/unused dependencies).
- **ESLint (`npm run lint -- --ignore-pattern 'dist-telegram/**'`):** Exit code `0` (0 errors, 0 warnings).
- **Production Vite build (`node node_modules/vite/bin/vite.js build --outDir ../../output/v51-after` & `vite build`):** Exit code `0` in `1.88s` (`ChartRenderer` chunk `546.44 kB` min / `187.00 kB` gzip; `index` `233.85 kB` min / `63.21 kB` gzip).
- **Full Vitest suite (`node node_modules/vitest/vitest.mjs run --maxWorkers=2`):** `270 passed (270)` test files, `2,084 passed (2,084)` tests in `129.64s`.
- **Playwright E2E (`v51-redesign.spec.js` + `excellence.spec.js` against local Vite preview):** `13 passed` (`3/3` in `v51-redesign.spec.js`, `10/10` in `excellence.spec.js`), `0` WCAG 2.2 AA Axe violations across tested `en/light/1440` and `km/dark/390` routes (`after/manifest.json`), `0` horizontal overflow across `[320, 375, 390, 430, 667, 768, 1024, 1440, 1920]` (`after/manifest.json` route load timings `413ms–1,170ms` vs baseline `readyMs` `1,424ms–1,641ms`; synthetic local preview fixtures).

---

## 7. Challenges & Next Actions for Codex

1. **Test file deltas adjusted for V5.1 contracts (challenge thoroughly):**
   - `DashboardFeature.test.jsx`: Scoped `getByText("250")` and `getByText("90")` queries to `.overview-metrics` because the new funnel chart renders numeric milestone cells in its accessible `<details><table>` fallback.
   - `VisualizationBoundary.test.js`: Added `features/dashboard/DashboardAnalytics.jsx` to the Dashboard-only importer allowlist.
   - `excellence.spec.js` & `studioNavigationActions.js`: Updated from deprecated `.studio-subsection` / `Focus section` modal selectors to `.studio-flat-group` flat continuous forms (Phase F) and `.kp-chart-canvas svg` `.first()` because Dashboard now renders multiple charts.
2. **Dark-mode CSS coverage on legacy utility cards:** Verify any rare conditional states inside `GuestsPage`, `BudgetPages`, and `ReportsPage` in real live-backend sessions under `:root[data-color-mode="dark"]`.
3. **Owner visual & asset review:** Owner attachments missing on this host must be visually compared by Codex/Owner before publication; do not treat automated checks as owner sign-off.
4. **Next actions for Codex:** Review full working tree (`git status`, `git diff`), audit V5.1 `evidence/v51/` screenshots side-by-side, verify live-backend / physical-mobile QA where applicable, and handle commit/release once authorized.
