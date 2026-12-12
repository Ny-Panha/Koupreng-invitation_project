import { useId, useRef } from 'react';
import { IoSearchOutline, IoCloseCircleOutline } from "react-icons/io5";
import { Loader2 } from 'lucide-react';
import "./SearchInput.css";
import { useUiCopy } from "../i18n/useUiCopy";

export default function SearchInput({
  value = "",
  onChange,
  onClear,
  placeholder,
  ariaLabel,
  clearLabel,
  className = "",
  disabled = false,
  loading = false,
  resultCount,
  id,
}) {
  const copy = useUiCopy();
  const generatedId = useId();
  const input = useRef(null);
  const statusId = `${id || generatedId}-status`;
  const hasValue = Boolean(value);
  const clear = onClear || (() => onChange?.({ target: { value: '' } }));
  return (
    <div
      className={`k-search-input-wrap ${className}`.trim()}
      data-loading={loading ? 'true' : undefined}
      data-has-value={hasValue ? 'true' : undefined}
    >
      <IoSearchOutline className="k-search-icon" aria-hidden="true" />
      <input
        type="search"
        ref={input}
        id={id}
        className="k-search-input"
        value={value}
        onChange={onChange}
        placeholder={placeholder ?? copy("ស្វែងរក...", "Search...")}
        aria-label={ariaLabel ?? copy("ស្វែងរក", "Search input")}
        disabled={disabled}
        aria-busy={loading}
        aria-describedby={loading || resultCount !== undefined ? statusId : undefined}
        onKeyDown={event => { if (event.key === 'Escape' && value) { event.stopPropagation(); clear(); } }}
      />
      {loading && <Loader2 size={16} className="k-search-spinner" aria-hidden="true" />}
      {hasValue && (
        <button
          type="button"
          className="k-search-clear-btn"
          onClick={() => { clear(); input.current?.focus(); }}
          aria-label={clearLabel ?? copy("សម្អាតការស្វែងរក", "Clear search input")}
          disabled={disabled}
        >
          <IoCloseCircleOutline aria-hidden="true" />
        </button>
      )}
      {(loading || resultCount !== undefined) && <span id={statusId} className="k-search-status" role="status">{loading ? copy('កំពុងស្វែងរក…', 'Searching…') : copy(`លទ្ធផល ${resultCount}`, `${resultCount} results`)}</span>}
    </div>
  );
}
