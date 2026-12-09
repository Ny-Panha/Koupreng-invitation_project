import { ArrowUpRight,AlertTriangle,CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMemo,useState } from 'react';
import RecordSummary from '@/shared/ui/RecordSummary';
import { chartValue } from '@/shared/charts/chartFormat';
import { budgetView } from '../budgetView';
import { expenseCategoryLabel } from '../expenseCategories';
import './ExpenseOverview.css';

export function ExpenseSummaryCards({expenses=[],onCategory,selectedCategory,lang='en',t,currency='USD',onCurrencyChange,eventId}) {
  const en=lang === 'en';
  const [view,setView]=useState('categories');
  const data=useMemo(() => budgetView(expenses,currency),[expenses,currency]);
  const money=value => chartValue(value,currency,lang);
  const percentage=data.utilization == null ? '—' : `${new Intl.NumberFormat(en ? 'en-US':'km-KH',{maximumFractionDigits:1}).format(data.utilization)}%`;
  const labels={over:en?'Over planned budget':'លើសថវិកាគ្រោងទុក',near:en?'Approaching your plan':'ជិតដល់ថវិកាគ្រោងទុក',balanced:en?'Plan fully used':'បានប្រើថវិកាគ្រោងទាំងអស់',available:en?'Room in your plan':'ថវិកាគ្រោងនៅសល់',empty:en?'Build your expense plan':'ចាប់ផ្តើមគម្រោងចំណាយ',unplanned:en?'Spending without a plan':'មានចំណាយដោយគ្មានថវិកាគ្រោង'};
  const rows=view === 'categories' ? data.categories.map(row => ({...row,label:expenseCategoryLabel(row.key,t,lang)})) : data.trend;
  const warning=['over','near','unplanned'].includes(data.state);
  return <section className="budget-ledger" aria-label={en?'Budget overview':'ទិដ្ឋភាពថវិកា'}>
    <div className="budget-ledger-heading">
      <div className="budget-ledger-title-group">
        <h2>{en?'Budget by currency':'ផែនការហិរញ្ញវត្ថុរបស់អ្នក'}</h2>
        {(warning || data.state === 'balanced' || data.state === 'available') && (
          <span className={`budget-health state-${data.state}`}>
            {warning ? <AlertTriangle size={14} aria-hidden="true"/> : <CheckCircle2 size={14} aria-hidden="true"/>}
            {labels[data.state]}
          </span>
        )}
      </div>
      <div className="budget-header-actions">
        {eventId && <Link className="budget-report-link" to={`/app/events/${eventId}/reports?currency=${currency}`}>{en?'Open financial report':'បើករបាយការណ៍ហិរញ្ញវត្ថុ'}<ArrowUpRight size={16} aria-hidden="true"/></Link>}
        <div className="budget-currency-switch" role="group" aria-label={en?'Budget currency':'រូបិយប័ណ្ណថវិកា'}>
          {['USD','KHR'].map(code => <button type="button" key={code} aria-pressed={currency === code} onClick={() => onCurrencyChange?.(code)}>{code === 'USD'?'$':'៛'} <span>{code}</span></button>)}
        </div>
      </div>
    </div>

    <div className="budget-kpi-strip" role="list" aria-label={en?'Budget metrics':'តួលេខថវិកា'}>
      <div className={`budget-kpi-card budget-kpi-primary state-${data.state}`} role="listitem">
        <span className="budget-kpi-label">{data.remaining<0 ? (en?'Over your plan':'លើសផែនការរបស់អ្នក') : (en?'Remaining planned budget':'ថវិកាគ្រោងនៅសល់')}</span>
        <strong className="budget-kpi-amount">{money(Math.abs(data.remaining))}</strong>
      </div>
      <div className="budget-kpi-card" role="listitem">
        <span className="budget-kpi-label">{en?'Planned expenses':'ចំណាយគ្រោងទុក'}</span>
        <strong className="budget-kpi-value">{money(data.planned)}</strong>
      </div>
      <div className="budget-kpi-card" role="listitem">
        <span className="budget-kpi-label">{en?'Recorded expenses':'ចំណាយកត់ត្រា'}</span>
        <strong className="budget-kpi-value">{money(data.spent)}</strong>
      </div>
      <div className={`budget-kpi-card budget-kpi-utilization state-${data.state}`} role="listitem">
        <div className="budget-utilization-label">
          <span>{en?'Plan utilization':'ការប្រើថវិកាគ្រោង'}</span>
          <strong>{percentage}</strong>
        </div>
        <div className="budget-utilization-track" aria-hidden="true">
          <span style={{transform:`scaleX(${Math.max(0,Math.min(100,data.utilization || 0))/100})`}} />
        </div>
        {data.utilization == null && <p className="budget-basis">{en?'Add planned amounts to track progress.':'បញ្ចូលថវិកាគ្រោង ដើម្បីគណនាភាគរយ។'}</p>}
      </div>
    </div>

    <div className="budget-insight">
      {data.overBudgetCategories?.length > 0 && (
        <div className="budget-overrun-alerts" role="status" aria-label={en ? 'Category budget alerts' : 'ការជូនដំណឹងថវិកាតាមប្រភេទ'}>
          <span className="budget-overrun-title">
            <AlertTriangle size={14} aria-hidden="true" />
            {en ? 'Over planned category limit:' : 'ប្រភេទចំណាយលើសផែនការ៖'}
          </span>
          <div className="budget-overrun-pills">
            {data.overBudgetCategories.slice(0, 4).map(item => (
              <button
                key={item.key}
                type="button"
                className="budget-overrun-pill"
                aria-pressed={selectedCategory === item.key}
                onClick={() => onCategory?.(selectedCategory === item.key ? 'All' : item.key)}
              >
                {expenseCategoryLabel(item.key, t, lang)} (+{money(item.overAmount)})
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="budget-view-tabs" role="group" aria-label={en?'Budget summary':'សង្ខេបថវិកា'}>
        <button type="button" aria-pressed={view === 'categories'} onClick={() => setView('categories')}>{en?'By category':'តាមប្រភេទ'}</button>
        <button type="button" aria-pressed={view === 'timeline'} onClick={() => setView('timeline')}>{en?'Spending timeline':'ចំណាយតាមពេលវេលា'}</button>
      </div>
      <RecordSummary title={view === 'categories' ? (en?'Recorded expenses by category':'ការបែងចែកថវិការបស់អ្នក') : (en?'Recorded expenses by date':'ចំណាយកត់ត្រាតាមកាលបរិច្ឆេទ')} rows={rows} kind={view === 'categories'?'bar':'line'} currency={currency} maxVisible={6} selectedKey={selectedCategory === 'All' ? undefined : selectedCategory} onSelect={view === 'categories' && onCategory ? key => onCategory(selectedCategory === key ? 'All' : key) : undefined}/>
      {view === 'timeline' && data.undated>0 && <p className="budget-basis">{en?`${data.undated} undated expense records remain in the ledger but are excluded from this timeline.`:`កំណត់ត្រាចំណាយ ${data.undated} គ្មានកាលបរិច្ឆេទ នៅក្នុងបញ្ជី ប៉ុន្តែមិនរាប់ក្នុងបញ្ជីតាមពេលវេលា។`}</p>}
    </div>
    {data.invalidRecords>0 && <p className="budget-data-warning" role="alert">{en?`${data.invalidRecords} invalid amounts or unsupported currency records are excluded from this overview. Review the ledger.`:`កំណត់ត្រាចំនួន ${data.invalidRecords} មានតម្លៃ ឬរូបិយប័ណ្ណមិនត្រឹមត្រូវ ត្រូវបានដកចេញពីសង្ខេបនេះ។ សូមពិនិត្យបញ្ជី។`}</p>}
  </section>;
}
export default ExpenseSummaryCards;
