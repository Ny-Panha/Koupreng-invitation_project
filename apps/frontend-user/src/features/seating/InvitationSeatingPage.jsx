import { PageSkeleton } from '@/shared/ui/LoadingState';
import AccessFailureState from "@/shared/access/AccessFailureState";
import { useEventWorkspace } from '@/features/events/workspace/EventContext';
import { feedback } from '@/shared/feedback/feedback';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Armchair, Download, Grid2X2, Map, Plus, Sparkles, Users } from 'lucide-react';
import { useBackendMessages } from '@/shared/i18n/useBackendMessages';
import { CrudDialog, Modal, Pagination, SearchInput } from '@/shared/ui';
import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import { useSeating } from './hooks/useSeating';
import { suggestSeatingDraft } from './seatingSuggestions';
import { SeatingForms } from './components/SeatingForms';
import { SeatingTableCard } from './components/SeatingTableCard';
import { SeatingFloorPlan } from './components/SeatingFloorPlan';
import './SeatingPage.css';

export default function InvitationSeatingPage() {
  const { eventId, invitationId = eventId } = useParams();
  const { text: t, lang } = useBackendMessages('seating');
  const en = lang === 'en';
  const workspace = useEventWorkspace();
  const canManageSeating = workspace?.access
    ? workspace.access.owner === true || Boolean(workspace.access.permissions?.includes('MANAGE_SEATING'))
    : workspace?.isOwner !== false;
  const [view, setView] = useState('list');
  const [mobilePanel, setMobilePanel] = useState('tables');
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [floorPlanDirty, setFloorPlanDirty] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [selectedSuggestionIds, setSelectedSuggestionIds] = useState([]);
  const seating = useSeating(invitationId);
  const { plan, summary, layout, assignmentsByTable, loading, saving, error, tableForm, setTableForm, createTable, assignBatch, refresh } = seating;

  useEffect(() => {
    setCreateOpen(false);
    setAssignmentOpen(false);
    setFloorPlanDirty(false);
    setMobilePanel('tables');
  }, [invitationId]);

  const tables = plan?.tables || [];
  const unassignedGuests = plan?.unassignedGuests || [];
  const draftSuggestions = suggestSeatingDraft(tables, unassignedGuests);
  const openSuggestDialog = () => {
    setSelectedSuggestionIds(draftSuggestions.suggestions.map(item => String(item.guestId)));
    setSuggestOpen(true);
  };
  const [tableSearch,setTableSearch] = useState('');
  const filteredTables = tables.filter(table => `${table.tableName} ${table.tableLabel || ''}`.toLocaleLowerCase().includes(tableSearch.trim().toLocaleLowerCase()));
  const collection = useCollectionPage(filteredTables,tableSearch);
  const stats = [['tables', summary?.totalTables ?? tables.length], ['capacity', summary?.totalCapacity ?? 0], ['assignedSeats', summary?.assignedSeats ?? 0], ['unassigned', plan?.unassignedGuests?.length ?? 0]];
  const focusAssignment = () => { setAssignmentOpen(true); };
  const openAssignment = assignment => {
    seating.setAssignmentForm({ guestId: String(assignment.guestId), tableId: '', seatCount: assignment.seatCount, seatLabel: assignment.seatLabel || '', notes: assignment.notes || '' });
    focusAssignment();
  };
  const handleExport = async () => {
    if (floorPlanDirty) {
      const proceed = await feedback.confirm({
        title: en ? 'Export with unsaved floor plan changes?' : 'នាំចេញខណៈប្លង់មិនទាន់រក្សាទុក?',
        message: en
          ? 'Your recent floor plan moves are unsaved. Export the last server-saved seating arrangement anyway?'
          : 'ការផ្លាស់ប្តូរទីតាំងតុថ្មីៗមិនទាន់ត្រូវបានរក្សាទុកទេ។ នាំចេញបញ្ជីតុដែលបានរក្សាទុកចុងក្រោយមែនទេ?',
        confirmText: en ? 'Export saved list' : 'នាំចេញបញ្ជីដែលរក្សាទុក',
        cancelText: en ? 'Cancel' : 'បោះបង់',
      });
      if (!proceed) return;
    }
    await seating.exportCsv();
  };
  return <main className="seating-page workspace-page">
    <header className="workspace-page-heading">
      <div><h1>{t('title')}</h1></div>
      <div className="workspace-actions">
        <Link className="workspace-button" to={`/app/events/${invitationId}/guests`}><Users size={18} aria-hidden="true" />{t('guests')}</Link>
        {canManageSeating && tables.length > 0 && unassignedGuests.length > 0 && (
          <button className="workspace-button" type="button" disabled={saving || !draftSuggestions.suggestions.length} onClick={openSuggestDialog}>
            <Sparkles size={17} aria-hidden="true" />
            {en ? 'Suggest seating' : 'ស្នើរៀបចំតុ'}
          </button>
        )}
        <button className="workspace-button" type="button" disabled={!tables.length || saving} onClick={handleExport}><Download size={18} aria-hidden="true" />{t('export')}</button>
        {canManageSeating && <button className="workspace-button primary" type="button" onClick={() => setCreateOpen(true)} disabled={saving}><Plus size={18} aria-hidden="true" />{t('createTable')}</button>}
      </div>
    </header>
    {loading && !plan && <PageSkeleton layout="seating" label={t('loading')} />}
    {error && <AccessFailureState error={seating.failure || error} feature="SEATING" permission="MANAGE_SEATING" onRetry={refresh} />}
    <section className="workspace-summary" aria-label={t('summary')}>{stats.map(([key, value]) => <article key={key}><span>{t(key)}</span><strong>{value}</strong></article>)}</section>
    <div className="seating-mobile-tabs workspace-tabs" role="group" aria-label={t('workspace')}>
      <button type="button" aria-pressed={mobilePanel === 'tables'} onClick={() => { setMobilePanel('tables'); setView('list'); }}>{t('tables')}</button>
      <button type="button" aria-pressed={mobilePanel === 'guests'} onClick={() => setMobilePanel('guests')}>{t('assignment')}</button>
      <button type="button" data-testid="mobile-tab-floor-plan" aria-pressed={mobilePanel === 'plan'} onClick={() => { setMobilePanel('plan'); setView('plan'); }}>{t('plan')}</button>
    </div>
    <section className={`seating-layout ${view === 'plan' ? 'seating-layout--plan' : ''}`} aria-busy={saving}>
      <div className={`seating-table-workspace ${mobilePanel !== 'guests' ? '' : 'mobile-hidden'}`}>
        <div className="workspace-section-heading"><h2>{t('tables')}</h2><div className="workspace-tabs" role="group" aria-label={t('view')}>
          <button type="button" aria-pressed={view === 'list'} onClick={() => { setView('list'); setMobilePanel('tables'); }}><Grid2X2 size={17} aria-hidden="true" />{t('list')}</button>
          <button type="button" data-testid="tab-floor-plan" aria-pressed={view === 'plan'} onClick={() => { setView('plan'); setMobilePanel('plan'); }}><Map size={17} aria-hidden="true" />{t('plan')}</button>
        </div></div>
        {!tables.length ? <div className="workspace-empty seating-empty-state"><Armchair size={40} strokeWidth={1.5} aria-hidden="true" /><h2>{t('emptyTitle')}</h2><p>{t('emptyText')}</p>{canManageSeating && <button className="workspace-button primary" type="button" onClick={() => setCreateOpen(true)}><Plus size={18} aria-hidden="true" />{t('createTable')}</button>}</div> : view === 'plan' ? <SeatingFloorPlan key={invitationId} tables={tables} layout={layout} assignmentsByTable={assignmentsByTable} onSavePositions={seating.saveTablePositions} onReloadLayout={refresh} onDirtyChange={setFloorPlanDirty} onAssignTable={canManageSeating ? table => { seating.setAssignmentForm(current => ({ ...current, tableId: String(table.id) })); focusAssignment(); } : undefined} onCreateTable={canManageSeating ? seating.createTableWithData : undefined} onRequestCreate={canManageSeating ? () => setCreateOpen(true) : undefined} readOnly={!canManageSeating} invitationId={invitationId} saving={saving} /> :
          <><SearchInput ariaLabel={en ? 'Search tables' : 'ស្វែងរកតុ'} value={tableSearch} onChange={event => setTableSearch(event.target.value)} resultCount={filteredTables.length} /><Pagination {...collection.pagination} ariaLabel={en ? 'Seating table pages' : 'ទំព័រតុអង្គុយ'} />
          {!filteredTables.length && <p role="status">{t('noMatches')}</p>}
          <div className="seating-tables-grid">{collection.visible.map(table => <SeatingTableCard key={table.id} table={table} assignments={assignmentsByTable.get(table.id) || []} unassign={seating.unassign} deleteTable={seating.deleteTable} canManage={canManageSeating} onMove={openAssignment} onAssign={() => { seating.setAssignmentForm(current => ({ ...current, tableId: String(table.id) })); focusAssignment(); }} saving={saving} t={t} />)}</div></>}
      </div>
      <SeatingForms {...seating} dialogOpen={assignmentOpen} onDialogClose={() => setAssignmentOpen(false)} openDialog={() => setAssignmentOpen(true)} canManage={canManageSeating} className={mobilePanel === 'guests' ? '' : 'mobile-hidden'} t={t} />
    </section>
    {createOpen && <CrudDialog title={t('createTable')} value={tableForm} saving={saving} error={error} onClose={() => setCreateOpen(false)} onSubmit={createTable}
      onAddAnother={() => { const next = { ...tableForm, tableName: '', tableLabel: '', notes: '' }; setTableForm(next); return next; }}>
      <label className="k-crud-wide">{t('tableName')}<input required maxLength={255} value={tableForm.tableName} onChange={e => setTableForm({ ...tableForm, tableName: e.target.value })} /></label>
      <label>{t('capacity')}<input type="number" required min="1" step="1" value={tableForm.capacity} onChange={e => setTableForm({ ...tableForm, capacity: e.target.value })} /></label>
      <label>{t('label')}<input maxLength={255} value={tableForm.tableLabel} onChange={e => setTableForm({ ...tableForm, tableLabel: e.target.value })} /></label>
      <label>{t('sortOrder')}<input type="number" step="1" value={tableForm.sortOrder} onChange={e => setTableForm({ ...tableForm, sortOrder: e.target.value })} /></label>
      <label className="k-crud-wide">{t('notes')}<textarea rows="2" value={tableForm.notes} onChange={e => setTableForm({ ...tableForm, notes: e.target.value })} /></label>
    </CrudDialog>}
    {canManageSeating && suggestOpen && (
      <Modal
        isOpen={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        title={en ? 'Review seating suggestions' : 'ពិនិត្យសំណើរៀបចំតុអង្គុយ'}
        size="md"
        className="workspace-dialog"
        footer={
          <div className="seating-suggest-footer">
            <button type="button" className="workspace-button" onClick={() => setSuggestOpen(false)}>
              {t('cancel')}
            </button>
            <button
              type="button"
              className="workspace-button primary"
              disabled={saving || !selectedSuggestionIds.length}
              onClick={async () => {
                const chosen = draftSuggestions.suggestions.filter(item =>
                  selectedSuggestionIds.includes(String(item.guestId))
                );
                await assignBatch(chosen);
                setSuggestOpen(false);
              }}
            >
              {en
                ? `Apply selected (${selectedSuggestionIds.length})`
                : `អនុវត្តតាមសំណើ (${selectedSuggestionIds.length})`}
            </button>
          </div>
        }
      >
        <div className="seating-suggest-body">
          <p className="workspace-muted">
            {en
              ? 'Suggestions match guest groups to table labels when possible without exceeding table capacity. Uncheck any guest before applying.'
              : 'សំណើរៀបចំផ្គូផ្គងក្រុមភ្ញៀវទៅនឹងឈ្មោះតុ ដោយគោរពចំនួនកៅអីទំនេរជាក់ស្ដែង។ អ្នកអាចដកធីកមុនពេលអនុវត្ត។'}
          </p>
          {draftSuggestions.unplacedCount > 0 && (
            <p className="workspace-field-error" role="status">
              {en
                ? `${draftSuggestions.unplacedCount} guest(s) could not fit in remaining seats.`
                : `ភ្ញៀវចំនួន ${draftSuggestions.unplacedCount} នាក់មិនទាន់មានកៅអីទំនេរគ្រប់គ្រាន់ទេ។`}
            </p>
          )}
          <ul className="seating-suggest-list">
            {draftSuggestions.suggestions.map(item => {
              const id = String(item.guestId);
              const checked = selectedSuggestionIds.includes(id);
              return (
                <li key={id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedSuggestionIds(current =>
                          checked ? current.filter(val => val !== id) : [...current, id]
                        )
                      }
                    />
                    <div>
                      <strong>{item.guestName}</strong>
                      <small>
                        {item.seatCount} {t('seats')} · {item.tableName}
                        {item.reason === 'group-match'
                          ? (en ? ' · Group match' : ' · ត្រូវតាមក្រុម')
                          : ''}
                      </small>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </Modal>
    )}

  </main>;
}
