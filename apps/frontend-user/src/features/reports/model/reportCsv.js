import { safeCsvCell } from '@/features/guests/model/guestImport';

export function buildReportCsv(report, { kind = 'all', currency = '' } = {}) {
  const rows = [['Record type', 'Name / category', 'Date', 'Currency', 'Amount', 'Allocated budget']];
  if (kind !== 'expenses') report.incomeRows.forEach(row => rows.push(['Received gift', row.name, row.date, row.currency, row.amount.toFixed(2), '']));
  if (kind !== 'income') report.expenseRows.forEach(row => rows.push(['Expense', row.category, row.date, row.currency, row.hasActual ? row.amount.toFixed(2) : '', row.budget.toFixed(2)]));
  for (const code of currency ? [currency] : ['USD', 'KHR']) {
    rows.push(['Total recognized income', '', '', code, report.totalIncome[code].toFixed(2), '']);
    rows.push(['Total recorded expenses', '', '', code, report.totalExpenses[code].toFixed(2), '']);
    rows.push(['Event surplus / deficit', '', '', code, report.netBalance[code].toFixed(2), '']);
  }
  return '\uFEFF' + rows.map(row => row.map(safeCsvCell).join(',')).join('\r\n');
}
