import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import './ReportFinancialOverview.css';

export default function ReportFinancialOverview({ report, t, formatAmount, lang, currency: selectedCurrency }) {
  const rows = [
    ['income', report.totalIncome, 'incomeDetail', ArrowDownLeft],
    ['estimated', report.plannedBudget, 'estimatedDetail', null],
    ['expenses', report.totalExpenses, 'expensesDetail', ArrowUpRight],
    ['balance', report.unpaidBalance, 'balanceDetail', null],
  ];
  return <section className="report-financial-overview" aria-label={t('financialSummary')}>
    {(selectedCurrency ? [selectedCurrency] : ['USD','KHR']).map(currency => {
      const maximum = Math.max(...rows.slice(0, 3).map(([, amounts]) => Math.abs(amounts[currency])), 1);
      const net = report.netBalance[currency];
      const allocated=report.allocatedBudget?.[currency];
      const budget = allocated ?? report.plannedBudget[currency];
      const spent = report.totalExpenses[currency];
      const utilization = budget > 0 ? Math.round(spent / budget * 100) : null;
      return <article className="report-currency-overview" key={currency} aria-label={`${currency} ${t('financialSummary')}`}>
        <h2>{currency}</h2>
        {allocated != null && <div className="report-event-result"><span>{lang === 'en' ? 'Allocated budget' : 'ថវិកាកំណត់សរុប'}</span><strong>{formatAmount(allocated,currency)}</strong></div>}
        <div className={`report-event-result ${net < 0 ? 'is-deficit' : net > 0 ? 'is-surplus' : 'is-balanced'}`}>
          <span>{net < 0 ? (lang === 'en' ? 'Event deficit' : 'ឱនភាពកម្មវិធី') : net > 0 ? (lang === 'en' ? 'Event surplus' : 'អតិរេកកម្មវិធី') : (lang === 'en' ? 'Balanced' : 'សមតុល្យ')}</span>
          <strong>{formatAmount(net, currency)}</strong>
          <small>{lang === 'en' ? 'Recognized income − recorded expenses' : 'ចំណូលដែលបានទទួល − ចំណាយដែលបានកត់ត្រា'}</small>
        </div>
        <dl>{rows.map(([key, amounts, detail, Icon]) => <div className={`report-currency-row is-${key}`} key={key}>
          <dt>{Icon && <Icon size={16} aria-hidden="true" />}<span>{key === 'balance' ? (lang === 'en' ? 'Budget remaining' : 'ថវិកានៅសល់') : t(key)}<small>{key === 'balance' && allocated != null ? (lang === 'en' ? 'Allocated budget less recorded expenses' : 'ថវិកាកំណត់ ដកចំណាយបានកត់ត្រា') : t(detail)}</small></span></dt>
          <dd>{formatAmount(amounts[currency], currency)}</dd>
          {key !== 'balance' && <span className="report-comparison-track" aria-hidden="true"><span style={{transform:`scaleX(${Math.abs(amounts[currency]) / maximum})`}} /></span>}
        </div>)}</dl>

        {utilization !== null && <div className="report-budget-utilization"><span>{lang === 'en' ? 'Budget utilization' : 'ការប្រើប្រាស់ថវិកា'} <strong>{utilization}%</strong></span><div role="progressbar" aria-label={lang === 'en' ? `${currency} budget utilization` : `ការប្រើប្រាស់ថវិកា ${currency}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, utilization)} aria-valuetext={`${utilization}%`}><span style={{ transform: `scaleX(${Math.min(1, spent / budget)})` }} /></div></div>}
      </article>;
    })}
  </section>;
}
