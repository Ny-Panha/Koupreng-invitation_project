# Koupreng V9.0 — Creative Studio Experience

## Single Authoritative Studio Workbench
- Removed the unreferenced legacy `AdminTemplateEditFeature.jsx`; `/templates/:templateId` and `/templates/new` route exclusively to `CreativeStudio.jsx`.
- Preserved the single-document Multi-Stage Invitation Composer (`01 Cover`, `02 Opening Animation`, `03 Invitation Content`) on a unified template draft, publication lifecycle, and guest preview URL (`16-studio-light.png`, `16b-studio-stage02.png`, `16c-studio-overview.png`).

## V9.0 Workflow Enhancements (`CreativeStudio.jsx`, `creative-studio.css`)
- **Stage 02 One-Click Opening Motion Presets (`OpeningSettings`)**: Added `Ceremonial Gate`, `Silk Fade`, and `Royal Bloom` presets (constrained strictly to `contract.openingStyles`, `contract.openingCoverExits`, `contract.openingContentEntrances`, `contract.openingParticles`, and `contract.openingEasings`) for single-click motion configuration.
- **Floating Contextual Selection Toolbar (`.cs-selection-bar`)**: When selecting a component in Focus edit mode, a compact floating bottom-center dock provides quick `Align Left / Center / Right` (when permitted by `contract.styles.align`), `Move up`, `Move down`, `Duplicate`, `Delete`, and `Deselect`.
- **Keyboard Shortcuts & Centered Shortcuts Modal (`AdminModal`)**:
  - Added working Studio shortcuts (`Ctrl/Cmd+S` save draft, `Ctrl/Cmd+Z` / `Ctrl/Cmd+Y` undo/redo, `Ctrl/Cmd+C` / `Ctrl/Cmd+V` copy/paste, `Delete`/`Backspace` remove selection with structural confirmation guard, `Space` toggle Stage 02 motion preview, `Esc` clear selection, `?` toggle modal).
  - Toolbar shortcut icon opens the centered `Keyboard shortcuts` `AdminModal` (`deltaX: 0, deltaY: 0`).
- **Header Polish**: Widened `.cs-title` flex basis (`flex: 1 1 200px`) so long template names (`Royal Botanical Heritage`) read clearly at `1440px` without clipping.
