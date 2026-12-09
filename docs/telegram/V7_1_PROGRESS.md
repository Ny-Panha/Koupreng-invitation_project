# Koupreng Telegram V7.1 — Implementation progress

## Scope and preserved baseline

- Authorized source: `docs/prompts/KOUPRENG_V7.1_Telegram_UX_UI_Master_Prompt.md`, copied byte-for-byte from the supplied Downloads file (510 lines).
- Baseline branch: `main`; baseline HEAD: `7677fe6b`.
- Canonical `origin`: `KoeurngVireakk/Koupreng-invitation_project`; legacy remote has push disabled.
- Existing Telegram integration changes and concurrent frontend edits are preserved. The user authorized publishing only this task's changes to `origin/main` on 2026-11-29. Deployment, credential rotation and real financial transactions remain outside this publication.
- Existing webhook/menu settings are read first. Live replacement or BotFather mutations require the approval specified in the V7.1 prompt.
- Financial settlement stays disabled. Business fixtures use owned disposable MySQL schemas.
- The 27-phase UX program is context; the phases below belong to this separate Telegram V7.1 program.

## Phase ledger

The original phase ledger below is retained as an implementation checkpoint, not a production certification. The latest verification is recorded in [SECURITY_AND_TESTING.md](SECURITY_AND_TESTING.md): 244 keys per locale; full backend 639 passed / 113 skipped; isolated MySQL 86 passed; both focused frontend runs 16 passed; four route E2E tests passed. Both Mini Apps subsequently opened with genuine signed Telegram Desktop sessions. Fresh User/Admin `/start` replies and a scheduled QA daily report were observed. Computer Use recovered, then the user stopped it with Escape. Further interactive coverage and final session cleanup remain incomplete.

The reported startup failure was an applied V58 checksum mismatch. V58 was restored to its applied checksum `-1318392531`; callback SQL moved into additive V59. Local MySQL validated all 56 migrations at version 59 without `repair`, history edits or data resets. The old QA schema was retained unchanged and a fresh schema received only verified nonfinancial QA fixtures. No financial rows or pending outbox rows were transferred.

| Phase | Status | Evidence / outcome |
|---|---|---|
| 0 — Audit and baseline | COMPLETED | Python 108, backend 35, user frontend 7, admin frontend 9 passed; all service roots 200; both native `/help` replies observed in Telegram Desktop; sanitized before evidence |
| 1 — Research and parity inventory | COMPLETED | Official Telegram/UX references, source inventory and design collection applicability in `UX_UI_V7_1.md`; live group administrator prerequisite identified |
| 2 — Shared design and localization contracts | COMPLETED | 244 KM/EN keys, contextual native icons, four generated catalogs and shared React presentation; V58 and V59 validated in MySQL |
| 3 — Native presentation engine | IN PROGRESS | Persisted, user/bot-bound expiring callbacks, immediate ACK, edit/fallback, escaped HTML and localized icon menus implemented; MySQL command/callback regression exercised |
| 4 — User onboarding/events/templates/guests | IN PROGRESS | Scoped read projections, search/filter/pagination and existing editor handoffs implemented; full live journey awaits fresh account linking |
| 5 — User RSVP/plan/notifications/settings | IN PROGRESS | Read-only financial status, settings persistence, quiet hours/timezone, disconnect and localized navigation implemented |
| 6 — Admin command center | IN PROGRESS | Verified account plus DB ADMIN role and operator allowlist; private views for payments/review/evidence/reports/users/health; no settlement callbacks |
| 7 — Automations and reliability | IN PROGRESS | Dispatch-time templates, preference gates, quiet-hour deferral, stale event/report checks, owner HTTP 429 parsing and retry delay; existing payment rules retained |
| 8 — Localization and synchronization | IN PROGRESS | Backend account locale shared between native and Mini surfaces; unlinked per-bot preferences; strict Unicode/key/placeholder/icon checks |
| 9 — User Mini App | PARTIAL | Dedicated build and route; genuine signed Telegram Desktop launch observed; responsive browser matrix passed; complete physical mobile client journeys remain |
| 10 — Admin Mini App | PARTIAL | Separate signed identity and RBAC; genuine Telegram Desktop launch and authorized metrics observed; reviewed live screenshot retained |
| 11 — Mini App security and feature gates | COMPLETED locally | Bot-specific HMAC, freshness, duplicate-field rejection, nonce-bound exchange, durable short sessions and JWT scoping passed isolated MySQL regression; DATETIME(6) precision fixed |
| 12 — Hardening and performance | IN PROGRESS | Focused checks passing before latest edits; full security/scan/performance checks remain |
| 13 — Authorized live integration | PARTIAL | User approved temporary menus; both webhooks/menu buttons configured and verified without dropping updates; Admin group administrator status verified; genuine PayWay reception unproven |
| 14 — Visual QA and regression | PARTIAL | White-page proxy/asset/build defects and ngrok API interstitial fixed; 40 browser variants passed after contrast correction; native replies and genuine Mini launches observed; user stopped subsequent Computer Use |
| 15 — Startup guide and handover | PARTIAL | Both root launchers implemented; QA restart verified at 28080/25173/25174; known limitations and test failures documented; final overall webhook restoration remains pending |

## Current verification boundary

Historical live evidence in `docs/qa/telegram-live-2026-11-28.md` is retained, but does not count as a fresh V7.1 test run. Baseline inventory and raw local results are stored in ignored `.cache/telegram-v7.1/`. No secrets or raw Telegram initData belong in this document.

## Latest test evidence and discovered defects

- Focused backend run: 45 passed before later presentation changes. Later focused run: 33 passed, then icon/quiet-hour additions passed in their focused run.
- Isolated MySQL + payment regression initially: 77 passed. An expanded run failed on sub-microsecond session expiry rounding. Expiry was truncated to MySQL DATETIME(6) precision and reruns passed; the final expanded run passed **86/86**. Historical failures are not counted as passed runs.
- Mini App component tests: 11 passed per frontend before public-config refinement; User 11 passed again after that refinement. Fresh Admin rerun pending.
- Python worker + new gateway: 122 passed. Launcher/gateway targeted suite: 23 passed; two startup-race tests have since been added (7 launcher tests passed).
- Both lightweight Mini App production builds succeeded. The attempted combined multi-entry user build failed with a Rolldown allocation error; single-entry `--mode telegram` builds resolved the build path without changing the ordinary website build target.
- Startup tests found two races: ngrok API becomes available before its tunnel is published, and a stopped backend socket may remain briefly connectable. The launcher now waits for both conditions before proceeding.
- Both original launcher-captured webhook/menu settings were restored and verified during cleanup tests; owned services were stopped. These captures are distinct from the earlier V7.1 baseline snapshot, which must also be restored when the overall test session ends.
- Computer Use reset recovery failed with `failed to write kernel assets: The system cannot find the path specified. (os error 3)` through both available runtimes. Earlier baseline screenshots remain valid; fresh native/Mini client screenshots must not be fabricated.
