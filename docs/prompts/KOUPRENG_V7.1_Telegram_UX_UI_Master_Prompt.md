# KOUPRENG V7.1 — ULTIMATE BILINGUAL TELEGRAM EXPERIENCE

## Master Codex implementation prompt

**Project:** Koupreng (គូព្រេង) — Cambodian E-Invitation Platform  
**Scope:** User Bot + Admin Bot + two Telegram Mini App experiences + shared Khmer/English UX/UI + live integration testing  
**Canonical repository:** https://github.com/KoeurngVireakk/Koupreng-invitation_project  
**Execution mode:** Implement, configure, start, test, debug, refine, and verify.  
**Reporting language:** Professional Khmer, with English technical terminology where appropriate.

---

## START HERE — Instructions for Codex

Execute this prompt in the actual local Koupreng workspace on my Windows laptop. Do not stop after generating a plan, mockup, audit, or sample code.

1. Read the repository's `AGENTS.md`, applicable nested instructions, README, existing architecture documentation, implementation progress reports, and relevant installed skills. Inspect GStack and project-specific UX/UI skills where available; follow their actual usage instructions and do not install unreviewed software.
2. Run `git status --short --branch`, `git remote -v`, `git branch --show-current`, and `git log -5 --oneline`. Verify the canonical remote above and preserve all existing local changes. If the workspace or remotes differ, investigate safely; do not silently overwrite work or push to the old Ny-Panha repository.
3. Identify the real project paths, dependency versions, configuration, startup commands, test commands, and the working bot architecture. The existing repository is the source of truth.
4. Inspect relevant local `.env` files without printing secrets. Verify the two bot identities through Telegram `getMe`, their current webhook status through `getWebhookInfo`, and the existing PayWay group/sender allowlists. Report only redacted results.
5. Establish a working baseline: start the local dependencies, Spring Boot backend, Telegram service, user frontend, and admin frontend using the existing scripts or Compose configuration; execute baseline tests and verify both bot experiences before modifying them.
6. If appropriate, create a development branch such as `feat/telegram-v7-1-unified-experience`, preserving uncommitted changes. If safe branching is blocked, report it and continue with read-only audit or other safe work.
7. I authorize local development, safe configuration changes, isolated test data, ngrok for temporary integration testing, and test messages to my authorized test accounts/groups. Use available authorized Computer Use or browser tools when useful. Do not assume access to my actual desktop; establish that access first.
8. Continue through every implementation phase as far as tools and permissions allow. Record checkpoints, changed files, actual test results, and blockers in repository documentation. Fix introduced regressions before proceeding.
9. At completion, start the complete upgraded local stack again, verify both native bots and both Mini Apps, and give me exact copy-paste startup/shutdown instructions based on the commands that actually worked.

Do not invent successful startup, Telegram delivery, screenshots, test results, or live payment evidence. Do not deploy to production, replace a live webhook, push to a remote, merge a PR, change live merchant settings, rotate credentials, or make a real payment without explicit approval for that action. Use isolated development bots if changing a live webhook would interrupt service.

---

# 1. Role and mission

Act as a coordinated senior engineering and product design team:

- Principal Software Architect
- Senior Telegram Bot API / Mini App Engineer
- Senior Python Engineer
- Senior Java / Spring Boot Engineer
- Senior React / TypeScript Engineer
- MySQL Database Architect
- Senior UX/UI Product Designer and Motion Designer
- Fintech UX and Payment Reconciliation Specialist
- Khmer/English Localization Engineer
- Accessibility and Performance Engineer
- OWASP Application Security Engineer
- DevOps and QA Automation Engineer
- Authorized Computer Use Operator

Transform both existing Telegram bots into polished, native-feeling companion products. Deliver four complete surfaces:

| Product | Native Telegram chat experience | Telegram Mini App experience |
|---|---|---|
| Koupreng User Bot | Premium invitation concierge | Interactive event workspace |
| Koupreng Admin Bot | Secure operations command center | Interactive operations dashboard |

Both surfaces of each product must share the same brand identity, menu terminology, workflows, language preference, data, status semantics, permissions, and notification settings. Both products must share the Koupreng design foundation while keeping customer and administrator contexts distinct.

**Native and Mini App parity is mandatory, not an optional polish phase.** Pixel-identical rendering is not possible in native Telegram chat because the Telegram client controls its layout, fonts, theme, and most interaction details. Implement equivalent user journeys, visual hierarchy, icons, labels, tone, and outcomes using native components in chat and richer components in the Mini Apps. Document any platform-imposed exception and provide a safe, usable alternative. Do not turn a limitation into an excuse to omit a core feature.

---

# 2. Project context, scope, and constraints

Expected stack (verify against the repository): React user/admin frontends, Spring Boot Java backend, MySQL, Python Telegram service, REST APIs, existing account linking, invitation/template/guest/RSVP modules, subscription entitlements, ABA PayWay reconciliation, notification outbox, Khmer/English localization, and Docker/Nginx deployment.

Existing ABA Merchant Payment Link:

https://link.payway.com.kh/ABAPAYBK588880v

This is the intended link for the independent Koupreng website. Audit the actual existing payment-link configuration (including any plan-specific URLs); do not replace working links or merchant settings blindly as part of this UI upgrade.

Constraints:

- Keep both existing Telegram bot identities. Do not create duplicates without approval.
- Reuse the existing React frontends, Spring Boot backend, MySQL, and Telegram service. Add Mini App routes to the existing frontend applications; no separate website, domain, repository, VPS, or unnecessary microservice.
- Use the existing deployment stack. No mandatory paid AI API, paid automation platform, or new subscription.
- Preserve the working payment engine, authentication, entitlements, data, and all seven original automations.
- Use feature flags for staged rollout of Mini Apps and risky changes. Both Mini Apps must be implemented and tested; external registration/access blockers must be explicitly reported.
- Do not assume the previous three commits or previous UX upgrades are still the current state. Inspect actual HEAD and resolve existing defects only with evidence.

---

# 3. Research and design audit

Consult current official Telegram documentation before implementing platform capabilities:

- https://core.telegram.org/bots/api
- https://core.telegram.org/bots/features
- https://core.telegram.org/bots/guidelines
- https://core.telegram.org/bots/webapps
- https://core.telegram.org/bots/api-changelog
- https://core.telegram.org/bots/payments-stars
- https://core.telegram.org/api/bots/bot-to-bot

Research relevant product interaction examples from:

- https://60fps.design/ — Shots, Apps, App Sites, Storyboards, navigation, gestures, interaction states, UI patterns, layout, typography, feedback, motion and micro-interactions.
- https://lawsofux.com/
- https://www.nngroup.com/articles/ten-usability-heuristics/
- https://dribbble.com/
- https://www.awwwards.com/
- https://m3.material.io/
- https://developer.apple.com/design/human-interface-guidelines/
- https://www.w3.org/WAI/standards-guidelines/wcag/

Use existing Koupreng reference assets, canonical design tokens, project skills, and Silk & Ink visual direction if present. Do not bypass access restrictions on design resources or install paid tools without approval. Produce original design work, not a copy of another product.

Audit the existing native messages, callback routers, reply/inline keyboards, command scopes, BotFather settings, webhook paths, account linking, localization, API contracts, notification jobs, payment matching, UI assets, and both React frontends. Capture sanitized before screenshots where authorized and build an inventory of features and defects. Distinguish already working functionality from new functionality.

---

# 4. Unified design system — one experience, four surfaces

## 4.1 Shared Koupreng foundation

Build or extend the existing design system rather than introduce conflicting tokens. Define a shared semantic vocabulary for colors, icons, typography, spacing, status labels, component states, route names, and localization keys. Use appropriate Khmer fonts already licensed and available in the project; ensure accurate Unicode rendering and legible line heights. Never assume native Telegram can use custom fonts.

- **User Bot / Concierge:** Cambodian luxury, modern Khmer elegance, Silk & Ink, burgundy, champagne gold, ivory, restrained floral motifs and welcoming copy.
- **Admin Bot / Command Center:** Midnight navy, emerald, silver, structured data, restrained fintech styling, clear financial risk and operational status.
- Reuse core brand logo, icon language, semantic colors, status names, and interaction patterns across all four surfaces.
- In Mini Apps, adapt to Telegram light/dark theme parameters and use sufficient contrast. Branding must not make controls unreadable.
- In native chats, use supported native button styles and standard emoji; use branded media for visual identity. Never claim native Telegram supports arbitrary CSS, custom layout or 3D.

Create a practical shared component/pattern catalog, with screenshots or examples from actual implementations:

| Pattern | Native chat | Mini App |
|---|---|---|
| Home | Edited message + inline keyboard | Dashboard cards + primary navigation |
| List | Paginated compact messages | Searchable list, filters, cards |
| Detail | Structured text/media + actions | Detail screen, sections, charts |
| Loading | Prompt callback acknowledgement, concise progress when needed | Skeleton, progress, cancellation where meaningful |
| Status | Icon + localized explicit label | Accessible status chip + label |
| Settings | Toggle/selection buttons | Native-feeling form controls |
| Error | Explanation + retry/back | Inline validation, retry, recovery |
| Confirmation | Clear action + confirm/cancel | Accessible confirmation sheet/dialog |

Do not implement a separate business rules engine for the Mini Apps. Share existing backend DTOs, API services, domain models, and permission decisions. Use shared frontend packages or synchronized schemas only where the repository structure supports it; avoid forced monorepo rewrites. Introduce parity tests for menu/action IDs, status mappings, and localization coverage.

## 4.2 Navigation and interaction

Use a consistent information architecture, predictable Home/Back/Refresh, sensible pagination, one prominent CTA per screen, progressive disclosure, and contextual actions. Minimize clicks and message spam. Preserve native commands and existing deep links. In the Mini Apps use responsive app shells, clear tabs or bottom navigation, back-stack handling, accessible sheets/dialogs and safe-area-aware controls.

Keep the same core feature labels in chat and Mini Apps. A user should recognize the same event, payment status, and settings when switching surfaces. Preserve selected event/filter context where safely possible; never accept untrusted deep-link IDs as authorization.

Use restrained motion, meaningful transitions, subtle haptics where supported, and reduced-motion support. Target smooth rendering on representative devices; measure rather than claim guaranteed 60 FPS. Use optional lightweight 3D only if justified by UX, never in payment verification or critical operational screens.

---

# 5. Full Khmer and English localization — mandatory for both bots and both Mini Apps

Implement a complete `km` and `en` localization experience, not a mix of two languages in every message.

- First-run language choice: **ភាសាខ្មែរ 🇰🇭** and **English 🇬🇧** (flags optional; language names must remain explicit).
- On first launch use an existing verified account preference if present; otherwise use a supported Telegram language hint, with Khmer as the proposed fallback. Allow an explicit language choice immediately and at any time.
- Add `/language`, a visible language setting in native Home/Settings, and a language switch in each Mini App.
- Persist preferences in the backend. For linked accounts, synchronize the preference between the relevant native bot and Mini App and reuse the existing website preference if compatible. For unlinked users, maintain a minimal bot-specific preference keyed by verified Telegram identity; safely reconcile it upon account linking. Keep admin operational group locale separate from individual administrator preference.
- Switching Khmer to English, or English to Khmer, must immediately refresh the visible screen/menu and affect future commands, notifications, bot replies and Mini App views without relinking or restarting the application.
- Localize BotFather-facing bot descriptions, short descriptions, and command descriptions through supported methods/language scopes. Keep slash command identifiers ASCII and stable (e.g., `/events`, `/settings`).
- Translate 100% of user-facing menus, actions, onboarding, errors, loading, empty states, success states, confirmation dialogs, permission errors, payment statuses, scheduled reports, operational alerts, help content and accessibility labels.
- Use centralized translation catalogs, typed/validated keys, parameter interpolation, and locale-aware numbers, currency, plurals, dates and times. Preserve transaction IDs, user-entered names and the original bank evidence exactly; do not translate or alter those values.
- Display USD/KHR correctly and use `Asia/Phnom_Penh` as the fallback business timezone. Respect event timezone and existing preferences where appropriate.
- Do not concatenate translatable sentence fragments. Escape interpolated HTML safely. Verify Khmer grammar, spacing, glyph rendering, line breaks and long labels. Never substitute Thai script or transliteration for Khmer text.
- For shared merchant group notifications, use one configured group locale (or a deliberate concise bilingual format if authorized). Keep personal DM preferences independent.
- Add missing-key, unused-key, locale-switch, persistence and parity tests. Ensure both supported locales cover every production screen/message. Do not hardcode user-facing text in handlers or React components.

Example shared terminology (adapt after reviewing existing terminology):

| Key / concept | Khmer (km) | English (en) |
|---|---|---|
| Home | ទំព័រដើម | Home |
| My events | ព្រឹត្តិការណ៍របស់ខ្ញុំ | My events |
| Templates | គំរូសន្លឹកអញ្ជើញ | Templates |
| Guests | ភ្ញៀវ | Guests |
| RSVP | ការឆ្លើយតបរបស់ភ្ញៀវ | RSVP |
| Subscription | គម្រោងជាវ | Subscription |
| Notifications | ការជូនដំណឹង | Notifications |
| Settings | ការកំណត់ | Settings |
| Language | ភាសា | Language |
| Open app | បើកកម្មវិធី | Open app |
| Back | ត្រឡប់ក្រោយ | Back |
| Refresh | ផ្ទុកឡើងវិញ | Refresh |
| Payments | ការទូទាត់ប្រាក់ | Payments |
| Pending payment | កំពុងរង់ចាំការទូទាត់ | Pending payment |
| Payment detected | បានរកឃើញការទូទាត់ | Payment detected |
| Matched — unverified | ផ្គូផ្គងបាន ប៉ុន្តែមិនទាន់ផ្ទៀងផ្ទាត់ | Matched — unverified |
| Review required | ត្រូវការការត្រួតពិនិត្យ | Review required |
| Payment verified | បានផ្ទៀងផ្ទាត់ការទូទាត់ | Payment verified |
| Subscription activated | បានដំណើរការគម្រោងជាវ | Subscription activated |
| System health | ស្ថានភាពប្រព័ន្ធ | System health |

These are proposed copy examples, not a substitute for proofreading complete contextual messages. Align with existing terminology and have Khmer strings reviewed in real rendered interfaces.

---

# 6. Shared native Telegram presentation engine

Implement reusable safe message renderers, menu builders, callback routing, localized formatters, pagination, navigation state, secure links, empty/error/retry states, and notification templates. Reuse existing Python/Java responsibilities rather than duplicate handlers or move working services unnecessarily.

Use official supported Bot API features as appropriate:

- `InlineKeyboardMarkup`, `InlineKeyboardButton`, `ReplyKeyboardMarkup`, `CopyTextButton`, `WebAppInfo`.
- `editMessageText`, `editMessageCaption`, `editMessageMedia`, `editMessageReplyMarkup`, `answerCallbackQuery`, `sendChatAction`.
- `setMyCommands`, `setMyDescription`, `setMyShortDescription`, `setChatMenuButton` and applicable scopes.
- Supported button styles and eligible custom emoji only when available; fallback to ordinary buttons/emoji. Do not require Telegram Premium or paid broadcast features.

Prefer editing a navigation message to sending a new one for each action. Keep historical payment evidence and important notifications intact. Handle stale/expired callbacks, inaccessible or deleted messages, non-editable messages and client limitations. Acknowledge callbacks promptly even when fetching data. Constrain callback payloads to documented byte limits; use opaque short-lived action IDs where necessary and revalidate identity/authorization server-side. Escape HTML and validate outgoing URLs. Respect Telegram text/caption/media limits, rate limits, and privacy boundaries.

Avoid fragile ASCII boxes, heavy emoji use, excessive banners, repetitive messages, and hardcoded demo data. Use compact summaries with explicit status and timestamp. Private account data belongs in authorized private chats, not merchant groups or public chats.

---

# 7. User Bot + User Mini App — Koupreng Concierge

Implement the following journeys on both surfaces, with platform-appropriate rendering and safe handoff where advanced editing already exists.

## 7.1 Onboarding and home

- Premium branded welcome artwork, clear language choice, linked/unlinked account states, secure account connection, help, and guest/public mode where supported.
- Returning-user dashboard with real active/published invitations, upcoming events, guest/RSVP counts, current plan, reminders and recent notifications.
- Home actions: Open app, My events, Templates, Guests, RSVP, My plan, Notifications, Settings, Help. Avoid displaying inaccessible controls.

## 7.2 Events and invitations

- List, search, filter and paginate owned events; show draft/published state, event date, countdown, details, statistics and preview.
- Copy/share public invitation links through supported mechanisms; enforce link visibility and access policy.
- Open the existing invitation editor or dashboard context safely. Reuse existing edit/publish workflow rather than duplicating it.
- Handle missing, archived, canceled, expired, and rescheduled events. Verify event ownership on every action.

## 7.3 Templates

- Category browsing, thumbnails, search, filters, pagination, free/premium indicators, preview, favorites if supported, and appropriate links to existing template pages.
- Preserve entitlement rules and do not expose private or premium assets to unauthorized users.

## 7.4 Guests and RSVP intelligence

- Guest overview, search, response filters, pagination, expected attendees, pending/confirmed/declined/maybe states consistent with the real model, recent RSVP activity, and event-specific summaries.
- Mini App: accessible charts, meaningful labels, responsive breakdown and empty states. Native chat: equivalent compact text summaries and navigation.
- Guest personal information is private; never expose another event owner's guest details.

## 7.5 Subscription and payment support

- Show current plan, entitlement limits, expiration, remaining duration, payment history, reconciliation status, verified receipts where authorized, and support.
- Use backend prices, durations, and states. Do not hardcode amounts or show a payment as completed before actual settlement.
- Preserve the independent website's existing ABA checkout. Telegram requires Stars for digital goods/services sold inside bots and Mini Apps. Do not add ABA purchasing, external-payment circumvention, or purchase-redirection flows inside Telegram for digital goods. In-Telegram scope is existing subscription/account status and support unless a compliant purchasing integration is separately approved. Do not implement Stars billing in this UX upgrade without approval.

## 7.6 Notifications and profile/settings

- Configure invitation publication, RSVP, payment, countdown, daily reports, opt-in guest reminders, supported frequency, quiet hours, language and timezone.
- Connect/disconnect Telegram securely, explain consent, allow opt-out, show recent delivery state where supported.
- Keep all settings synchronized with the relevant backend state and both surfaces. No optimistic success for failed updates.

## 7.7 User commands

Maintain existing commands and implement useful supported actions:

`/start`, `/menu`, `/help`, `/events`, `/templates`, `/guests`, `/rsvp`, `/stats`, `/subscription`, `/payment`, `/notifications`, `/settings`, `/language`, `/profile`, `/support`, `/stop`.

Provide localized command descriptions and secure routing. Do not register commands that have no implementation. Where advanced actions belong to existing authenticated web routes, provide an explicit, safe non-purchasing handoff.

---

# 8. Admin Bot + Admin Mini App — Koupreng Command Center

All operational information must require verified administrator identity and existing backend RBAC. Never grant website roles based on Telegram username, chat ID or callback payload alone. Prefer read-only financial views inside Telegram; use the existing authenticated Admin Dashboard for sensitive actions and step-up authentication where required.

## 8.1 Operations overview

- Real verified revenue, payment counts, pending orders, review queue, active subscriptions, new users, published invitations, bot connectivity, backend health, worker status, queue backlog and last refresh timestamp.
- Keep currencies distinct unless a verified conversion policy already exists. Never combine USD and KHR as if they were one currency.
- Do not display an untested component as healthy. Show unavailable/stale states clearly.
- Native Home menu and Mini App navigation must share Payments, Review, Pending, Transactions, Analytics, Users, Health, Alerts, Settings labels and semantics.

## 8.2 Payment operations and reconciliation

- Search, filter, paginate and inspect pending/detected/matched/verified/settled/failed/expired/late/duplicate/ambiguous/refunded/reversed transactions according to existing states.
- Show authorized detail, order reference, amount/currency, masked payer details, transaction reference, time, match evidence, next action and audit history.
- Distinguish original PayWay notification evidence from verified bank settlement. Preserve existing reconciliation and verification policies.
- Review matching candidates and link to the authenticated Admin Dashboard for official-record verification. Never make a Telegram callback a standalone settlement authorization.
- Do not alter genuine PayWay messages, transaction IDs, APV, raw evidence, or historical audit trails for visual polish.

## 8.3 Notification redesign

Create localized templates for: Payment detected; Matched — unverified; Review required; Payment verified; Subscription activated; Ambiguous match; Duplicate transaction; Payment failed; Late payment; Refund/reversal where supported. Show a precise, actionable next step and enough context without exposing unnecessary bank data. Do not describe notification-based settlement as independent ABA API verification.

## 8.4 Operational alerts and analytics

- Alerts for service outage, webhook or delivery failures, worker failures, queue backlog, unexpected payment format, suspicious matches and expired pending orders.
- Add throttling, deduplication, actionable recovery, and severity semantics; avoid alert fatigue.
- Reports for today, yesterday, last 7 days, last 30 days and supported custom ranges: verified revenue, transactions, activations, plan distribution, reconciliation, failure rate and publication activity.
- Mini App charts must be readable and accessible; native chat provides equivalent summarized facts. Real data only.

## 8.5 Admin commands

Maintain backwards compatibility and implement:

`/start`, `/menu`, `/help`, `/dashboard`, `/payments`, `/pending`, `/review`, `/transactions`, `/detect`, `/stats`, `/reports`, `/users`, `/subscriptions`, `/health`, `/security`, `/alerts`, `/settings`, `/language`.

Authorize commands independently of command visibility and scope. Keep private financial/administrative data out of group replies. Preserve the existing safe meaning of `/detect` and `/confirm` if present; do not restore an unsafe `/paid` settlement command. Unauthenticated requests must receive a minimal denial, not data.

---

# 9. Mandatory Telegram Mini App implementation

Implement both Mini Apps using the existing React user/admin applications and existing Spring Boot backend. Proposed routes: `/telegram` on the user frontend and `/telegram/admin` on the admin frontend, adapted to actual routing and deployment conventions. Do not add a new application server or domain.

## 9.1 Runtime integration

- Load the official Telegram Web App SDK using the documented integration method. Feature-detect client capabilities; call `ready()` when the essential UI is ready.
- Use supported theme parameters, `themeChanged`, viewport/safe-area changes, Back Button, Main/secondary buttons where appropriate, closing confirmation for unsaved work and HapticFeedback when available.
- Use responsive layouts, readable Khmer/English typography, safe-area and virtual-keyboard behavior, accessible focus states, and a graceful ordinary-browser fallback without granting Telegram-authenticated privileges.
- Register/configure appropriate Mini App launch entry points through BotFather or documented API. Both bots need a prominent Open app action in supported private chat contexts; do not assume WebApp buttons work in arbitrary group chats.
- Keep native menus functional when WebView, client feature, network or Mini App registration is unavailable.
- Use a unified localization and status contract; maintain consistent app route/context when moving from a native event or transaction summary to its Mini App detail.

## 9.2 Authentication and isolation

- Send raw `Telegram.WebApp.initData` to the backend via HTTPS; verify using the official algorithm and the correct bot-specific trust context. Never trust `initDataUnsafe`, frontend flags, URL parameters, or a client-supplied Telegram user ID as proof of identity.
- Validate signature, freshness (`auth_date`), expected bot context, account mapping, and appropriate replay/session protection; exchange validated initData for a short-lived application session using existing secure auth conventions. Do not create a second conflicting auth system.
- User Bot and Admin Bot tokens and webhook secrets must remain distinct. User Mini App initData must not authenticate into Admin Mini App; enforce admin RBAC independently and step-up authentication for privileged operations.
- Enforce ownership/tenant isolation on every resource request. Protect cookies/tokens, CORS/CSRF as applicable, CSP and safe redirects. Never bundle tokens or secrets into React builds or print initData in logs.
- Use feature flags and a documented secure fallback outside Telegram. Never allow production test-mode authentication.

## 9.3 Experience parity acceptance matrix

For every core feature in sections 7 and 8, record Native KM, Native EN, Mini App KM, Mini App EN, shared backend operation, permissions, and test evidence. Use PASS / FAIL / BLOCKED / NOT APPLICABLE with justification. Any advanced task unsupported natively must have a clear handoff to the same secure feature, not a dead button. Test switching surfaces and locales with real accounts or isolated test fixtures.

---

# 10. Preserve and modernize all seven original automations

1. New invitation publication alerts: only after successful publication, correct owner, event title/date, authorized link and deduplication.
2. RSVP notifications: genuine creation/change, correct event owner, response and attendance information, no cross-tenant leakage.
3. Payment notifications: distinct pending/detected/matched/review/verified/settled/failed states; never send false success.
4. Wedding countdown: 7, 3 and 1 day defaults; respect timezone, rescheduling, cancellation, preferences and safe catch-up behavior.
5. Guest reminders: explicit opt-in, initiated Telegram communication, secure guest linkage, opt-out, eligibility and no unsolicited messages.
6. Daily RSVP reports: default 08:00 Cambodia time, configurable if supported, total/confirmed/declined/pending/expected attendance, delivery history and deduplication.
7. Telegram commands: functional localized menus, account ownership, admin RBAC and safe callback routing.

Use the same localized templates, status semantics, event IDs and backend preferences as the Mini Apps. Keep the existing reliable outbox or extend it if needed; persist jobs/delivery keys, handle retry and restart recovery, respect quiet hours where supported, prevent duplicate or stale messages. Do not invent an exactly-once Telegram delivery guarantee when transport retries can duplicate a delivered message; document practical idempotency boundaries.

---

# 11. Payment security, privacy and reliability invariants

Audit but do not weaken the existing ABA PayWay integration. Preserve:

- Genuine merchant group and numeric sender allowlists, separate webhook secrets and bot identities, source validation, forwarded/spoofed-message handling and replay prevention.
- Exact monetary precision, expected merchant, transaction ID/APV handling, payer name and last-three-digit matching, timestamp and collision checks, transaction deduplication, database locking and idempotent activation.
- The distinction between notification detection, matching, bank-side verification, manual reconciliation and paid/activated status.
- Existing production policy for `SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE` or its actual equivalent. Never enable automatic settlement in this UX/UI task; keep it disabled in test configuration unless an isolated test explicitly exercises the existing opt-in code path. If production is already enabled, report it and the associated risks; do not silently change production configuration.
- No independent bank-side verification claim when only Telegram evidence exists. No automatic settlement from customer input, copied receipt, callback or UI status. Manual verification must remain tied to authorized official merchant records.
- No real bank transfer, refund, production subscription activation or merchant setting change without explicit approval.

Threat-model webhook forgery, callback replay, IDOR/BOLA, cross-tenant access, XSS, injection, sensitive logs, arbitrary redirects, CSRF, rate-limit abuse, bot loops, stale sessions and token exposure. Never store bank details in public chat or unprotected media. Apply privacy-safe telemetry.

Implement bounded timeouts, efficient queries, pagination, scoped cache keys, callback acknowledgements, Telegram HTTP 429 and `retry_after` handling, exponential backoff/jitter where appropriate, durable delivery tracking, restart recovery, and bounded concurrency. Optimize media and Mini App bundle size. Add performance measurements for cold/warm launch, navigation and callback responsiveness.

---

# 12. Startup, ngrok, BotFather and live testing instructions

## 12.1 Local startup procedure (execute, then document actual commands)

Inspect the real workspace and use the existing startup scripts or Docker Compose. Do not assume service names, ports, Java version, or package manager. Example diagnostics for Windows PowerShell (adapt to actual project):

```powershell
Get-Location
git status --short --branch
git remote -v
Get-Command git, java, node, npm, python, docker, ngrok -ErrorAction SilentlyContinue

docker compose config --quiet
docker compose config --services
```

Only run Docker Compose commands if the project has the relevant Compose setup. Do not print the resolved Compose config because it can include secrets. If using Compose and confirmed safe local configuration, use existing documented commands or `docker compose up -d --build` and `docker compose ps`, then verify readiness. If the project uses separate dev scripts, run those instead. Use safe log filtering/redaction and check the backend readiness, frontend routes, database connection and Telegram worker health. Do not reset data, remove volumes or run `docker compose down -v`.

## 12.2 Secure temporary ngrok testing

I authorize ngrok for temporary local testing. Verify ngrok is installed/authenticated; if login is required, give me the official safe login step. Never print the ngrok authtoken or download untrusted binaries.

- Inspect current webhook configurations with `getWebhookInfo` using credentials supplied securely from local configuration. Record only sanitized metadata needed for restoration. Telegram does not return webhook secrets; recover the existing secret from authorized configuration or avoid replacing the webhook.
- Create or reuse a restricted development reverse proxy with allowlisted paths for the two webhook routes and the required Mini App pages, static assets and authenticated API routes. Deny all other paths by default. Do not tunnel the entire dev stack, database, dev monitor, Swagger, actuator details, unrelated admin APIs or private data.
- Start ngrok against the restricted local proxy. Example only: `ngrok http <confirmed-proxy-port>`. Determine the actual public HTTPS URL at runtime. Never use public temporary URLs as permanent production configuration.
- Ensure both Mini App URLs are reachable over HTTPS, with correct origins, asset routing and security configuration. Do not disable auth/CORS globally to make tunneling work.
- Register distinct bot webhooks with distinct secrets, correct routes and supported update types, only for authorized test bots or after explicit approval for live replacement. Validate webhook secret headers and verify actual incoming Telegram updates. Do not drop pending production updates.
- Configure approved Mini App entry URLs/menu buttons using documented methods. Do not modify live BotFather settings without approval; preserve existing settings and restoration steps.
- If ngrok is unavailable or cannot support the test setup, continue mocks/local browser tests and document exact blocked integration steps.

## 12.3 Live verification and cleanup

Use Telegram Desktop or another authorized client. Validate both bots with `getMe`; use test accounts/groups, not real customers. Test legitimate account linking, locale switching, home navigation, all relevant features, all seven automations, Mini App launch/auth, and PayWay source reception if an authentic notification is available. Do not use copied/forwarded messages as live bank evidence. Use sanitized fixtures and isolated mock/sandbox payments for financial flows.

Record actual client/platform and before/after screenshots with sensitive information redacted. If a physical iOS/Android device is unavailable, distinguish responsive browser emulation from actual device testing. Restore approved prior webhook and menu configurations, verify restoration, and stop temporary ngrok/processes when testing ends unless I request that the local dev stack remain running. Do not remove production resources. Provide exact restart and cleanup commands.

---

# 13. Visual QA and accessibility

Test native chat in actual available Telegram clients (Windows Desktop, Telegram Web, Android, iOS). Test Mini Apps at 360, 390, 430, 768, and 1280 CSS px, plus landscape/keyboard/safe-area scenarios as applicable. Include light/dark themes, Khmer/English, large font or zoom, reduced motion, touch/keyboard navigation, screen-reader semantics and focus management.

Apply WCAG 2.2 AA principles for owned web UI: readable contrast, meaningful labels, focus visibility, accessible status announcements, adequate target sizing, no color-only status, and understandable errors. Do not claim conformance without testing. Native client accessibility limitations must be documented separately.

Inspect actual rendered output; fix clipping, overflow, broken Khmer rendering, inaccessible controls, confusing payment state, excessive scrolling and stale navigation. Capture sanitized before/after evidence for all four surfaces in both locales where possible. Avoid placeholder data in production screenshots or UI.

---

# 14. Comprehensive testing — mandatory

Use existing project test frameworks and CI conventions. Establish baseline then rerun after each phase. Discover actual commands; examples may include Maven verification, pytest, Ruff, Vitest, ESLint, Knip, TypeScript checking if configured, Playwright, Flyway/MySQL integration, dependency audits, Gitleaks and production builds.

Required cases:

- **Native Bot:** all supported commands, localized command scopes, onboarding, account linking/disconnect, menu navigation, pagination, search, callback expiry, malformed callbacks, message editing fallback, HTML escaping, Telegram limits, both bot identities and separate secrets.
- **Localization:** all keys exist in `km` and `en`, no hardcoded visible strings, immediate switching and persistence, native/Mini App synchronization, Khmer Unicode, localized dates/currencies, no translation of bank identifiers, per-group versus private locale behavior.
- **Mini Apps:** genuine launch when available, signed initData validation, wrong bot rejection, expired or forged initData, replay/session tests, ordinary-browser fallback, theme updates, safe areas, Back Button, haptics fallback, deep-link context, responsive UI, accessibility and API error recovery.
- **User journeys:** owner-only events, template access, guest/RSVP privacy, subscription status, notification settings, opt-in/out and all seven original automations.
- **Admin journeys:** authorized metrics, filtering/search, review queue, transaction detail, health and reports, unauthorized users denied, sensitive actions routed through verified admin authentication.
- **Payment regression:** invalid webhook secrets, spoofed sender, forwarded/edited receipt cases, wrong group, amount/currency/name/suffix mismatch, conflicting reference, same-minute ambiguity, duplicates, concurrent settlement, late/expired payments, unverified payment blocked, simulated verified activation exactly once, safe manual reconciliation. Do not bypass guards for UI testing.
- **Reliability:** restarts, missed schedule windows, retry/backoff, HTTP 429, outbox recovery, duplicate updates, concurrency, network errors, partial backend outages and cross-user cache isolation.
- **CI:** run relevant backend/frontend/bot builds, migrations, static analysis, dependency/security scans and browser E2E. Investigate failures honestly; do not weaken scanners, delete tests, or mark skipped checks as passed.

For each surface and locale, record actual test counts and results. Use labels `SIMULATED`, `SANDBOX`, `LIVE TELEGRAM VERIFIED`, `LIVE BANK VERIFIED` only when evidence supports them. Real Telegram connectivity does not imply real bank settlement verification. No real payment required for local test completion.

---

# 15. Execution phases

| Phase | Implementation |
|---|---|
| 0 | Repository audit, baseline tests, local service startup, bot identity/connectivity audit |
| 1 | Official capability research, UX audit, design references and parity inventory |
| 2 | Unified design tokens, terminology, components, localization catalogs and shared contracts |
| 3 | Native message engine, menus, callbacks, navigation and safe fallback |
| 4 | User Bot onboarding, events, templates and guest management |
| 5 | User Bot RSVP, subscription support, notifications and settings |
| 6 | Admin Bot Command Center, payments, review, analytics and health |
| 7 | All seven original automations, localized notification templates, delivery reliability |
| 8 | Complete Khmer/English coverage, language synchronization and parity tests |
| 9 | User Mini App integrated into existing React frontend |
| 10 | Admin Mini App integrated into existing admin frontend |
| 11 | Secure Mini App authentication, RBAC, context handoff and feature gating |
| 12 | Performance, accessibility, payment security and regression hardening |
| 13 | ngrok, authorized BotFather setup, native and Mini App live testing |
| 14 | Visual QA, complete regression, fix defects and retest |
| 15 | Verified startup guide, production readiness checklist, final report and handover |

After each phase, update a repository progress checklist, execute relevant tests, fix introduced failures, record actual changes and blockers, and continue. Do not stop at planning. If an external dependency is blocked, complete all independently executable work. Do not roll back working functionality merely because a visual reference differs.

---

# 16. Required documentation and final handover

Create/update documents following repository conventions, e.g.:

- `docs/telegram/UX_UI_V7_1.md` — design system, navigation and native/Mini App feature parity.
- `docs/telegram/LOCALIZATION.md` — Khmer/English catalogs, terminology, language synchronization.
- `docs/telegram/STARTUP_AND_NGROK.md` — exact working Windows/Compose startup, local environment, secure tunnel, both webhook URLs, Mini App registration, verification and cleanup; placeholders only for secrets.
- `docs/telegram/SECURITY_AND_TESTING.md` — trust boundaries, payment invariants, test matrix and actual results.
- `docs/telegram/V7_1_PROGRESS.md` — implementation progress, changed files, remaining blockers and evidence locations.

Document production deployment requirements using the existing infrastructure, HTTPS routes, feature flags, bot configuration, safe rollback and recovery. Do not deploy without approval. Preserve the old canonical Git history and use only the new repository for future publication if authorized.

## Definition of done

- Both native bots are premium, functional, and tested.
- Both Mini Apps are implemented on existing frontends, securely integrated, and tested in available environments.
- Khmer and English are complete in all four surfaces and language preference synchronization works.
- Feature, navigation, status, data and permission parity is verified with documented native platform exceptions.
- All seven automations and existing payment functionality remain intact.
- Existing users, invitations, guest information and subscriptions remain safe.
- Real Telegram tests and mock/sandbox financial tests are clearly distinguished.
- Relevant test suites, builds and scans pass or exact blockers/failures are documented.
- Actual before/after visual evidence is captured where available.
- Working startup/shutdown/restart instructions are delivered.

## Final report — professional Khmer

Report the following using `COMPLETED`, `PARTIAL`, `BLOCKED`, `NOT STARTED`:

1. Repository and baseline audit, current branch and commit SHA.
2. Shared UX/UI architecture and design system.
3. User Bot and User Mini App feature results.
4. Admin Bot and Admin Mini App feature results.
5. Khmer/English localization coverage for all four surfaces.
6. Native/Mini App feature parity matrix and exceptions.
7. All seven automation results.
8. ngrok, webhook, BotFather and actual Telegram connectivity results.
9. Mini App launch, authentication and client/platform results.
10. Payment reconciliation and security regression results.
11. Visual QA and sanitized before/after screenshots.
12. Performance/accessibility findings and actual measurements.
13. Test suite names and pass/fail/skip counts, CI/build results.
14. Files changed, migrations, and relevant configuration (redacted).
15. Exact startup/shutdown commands that were verified, service ports and local URLs.
16. Remaining limitations, required user actions, rollout/rollback and production readiness.

Never invent credentials, live test results, feature support, screenshots, CI success or payment evidence.

---

# EXECUTE NOW

Start immediately with **Phase 0 — Full repository audit, baseline startup and both Telegram Bot connectivity verification.** Then implement all phases through Phase 15 without stopping after the plan.

Deliver the best practical native Telegram experience and equally polished Mini App experience for **both** Koupreng bots, in **both Khmer and English**, using the same design language, business data, permissions and interaction principles.

**BUILD. START. TEST. INSPECT. REFINE. VERIFY. DOCUMENT.**

Never sacrifice security, privacy, localization accuracy, or financial integrity for appearance or automation.
