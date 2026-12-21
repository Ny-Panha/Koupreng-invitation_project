# Koupreng V8.9 PWA compatibility

User uses `/sw.js` and `koupreng-user-*`. SILK OS uses `/admin-sw.js` and `koupreng-admin-*`. Both register at root on their respective app origins. The User launch shell explicitly precaches its new app entry and the public homepage dependency graph. The Studio iframe entry and authenticated feature routes are not added to the offline launch graph.

## Offline capability

| Surface | Available offline | Requires a live connection |
|---|---|---|
| User home and both sign-in launchers | Previously installed app shell, bundled copy, and available public assets | Authentication, registration, recovery, catalog, and live server responses |
| User event workspace and Invitation Studio | An already-open editor retains its working state and existing device recovery | Authorized event loading, upload, save, publish, and fresh embedded preview documents |
| Published invitations and event operations | Previously validated public static media where eligible | Guest access, RSVP, seating, tickets, QR validation, and check-in |
| User payments, subscriptions, and receipts | Reconnect guidance | Live pricing, payment and entitlement status, and writes |
| SILK OS dashboard and operations | Launch shell and reconnect guidance. An open dashboard can retain its last verified result and time. | Reports, approvals, KHQR review, directories, exports, and writes |
| Install and updates | Previously installed version. Applying a waiting update requires per-tab consent. | Install discovery, downloading new versions, and server features |
| Notifications and offline sign-out | Existing local sign-out and device cleanup. App-owned caches stay isolated. | Subscription registration, live preferences, server revocation, and actual push delivery |

The User offline notice gives Studio-specific advice to keep the editor open. Both apps announce a failed native prompt in place and keep the prompt single-use. Settings remain the recovery surface. Installed-app detection follows each manifest's standalone mode, including Safari's standalone signal. Browser fullscreen no longer suppresses installation as a side effect.

## Browser and device acceptance

| Project | Full matrix | Result |
|---|---:|---|
| Desktop Chromium 156 | 9/10 | The preview server stopped during the Welcome Hub step. The scoped retest passed. |
| Mobile Chromium 156 | 10/10 | PASS |
| Desktop Firefox 157 | 10/10 | PASS |
| Desktop Windows WebKit 27.2 | 9/10 | ENGINE-BLOCKED for the strict cookie assertions |

Chromium mobile and the iPhone-profile fixtures emulate browser signals and viewport behavior. The iPhone-profile checks covered guidance, dismissal, settings re-entry, and suppression in standalone mode for both apps. [Install emulation samples](evidence/v89/install-guidance-emulation.json)

| Device | Scope | Status |
|---|---|---|
| iPhone Safari | Installation, keyboard, safe areas, and web-origin behavior | NOT RUN |
| Installed iPhone PWA | Offline launch, updates, camera or sharing, and push receipt | NOT RUN |
| Android Chrome | Native install, navigation, and keyboard | NOT RUN |
| Installed Android PWA | Offline launch, update consent, and OS push receipt | NOT RUN |
| Tablet | Physical touch, portrait, landscape, and split-screen | NOT RUN |

Server acceptance of a test-notification request and successful worker handling are separate from browser or OS display and a notification click. This release has local fixture evidence only for those timed or simulated flows. [Playwright browser documentation](https://playwright.dev/docs/browsers)

## Windows WebKit and the public asset origin

**ENGINE-BLOCKED.** Windows WebKit 27.2 sent the host-only fixture cookie on a same-origin fetch with `credentials: 'omit'`. The other three projects omitted it. The fixture API received its cookie in every project when credentials were allowed. The generated-worker matrix retains the strict runtime and waiting-worker assertions. This Windows port is distinct from Apple Safari. [Fetch Standard](https://fetch.spec.whatwg.org/#concept-request-credentials-mode) · [WebKit Windows port](https://docs.webkit.org/Ports/WindowsPort.html)

**Local separate-origin probe PASS.** The app ran on IPv4 loopback and the asset origin on IPv6 loopback. Across four browser projects, the fixture worker received readable CORS responses from the asset host with no session cookie. A cross-origin redirect was rejected before it reached the app's private target. The recording stores boolean header observations and response metadata. [Local asset-origin probe](evidence/v89/cookieless-origin-probe.json)

**Production asset origin BLOCKED.** The app's checked-in Nginx configurations use same-origin assets, immutable headers for successful `/assets/` responses, no-store workers, and distinct User/Admin framing policies. The worker sends non-app origins directly to the network. A genuine public asset hostname needs independent ownership and HTTPS verification, a deployment manifest limited to reviewed public immutable files, explicit CORS for the actual app origins, compatible CSP and integrity checks, correct MIME and cache headers, and retained hashed releases for rollback. Measure the extra DNS and TLS time before enabling it. Authentication, API calls, user uploads, signed resources, and credential-bearing records stay on their existing origins. No production route, CSP, DNS, or deployment was changed. [Fetch CORS credential rules](https://fetch.spec.whatwg.org/#cors-protocol-and-credentials)
