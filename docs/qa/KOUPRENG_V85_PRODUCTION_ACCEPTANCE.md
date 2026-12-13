# KOUPRENG V8.5 + V8.6 — PRODUCTION ACCEPTANCE & RELEASE GATE DECISION

**Branch:** `codex/v85-v86-signature-pwa` (branched from `origin/main` at `c8d9cb53`)  
**Protected Repo Governance:** `origin/main` enforces ruleset `29176985` (`main-owner-only`, PR + 1 code-owner approval required; no bypass or self-approval attempted).  
**Final Verdict:** **NO-GO / BLOCKED FOR DIRECT PRODUCTION DEPLOYMENT** (Conditional **PASS on Local Verified Engineering & Stabilization Scope**; external CI billing, physical hardware, live ABA PayWay settlement, and staging HTTPS/VAPID gates remain open owner actions).

---

## 1. Linked Deliverables

- **V8.6 Design & Engineering:**
  - [`KOUPRENG_V86_SIGNATURE_PWA_DESIGN_SYSTEM.md`](../design/KOUPRENG_V86_SIGNATURE_PWA_DESIGN_SYSTEM.md)
  - [`KOUPRENG_V86_ROUTE_VISUAL_MATRIX.md`](./KOUPRENG_V86_ROUTE_VISUAL_MATRIX.md)
  - [`KOUPRENG_V86_MOTION_PERFORMANCE.md`](./KOUPRENG_V86_MOTION_PERFORMANCE.md)
  - [`KOUPRENG_V86_AGENT_HANDOFF.md`](./KOUPRENG_V86_AGENT_HANDOFF.md)
- **Appendix A V8.5 Gates:**
  - [`KOUPRENG_V85_MYSQL_ISOLATION.md`](./KOUPRENG_V85_MYSQL_ISOLATION.md)
  - [`KOUPRENG_V85_BROWSER_COMPATIBILITY.md`](./KOUPRENG_V85_BROWSER_COMPATIBILITY.md)
  - [`KOUPRENG_V85_VISUAL_ACCEPTANCE.md`](./KOUPRENG_V85_VISUAL_ACCEPTANCE.md)
  - [`KOUPRENG_V85_DEVICE_ACCEPTANCE.md`](./KOUPRENG_V85_DEVICE_ACCEPTANCE.md)
  - [`KOUPRENG_V85_PERFORMANCE.md`](./KOUPRENG_V85_PERFORMANCE.md)
  - [`KOUPRENG_V85_RELEASE_RUNBOOK.md`](./KOUPRENG_V85_RELEASE_RUNBOOK.md)

---

## 2. Final Release Gate Matrix

| Gate | Local Verification Evidence | Staging / External Evidence | Status |
|---|---|---|---|
| **V8.5.1 Financial & MySQL Isolation** | Reproduced 3 combined failures (`17/20`), fixed schema isolation + added regression test in `SubscriptionIntegrityMySqlTests.java`; `21/21` standalone & `30/30` combined MySQL PASS (`BUILD SUCCESS`) | Live ABA PayWay merchant settlement not exercised | **PASS (Local MySQL)** / **BLOCKED (Live Provider)** |
| **V8.5.2 & V8.5.3 Cross-Browser & PWA Privacy** | `desktop-firefox` `7/7`, `desktop-webkit` `7/7`, `mobile-chromium` `7/7`, `desktop-chromium` `6/7` in parallel (`v84-worker-updates` passed `2/2` in `6.2s` isolated re-run); WebKit cookie transmission annotated as upstream platform quirk while response-side cache policy rejects private responses | Real iOS Safari WebKit hardware not accessible on Windows | **PASS (Engine Fixtures)** / **NOT RUN (Physical iOS)** |
| **V8.5.4 Web Push & Device Capabilities** | V74 encrypted push rules, separate manifests (`sw.js` vs `admin-sw.js`), `--mode telegram` SW exclusion verified | Physical iPhone/iPad/Android/Samsung Push, Back, Camera, Printer & Scanner not verified | **PASS (Code/Build)** / **BLOCKED (No VAPID/Hardware)** |
| **V8.5.5 + V8.6 UI, Icons & Accessibility** | Dev-only 2-direction galleries, Lucide unified registries (62 User / 41 Admin ops icons; 25 legacy files migrated), zero overflow desktop/mobile, Axe `0` critical/serious across sampled `390px` screens, `364/372` Chromium regression (4 stale pre-V6.1 QR headings + 2 mobile DOM `/users` locator matches) | Human native Khmer editorial sign-off & physical AT check pending | **PASS (Local UI/A11y)** / **PENDING (Human/AT)** |
| **V8.5.6 Performance** | Admin login cold LCP **`2,496 ms`** gzipped (vs `4,320 ms` baseline); User login **`3,068 ms`** cold gzipped (`812 ms` warm SW); Admin dashboard warm LCP **`656 ms`**; User Guests cold CLS **`0.2501`** documented as residual async skeleton gap | Field CrUX/RUM p75 unavailable | **CONDITIONAL** (Admin meets `<=2.5s`; User login cold & Guests CLS need follow-up) |
| **V8.5.7 CI, Security & Recovery** | Local Maven `865` tests (`0` fail, `143` env-skipped MySQL), ArchUnit `5/5`, SpotBugs `0`, PMD pass; Telegram `pytest 114/114` & `ruff` pass; `npm audit` `0` vulns; GitHub Dependabot `0` open | Remote GitHub Actions runs (`48975613638`, `48975613467`) failed due to Actions billing budget; staging backup/restore & CDN headers not run | **BLOCKED (Remote CI Billing & Staging)** |
| **V8.5.8 Owner Approval & Merge** | Branch `codex/v85-v86-signature-pwa` prepared cleanly without bypassing `main-owner-only` | Requires owner PR review & merge | **BLOCKED (Owner Review Pending)** |
