# V4.3 financial reporting semantics

This implementation changes Frontend User presentation/calculation only. Backend
DTOs, prices, access controls, payment verification and database migrations remain
unchanged.

| Report concept | Actual source and interpretation |
|---|---|
| Total budget | `budget.totalBudget` only when its currency is explicitly confirmed and totals are comparable. A period/type-filtered report cannot reuse this whole-event allocation. |
| Planned expenses | Sum of the filtered item estimates (`estimatedCost` / `budget` / `plannedCost`). This is a plan, not an invoice. |
| Recognized income | Received manual gift records. Explicit pending, rejected, unknown or unverified states are excluded, including `verified:false`. A legacy manual gift with no status uses the existing received-gift collection contract; this does not certify an external payment. |
| Recorded / paid expenses | Sum of the filtered recorded payments (`actualCost` / `amount`). Backend `BudgetService.applyRequest` derives `actualCost` from `notes.payments`; it does not supply an accrual ledger. |
| Outstanding payable | Unavailable. The API has no authoritative invoiced/accrued total or unpaid-invoice model. The report displays this limitation and leaves the model value `null`. |
| Budget remaining | Confirmed whole-event allocation, or the filtered planned-item total, less recorded expenses. Kept distinct from an outstanding payable. The legacy `unpaidBalance` property is preserved for existing consumers but is labeled Budget remaining. |
| Balance | Recognized income minus recorded expense payments, independently for each currency. |
| Profit / loss | Positive/negative portions of that cash-basis balance. UI explicitly labels the basis; formal accrual profit/loss is unavailable. No conversion or invented expense is added. |

`filterFinancialSource` applies currency, Cambodia calendar dates and record type
before building the report. Summary, payment-basis table, income/expense records,
category totals, CSV and A4 output consume that same report. Whole-event attendance
is explicitly separate. Unknown/invalid dates are excluded from dated scopes;
valid undated amounts remain in the unfiltered ledger.

Amounts retain the existing two-decimal backend contract for both currencies.
Arithmetic sums integer minor units with safe-integer checks. USD and KHR are
never combined. A disagreement between server aggregates and loaded records is
reported visibly; report totals consistently use their loaded transaction rows.

Transaction output retains recorded dates, contributor/expense item, category,
currency, amount, vendor/payment method and supported notes. CSV cells use the
existing formula-injection escaping. Expense record dates are labeled Record date;
they are not represented as individual installment payment dates.

A4 keeps the event identity, reporting period, currency/scope, breakdowns, financial
result, limitations, transaction rows, notes, prepared/reviewed signature areas and
Cambodia-time print date. No unsupported organization, operator or approver identity
is fabricated. Browser print/PDF remains a local document operation.
