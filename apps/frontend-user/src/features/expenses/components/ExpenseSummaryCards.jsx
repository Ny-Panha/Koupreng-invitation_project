import { ArrowUpRight,AlertTriangle,CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMemo,useState } from 'react';
import DataChart from '@/shared/charts/DataChart';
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
    <div className="budget-ledger-heading"><div><h2>{en?'Your financial plan':'ផែនការហិរញ្ញវត្ថុរបស់អ្នក'}</h2><p>{en?'Whole-event planned and recorded expenses, separately by currency.':'ថវិកាគ្រោង និងចំណាយទាំងកម្មវិធី គិតតាមរូបិយប័ណ្ណដាច់ដោយឡែក។'}</p></div><div className="budget-header-actions">{eventId && <Link className="budget-report-link" to={`/app/events/${eventId}/reports?currency=${currency}`}>{en?'Open financial report':'បើករបាយការណ៍ហិរញ្ញវត្ថុ'}<ArrowUpRight size={17} aria-hidden="true"/></Link>}<div className="budget-currency-switch" role="group" aria-label={en?'Budget currency':'រូបិយប័ណ្ណថវិកា'}>{['USD','KHR'].map(code => <button type="button" key={code} aria-pressed={currency === code} onClick={() => onCurrencyChange?.(code)}>{code === 'USD'?'$':'៛'} <span>{code}</span></button>)}</div></div></div>
    <div className="budget-story">
      <div className={`budget-balance state-${data.state}`}>
        <span className="budget-balance-label">{data.remaining<0 ? (en?'Over your plan':'លើសផែនការរបស់អ្នក') : (en?'Remaining planned budget':'ថវិកាគ្រោងនៅសល់')}</span>
        <strong className="budget-balance-amount">{money(Math.abs(data.remaining))}</strong>
        {(warning || data.state === 'balanced') && <span className="budget-health">{warning ? <AlertTriangle size={15} aria-hidden="true"/> : <CheckCircle2 size={15} aria-hidden="true"/>}{labels[data.state]}</span>}
        <dl className="budget-balance-facts"><div><dt>{en?'Planned expenses':'ចំណាយគ្រោងទុក'}</dt><dd>{money(data.planned)}</dd></div><div><dt>{en?'Recorded expenses':'ចំណាយកត់ត្រា'}</dt><dd>{money(data.spent)}</dd></div></dl>
        <div className="budget-utilization-label"><span>{en?'Plan utilization':'ការប្រើថវិកាគ្រោង'}</span><strong>{percentage}</strong></div>
        <div className="budget-utilization-track" aria-hidden="true"><span style={{transform:`scaleX(${Math.max(0,Math.min(100,data.utilization || 0))/100})`}} /></div>
        {data.utilization == null && <p className="budget-basis">{data.utilization == null ? (en?'Add planned amounts to calculate utilization.':'បញ្ចូលថវិកាគ្រោង ដើម្បីគណនាភាគរយប្រើប្រាស់។') : (en?'Based on the planned amounts of recorded expense items.':'ផ្អែកលើថវិកាគ្រោងនៃធាតុចំណាយដែលបានកត់ត្រា។')}</p>}

      </div>
      <div className="budget-insight">
        <div className="budget-view-tabs" role="group" aria-label={en?'Budget visualization':'ក្រាហ្វថវិកា'}><button type="button" aria-pressed={view === 'categories'} onClick={() => setView('categories')}>{en?'By category':'តាមប្រភេទ'}</button><button type="button" aria-pressed={view === 'timeline'} onClick={() => setView('timeline')}>{en?'Spending timeline':'ចំណាយតាមពេលវេលា'}</button></div>
        <DataChart title={view === 'categories' ? (en?'Where your budget goes':'ការបែងចែកថវិការបស់អ្នក') : (en?'Recorded expenses by date':'ចំណាយកត់ត្រាតាមកាលបរិច្ឆេទ')} description={view === 'categories' ? (en?'Largest categories first. Choose a bar or data row to filter the ledger.':'តម្រៀបប្រភេទចំណាយច្រើនមុន។ ជ្រើសរើសរបារ ឬជួរទិន្នន័យដើម្បីត្រងបញ្ជី។') : (en?'Only dated records, ordered by calendar day.':'តែកំណត់ត្រាមានកាលបរិច្ឆេទ តម្រៀបតាមថ្ងៃ។')} rows={rows} kind={view === 'categories'?'bar':'line'} currency={currency} maxVisible={6} selectedKey={selectedCategory === 'All' ? undefined : selectedCategory} onSelect={view === 'categories' && onCategory ? key => onCategory(selectedCategory === key ? 'All' : key) : undefined}/>
        {view === 'timeline' && data.undated>0 && <p className="budget-basis">{en?`${data.undated} undated expense records remain in the ledger but are excluded from this timeline.`:`កំណត់ត្រាចំណាយ ${data.undated} គ្មានកាលបរិច្ឆេទ នៅក្នុងបញ្ជី ប៉ុន្តែមិនរាប់ក្នុងក្រាហ្វតាមពេលវេលា។`}</p>}
      </div>
    </div>
    {data.invalidRecords>0 && <p className="budget-data-warning" role="alert">{en?`${data.invalidRecords} invalid amounts or unsupported currency records are excluded from this overview. Review the ledger.`:`កំណត់ត្រាចំនួន ${data.invalidRecords} មានតម្លៃ ឬរូបិយប័ណ្ណមិនត្រឹមត្រូវ ត្រូវបានដកចេញពីសង្ខេបនេះ។ សូមពិនិត្យបញ្ជី។`}</p>}
  </section>;
}
export default ExpenseSummaryCards;
