# Bank reconciliation runbook

1. Open the Koupreng Admin Payments workspace. Confirm the intended customer, order code, product, exact currency and amount.
2. Open ABA's official merchant records using the existing operator account. Find the final successful, unreversed transaction and verify it belongs to the merchant configured for that order.
3. Establish independent evidence that links the transaction to this order. Check the payer details and references with the official record where available. Identical-price or otherwise ambiguous orders require investigation.
4. Record the bank transaction ID, exact amount, currency, merchant and reconciliation rationale in the review form. Record enough to explain the match without including full bank account details.
5. Confirm as ADMIN. Verify the paid history entry, receipt and expected entitlement. A previously claimed bank transaction returns a conflict if submitted for another order.
6. For a late or locally cancelled hosted order, follow the same evidence standard. In unresolved cases keep the evidence in review and contact the customer through the existing support channel.
