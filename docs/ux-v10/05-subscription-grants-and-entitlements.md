# Subscription grants

Admins select a grantable plan from the configured catalog. The service snapshots its benefits, supports immediate assignment, replacement, expiry, extension, revocation and scheduling after protected paid access. It locks the account and relevant subscription rows during transitions. User entitlements resolve the effective snapshot and prioritize confirmed paid access.

A complimentary grant records its source, reason, actor and access period. The stored payment state is `NOT_REQUIRED`. Payment evidence and receipt reports omit these grants. Paid receipts continue through the existing reconciliation workflow.

The real MySQL tests cover Premium, Pro and Basic, expiry extension, revocation to Free, rejection of an overlapping window, future-dated access becoming effective, forbidden requests and exclusion from payment evidence. The report source filter returns the grant. Long-running expiry, concurrent grant changes and every paid-plan combination need further verification.
