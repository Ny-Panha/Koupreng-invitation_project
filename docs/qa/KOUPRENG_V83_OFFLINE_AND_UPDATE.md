# Koupreng V8.3 offline, updates and account isolation

| Surface | Offline capability |
| --- | --- |
| User launch, marketing and allowlisted workspace routes | Static app shell where supported. Route data still comes from authorized APIs. |
| Invitation Studio, already open | Basic editor fields can be recovered from the same tab after a refresh, subject to size, revision and privacy checks. The foreground save pipeline resumes after reconnection. |
| Admin launch and login | Static entry shell. Administrative operations require connectivity. |
| Guest, Welcome, photographer, tokenized previews and payment return URLs | Online required. |
| APIs, SSE, authenticated resources, guest proofs and financial writes | Network only. |
| Vite fingerprinted assets and designated public artwork | Same-origin static fetches with credentials omitted, redirect rejection and response checks. |

## Storage and synchronization

Studio recovery reuses the account-and-invitation-scoped session snapshot and the server's existing revision comparison. Snapshots expire after seven days and are capped at 512,000 serialized characters. Recovery avoids password changes, signed resources and temporary previews. If a revision changed, keep the draft for comparison or recovery export and review the current server version before saving. Only a server acknowledgment advances the server-saved state.

Logout clears drafts, private media stores, public runtime caches and the app badge. Client push state is disabled locally before unsubscription. Pending cleanup is retried in notification settings on reconnect. Server session invalidation prevents later deliveries against the old token version. User cookie-mode sign-out keeps a pending marker until the logout request succeeds or the server confirms the session is expired. Device/browser clearing can remove recovery data permanently. Public caches are removed directly by app prefix, which keeps a legacy worker from clearing the waiting release's static assets.

## Worker deployment and rollback

The original root worker filenames and manifest identities remain on separate User/Admin origins. A registration check protects a different app's worker at the same scope. New builds install from a content-derived fingerprint and validate core files. On activation the worker keeps three current-generation static caches. Each tab decides when to reload. An editor can veto reload when its current changes cannot be checkpointed safely. The first upgrade from the legacy force-reload worker waits for old clients to close.

Serve the previous two releases' hashed assets alongside the new release during rollout to cover lazy chunks an older tab has never requested. Revalidate HTML and the worker. Keep previous immutable assets available during rollback and restore both the matching HTML and worker. Tokenized URLs and other network-only routes should fail as online-required when unavailable, without loading the workspace shell. [Service worker update lifecycle](https://web.dev/learn/pwa/update)

The local HTTP fixture serves two genuinely generated worker versions on one origin and exercises delayed activation, reload consent, retained assets, cookie omission on static fetches and redirect exclusion. Chromium verifies the transition. Firefox and WebKit results and outstanding platform limitations are tracked in the release gate.
