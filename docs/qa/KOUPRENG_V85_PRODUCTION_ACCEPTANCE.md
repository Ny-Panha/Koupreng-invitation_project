# KOUPRENG V8.5 + V8.6 — PRODUCTION ACCEPTANCE & RELEASE GATE DECISION

**Independent production decision — NO-GO, 2026-12-13.** The cookie privacy assertion fails in Windows Playwright WebKit. GitHub Actions startup, Code Scanning, staging verification, physical device acceptance and provider receipt also remain open.

The audit began at `origin/main` `5d6d7dcd3b12ff9c4798f86e6cc743d29888ba96`. Gemini's PR reached main at `5497e9a3246cafb8de64e48073237c069359cd05` during the audit. Independent application changes were made on local `main`. The active `main-owner-only` ruleset requires a PR and code-owner review. [PR #73](https://github.com/KoeurngVireakk/Koupreng-invitation_project/pull/73)

The repository owner merged the independent audit changes at `8b71ad3143162e9273dff68813901a4b4ebb1a40`. The startup follow-up is `bee2efb090b91e815505593563aa658cd2c9d887` and `369c31b1bc7c35f0dedd52a1622b92fb53f8f8cb`. It splits the User homepage and sign-in dependencies, keeps the public homepage available offline, localizes the failed Google provider state and preloads the sign-in wordmark. The review requirement remains active. [PR #75](https://github.com/KoeurngVireakk/Koupreng-invitation_project/pull/75)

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
| V8.5.1 Financial correctness | Shared-schema baseline reproduced three failures out of 30. Isolated hosted and subscription suites passed independently twice each. Four combined runs passed 30/30, two in each order. Flyway and Web Push persistence checks passed 8/8. | Live ABA settlement remains open. | Local MySQL PASS, provider BLOCKED |
| V8.5.2–3 Browser and privacy | At `304a7258`, Chromium desktop, Chromium mobile and Firefox each passed 8/8. WebKit passed 7/8. Signed-out Admin offline launch passed on all four. Strict cookie omission failed; the private-response exclusion, update consent and draft cleanup also ran. | Physical Safari behavior remains open. | FAIL |
| V8.5.4 Push and device | Isolated application worker scopes, V74 persistence, Telegram build without a worker, and headless desktop install diagnostics. | Hardware, real VAPID delivery, display mode, camera and print acceptance remain open. | BLOCKED |
| V8.5.5 / V8.6 User and Admin UX | The 146-entry Chromium route sweep exercised two viewports and included legacy redirects. The first sweep passed 300/302 including Batch 8; the two failures were the Admin directory locator on mobile and its alias. Dedicated tests cover dock ownership, drawer keys and reduced motion. | Full state review, native Khmer copy, installed mobile ergonomics, physical assistive technology and owner visual sign-off remain open. | PARTIAL |
| V8.5.6 Performance | 200 CDP samples at 390 × 844, 4× CPU, 150 ms and 200,000 bytes/s, plus exact-build startup reruns. User sign-in cold LCP reached 2,348 ms after the wordmark preload. The prior Admin result was 2,412 ms and Studio median CLS was 0.111. | No field p75 and no staging measurements. | FAIL |
| V8.5.7 Security, CI and recovery | Maven 722 passed, 143 environment-gated skips, zero failures. Architecture and static-analysis commands passed with dependency-usage warnings. Both JS audits, the refreshed local Java Dependency-Check and Telegram's dependency audit reported no vulnerable dependencies. Disposable MySQL backup and restore matched 71 applied versions, 5 payment fixture orders and 62 tables. | GitHub Actions budget startup failure, Code Scanning disabled and production deployment gates remain open. | BLOCKED |
| V8.5.8 Release and owner approval | PR #73 and independent audit PR #75 reached `main`. Source integrity and payment guards were checked independently. | A protected review for the startup follow-up and production acceptance remain open. | BLOCKED |
