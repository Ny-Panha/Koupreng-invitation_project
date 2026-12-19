# Koupreng V8.8 PWA compatibility

Baseline `811b4bf3` on `main`. User and SILK OS are built independently. Each manifest has its own app identity, start URL, icon set, and root scope on its own origin. User registers `/sw.js` and SILK OS registers `/admin-sw.js`. Cache names use distinct `koupreng-user-` and `koupreng-admin-` prefixes. Cache Storage is isolated by origin. The prefixes also bound each worker's own cleanup on an origin. [CacheStorage reference](https://developer.mozilla.org/en-US/docs/Web/API/CacheStorage)

| Surface | Offline capability | Authentication or device requirement |
|---|---|---|
| User public homepage | Previously installed shell, bundled copy, and available static assets | Public. Live catalog, inquiry, and other server actions require the network. |
| User and SILK OS sign-in or installation launcher | Previously installed sign-in shell and reconnect guidance | Authentication, registration, account recovery, and federated sign-in require the network. |
| Install, standalone, and update controls | The current installed version can open its cached entry. An already waiting update still follows explicit consent. | Native installation and update discovery require browser support. Downloading an update requires the network. Safari guidance is offered in supported browser contexts. |
| User event dashboard, event creation, and overview | A generic shell may load. Private event records and writes require the network. | Authenticated workspace and event access. |
| Invitation Studio and invitation media | A draft that is already open can retain local edits and its existing device recovery data. The public cache contains no draft data. | Restoring or opening a server-authorized event requires its existing identity and access checks. Upload, save, publish, template access, and server conflict resolution require the network. |
| Public invitation templates | Approved static imagery, fonts, and code can be reused when cached. | Live template catalog, entitlement, and dynamic template data require the network. |
| Published invitations, guest links, Welcome Hub, and photographer portal | Network only for live and private data. Guest proofs and access credentials are excluded from the shell fallback. | Published access policy, password, or guest token as applicable. |
| Guests, RSVP, seating, ticketing, QR, check-in, and sharing | Records, credential validation, and state changes require the network. | Workspace or guest access as applicable. Camera and native sharing depend on the device and browser. |
| User gifts, budget, analytics, delivery, profile, and AI Assistant | Network required for live records and operations. | Authenticated and feature-authorized as applicable. |
| User subscriptions, payment, packages, and receipt verification | Network required for live pricing, payment state, entitlement, reconciliation, and changes. | Authenticated where required by the existing workflow. |
| SILK OS dashboards, directories, events, templates, system logs, and operations | Launcher shell and reconnect guidance. Live records require the network. | Authenticated Admin access and existing role permissions. |
| SILK OS reports, analytics, payments, packages, and subscriptions | Viewing current data, exporting, reviewing, and applying changes require the network. | Authenticated Admin access and existing role permissions. |
| Notification center and Web Push | Live notification records and server preferences require the network. Local push cleanup can disable alerts on the device before a server revoke finishes. | A supported secure browser, the correct app worker, explicit permission, and a configured server. iOS can require an installed home-screen app. |
| Offline sign-out and draft cleanup | Local credentials and app-owned draft data are cleared. Cross-tab sign-out works on the same app origin. | Server-side work follows the existing sign-out and reconnection design. Another app’s caches are left alone. |

## Browser matrix

| Project | Passed | Open failure |
|---|---:|---|
| Chromium desktop 156 | 10/10 | — |
| Chromium mobile 156 | 10/10 | — |
| Firefox desktop 157 | 10/10 | — |
| Windows WebKit desktop 27.2 | 9/10 | Same-origin worker `credentials: 'omit'` cookie checks |

The added offline and single-use installation prompt scenario and retired-asset scenario passed in all four projects. Installation prompts in this test are simulated events sent to the actual User and Admin code. The tests cover consumption, recovery, and the UI state after simulated acceptance. Hardware controls and installed-app delivery are listed below.

Four [iPhone-profile emulation checks](evidence/v88/install-guidance-emulation.json) passed. The guidance appeared on both browser-profile shells, dismissal persisted, and the guidance remained available in device preferences. The app-level prompt was suppressed in both shells when the emulated standalone signal was present.

## WebKit and cache privacy

**Windows desktop WebKit 27.2 is ENGINE-BLOCKED for the same-origin cookie assertion.** A `credentials: 'omit'` request still arrived with the test session cookie. V8.7 also reproduced it on loopback HTTPS with no worker. The strict regression remains in the matrix. User and SILK OS protect API, guest, payment, private media, invitation access, and sensitive query paths with network-only policies. Cache eligibility rejects redirects and uncacheable responses. The new eviction test exercises an asset removed by its origin. [Fetch credentials behavior](https://fetch.spec.whatwg.org/#concept-request-credentials-mode) · [WebKit Windows port](https://docs.webkit.org/Ports/WindowsPort.html)

The [loopback static-origin probe](evidence/v88/cookieless-origin-probe.json) used IPv4 loopback for the app and IPv6 loopback for assets. The app API received its host-only test cookie in all four projects. The separate asset origin received no cookie, returned a readable CORS response, and did not redirect into the app API. The same-origin omit probe still received the cookie in Windows WebKit. Only the fixture used the second origin. Production DNS, TLS, approved CSP, asset integrity and retention, deployment timing, cache compatibility, and network cost require separate verification. [CORS protocol and credentials](https://fetch.spec.whatwg.org/#cors-protocol-and-credentials)

## Physical devices

| Device | Acceptance checks | Status |
|---|---|---|
| iPhone Safari | Manual installation guidance, safe areas, keyboard, navigation | NOT RUN |
| Installed iPhone PWA | Standalone, offline start, updates, push delivery | NOT RUN |
| Android Chrome | Native installation, navigation, keyboard | NOT RUN |
| Installed Android PWA | Offline, multi-tab updates, push delivery | NOT RUN |
| Tablet | Touch, portrait and landscape, split-screen, keyboard safe areas | NOT RUN |

Playwright Chromium mobile emulates a contact pointer and viewport. Desktop Playwright WebKit on Windows is a separate port from Apple Safari. Browser-level automated checks and fixture push delivery do not establish physical installation, input, or push acceptance. [Playwright browser guidance](https://playwright.dev/docs/browsers)
