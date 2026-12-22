# STATE.md — Koupreng Invitation Project

## Last Session - IDE, 2026-12-22 14:40 ICT
- **Source:** Antigravity IDE (isolated worktree off `origin/feature/3d-templates-heritage-covers` at `a04b54f9`; live checkout untouched)
- **Summary:**
  - **Root Cause Fixed**: Android "Remove animations" ON triggers `prefers-reduced-motion: reduce`, which previously disabled `canRun3D`/`hasWebGL` and skipped both 3D templates to flat pages.
  - **AngkorSunrise3D** (`apps/frontend-user/src/features/templates/layouts/AngkorSunrise3D/`):
    - `AngkorSunrise3DLayout.jsx`, `AngkorSunrise3DStage.jsx`, `sunriseGeometry.js`: decoupled WebGL2 detection (`hasWebGL`/`canRun3D`) from `reducedMotion`; kept `data-fallback-reason` (`"none"` | `"forced"` | `"init-error"` | `"no-webgl2"`) and `data-ambient-motion="reduced"` / `data-dust-count="0"`; hid `goldDust` when reduced (`goldDust.visible = false`); switched reduced-motion rendering to on-demand single-frame updates (scroll, station jump, resize, GLB load, `onSignUpdated`) with instant camera pose snap (zero idle RAF loop, zero ambient motion); gate unmounts on open so `<h1>` renders once.
  - **KhmerGrandHall3D** (`apps/frontend-user/src/features/templates/layouts/KhmerGrandHall3D/`):
    - `KhmerGrandHall3DLayout.jsx`, `GrandHall3DStage.jsx`, `khmer-grand-hall-3d.css`: decoupled `hasWebGL`/`canRun3D` from `reducedMotion`; added `data-fallback-reason` (`"none"` | `"forced"` | `"init-error"` | `"no-webgl"`), `data-ambient-motion`, and `.is-reduced-motion` CSS override; opened directly into static 3D hall (`phase="glide"`, zero chandelier sway, zero curtain wait, zero idle RAF loop, on-demand static render); fixed real bug where `useEffect([phase])` re-ran `syncProgressFromScroll()` on `"glide" -> "tour"` and reset `targetProgressRef` to `0` on station dot jump; kept `<h1>` rendered once.
  - **Tests** (`AngkorSunrise3DLayout.test.jsx`, `KhmerGrandHall3DLayout.test.jsx`): updated and added assertions for static 3D reduced-motion (canvas present, `data-fallback-reason="none"`, zero recursive RAF loop, single `<h1>`), plus reduced-motion + WebGL-unavailable fallback and `init-error` logging.
- **Verification:**
  - ESLint (`--max-warnings=0`, both 3D layout dirs): `0` errors, `0` warnings.
  - Vitest (`AngkorSunrise3D/` + `KhmerGrandHall3D/`): **`36/36` passed** (`3` files: `AngkorSunrise3DLayout` `20/20`, `AngkorSunrise3DGalleryCarousel` `7/7`, `KhmerGrandHall3DLayout` `9/9`).
  - Build (`apps/frontend-user` `npm run build`): passed in `3.71s` post-rebase onto `c0e49e70` (pre-existing >500 kB chunk warning).
  - Playwright (`390x844`, Pixel 7 UA, `hasTouch: true`, `vite preview` `:4179`, verified pre-rebase on `a04b54f9` + static fix): `asr_reduced` (`fallbackReason="none"`, `dustCount="0"`, `templeSource="glb"`, `idleDiffPct=0`, `scrollDiffPct=98.7389%`, all 5 stations + `h1Count=1`, `0` errors), `asr_normal` (`dustCount="30"`, `idleDiffPct=90.1732%`, `scrollDiffPct=96.918%`, `0` errors), `kgh_reduced` (`fallbackReason="none"`, `idleDiffPct=0`, `scrollDiffPct=98.9835%`, all 5 stations + `h1Count=1`, `0` errors), `kgh_normal` (`idleDiffPct=0.0111%`, `scrollDiffPct=98.9738%`, `0` errors).
- **Unverified / Notes:**
  - Playwright `390x844` was not re-run after rebasing onto `c0e49e70` (`100dvh`/`visualViewport`/`safe-area-inset`); ESLint, Vitest (`36/36`), and `vite build` (`3.71s`) WERE re-run post-rebase and passed.
  - Real physical Pixel 7 phone retest with "Remove animations" ON/OFF (tested headless Chromium SwiftShader only).
  - Branch `main` was NOT merged and Render was NOT deployed.
  - Commit `d3d09c02` (`fix/khmer-grand-hall-3d-signs` in-world 3D signs) remains on its separate branch and will need this reduced-motion behavior ported when/if merged.
  - Live checkout `E:\Project\Koupreng-project` still holds unrelated uncommitted `dvh`/`visualViewport` and partial edits left untouched for safety.
- **Active Environment:**
  - Frontend Admin: `http://localhost:5174`
  - Frontend User: `http://localhost:5173`
  - Backend API: `http://localhost:8080`
- **Next Steps:**
  - Ask Nha before merging `feature/3d-templates-heritage-covers` into `main` or deploying Render; retest real Pixel 7 with "Remove animations" ON; reconcile live checkout working tree and port static 3D reduced-motion onto `fix/khmer-grand-hall-3d-signs` (`d3d09c02`) if merging it later.

## Previous Sessions

### 2026-10-23T01:28:00+07:00
- **Source:** Antigravity IDE (Replaced Out-of-Scope Restaurant "On The Pass" Grid with Authentic Wedding "Recent Invitations" Component)
- **Summary:**
  - **Removed Restaurant Pass Mockup**:
    1. Eliminated `LiveServicePassGrid.jsx` which was an out-of-domain restaurant KDS / kitchen pass mockup with fake items (`#INV-1061`, pastel food tickets) and unclickable buttons.
    2. Created [RecentInvitationsCard.jsx](file:///c:/Users/nhastar/Desktop/Project/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/dashboard/components/RecentInvitationsCard.jsx) tailored specifically to digital wedding invitations.
    3. Displayed real invitations from backend `data.recentInvitations` with fallback sample previews, showing bride/groom names, template name, owner, event date, and published/draft status.
    4. Added working navigation links: `+` directs to `/templates/new` and `↗` / `View` directs to `/templates`.
    5. Updated [AdminDashboardPage.jsx](file:///c:/Users/nhastar/Desktop/Project/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/dashboard/AdminDashboardPage.jsx) header and section labels to match ("Revenue Trend & Recent Invitations" / "និន្នាការចំណូល និងធៀបការថ្មីៗ").
  - **Verified Quality**:
    - `npm run build` in `apps/frontend-admin` passed in 2.98s.
    - All 19 test files (116 tests) passed in Vitest with 0 failures.
- **Active Environment:**
  - Frontend Admin: `http://localhost:5174`
  - Frontend User: `http://localhost:5173`
  - Backend API: `http://localhost:8080`
- **Next Steps:**
  - User to refresh (`Ctrl + Shift + R`) the Admin dashboard at `http://localhost:5174` to view the new luxury Recent Invitations board.



### Earlier Sessions
  - **Resolved all 15 Git Merge Conflicts caused by auto-stash pop**:
    1. `apps/frontend-user/src/app/routes/InvitationScopedRedirect.jsx`: Restored canonical routing from `main` (removed conflict markers, fixed Vite 500 error).
    2. Checked out `--ours` for all 14 `apps/frontend-user` conflicted modules (`GuestsPage.jsx`, `GuestFilters.jsx`, `GuestTable.jsx`, `ExpensesPage.css`, `ExpenseFormModal.jsx`, `useExpenses.js`, `expenses.test.jsx`, `GiftsFeature.css`, `GiftsFeature.jsx`, `gifts.test.jsx`, `SubscriptionPackagesPage.jsx`, `SubscriptionPackagesPage.css`, `messagesDictionary.js`).
    3. `scripts/maintenance/dev/dev.ps1`: Resolved conflict to support both native Windows Java and WSL Java 25 runtime fallback.
    4. Verified Vite production bundle: `npm run build` in `apps/frontend-user` passed in 2.14s with 0 errors.
    5. Verified Vitest suite: 9 test files / 45 tests in `src/features/guests` and `src/features/expenses` passed cleanly.

  - **Implemented Phase 3 — Full Interleave: Modular Block CMS**:
    1. **Branch**: Active on `feature/block-cms`.
    2. **Frontend User (`apps/frontend-user`)**:
       - Added `LEGACY_SECTION: 'LEGACY_SECTION'` to `blockTypes.js`.
       - Created [LegacySectionBlock.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-user/src/features/templates/blocks/LegacySectionBlock.jsx) mapping all 11 legacy sections:
         * `family` → `TemplateCouple`
         * `invitation` → `TemplateMessage`
         * `countdown` → `TemplateCountdown`
         * `schedule` → `TemplateSchedule`
         * `map` → `TemplateVenue`
         * `gallery` → `TemplateGallery`
         * `story` → `TemplateStory` (returns `null` when `!content.story?.length`)
         * `gift` → `TemplateGift`
         * `dressCode` → `TemplateDressCode`
         * `faq` → `TemplateFaq`
         * `rsvp` → replicates `TemplateExperience` RSVP children wrapper / `TemplateRsvp`
         * `hero` → `TemplateHero` (kept for completeness)
         * `party` → dev warning + `null` (no component exists)
         * Respects `enabled !== false` and `content.enabledSections[sectionKey] !== false`.
       - Registered `LEGACY_SECTION` in [blockRegistry.js](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-user/src/features/templates/blocks/blockRegistry.js) and exported via [index.js](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-user/src/features/templates/blocks/index.js).
       - Added optional `blockProps = {}` to [DynamicTemplateRenderer.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-user/src/features/templates/blocks/DynamicTemplateRenderer.jsx).
       - Updated [TemplateExperience.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-user/src/features/templates/experience/TemplateExperience.jsx):
         * Computed `unifiedMode = customSections.some(b => b?.type === 'LEGACY_SECTION')`.
         * In unified mode: `TemplateHero` renders fixed first, followed by `<DynamicTemplateRenderer>` with `customSections`, followed by `TemplateFooter`.
         * Derived `TemplateQuickNav` enabled sections from present legacy sections in the unified array.
         * Retained zero-regression hardcoded fallback for templates without sections, and Phase-2 append behavior for dedicated monolithic layouts (e.g. `KhmerCelestial`).
       - Unit tests:
         * Created [LegacySectionBlock.test.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-user/src/features/templates/blocks/LegacySectionBlock.test.jsx) (15 tests passing).
         * Extended [TemplateExperience.test.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-user/src/features/templates/experience/TemplateExperience.test.jsx) with unified interleave test suite (24 tests passing).
         * All 103 tests in `src/features/templates` passed.
         * `npm run build` passed cleanly.
    3. **Frontend Admin (`apps/frontend-admin`)**:
       - Extracted reusable editors to [BlockEditors.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/templates/components/BlockEditors.jsx) (`ImageUploaderInput`, `CustomImageBlockEditor`, `CustomTextBlockEditor`, `ShowcaseBlockEditor`, `UniversalBlockEditor`).
       - Refactored [TemplateBlocksManager.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/templates/components/TemplateBlocksManager.jsx) to share `UniversalBlockEditor`.
       - Extended [blockHelpers.js](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/templates/components/blockHelpers.js):
         * Added `CMS_BLOCK_TYPES.LEGACY_SECTION`, `DEFAULT_SECTION_KEYS`.
         * `buildUnifiedSections({ sectionOrder, enabledSections, customBlocks })`.
         * `parseUnifiedSections(sections, savedSectionOrder, savedEnabledSections)` handling 3 cases: unified, Phase-2 migration, and absent/default.
         * `moveUnifiedItem(list, index, dir)`.
         * `toggleUnifiedSectionEnabled(list, id)`.
         * Updated `validateBlocks` for $\le 30$ total items and valid legacy section keys.
       - Extended [blockHelpers.test.js](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/templates/components/blockHelpers.test.js) (25 tests passing).
       - Created [TemplateUnifiedSectionsManager.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/templates/components/TemplateUnifiedSectionsManager.jsx):
         * Unified ordered list with up/down arrows, eye visibility toggle, and tab jumping for legacy sections.
         * Palette buttons at top (`+ Image`, `+ Text`, `+ Cinematic Scroll`) inserting at end of list.
         * Collapsible inline editors for custom blocks.
       - Integrated in [AdminTemplateEditFeature.jsx](file:///home/kali/Desktop/Koupreng-invitation_project-backup/apps/frontend-admin/src/features/templates/AdminTemplateEditFeature.jsx):
         * Single state `unifiedSections`.
         * Live sync sends `sections: unifiedSections`, `sectionOrder`, and `enabledSections`.
         * Save validates items and saves `sections: unifiedSections` plus backward-compatible `sectionOrder` and `enabledSections`.
         * Load parses description via `parseUnifiedSections`.
       - All 74 tests in `apps/frontend-admin` passed.
       - `npm run build` passed cleanly.

## Active Environment
- Branch: `feature/block-cms`
- Frontend User UI: `http://localhost:5173`
- Frontend Admin UI: `http://localhost:5174`
- Backend API: `http://localhost:8080`

## Latest Features Added (2026-10-05)
- Drag-and-Drop: Mouse grab handle with `@dnd-kit/core` and `@dnd-kit/sortable`
- Delete Section: Trash icon on every section (both legacy and custom CMS blocks)
- Clear All: `🗑️ សម្អាតទាំងអស់` button to clear default sections completely
- Add Legacy Section: `+ ផ្នែកធៀបការ (+ Section)` dropdown picker to re-add deleted legacy sections
- Cinematic Scroll starter data: 3 dark luxury sample cards pre-populated with images so new blocks show immediately in simulator

## Next Steps
- Admin tests drag-and-drop & deleting defaults in `http://localhost:5174/templates/new`.
- Verify live mobile preview responsiveness.

