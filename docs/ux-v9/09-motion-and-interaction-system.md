# Koupreng V9.0 — Motion & Interaction System

## Calibrated Atelier Motion Tokens (`atelier-tokens.css`)
- `--ka-dur-press: 95ms` for tactile button/chip press response.
- `--ka-dur-hover: 120ms` for subtle row, tab, and card hover transitions.
- `--ka-dur-tab: 180ms` for smooth navigation indicator and report tab switches.
- `--ka-dur-page: 140ms` for clean panel entry without blocking input.
- `--ka-dur-drawer: 240ms` for slide drawers and floating Studio surfaces.
- `--ka-dur-success: 280ms` for confirmation and status state transitions.

## Restraint & Accessibility Compliance
- Removed the continuous idle `animate-ping` pulse indicator from `/dev/api-monitor` (`MonitorOverview.jsx`), reserving live motion for user-triggered telemetry and chart updates.
- Preserved `prefers-reduced-motion` media rules across Login, Admin Shell, Report Center, API Monitor, and Creative Studio Stage 02 (`reducedMotionFallback`: `"instant"` | `"fade"`).
- Stage 02 `OpeningSettings` integrates direct playback controls and timeline scrubbing (`02 Opening` timeline drawer + `Full Journey` end-to-end guest preview).
