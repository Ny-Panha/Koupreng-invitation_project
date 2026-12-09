# Koupreng Telegram V7.1 — Experience and parity contract

## Baseline and boundaries

Fresh Phase 0: Python 108/108, focused backend 35/35, user frontend 7/7 and admin frontend 9/9. Backend, worker and both frontend roots returned HTTP 200. Both `getMe` identities and temporary HTTPS webhook routes were verified. `/help` was sent and its reply observed in Telegram Desktop for both bots. Sanitized native evidence is under `evidence/before/`.

Existing architecture is retained: Spring Boot 4.1.1 / Java 25 owns User Bot, account mapping, domain permissions, entitlements and delivery outbox; FastAPI owns Admin Bot merchant ingestion. React 19.3.1 / Vite 8.3.5 user/admin applications receive dedicated Mini App routes. No billing engine, separate server, domain or product role is introduced.

The previous live-test authorization permits temporary test webhooks with restoration. Current settings were snapshotted before replacement. New persistent BotFather/menu/description mutations are prepared separately for review; no deployment, credential rotation, financial transfer, push or merge is part of local implementation.

The user subsequently approved temporary command/menu settings and, on 2026-11-29, a scoped commit/push to `origin/main`. This publication does not authorize deployment or settlement. The latest test and live-client evidence is in `SECURITY_AND_TESTING.md`; the earlier inventory below describes the baseline.

| Before | After | Why |
| --- | --- | --- |
| Plain native countdown/daily/admin output, mixed dates and blank revenue | Contextual icons, escaped structured content, localized dates/counts and explicit no-recorded-revenue text | Improve scanning without changing financial meaning |
| Mini App blank page and failed API bootstrap through ngrok | Dedicated entry builds, exact proxy/asset routing and documented ngrok API header | Genuine signed Desktop launches now render both contexts |
| User light gold text measured 4.3:1 | Darker gold token; 40 browser variants passed automated contrast checks | Meet the 4.5:1 text contrast requirement |

Collection review remains scoped: the GStack pre-landing workflow stops on the base branch and was not claimed as a completed branch review for these uncommitted `main` changes. Project risk-based checks and direct code review were used. No third-party skills were modified.

## Design direction

- User Concierge: existing ivory canvas, burgundy accent, champagne detail and restrained Khmer identity. One event summary anchors Home; secondary information uses quiet divided rows.
- Admin Command Center: midnight navy, emerald and silver; currency-separated verified totals, explicit review states, compact operational lists and visible freshness.
- Existing licensed Kantumruy Pro and DM Sans assets provide body/UI text. Khmer line height is at least 1.65; display Moul is reserved for restrained brand treatment. Native Telegram keeps its client fonts and themes.
- Shared semantic statuses, action IDs and translation keys span all four surfaces. Colors are supplementary to text and icons. Screen width begins at 360px; controls target 44px; visible focus, reduced motion and safe-area spacing are required.
- Motion is limited to interaction feedback and short screen transitions. No 3D or decorative animation is used in financial operations.

UI/UX Pro Max's two design-system queries returned marketing hero patterns and unsuitable font/palette recommendations. Those recommendations were rejected. The canonical project tokens, Khmer assets and explicit V7.1 art direction govern this product UI; general accessibility/navigation guidance remains useful.

## Shared implementation decisions

1. Canonical versioned JSON contract contains action IDs, command aliases, status labels and complete `km`/`en` catalogs. A checked synchronization command emits identical runtime resources for Java, Python and both React applications, with parity validation.
2. Native and Mini App renderers consume one backend screen model. Existing dashboard, invitation, guest, subscription, payment-history and admin services remain the sources of business data and permission decisions.
3. Account preferences are backend-owned. Unlinked locale preferences are scoped by bot context and verified Telegram identity. Linked preferences synchronize native chat and its Mini App; group alert locale is separate.
4. Native callbacks are versioned, bounded, promptly acknowledged, private for account data, stale-aware and authorization-checked on every request. Navigation edits a message with a safe send fallback. No callback settles a payment.
5. Mini App `initData` is verified server-side using the correct bot token, strict freshness, duplicate-field rejection and replay/session tracking. Short-lived JWTs use existing signing/auth conventions and an additional Telegram-context scope. User-context sessions cannot access Admin APIs even if the underlying account is an administrator.
6. Normal-browser fallback provides no Telegram privileges. Existing authenticated website sessions can use their own permitted account context; otherwise the user must connect/sign in or launch from Telegram.
7. Mini Apps and native plan views provide existing account/payment status and support. They do not expose ABA purchasing or digital-goods purchase redirection. Independent website checkout remains intact.
8. Existing editing, publishing, advanced guest management and sensitive bank reconciliation use explicit authenticated handoffs. Handoff URLs contain context only, never credentials; ownership is revalidated.

## Baseline feature inventory

| Journey | Existing native | Existing Mini App | Implementation requirement |
|---|---|---|---|
| Home / onboarding | User: plain bilingual help; Admin: dashboard instruction | No dedicated routes | Localized branded navigation with functional native fallback |
| Language | Mixed KM/EN strings | Website local preference only | Persisted `km`/`en`, first-run choice, immediate refresh and synchronization |
| Events/templates | User website links / legacy worker menus | Existing website screens | Owner-scoped lists, search/filter/pagination/details and safe editing handoff |
| Guests/RSVP | Website links | Existing website screens | Private summaries, event context, response filters and accessible breakdown |
| Plan/payments | Website links; merchant parsing | Existing website checkout/history | Status/support-only Telegram view; preserve bank trust and server prices |
| Notifications/settings | Consent linking, `/stop`, outbox and schedules | Website connection settings | Shared preferences, localized templates, delivery state and safe opt-out |
| Admin operations | Read-only dashboard instruction; safe `/detect` | Existing Admin Dashboard | RBAC-backed metrics, lists, evidence details, reports and health |
| Mini App auth | None | SDK detection helper, no verified session exchange | Bot-specific signed launch, short session, replay protection and context isolation |

Each row must ultimately record Native KM/EN and Mini App KM/EN test evidence. Source existence alone is not a PASS. Refunds/reversals are shown only if represented by current domain state; this work does not invent refund capability.

## Research applied

- [Telegram Mini Apps](https://core.telegram.org/bots/webapps): signed initData, theme/viewport/safe-area events, Back Button and optional haptics.
- [Bot API](https://core.telegram.org/bots/api), [features](https://core.telegram.org/bots/features), [guidelines](https://core.telegram.org/bots/guidelines), [changelog](https://core.telegram.org/bots/api-changelog): native component limits, callback acknowledgement and localized metadata.
- [Bot-to-bot requirements](https://core.telegram.org/api/bots/bot-to-bot): ordinary merchant bot group messages require the receiving bot's communication mode, administrator status and disabled group privacy. The baseline bot was a member; after the authorized user's promotion, a fresh API check confirmed administrator status. Authentic new PayWay reception still requires original bank evidence; promotion alone does not prove reception.
- [Digital goods policy](https://core.telegram.org/bots/payments-stars): no ABA digital-goods buying or circumvention inside Telegram; Stars billing is outside this authorization.
- [60fps.design](https://60fps.design/): app navigation and interaction-state vocabulary; no proprietary media was copied and no unobserved motion was inferred.
- [Laws of UX](https://lawsofux.com/) and [Nielsen heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): recognition, concise choices, clear status, recovery and predictable Back/Home.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): keyboard/focus, contrast, targets, reduced motion and understandable error states; conformance requires actual checks.
- Material and Apple HIG landing pages require JavaScript in the text research tool; no detailed findings are attributed to inaccessible content.

## Skill collection consideration

All official collection descriptions were inspected. Frontend Design, UI/UX Pro Max and project Khmer UX guide the implementation phase. Emil's interaction/performance guidance and GStack visual/engineering review apply in focused review phases. Impeccable and Oil UI overlap with the chosen design workflow; they remain available for targeted critique rather than conflicting simultaneous art directions. Taste's marketing-hero workflow, Stageshow's faux product/demo rendering, Dimensional Drawing sheets and new Brand Identity/logo exploration are inapplicable to these authenticated operational surfaces. Awwwards reconstruction/motion-copy workflows are unnecessary for an original Mini App; its optional onboarding/install/index work is not required and no global tools or preferences were changed. Third-party skills stay unchanged.
