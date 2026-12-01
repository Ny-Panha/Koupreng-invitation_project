import { Link, useNavigate } from 'react-router-dom';
import { eventPath } from '@/features/events/workspace/eventRoutes';
import DataChart from '@/shared/charts/DataChart';
import { chartValue, isFiniteNonNegativeInt } from '@/shared/charts/chartFormat';
import { recordedRsvpStatuses } from './dashboardData';

export default function RsvpComposition({ dashboard, en, eventId }) {
  const navigate = useNavigate();
  const rsvpPath = eventPath(eventId, 'rsvp');
  const { rows, total } = recordedRsvpStatuses(dashboard, en);
  const pending = dashboard?.pending;

  return (
    <section className="workspace-section overview-rsvp" aria-label={en ? 'Guest responses' : 'ការឆ្លើយតបរបស់ភ្ញៀវ'}>
      <DataChart
        kind="donut"
        title={en ? 'Guest responses' : 'ការឆ្លើយតបរបស់ភ្ញៀវ'}
        description={en ? 'Recorded RSVP responses by status' : 'កំណត់ត្រា RSVP តាមស្ថានភាពឆ្លើយតប'}
        rows={total === null ? [] : rows}
        onSelect={(key) => {
          const status = rows.find((row) => row.key === key)?.status;
          if (status) navigate(`${rsvpPath}?status=${status}`);
        }}
        centerLabel={en ? 'Responses' : 'ការឆ្លើយតប'}
        emptyMessage={total === 0
          ? (en ? 'No RSVP responses yet.' : 'មិនទាន់មានការឆ្លើយតប RSVP។')
          : (en ? 'A complete response breakdown is unavailable.' : 'មិនមានទិន្នន័យឆ្លើយតបពេញលេញ។')}
        actions={<Link to={rsvpPath} className="workspace-text-link">{en ? 'Open RSVP' : 'មើល RSVP'}</Link>}
      />
      <dl className="overview-response-legend">
        <div>
          <dt><Link to={`${rsvpPath}?status=PENDING`}>{en ? 'Awaiting reply' : 'រង់ចាំការឆ្លើយតប'}</Link></dt>
          <dd>{isFiniteNonNegativeInt(pending) ? chartValue(pending, undefined, en ? 'en' : 'km') : (en ? 'Unavailable' : 'មិនមានទិន្នន័យ')}</dd>
        </div>
      </dl>
    </section>
  );
}

export function CheckInProgress({ summary, eventId, en }) {
  const total = summary?.totalGuests;
  const checkedIn = summary?.checkedIn ?? summary?.totalCheckedIn;
  const known = isFiniteNonNegativeInt(checkedIn) && isFiniteNonNegativeInt(total) && checkedIn <= total;
  return (
    <section className="workspace-section overview-check-in">
      <DataChart
        kind="gauge"
        title={en ? 'Check-in progress' : 'វឌ្ឍនភាពកត់ត្រាវត្តមាន'}
        description={en ? 'Guest records checked in' : 'កំណត់ត្រាភ្ញៀវដែលបានកត់វត្តមាន'}
        gauge={{
          value: known ? checkedIn : null,
          total: known ? total : null,
          label: en ? 'Check-in progress' : 'វឌ្ឍនភាពកត់ត្រាវត្តមាន',
          numeratorLabel: en ? 'Checked in' : 'បានចូលរួម',
          denominatorLabel: en ? 'Guest records' : 'ភ្ញៀវសរុប',
          tone: 'gold',
        }}
        emptyMessage={known && total === 0
          ? (en ? 'No guests to check in yet.' : 'មិនទាន់មានភ្ញៀវសម្រាប់កត់ត្រាវត្តមាន។')
          : (en ? 'Check-in progress is unavailable.' : 'មិនមានទិន្នន័យវឌ្ឍនភាពវត្តមាន។')}
        actions={<Link to={eventPath(eventId, 'check-in')} className="workspace-text-link">{en ? 'Open check-in' : 'ទៅកត់ត្រាវត្តមាន'}</Link>}
      />
    </section>
  );
}
