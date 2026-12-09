import { useId,useState } from 'react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { guestOptionLabel } from '../model/guestLabels';
import { Modal,SearchInput } from '@/shared/ui';
import { ChevronDown,SlidersHorizontal,X } from 'lucide-react';
import './GuestFilters.css';

export default function GuestFilters({search,setSearch,groupFilter,setGroupFilter,categoryFilter,setCategoryFilter,groups,categories,onClear,t,otherActive=false}) {
  const lang=useLanguageStore(state => state.lang),en=lang === 'en',id=useId();
  const [open,setOpen]=useState(false);
  const activeCount=Number(Boolean(groupFilter))+Number(Boolean(categoryFilter));
  const active=Boolean(search || activeCount || otherActive);
  const controls=<>
    <label className="guest-filter-field"><span className="guest-filter-caption">{en?'Group':'ក្រុម'}</span><span className="guest-filter-control"><select value={groupFilter} onChange={event => setGroupFilter(event.target.value)}><option value="">{t('allGroups')}</option>{groups.map(group => <option key={group.id} value={group.name}>{guestOptionLabel(group.name,lang)}</option>)}</select><ChevronDown size={15} aria-hidden="true"/></span></label>
    <label className="guest-filter-field"><span className="guest-filter-caption">{en?'Category':'ប្រភេទ'}</span><span className="guest-filter-control"><select value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)}><option value="">{t('allCategories')}</option>{categories.map(category => <option key={category.id} value={category.name}>{guestOptionLabel(category.name,lang)}</option>)}</select><ChevronDown size={15} aria-hidden="true"/></span></label>
  </>;
  return <>
    <div className="guest-filters">
      <div className="guest-filter-field guest-search-field"><label className="guest-filter-caption" htmlFor={id}>{en?'Search':'ស្វែងរក'}</label><SearchInput id={id} value={search} onChange={event => setSearch(event.target.value)} onClear={() => setSearch('')} placeholder={t('searchPlaceholder')} ariaLabel={t('searchPlaceholder')}/></div>
      <div className="guest-filter-selects guest-filter-desktop">{controls}</div>
      <button type="button" className="guest-filter-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}><SlidersHorizontal size={17} aria-hidden="true"/>{en?'Filters':'តម្រង'}{activeCount>0 && <span>{activeCount}</span>}</button>
      <button className="guest-filter-reset" type="button" onClick={onClear} disabled={!active}><X size={15} aria-hidden="true"/><span>{t('clearFilters')}</span></button>
    </div>
    <Modal isOpen={open} onClose={() => setOpen(false)} title={en?'Guest filters':'តម្រងភ្ញៀវ'} size="sm" className="workspace-dialog guest-filter-dialog" footer={<button type="button" className="workspace-button primary" onClick={() => setOpen(false)}>{en?'Show guests':'បង្ហាញភ្ញៀវ'}</button>}>
      <div className="guest-filter-panel">{controls}</div>
    </Modal>
  </>;
}
