import { PageSkeleton } from '@/shared/ui/LoadingState';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { ConfirmDialog } from '@/shared/ui';
import { organizationService } from '@/features/organizations/api/organizationApi';
import { invitationService } from '@/features/invitations/api/invitationApi';
import { useEventWorkspace } from './EventContext';
import FeatureAccessCard from '@/shared/access/FeatureAccessCard';
import { feedback, refreshAccess } from '@/shared/feedback/feedback';
import { Users, ShieldCheck, Link2, MailCheck, ArrowUpRight } from 'lucide-react';
import './EventTeamExperience.css';

export default function EventTeamPanel() {
  const { event, eventId, updateEvent } = useEventWorkspace();
  const { user } = useAuth(); const copy = useUiCopy();
  const owner = Boolean(event.userId && (user?.id || user?.userId) && String(event.userId) === String(user?.id || user?.userId));
  const [state, setState] = useState({ loading: true, teams: [], access: null, error: '' });
  const [selection, setSelection] = useState(String(event.organizationId || ''));
  const [busy, setBusy] = useState(false), [review, setReview] = useState(false);
  useEffect(() => {
    setSelection(String(event.organizationId || ''));
  }, [eventId, event.organizationId]);
  useEffect(() => {
    let active = true;
    Promise.all([invitationService.access(eventId), owner ? organizationService.listMine() : Promise.resolve([])])
      .then(([access, teams]) => { if (active) setState({ loading: false, teams: teams.filter(team => String(team.ownerUserId) === String(event.userId)), access, error: '' }); })
      .catch(error => { if (active) setState(current => ({ ...current, loading: false, error: error.message })); });
    return () => { active = false; };
  }, [eventId, event.userId, owner]);
  async function save() {
    if (busy) return; setBusy(true);
    try {
      const saved = await invitationService.linkTeam(eventId, selection ? Number(selection) : null, event.updatedAt);
      updateEvent(saved); refreshAccess(); setReview(false); setState(current => ({ ...current, error: '' }));
    } catch (error) { setState(current => ({ ...current, error: error.message })); setReview(false); feedback.explain(error, { event: { eventId, access: state.access }, ownerOnly: true, feature: 'TEAM_MEMBERS' }); }
    finally { setBusy(false); }
  }
  async function reload() {
    setBusy(true);
    try { const latest = await invitationService.get(eventId); updateEvent(latest); setSelection(String(latest.organizationId || '')); setState(current => ({ ...current, error: '' })); }
    catch (error) { setState(current => ({ ...current, error: error.message })); }
    finally { setBusy(false); }
  }
  const eligible = state.access?.ownerFeatures?.includes('TEAM_MEMBERS');
  return <main className="workspace-page event-team-page"><header className="workspace-heading"><h1>{copy('ក្រុមកម្មវិធី', 'Event team')}</h1><p>{copy('នាំអ្នករៀបចំ និងបុគ្គលិកទទួលភ្ញៀវមកធ្វើការជាមួយគ្នា។', 'Bring your planners and reception team together.')}</p></header>
    <div className="event-team-layout">
    <section className="workspace-section event-team-link-panel">
      <div className="event-team-connection"><span className="event-team-connection-icon"><Users size={25} strokeWidth={1.5} aria-hidden="true" /></span><div><span>{copy('កម្មវិធីដែលបានជ្រើស', 'Selected event')}</span><h2>{event.title}</h2></div><Link2 size={20} aria-hidden="true" /></div>
      <h2 className="event-team-form-title">{copy('ភ្ជាប់ក្រុមការងារ', 'Connect a workspace')}</h2>
      <p className="workspace-muted">{copy('ភ្ជាប់ក្រុមដែលអ្នកជាម្ចាស់ ដើម្បីសហការតាមតួនាទី។', 'Link a team you own to collaborate according to each member’s role.')}</p>
      {state.loading ? <PageSkeleton layout="form" /> : <>
        {!owner && <p>{copy('មានតែម្ចាស់អាចប្ដូរក្រុមកម្មវិធី។', 'Only the event owner can change its team.')}</p>}
        {owner && !eligible && <FeatureAccessCard feature="TEAM_MEMBERS" ownerOnly force />}
        {owner && <form onSubmit={event => { event.preventDefault(); setReview(true); }}><label className="workspace-field">{copy('ក្រុមដែលភ្ជាប់', 'Linked team')}<select className="workspace-input" disabled={busy} value={selection} onChange={event => setSelection(event.target.value)}><option value="">{copy('គ្មានក្រុម', 'No team')}</option>{state.teams.map(team => <option value={team.id} key={team.id} disabled={!eligible}>{team.name}</option>)}</select></label><div className="workspace-actions"><button type="submit" className="workspace-button primary" disabled={busy || state.loading || (Boolean(selection) && !eligible) || selection === String(event.organizationId || '')}>{copy('ពិនិត្យការប្ដូរក្រុម', 'Review team change')}</button><Link className="workspace-button" to="/app/organizations">{copy('គ្រប់គ្រងក្រុម និងការអញ្ជើញ', 'Manage teams and invitations')}</Link></div></form>}
        {event.organizationId && <p><Link to={`/app/organizations/${event.organizationId}`}>{copy('មើលក្រុមដែលភ្ជាប់', 'View linked team')}</Link></p>}
      </>}
      {state.error && <div role="alert"><p>{state.error}</p><button type="button" className="workspace-button" disabled={busy} onClick={reload}>{copy('ទាញយកកម្មវិធីម្ដងទៀត', 'Reload event')}</button></div>}
    </section>
    <aside className="event-team-access-guide" aria-labelledby="team-access-guide-title"><ShieldCheck size={30} strokeWidth={1.5} aria-hidden="true" /><h2 id="team-access-guide-title">{copy('សហការដោយមានការគ្រប់គ្រង', 'Collaboration, with control')}</h2><p>{copy('ម្ចាស់គ្រប់គ្រងការផ្សព្វផ្សាយ ហិរញ្ញវត្ថុ សិទ្ធិចូល និងសមាជិក។', 'Publishing, finances, access settings and membership stay owner-controlled.')}</p><ul><li><MailCheck size={18} aria-hidden="true" /><span>{copy('សមាជិកត្រូវទទួលយកការអញ្ជើញ មុននឹងទទួលបានសិទ្ធិ។', 'Members accept their invitation before gaining access.')}</span></li><li><Link2 size={18} aria-hidden="true" /><span>{copy('សមាជិកអាចចូលកម្មវិធីទាំងអស់ដែលម្ចាស់ភ្ជាប់ទៅក្រុមនេះ តាមតួនាទី។', 'Team roles apply to all owner events linked to this workspace.')}</span></li><li><ShieldCheck size={18} aria-hidden="true" /><span>{copy('ការដកសមាជិកបញ្ចប់សិទ្ធិលើកម្មវិធីដែលភ្ជាប់។', 'Removing a member revokes access to linked events.')}</span></li></ul><Link to="/app/organizations">{copy('មើលក្រុមការងារ', 'View your workspaces')}<ArrowUpRight size={16} aria-hidden="true" /></Link></aside>
    </div>
    <ConfirmDialog isOpen={review} onClose={() => setReview(false)} onConfirm={save} isLoading={busy} title={copy('បញ្ជាក់ការប្ដូរក្រុម', 'Confirm team change')} message={selection ? copy('សមាជិកដែលទទួលយកការអញ្ជើញក្នុងក្រុមនេះ អាចចូលកម្មវិធីតាមតួនាទី។', 'Accepted members of this team will gain event access according to their roles.') : copy('សមាជិកក្រុមនឹងបាត់សិទ្ធិលើកម្មវិធីនេះ។', 'Team members will lose access to this event.')} confirmLabel={copy('បញ្ជាក់', 'Confirm')} cancelLabel={copy('បោះបង់', 'Cancel')} />
  </main>;
}
