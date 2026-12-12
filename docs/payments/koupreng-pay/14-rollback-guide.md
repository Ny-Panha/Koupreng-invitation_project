# Rollback

1. Set `ABA_WEB_CHECKOUT_TELEGRAM_AUTO_SETTLE=false` to stop the hosted verification gate, then set `ABA_WEB_CHECKOUT_ENABLED=false` to stop new hosted orders. Existing fixed links remain available for their supported offers.
2. Set `KOUPRENG_PAY_WEBHOOK_ENABLED=false` to pause signed delivery. Durable rows stay available for investigation or resumption.
3. Keep `SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE=false` when any hosted orders were offered through the shared merchant account. The current backend has a historical guard. A prior application version lacks that guard.
4. Keep admin reconciliation available for outstanding hosted orders and late transactions. Confirm bank evidence in the official merchant portal before granting access.
5. Leave V71 through V73 applied during application rollback. Export relevant order and evidence state before an operational restore. Restoring an earlier data backup needs an explicit bank-transaction reconciliation plan for payments received after the backup.
