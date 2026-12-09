import { CrudDialog, Pagination, SearchInput } from '@/shared/ui';
import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import { useState } from 'react';
import { UserRoundPlus } from 'lucide-react';

export function SeatingForms({ assignmentForm, setAssignmentForm, assignGuest, plan, saving, canManage = true, className, t, dialogOpen, onDialogClose, openDialog }) {
  const [search, setSearch] = useState('');
  const unassigned = plan?.unassignedGuests || [];
  const assignments = plan?.assignments || [];
  const guests = [...unassigned, ...assignments.map(a => ({ id: a.guestId, guestName: a.guestName, seatCount: a.seatCount }))];
  const current = assignments.find(a => String(a.guestId) === String(assignmentForm.guestId));
  const selected = plan?.tables?.find(table => String(table.id) === String(assignmentForm.tableId));
  const remaining = selected ? selected.remainingSeats + (current?.tableId === selected.id ? current.seatCount : 0) : 0;
  const seats = Number(assignmentForm.seatCount);
  const fits = Number.isInteger(seats) && seats > 0 && seats <= remaining;
  const selectGuest = id => {
    const guest = guests.find(item => String(item.id) === String(id));
    const existing = assignments.find(item => String(item.guestId) === String(id));
    setAssignmentForm(previous => ({ ...previous, guestId: id, seatCount: guest?.seatCount || 1, seatLabel: existing?.seatLabel || '', notes: existing?.notes || '' }));
  };
  const visible = unassigned.filter(g => g.guestName.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const collection = useCollectionPage(visible,search);
  return <aside className={`seating-assignment-panel workspace-section ${className || ''}`}>
    <h2><UserRoundPlus size={20} aria-hidden="true" />{t(canManage ? 'assignment' : 'unassigned')}</h2>
    {canManage && <button type="button" className="workspace-button primary" onClick={openDialog}>{t('assignGuest')}</button>}
    {canManage && dialogOpen && <CrudDialog title={t('assignment')} value={assignmentForm} saving={saving} onClose={onDialogClose}
      onSubmit={event => fits ? assignGuest(event) : false}
      onAddAnother={() => { const next = { ...assignmentForm, guestId: '', seatCount: 1, seatLabel: '', notes: '' }; setAssignmentForm(next); return next; }}>
      <label>{t('selectGuest')}<select id="seating-assignment-guest" aria-label={t('selectGuest')} required value={assignmentForm.guestId} onChange={e => selectGuest(e.target.value)}><option value="">{t('chooseGuest')}</option>{guests.map(g => <option key={g.id} value={g.id}>{g.guestName} · {g.seatCount || 1} {t('seats')}{assignments.some(a => a.guestId === g.id) ? ` · ${t('assigned')}` : ''}</option>)}</select></label>
      <label>{t('selectTable')}<select aria-label={t('selectTable')} required value={assignmentForm.tableId} onChange={e => setAssignmentForm({ ...assignmentForm, tableId: e.target.value })}><option value="">{t('chooseTable')}</option>{(plan?.tables || []).map(table => <option key={table.id} value={table.id}>{table.tableName} · {table.remainingSeats} {t('remaining')}</option>)}</select></label>
      <div className="workspace-form-grid k-crud-wide"><label>{String(t('seats') || 'Seats').replace(/^./, c => c.toUpperCase())}<input required min="1" step="1" type="number" value={assignmentForm.seatCount} onChange={e => setAssignmentForm({ ...assignmentForm, seatCount: e.target.value })} aria-describedby="seating-capacity-hint" aria-invalid={Boolean(selected && !fits)} /></label><label>{t('seatLabel')}<input value={assignmentForm.seatLabel} onChange={e => setAssignmentForm({ ...assignmentForm, seatLabel: e.target.value })} /></label></div>
      <p id="seating-capacity-hint" className={selected && !fits ? 'workspace-field-error' : 'workspace-muted'} role={selected && !fits ? 'alert' : undefined}>{!plan?.tables?.length ? t('createFirst') : selected && !fits ? t('capacityExceeded') : t('partyHint')}</p>
    </CrudDialog>}
    <div className="seating-unassigned-header"><h3>{t('unassigned')} <span>{unassigned.length}</span></h3><SearchInput ariaLabel={t("search")} placeholder={t("search")} value={search} onChange={e => setSearch(e.target.value)} onClear={() => setSearch("")} /></div>
    {visible.length > 0 && <Pagination {...collection.pagination} ariaLabel={`${t('unassigned')} — ${t('guests')}`} />}
    <ul className="seating-unassigned-list">{collection.visible.map(guest => <li key={guest.id}><button type="button" disabled={!canManage} aria-pressed={canManage && String(assignmentForm.guestId) === String(guest.id)} onClick={() => { if (!canManage) return; selectGuest(String(guest.id)); openDialog(); }}><span>{guest.guestName}</span><small>{guest.seatCount || 1} {t('seats')}</small></button></li>)}</ul>
    {!visible.length && <p className="workspace-muted">{t(search ? 'noMatches' : 'allAssigned')}</p>}
  </aside>;
}
