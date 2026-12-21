import { useState } from 'react';
import { useAdminLanguage } from '../../app/providers/AdminLanguageProvider';
import { readAuth } from '../utils';

export default function SavedFiltersBar({ route, filters, apply, reset, presets = [] }) {
  const { lang } = useAdminLanguage();
  const en = lang === 'en';
  const userId = readAuth()?.user?.id;
  const key = userId ? ['koupreng.admin.savedFilters', userId, route].join('.') : '';
  const [revision, setRevision] = useState(0);
  const [failed, setFailed] = useState(false);
  let saved;
  try { if (key) saved = JSON.parse(localStorage.getItem(key)); } catch { /* Ignore invalid saved data. */ }
  function persist(value) {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
      setRevision(current => current + 1);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return <div className="admin-saved-filters" role="group" aria-label={en ? 'Filter shortcuts' : 'ផ្លូវកាត់តម្រង'}>
    {presets.map(([label, value]) => <button key={label} className="btn btn-ghost btn-sm" type="button"
      aria-pressed={Object.entries(value).every(([field, entry]) => filters[field] === entry)}
      onClick={() => apply(value)}>{label}</button>)}
    {saved && <button className="btn btn-ghost btn-sm" type="button" onClick={() => apply(saved)}>{en ? 'Apply saved filters' : 'ប្រើតម្រងដែលបានរក្សាទុក'}</button>}
    {key && <button className="btn btn-ghost btn-sm" type="button" onClick={() => persist(filters)}>{saved ? (en ? 'Replace saved filters' : 'ជំនួសតម្រងដែលបានរក្សាទុក') : (en ? 'Save filters' : 'រក្សាទុកតម្រង')}</button>}
    {saved && <button className="btn btn-ghost btn-sm" type="button" onClick={() => persist(null)}>{en ? 'Remove saved filters' : 'លុបតម្រងដែលបានរក្សាទុក'}</button>}
    <button className="btn btn-ghost btn-sm" type="button" onClick={reset}>{en ? 'Reset filters' : 'សម្អាតតម្រង'}</button>
    <span key={revision} role="status">{failed ? (en ? 'Unable to save filters on this device.' : 'មិនអាចរក្សាទុកតម្រងលើឧបករណ៍នេះបានទេ។')
      : revision > 0 ? (saved ? (en ? 'Filters saved' : 'បានរក្សាទុកតម្រង') : (en ? 'Saved filters removed' : 'បានលុបតម្រង')) : ''}</span>
  </div>;
}
