import { chartValue } from '@/shared/charts/chartFormat';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { useLanguageStore } from '@/stores/useLanguageStore';
import './RecordSummary.css';

// An ordinary HTML ledger. No chart components or chart-engine imports belong here.
export default function RecordSummary({ title, description, rows = [], currency, onSelect, selectedKey, actions, summary, className = '' }) {
  const copy = useUiCopy();
  const lang = useLanguageStore(state => state.lang);
  return <section className={`record-summary ${className}`} aria-label={title}>
    <header><h2>{title}</h2>{actions}</header>
    {description && <p>{description}</p>}
    {rows.length ? <table><caption className="sr-only">{title}</caption><thead><tr><th scope="col">{copy('ព័ត៌មាន', 'Details')}</th><th scope="col">{currency || copy('ចំនួន', 'Count')}</th></tr></thead><tbody>{rows.map(row => <tr key={row.key} data-selected={selectedKey === row.key}>
      <th scope="row">{onSelect && row.selectable !== false ? <button type="button" aria-pressed={selectedKey === row.key} onClick={() => onSelect(row.key)}>{row.label}</button> : row.label}</th>
      <td>{chartValue(row.value, currency, lang)}</td>
    </tr>)}</tbody></table> : <p role="status">{copy('មិនទាន់មានទិន្នន័យ', 'No records yet')}</p>}
    {summary && <p>{summary}</p>}
  </section>;
}
