import { expect,it } from 'vitest';
import { addMoney } from './money';
import { toExpensePayload } from '@/features/expenses/hooks/useExpenses';
import { buildFilteredExpensesCsv } from '@/features/expenses/expenseCsv';

it('uses minor units for payments and retains supported KHR decimals in exports', () => {
  expect(addMoney(.1,.2)).toBe(.3);
  expect(toExpensePayload({name:'Deposit',budget:'1',currency:'KHR',payments:[{amount:'.1'},{amount:'.2'}]}).amount).toBe(.3);
  const csv=buildFilteredExpensesCsv([{name:'Flowers',budget:'10000.25',amount:'5000.15',currency:'KHR'}]);
  expect(csv).toContain('10000.25'); expect(csv).toContain('5000.15');
  expect(csv).not.toContain('0.30000000000000004');
});
