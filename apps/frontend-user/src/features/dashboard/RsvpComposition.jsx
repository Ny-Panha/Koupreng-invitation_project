import { Link, useNavigate } from 'react-router-dom';
import { eventPath } from '@/features/events/workspace/eventRoutes';
import DataChart from '@/shared/charts/DataChart';

export default function RsvpComposition({ dashboard, en, eventId }) {
  const navigate = useNavigate();
  const rsvpPath = eventId ? eventPath(eventId, "rsvp") : "rsvp";
  const rows = [
    ['attending', 'ATTENDING', en ? 'Attending' : 'ចូលរួម', 'success'],
    ['declined', 'NOT_ATTENDING', en ? 'Declined' : 'មិនចូលរួម', 'muted'],
    ['maybe', 'MAYBE', en ? 'Maybe' : 'ប្រហែល', 'info'],
    ['pending', 'PENDING', en ? 'Awaiting reply' : 'រង់ចាំការឆ្លើយតប', 'warning'],
  ].map(([key,status,label,tone]) => ({key,status,label,tone,value:dashboard?.[key]}));
  const known = value => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  const total = dashboard?.totalGuests;
  const complete = known(total) && rows.every(row=>known(row.value)) && rows.reduce((sum,row)=>sum+row.value,0)===total;
  return <section className="workspace-section overview-rsvp" aria-labelledby="overview-rsvp-title" data-source="GET /api/v1/invitations/:id/dashboard">
    <div className="workspace-section-heading"><h2 id="overview-rsvp-title">{en ? 'Guest responses' : 'ការឆ្លើយតបរបស់ភ្ញៀវ'}</h2></div>
    {complete && total>0 ? <DataChart kind="donut" title={en ? 'Response distribution' : 'សមាមាត្រការឆ្លើយតប'} description={en ? 'Guest records by response' : 'កំណត់ត្រាភ្ញៀវតាមការឆ្លើយតប'} onSelect={key => { const status = rows.find(row => row.key === key)?.status; if (status) navigate(`${rsvpPath}?status=${status}`); }} rows={rows} centerLabel={en ? 'Guest records' : 'កំណត់ត្រាភ្ញៀវ'} actions={<Link to={rsvpPath} className="workspace-text-link">{en ? 'Open RSVP' : 'មើល RSVP'}</Link>} />
      : <p className="overview-response-empty">{complete && total===0 ? (en ? 'Add guests to start tracking responses.' : 'បន្ថែមភ្ញៀវដើម្បីតាមដានការឆ្លើយតប។') : (en ? 'A complete response breakdown is unavailable.' : 'មិនមានទិន្នន័យឆ្លើយតបពេញលេញ។')}</p>}
    <dl className="overview-response-legend">{rows.map(row=><div key={row.key} data-source={row.key}><dt><span aria-hidden="true" className={`response-dot response-${row.tone}`} /><Link to={`${rsvpPath}?status=${row.status}`}>{row.label}</Link></dt><dd>{known(row.value) ? `${row.value}${complete && total>0 ? ` (${Math.round(row.value/total*100)}%)` : ''}` : (en ? 'Unavailable' : 'មិនមានទិន្នន័យ')}</dd></div>)}</dl>
  </section>;
}
