import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Plus } from 'lucide-react';
import { useUiCopy } from '../i18n/useUiCopy';
import { useClickOutside } from '../hooks/useClickOutside';
import './SearchableSelect.css';

export default function SearchableSelect({ options, value, onChange, label, placeholder, onCreate, onInputChange, required = false, disabled = false }) {
  const copy = useUiCopy(), id = useId(), root = useRef(null), input = useRef(null);
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [active, setActive] = useState(0);
  const selected = options.find(option => String(option.value) === String(value));
  const results = options.filter(option => `${option.label} ${option.description || ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const custom = onCreate && query.trim() && !options.some(option => option.label.toLocaleLowerCase() === query.trim().toLocaleLowerCase());
  const count = results.length + (custom ? 1 : 0);
  const index = Math.min(active, Math.max(0, count - 1));
  useEffect(() => {
    const list = root.current?.querySelector('[role=listbox]');
    const option = list?.querySelector('[data-active=true]');
    if (!list || !option) return;
    const bounds = list.getBoundingClientRect(), row = option.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop -= bounds.top - row.top;
    if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
  }, [open, index, query]);
  const close = () => { setOpen(false); setQuery(''); };
  useClickOutside(root, close);
  const choose = position => {
    if (position < results.length) onChange(results[position].value);
    else if (custom) onCreate(query.trim());
    close(); input.current?.focus();
  };
  return <div className="k-searchable-select" ref={root}>
    <div className="k-searchable-control"><Search size={17} aria-hidden="true" />
      <input ref={input} role="combobox" aria-label={label} aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}
        aria-autocomplete="list" aria-activedescendant={open && count ? `${id}-option-${index}` : undefined}
        autoComplete="off" required={required} pattern={required ? '.*\\S.*' : undefined} disabled={disabled} value={open ? query : selected?.label || value || ''} placeholder={placeholder}
        onChange={event => { setOpen(true); setQuery(event.target.value); setActive(0); onInputChange?.(event.target.value); }}
        onClick={() => { setOpen(true); setActive(0); }}
        onKeyDown={event => {
          if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); close(); }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); setActive(current => open ? Math.max(0, Math.min(count - 1, current + (event.key === 'ArrowDown' ? 1 : -1))) : 0); }
          if (event.key === 'Enter' && open) { event.preventDefault(); if (count) choose(index); }
          if (event.key === 'Tab') close();
        }} />
      <button type="button" aria-label={copy('បង្ហាញជម្រើស', 'Show options')} disabled={disabled} tabIndex={-1} onClick={() => { setOpen(!open); input.current?.focus(); }}><ChevronDown size={17} aria-hidden="true" /></button>
    </div>
    {open && <div className="k-searchable-options" id={`${id}-list`} role="listbox" aria-label={label}>
      {results.map((option, n) => <div key={option.value} id={`${id}-option-${n}`} role="option"
        aria-selected={String(value) === String(option.value)} data-active={index === n}
        onPointerDown={event => event.preventDefault()} onClick={() => choose(n)}>
        <span>{option.label}{option.description && <small>{option.description}</small>}</span>
        {String(value) === String(option.value) && <Check size={17} aria-hidden="true" />}
      </div>)}
      {custom && <div id={`${id}-option-${results.length}`} role="option" aria-selected="false" data-active={index === results.length} onPointerDown={event => event.preventDefault()} onClick={() => choose(results.length)}><Plus size={17} aria-hidden="true" />{copy('ប្រើឈ្មោះ', 'Use name')}: {query.trim()}</div>}
      {!count && <p role="status">{copy('មិនមានលទ្ធផលត្រូវគ្នាទេ', 'No matching options')}</p>}
    </div>}
  </div>;
}
