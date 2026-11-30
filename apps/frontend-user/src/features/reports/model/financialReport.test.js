import { describe, expect, it } from "vitest";
import { asList, buildFinancialReport, filterFinancialSource, normalizeCurrency } from "./financialReport";
import { buildReportCsv } from './reportCsv';

describe("financial report model", () => {
  it("keeps USD and KHR income and expenses independent", () => {
    const report = buildFinancialReport({
      gifts: [
        { id: 1, name: "Dara", amount: 125, currency: "USD", method: "ABA" },
        { id: 2, name: "Sokha", amount: 200000, currencyCode: "KHR", method: "Cash" },
      ],
      expenses: [
        { id: 3, estimatedCost: 30, actualCost: 25, currency: "USD" },
        { id: 4, budget: 70000, amount: 50000, currency: "KHR" },
      ],
      guests: [{ id: 10, guestName: "Dara", sideType: "GROOM" }],
      rsvps: [{ guestId: 10, responseStatus: "ATTENDING", attendeeCount: 3 }],
      checkIns: [{ guestId: 10, active: true }, { guestId: 11, active: false }],
    });

    expect(report.totalIncome).toEqual({ USD: 125, KHR: 200000 });
    expect(report.totalExpenses).toEqual({ USD: 25, KHR: 50000 });
    expect(report.plannedBudget).toEqual({ USD: 30, KHR: 70000 });
    expect(report.unpaidBalance).toEqual({ USD: 5, KHR: 20000 });
    expect(report.digitalIncome).toEqual({ USD: 125, KHR: 0 });
    expect(report.cashIncome).toEqual({ USD: 0, KHR: 200000 });
    expect(report.netBalance).toEqual({ USD: 100, KHR: 150000 });
    expect(report.incomeRows[0].side).toBe("ខាងកូនកំលោះ");
    expect(report.guestStats).toEqual({ invited: 1, attending: 3, gifted: 2, checkedIn: 1 });
  });

  it("defaults legacy currency-less records to USD and only counts actual expense values", () => {
    const report = buildFinancialReport({
      gifts: [{ amount: "80" }],
      expenses: [{ estimatedCost: 300, actualCost: null }, { actualCost: "45" }],
    });

    expect(normalizeCurrency({})).toBe("USD");
    expect(report.totalIncome).toEqual({ USD: 80, KHR: 0 });
    expect(report.totalExpenses).toEqual({ USD: 45, KHR: 0 });
  });

  it("normalizes supported list response shapes", () => {
    expect(asList({ data: [{ id: 1 }] })).toEqual([{ id: 1 }]);
    expect(asList({ content: [{ id: 2 }] })).toEqual([{ id: 2 }]);
  });
  it('sums minor units, excludes pending and invalid records, and identifies an exact deficit', () => {
    const report = buildFinancialReport({ gifts: [{ amount: '0.10' }, { amount: '0.20' }, { amount: 100, status: 'PENDING' }, { amount: 'bad' }, { amount: 100, currency: 'EUR' }], expenses: [{ actualCost: '0.40' }] });
    expect(report.totalIncome.USD).toBe(.3);
    expect(report.netBalance.USD).toBe(-.1);
    expect(report.netBalance.KHR).toBe(0);
    expect(report.pendingContributions).toBe(1);
    expect(report.invalidRecords).toBe(2);
  });
  it('applies the same period/currency dataset to totals and safe Khmer CSV', () => {
    const source = { gifts: [{ name: '=SUM(1,2)', amount: '1.25', currency: 'KHR', date: '2026-11-29' }, { amount: 200, currency: 'USD', date: '2026-11-29' }, { amount: 400, currency: 'KHR' }] };
    const report = buildFinancialReport(filterFinancialSource(source, { currency: 'KHR', from: '2026-11-29', to: '2026-11-29' }));
    expect(report.totalIncome).toEqual({ USD: 0, KHR: 1.25 });
    expect(report.incomeRows).toHaveLength(1);
    const csv = buildReportCsv(report, { currency: 'KHR' });
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=SUM(1,2)");
    expect(csv).toContain('1.25');
    expect(csv).not.toContain('USD');
  });
  it('filters timestamped records by Cambodia day and excludes malformed dates from dated scopes', () => {
    const source={gifts:[{amount:10,date:'2026-11-29T18:00:00Z'},{amount:20,date:'2026-11-30'},{amount:50,date:'2026-02-30'},{amount:100,date:'2026-11-30T10:00:00'}]};
    const report=buildFinancialReport(filterFinancialSource(source,{from:'2026-11-30',to:'2026-11-30'}));
    expect(report.totalIncome.USD).toBe(30);
    expect(report.incomeRows.map(row => row.date)).toEqual(['2026-11-30','2026-11-30']);
    expect(buildFinancialReport(source).totalIncome.USD).toBe(180);
  });
  it('flags inconsistent server aggregates and keeps rows, exports and totals on one ledger', () => {
    const source={budget:{currency:'USD',totalsComparable:true,totalBudget:'5000.25',estimatedByCurrency:{USD:'1200.15'},actualByCurrency:{USD:'600.10'}},expenses:[{amount:10,budget:20,currency:'USD',date:'2026-11-29'}]};
    const report=buildFinancialReport(source);
    expect(report.totalExpenses.USD).toBe(10);
    expect(report.plannedBudget.USD).toBe(20);
    expect(report.remainingBudget.USD).toBe(4990.25);
    expect(report.aggregateMismatch).toBe(true);
    expect(report.allocatedBudget).toEqual({USD:5000.25,KHR:null});
    expect(buildFinancialReport(filterFinancialSource(source,{from:'2026-11-29'})).totalExpenses.USD).toBe(10);
    expect(buildFinancialReport({...source,budget:{...source.budget,currency:null,totalsComparable:false}}).allocatedBudget).toEqual({USD:null,KHR:null});
  });
  it('excludes explicitly unverified and pending payments even if a legacy gift status is absent', () => {
    const report = buildFinancialReport({ gifts: [{amount: 20, verified: false}, {amount: 30, paymentStatus: 'PENDING'}, {amount: 40, verificationStatus: 'UNVERIFIED'}, {amount: '.10'}, {amount: '0.20', status: 'VERIFIED'}], expenses: [{amount: '0.30'}] });
    expect(report.totalIncome.USD).toBe(.2);
    expect(report.paidExpenses.USD).toBe(.3);
    expect(report.loss.USD).toBe(.1);
    expect(report.profit.USD).toBe(0);
    expect(report.outstandingExpenses.USD).toBeNull();
  });
  it('applies report type to the same rows, summary, cash result and CSV', () => {
    const report = buildFinancialReport(filterFinancialSource({gifts:[{amount: 10}], expenses:[{amount: 3}]}, {kind:'expenses'}));
    expect(report.totalIncome.USD).toBe(0);
    expect(report.incomeRows).toEqual([]);
    expect(report.netBalance.USD).toBe(-3);
    expect(buildReportCsv(report, {kind:'expenses'})).not.toContain('Received gift');
  });
  it('carries recorded dates, item descriptions and safe notes into transaction exports', () => {
    const report = buildFinancialReport({expenses:[{name:'Venue deposit',category:'Venue',amount:'1.25',date:'2026-11-30',notes:JSON.stringify({text:'=unsafe formula',payments:[{amount:'1.25'}]})}]});
    expect(report.expenseRows[0]).toMatchObject({name:'Venue deposit',note:'=unsafe formula',date:'2026-11-30'});
    const csv=buildReportCsv(report);
    expect(csv).toContain('Venue deposit / Venue');
    expect(csv).toContain("'=unsafe formula");
    expect(csv).toContain('2026-11-30');
  });
});
