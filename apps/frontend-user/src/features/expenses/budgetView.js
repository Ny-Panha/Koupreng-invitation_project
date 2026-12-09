import { buildFinancialReport } from '@/features/reports/model/financialReport';
import { addMoney } from '@/shared/utils/money';
import { cambodiaDay } from '@/shared/charts/chartFormat';

export function budgetView(expenses,currency='USD') {
  const report=buildFinancialReport({expenses});
  const planned=report.plannedBudget[currency],spent=report.totalExpenses[currency];
  const remaining=report.remainingBudget[currency];
  const utilization=planned>0 ? spent/planned*100 : null;
  const categories=report.categoryTotals.filter(row => row.currency === currency).map(row => ({key:row.category,label:row.category,value:row.amount[currency]})).sort((a,b) => b.value-a.value);
  const byCategoryVariance=new Map();
  for(const row of report.expenseRows.filter(row => row.currency === currency)) {
    const key=row.category || 'Other';
    const current=byCategoryVariance.get(key) || {planned:0,spent:0};
    current.planned=addMoney(current.planned,Number(row.budget ?? row.estimatedCost ?? row.plannedCost ?? 0) || 0);
    current.spent=addMoney(current.spent,Number(row.amount ?? 0) || 0);
    byCategoryVariance.set(key,current);
  }
  const overBudgetCategories=[...byCategoryVariance.entries()]
    .filter(([,totals]) => totals.planned>0 && totals.spent>totals.planned)
    .map(([key,totals]) => ({key,planned:totals.planned,spent:totals.spent,overAmount:Math.round((totals.spent-totals.planned)*100)/100}))
    .sort((a,b) => b.overAmount-a.overAmount);
  const days=new Map();let undated=0;
  for(const row of report.expenseRows.filter(row => row.currency === currency && row.hasActual)) {
    const date=cambodiaDay(row.date);
    if(!date) {undated++;continue;}
    days.set(date,addMoney(days.get(date) || 0,row.amount));
  }
  const trend=[...days].sort(([a],[b]) => a.localeCompare(b)).map(([date,value]) => ({key:date,date,label:date,value}));
  return {planned,spent,remaining,utilization,categories,overBudgetCategories,trend,undated,invalidRecords:report.invalidRecords,
    state:planned === 0 ? spent>0 ? 'unplanned' : 'empty' : remaining<0 ? 'over' : remaining===0 ? 'balanced' : utilization>=90 ? 'near' : 'available'};
}
