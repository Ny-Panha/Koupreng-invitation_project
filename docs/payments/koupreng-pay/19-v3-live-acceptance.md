# V3 controlled live acceptance

**Status on December 12, 2026 · BLOCKED**

No financial approval was requested because the order-to-bank binding prerequisite could not be met. No test order was created against a live bank session. USD 0.01 was entered on the public checkout and the QR screen was observed. No funds moved, no original bank alert was generated for the test, and no live entitlement or receipt resulted. The no-admin path was exercised with isolated application fixtures.

## Approval details for a future run

Run in an isolated acceptance environment only after ABA enrollment, exact order binding and sandbox verification. Use a test account and test order through the authorized ABA integration. Present the owner with the verified merchant **KOEURNG VIREAK**, amount **USD 0.01**, the selected test subscription or template, the actual KoupReng order reference and the reconciliation plan. The product and price must be configured in the server-controlled test catalog. The owner approves the specific payment and completes any required banking authentication.

1. Confirm the checkout returns the correct ABA session and genuine KHQR for the approved order, amount and currency. Record the provider expiry and sanitized correlation identifiers.
2. After the owner pays, confirm authoritative status for that session. If ABA sends a PayWay Telegram alert, follow the original message through Telegram, the worker and the evidence row with no operator action.
3. Check the correct order reaches paid exactly once and the resulting subscription or template access appears. Verify the buyer receipt, the configured notification and signed webhook output, and the proof of zero administrative approval actions.
4. Record the bank transaction in the controlled test ledger. Follow the approved cleanup and reconciliation plan for the test entitlement and receipt. Preserve financial audit records and obtain separate authorization if a refund is requested.

If the only available checkout is the public unbound link, stop before payment. A separate transfer solely to provoke a Telegram notification cannot establish order-level acceptance. [Correlation requirements](18-v3-order-correlation.md)
