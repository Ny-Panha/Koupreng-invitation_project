# Report Center

The report selector exposes the existing report families in a dedicated navigation rail. Mobile uses one native selector. Date presets, data source, export and ledger state use the existing snapshot and query model. Saved views are scoped to the signed-in admin.

Customer reports identify administrator-created accounts, self-registration, Google, Telegram and unknown history. Subscription reports expose the source column and separate paid subscription and complimentary-grant counts. Payment reports filter out `NOT_REQUIRED` grants and preserve USD and KHR as independent totals.

The [subscription report capture](evidence/after/final/subscription-report-en-light.png) uses clearly fictional report values. The MySQL suite exercises report definitions, filters, exports, category coverage and payment accounting against seeded data.
