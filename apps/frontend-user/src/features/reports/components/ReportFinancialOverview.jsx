import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import './ReportFinancialOverview.css';

export default function ReportFinancialOverview({ report, t, formatAmount, lang }) {
  const rows = [
    ['income', report.totalIncome, 'incomeDetail', ArrowDownLeft],
    ['estimated', report.plannedBudget, 'estimatedDetail', null],
    ['expenses', report.totalExpenses, 'expensesDetail', ArrowUpRight],
    ['balance', report.unpaidBalance, 'balanceDetail', null],
  ];
  return <section className="report-financial-overview" aria-label={t('financialSummary')}>
    {['USD','KHR'].map(currency => {
      const maximum = Math.max(...rows.slice(0, 3).map(([, amounts]) => Math.abs(amounts[currency])), 1);
      return <article className="report-currency-overview" key={currency} aria-label={`${currency} ${t('financialSummary')}`}>
        <h2>{currency}</h2>
        <dl>{rows.map(([key, amounts, detail, Icon]) => <div className={`report-currency-row is-${key}`} key={key}>
          <dt>{Icon && <Icon size={16} aria-hidden="true" />}<span>{key === 'balance' ? (lang === 'en' ? 'Budget remaining' : 'ថវិកានៅសល់') : t(key)}<small>{t(detail)}</small></span></dt>
          <dd>{formatAmount(amounts[currency], currency)}</dd>
          {key !== 'balance' && <span className="report-comparison-track" aria-hidden="true"><span style={{transform:`scaleX(${Math.abs(amounts[currency]) / maximum})`}} /></span>}
        </div>)}</dl>
      </article>;
    })}
  </section>;
}
