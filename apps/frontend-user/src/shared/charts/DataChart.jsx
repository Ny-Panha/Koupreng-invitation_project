import { Component, lazy, Suspense, useId,useMemo } from 'react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { chartRows,chartValue } from './chartFormat';
import './DataChart.css';

const ChartRenderer=lazy(() => import('./ChartRenderer'));
class ChartBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError() {return {failed:true};}
  render() {return this.state.failed ? <p className="kp-chart-unavailable" role="status">{this.props.message}</p> : this.props.children;}
}

// Accepts authorized, already loaded aggregates. It never fetches or expands a roster.
export default function DataChart({title,description,rows=[],currency,kind='bar',onSelect,selectedKey,actions,summary,maxVisible=8,className='',centerLabel}) {
  const lang=useLanguageStore(state => state.lang),en=lang === 'en',id=useId();
  const valid=useMemo(() => chartRows(rows,kind),[rows,kind]);
  const visible=useMemo(() => kind === 'bar' ? valid.slice(0,maxVisible) : valid,[valid,kind,maxVisible]);
  const invalid=rows.length-valid.length;
  const empty=!visible.length || kind === 'donut' && !visible.some(row => row.value>0);
  return <figure className={`kp-chart ${className}`} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
    <figcaption className="kp-chart-heading"><div><h2 id={`${id}-title`}>{title}</h2><p id={`${id}-description`}>{description}</p></div>{actions}</figcaption>
    {summary && <p className="kp-chart-summary">{summary}</p>}
    {invalid>0 && <p role="status" className="kp-chart-note">{en ? `${invalid} invalid values are excluded.` : `តម្លៃមិនត្រឹមត្រូវ ${invalid} ត្រូវបានដកចេញ។`}</p>}
    {empty ? <div className="kp-chart-empty" role="status">{en ? 'No data to visualize in this scope.' : 'មិនមានទិន្នន័យសម្រាប់បង្ហាញក្នុងជម្រើសនេះទេ។'}</div> : <>
      <ChartBoundary message={en ? 'The chart is unavailable. The data remains available below.' : 'មិនអាចបង្ហាញក្រាហ្វបានទេ។ ទិន្នន័យនៅតែអាចមើលខាងក្រោម។'}>
        <Suspense fallback={<div className="kp-chart-loading" role="status">{en ? 'Loading visualization…' : 'កំពុងផ្ទុកក្រាហ្វ…'}</div>}>
          <div className="kp-chart-plot"><ChartRenderer rows={visible} kind={kind} currency={currency} lang={lang} onSelect={onSelect} selectedKey={selectedKey} />{kind === 'donut' && centerLabel && <div className="kp-chart-center"><strong>{chartValue(valid.reduce((sum,row) => sum+row.value,0),undefined,lang)}</strong><span>{centerLabel}</span></div>}</div>
        </Suspense>
      </ChartBoundary>
      {kind === 'bar' && valid.length>visible.length && <p className="kp-chart-note">{en ? `Showing the first ${visible.length} of ${valid.length} categories. All values are in the data table.` : `បង្ហាញ ${visible.length} ក្នុងចំណោម ${valid.length} ប្រភេទ។ តម្លៃទាំងអស់មានក្នុងតារាងទិន្នន័យ។`}</p>}
    </>}
    <details className="kp-chart-data"><summary>{en ? 'View data' : 'មើលទិន្នន័យ'}<span>{valid.length} {en ? (valid.length === 1 ? 'row' : 'rows') : 'ជួរ'}</span></summary>
      <div className="kp-chart-table-scroll" tabIndex={0} role="region" aria-label={title}><table><caption className="sr-only">{title} · {currency || (en ? 'Records' : 'កំណត់ត្រា')}</caption><thead><tr><th scope="col">{en ? 'Category / date' : 'ប្រភេទ / កាលបរិច្ឆេទ'}</th><th scope="col">{currency || (en ? 'Records' : 'កំណត់ត្រា')}</th></tr></thead><tbody>{valid.map(row => <tr key={row.key}><th scope="row">{onSelect && row.selectable !== false ? <button type="button" aria-pressed={row.key === selectedKey} onClick={() => onSelect(row.key)}>{row.label}</button> : row.label}</th><td>{chartValue(row.value,currency,lang)}</td></tr>)}</tbody></table></div>
    </details>
  </figure>;
}
