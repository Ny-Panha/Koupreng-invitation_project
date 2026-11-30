import { safeCsvCell } from '@/features/guests/model/guestImport';

export function buildReportCsv(report, { kind = 'all', currency = '' } = {}) {
  const rows = [['Record type', 'Name / category', 'Date', 'Currency', 'Amount', 'Planned expense', 'Notes']];
  if (kind !== 'expenses') report.incomeRows.forEach(row => rows.push(['Received gift', row.name, row.date, row.currency, row.amount.toFixed(2), '', row.note]));
  if (kind !== 'income') report.expenseRows.forEach(row => rows.push(['Expense', [row.name,row.category].filter(Boolean).join(' / '), row.date, row.currency, row.hasActual ? row.amount.toFixed(2) : '', row.budget.toFixed(2), row.note]));
  for (const code of currency ? [currency] : ['USD', 'KHR']) {
    rows.push(['Total recognized income', '', '', code, report.totalIncome[code].toFixed(2), '']);
    rows.push(['Total recorded expenses', '', '', code, report.totalExpenses[code].toFixed(2), '']);
    rows.push(['Event surplus / deficit', '', '', code, report.netBalance[code].toFixed(2), '']);
    rows.push(['Paid expenses', '', '', code, report.paidExpenses[code].toFixed(2), '']);
    rows.push(['Cash-basis profit / surplus', '', '', code, report.profit[code].toFixed(2), '']);
    rows.push(['Cash-basis loss / deficit', '', '', code, report.loss[code].toFixed(2), '']);
    rows.push(['Outstanding payable unavailable from API', '', '', code, '', '']);
  }
  return '\uFEFF' + rows.map(row => [...row, ...Array(Math.max(0, 7 - row.length)).fill('')].map(safeCsvCell).join(',')).join('\r\n');
}
