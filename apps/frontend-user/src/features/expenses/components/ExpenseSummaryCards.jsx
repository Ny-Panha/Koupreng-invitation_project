import { ArrowUpRight } from 'lucide-react';
import { budgetMoney } from '@/features/budget/currencyTotals';
import { expenseCategoryLabel } from '../expenseCategories';
import './ExpenseOverview.css';
export function ExpenseSummaryCards({ expenses = [], onCategory, lang = 'en', ...props }) {
    const en = lang === 'en';
    const { byCurrency = {}, currencyCode, t } = props;
    const ledgers = Object.keys(byCurrency).length ? Object.entries(byCurrency) : [[currencyCode || 'USD', props]];
    return <section className="expense-overview" aria-label={en ? 'Budget by currency' : 'ថវិកាតាមរូបិយប័ណ្ណ'}>
        {ledgers.map(([currency, totals]) => {
            const categories = expenses.filter(item => (item.currency || 'USD') === currency).reduce((result, item) => {
                const key = item.category || 'Other';
                result[key] = (result[key] || 0) + (Number(item.amount) || 0);
                return result;
            }, {});
            const rows = Object.entries(categories).sort((a, b) => b[1] - a[1]);
            const maxAmount = Math.max(...rows.map(([, value]) => value), 1);
            const used = Math.max(0, Math.min(Number(totals.percent) || 0, 100));
            return <article className={`expense-ledger${totals.isOver ? ' is-over-budget' : ''}`} key={currency}>
                <div className="expense-ledger-balance">
                    <div className="expense-ledger-heading"><strong>{currency}</strong><span>{en ? 'Expense plan' : 'ផែនការចំណាយ'}</span></div>
                    <span className="expense-ledger-label">{t ? t('sumSpent') : 'Total actual spent'}</span>
                    <strong className="expense-ledger-amount">{budgetMoney(totals.totalSpent, currency)}</strong>
                    <div className="expense-ledger-track" role="progressbar" aria-label={`${currency} ${t ? t('sumPercent') : 'Budget used'}`} aria-valuenow={used} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${totals.percent}%`}><span style={{ transform: `scaleX(${used / 100})` }} /></div>
                    <div className="expense-ledger-usage"><strong>{totals.percent}%</strong><span>{en ? 'of planned expenses recorded' : 'នៃចំណាយដែលបានគ្រោងទុក'}</span></div>
                    <dl className="expense-ledger-totals"><div><dt>{t ? t('sumTotal') : 'Planned budget'}</dt><dd>{budgetMoney(totals.totalBudget, currency)}</dd></div><div><dt>{totals.isOver ? (t ? t('sumOverBudget') : 'Over budget') : (t ? t('sumRemaining') : 'Remaining budget')}</dt><dd>{budgetMoney(totals.diff, currency)}</dd></div></dl>
                </div>
                <div className="expense-ledger-categories"><h2>{en ? 'Where it goes' : 'ការបែងចែកចំណាយ'}</h2><p>{en ? 'Recorded spending by category' : 'ចំណាយដែលបានកត់ត្រាតាមប្រភេទ'}</p>
                    {rows.map(([category, amount]) => <button type="button" key={category} onClick={() => onCategory?.(category)} disabled={!onCategory}>
                        <span className="expense-category-meta"><span>{expenseCategoryLabel(category, t)}</span><strong>{budgetMoney(amount, currency)}</strong><ArrowUpRight size={14} aria-hidden="true" /></span>
                        <span className="expense-category-track" aria-hidden="true"><span style={{ transform: `scaleX(${amount / maxAmount})` }} /></span>
                    </button>)}
                </div>
            </article>;
        })}
    </section>;
}

export default ExpenseSummaryCards;
