import { cloneElement, isValidElement, useEffect, useId, useRef } from 'react';
import { Maximize2 } from 'lucide-react';
import './StudioFields.css';

export function StudioFieldError({ id, children }) { return children ? <p id={id} className="studio-field-error" role="alert">{children}</p> : null; }
export function StudioField({ id, label, required = false, help, error, children }) {
  const autoId = useId(); const fieldId = id || autoId;
  const hintId = `${fieldId}-help`, errorId = `${fieldId}-error`;
  const described = [help && hintId, error && errorId, children?.props?.['aria-describedby']].filter(Boolean).join(' ') || undefined;
  return <div className="studio-field pe-form-group"><label className="pe-label" htmlFor={fieldId}>{label}</label>
    {isValidElement(children) ? cloneElement(children, { id: fieldId, 'aria-describedby': described, 'aria-invalid': error ? true : undefined, 'aria-required': required || undefined }) : children}
    {help && <p className="studio-field-help" id={hintId}>{help}</p>}<StudioFieldError id={errorId}>{error}</StudioFieldError></div>;
}
export function StudioFormRow({ children }) { return <div className="studio-form-row">{children}</div>; }
export function StudioFieldGroup({ legend, help, children }) { return <fieldset className="studio-field-group"><legend>{legend}</legend>{help && <p className="studio-field-help">{help}</p>}{children}</fieldset>; }
export function StudioDateTimeGroup({ children }) { return <StudioFormRow>{children}</StudioFormRow>; }
export function StudioTextEditor({ value = '', onChange, maxLength, english, ...props }) {
  return <div className="studio-text-editor"><textarea rows={6} {...props} value={value} onChange={onChange} maxLength={maxLength} /><span className="studio-character-count">{String(value).length}{maxLength ? ` / ${maxLength}` : ''} {english ? 'characters' : 'តួអក្សរ'}</span></div>;
}
export function StudioValidationSummary({ issues, onField, english }) {
  const summary = useRef(null);
  const hadIssues = useRef(false);
  useEffect(() => { if (issues.length && !hadIssues.current) summary.current?.focus(); hadIssues.current = issues.length > 0; }, [issues]);
  if (!issues.length) return null;
  return <div className="studio-validation-summary" role="alert" tabIndex={-1} ref={summary}><h3>{english ? 'Check these details' : 'សូមពិនិត្យព័ត៌មានទាំងនេះ'}</h3><ul>{issues.map(issue => <li key={issue.field}><button type="button" onClick={() => onField(issue)}>{issue.message}</button></li>)}</ul></div>;
}
export function StudioSectionPanel({ label, status, english, expanded, onToggle, children, onEdit }) {
  return <div className="studio-section-panel">
    <details className="studio-subsection" open={expanded} onToggle={onToggle}>
      <summary>{label}{status && <span className="studio-status">{status}</span>}</summary>
      <div className="studio-subsection-body">{children}</div>
    </details>
    {expanded && onEdit && <button type="button" className="studio-panel-focus workspace-button" onClick={onEdit}
      aria-label={english ? 'Focus section' : 'ផ្ដោតលើផ្នែកនេះ'} title={english ? 'Focus section' : 'ផ្ដោតលើផ្នែកនេះ'}>
      <Maximize2 size={16} aria-hidden="true" />
    </button>}
  </div>;
}
export function StudioActionBar({ children, ...props }) { return <div className="studio-toolbar-actions" {...props}>{children}</div>; }
