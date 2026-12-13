# KOUPRENG V8.5 — CI, DEPLOYMENT, RECOVERY & RELEASE RUNBOOK

**Protected Branch Governance:** `origin/main` enforces GitHub ruleset `29176985` (`main-owner-only`): pull request required, `required_approving_review_count: 1`, `require_code_owner_review: true`. Direct pushes and agent self-approvals are prohibited.

---

## 1. GitHub Actions Remote CI Status (Verified on `origin/main`)

The independent repository check found zero open Dependabot alerts and verified that alert #5 is fixed. GitHub's Code Scanning API returned HTTP 403 with Code Scanning disabled. The Actions annotation on the merged Gemini revision said the job did not start because an Actions budget prevented further use. This is a runner startup failure. Docker Compose interpolation passed locally, the deployment-policy tests passed 18/18, and the Linux Docker builds and hosted staging rehearsal remain open. [Main CI run](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/49089536022)

The repository's NVD source check rejected the public feed timestamp as stale. The supported keyless fallback refreshed 3,448 records via the NVD API, and the local Dependency-Check 12.2.2 analysis reported zero vulnerable dependencies across 194 inputs (113 unique). Its HTML report is in the backend build output. Remote CI and SARIF upload remain open. The Windows execution policy rejected the command to launch the downloaded Nginx harness. No live infrastructure was changed.

| Workflow Run | Head SHA | Conclusion | Cause |
|---|---|---|---|
| [`48975613638`](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/48975613638) (Security Scan — `zizmor`, `Semgrep CE`) | `c8d9cb53` | **FAILURE** (startup blocked) | *"The job was not started because an Actions budget is preventing further use."* |
| [`48975613467`](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/runs/48975613467) (CI on `c8d9cb53`) | `c8d9cb53` | **FAILURE** (startup blocked) | Actions billing budget gate prevented runner execution |

- **Dependabot Alerts (`repos/.../dependabot/alerts`):** Verified **0 open** alerts (alerts #1–#5 are all `state: "fixed"`).

---

## 2. Deployment Architecture & Origin Cache Headers Verified in Source

- **Separate PWAs & Scopes:**
  - User PWA (`apps/frontend-user/docker/nginx.conf`): Serves `sw.js` with `Service-Worker-Allowed: /`, `Cache-Control: no-store, no-cache, must-revalidate` for `/index.html`, `/sw.js`, and `/manifest.webmanifest`, `public, max-age=31536000, immutable` for hashed `/assets/*`, `gzip on`, and SPA fallback preserving `/assets/*` 404 boundaries.
  - Admin PWA (`apps/frontend-admin/docker/nginx.conf`): Serves `admin-sw.js` with identical `no-store` HTML/SW/manifest revalidation and immutable hashed asset policy.
- **VAPID & Secrets:** Push delivery requires runtime configuration of `KOUPRENG_PUSH_*` VAPID keys on HTTPS origins. Do NOT commit credentials to tracked files.

---

## 3. Staging, Backup, Restore & Rollback Posture

| Gate Area | Status | Notes / Owner Actions |
|---|---|---|
| Local MySQL Fresh Flyway & Schema Isolation | **PASS (Local MySQL80)** | Verified in `SubscriptionIntegrityMySqlTests` + `KouprengPayMySqlTests` |
| Nginx SPA Fallback & Header Policy | **PASS (Config + HTTP Fixture)** | Replicated in `apps/frontend-{user,admin}/docker/nginx.conf` |
| Remote GitHub Actions CI & Security Scans | **BLOCKED** | Owner must restore GitHub Actions billing quota and re-run required workflows on PR head SHA |
| Production HTTPS / Cloudflare WAF / Live CDN Headers | **BLOCKED (No staging access)** | Verify actual CDN cache rules do not cache `/index.html`, `/api/**`, or tokenized routes |
| Database backup and restore | **PASS for local logical backup; staging BLOCKED** | A loopback MySQL logical dump took 763 ms and restore took 2,685 ms. Both schemas returned 71 successful Flyway versions, 5 synthetic payment orders and 62 tables. Production recovery time and point-in-time restore remain unmeasured. |
| Live ABA PayWay & Live Web Push Delivery | **BLOCKED (No sandbox/hardware)** | Verify sandbox/live webhook signature & VAPID delivery separately on staging |

### Owner Release Preflight Checklist
1. Restore GitHub Actions billing quota and trigger CI + Security Scan (`zizmor`, `Semgrep CE`, `Dependency-Check`, `CodeQL`) on the PR commit SHA.
2. Verify all 5+ CI jobs pass green before PR approval (`main-owner-only` owner review).
3. Run staging database backup & restore drill + staging HTTPS curl header audit (`/index.html` `no-store`, `/assets/*` `immutable`, `/api/**` uncached).
4. Complete physical iOS/Android & scanner checks in [`KOUPRENG_V85_DEVICE_ACCEPTANCE.md`](./KOUPRENG_V85_DEVICE_ACCEPTANCE.md).
