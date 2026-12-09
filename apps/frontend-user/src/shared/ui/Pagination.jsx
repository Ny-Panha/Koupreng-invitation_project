import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useUiCopy } from '../i18n/useUiCopy';
import './Pagination.css';

export default function Pagination({ page, size, total, onPageChange, onSizeChange,
  sizes = [10, 25, 50, 100], loading = false, ariaLabel }) {
  const copy = useUiCopy();
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.max(0, Math.min(page, pages - 1));
  const start = Math.max(0, Math.min(current - 2, pages - 5));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  return <nav className="k-pagination" aria-label={ariaLabel || copy('ទំព័រកំណត់ត្រា', 'Record pages')} aria-busy={loading}>
    <p className="k-pagination-range" role="status">{loading ? copy('កំពុងផ្ទុក…', 'Loading…') : copy(
      `បង្ហាញ ${total ? current * size + 1 : 0}–${Math.min((current + 1) * size, total)} នៃ ${total} កំណត់ត្រា`,
      `Showing ${total ? current * size + 1 : 0}–${Math.min((current + 1) * size, total)} of ${total} records`)}</p>
    {onSizeChange && <label className="k-pagination-size">{copy('ក្នុងមួយទំព័រ', 'Per page')}<select value={size} disabled={loading} onChange={e => onSizeChange(Number(e.target.value))}>{sizes.map(n => <option key={n} value={n}>{n}</option>)}</select></label>}
    <div className="k-pagination-buttons">
      <button type="button" aria-label={copy('ទំព័រដំបូង', 'First page')} disabled={loading || current === 0} onClick={() => onPageChange(0)}><ChevronsLeft size={17} aria-hidden="true" /></button>
      <button type="button" aria-label={copy('ទំព័រមុន', 'Previous page')} disabled={loading || current === 0} onClick={() => onPageChange(current - 1)}><ChevronLeft size={17} aria-hidden="true" /></button>
      {numbers.map(n => <button type="button" key={n} aria-label={copy(`ទំព័រ ${n + 1}`, `Page ${n + 1}`)} aria-current={n === current ? 'page' : undefined} disabled={loading} onClick={() => onPageChange(n)}>{n + 1}</button>)}
      <button type="button" aria-label={copy('ទំព័របន្ទាប់', 'Next page')} disabled={loading || current >= pages - 1} onClick={() => onPageChange(current + 1)}><ChevronRight size={17} aria-hidden="true" /></button>
      <button type="button" aria-label={copy('ទំព័រចុងក្រោយ', 'Last page')} disabled={loading || current >= pages - 1} onClick={() => onPageChange(pages - 1)}><ChevronsRight size={17} aria-hidden="true" /></button>
    </div>
  </nav>;
}
