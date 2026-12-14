import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { useEffect, useState } from 'react';
import AccessFailureState from '@/shared/access/AccessFailureState';
import { api } from '@/shared/api/httpClient';
import { unwrap } from '@/shared/api/helpers';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { useEventWorkspace } from './EventContext';
import './AttendanceAnalytics.css';

function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
function initialRange() { const to = today(), from = new Date(`${to}T00:00:00Z`); from.setUTCDate(from.getUTCDate() - 29); return { from: from.toISOString().slice(0,10), to }; }

export default function AttendanceAnalytics() {
  const { eventId } = useEventWorkspace(), copy = useUiCopy();
  const [draft, setDraft] = useState(initialRange), [range, setRange] = useState(initialRange);
  const [rangeError, setRangeError] = useState('');
  const [retry, setRetry] = useState(0), [state, setState] = useState({ loading: true, data: null, error: '' });
  useEffect(() => {
    let active = true;
    setState(current => ({ ...current, loading: true, error: '' }));
    api.get(`/v1/invitations/${eventId}/analytics`, { params: range }).then(unwrap)
      .then(data => { if (!Array.isArray(data?.days) || !data.current) throw new Error('Invalid analytics response'); if (active) setState({ loading: false, data, error: '' }); })
      .catch(error => { if (active) setState({ loading: false, data: null, error: error.message, failure: error }); });
    return () => { active = false; };
  }, [eventId, range, retry]);
  const data = state.data, current = data?.current;
  const hasFacts = data?.days.some(day => day.guestRecordsCreated || day.latestRsvpRecords || day.activeCheckInRecords);
  const responseRate = current?.guestRecords ? `${(100 * current.respondedRecords / current.guestRecords).toFixed(1)}%` : '—';
  const fromInvalid = Boolean(rangeError && (!draft.from || (draft.to && draft.from > draft.to)));
  const toInvalid = Boolean(rangeError && !draft.to);
  const labels = [copy('កាលបរិច្ឆេទ', 'Date'), copy('កំណត់ត្រាភ្ញៀវថ្មី', 'Guest records created'), copy('RSVP ចុងក្រោយ', 'Latest RSVP records'), copy('ចូលរួម', 'Attending records'), copy('មិនចូលរួម', 'Declined records'), copy('ប្រហែល', 'Maybe records'), copy('វត្តមានសកម្ម', 'Active check-in records')];
  return <main className="workspace-page attendance-analytics">
    <header className="workspace-heading"><h1>{copy('វិភាគការចូលរួម', 'Attendance analytics')}</h1></header>
    <form className="workspace-section analytics-range" aria-labelledby="analytics-range-title" noValidate onSubmit={event => {
      event.preventDefault();
      if (!draft.from || !draft.to) {
        setRangeError(copy('សូមជ្រើសរើសថ្ងៃចាប់ផ្ដើម និងថ្ងៃបញ្ចប់។', 'Please select both start and end dates.'));
        event.currentTarget.elements.namedItem(draft.from ? 'to' : 'from')?.focus();
        return;
      }
      if (draft.from > draft.to) {
        setRangeError(copy('ថ្ងៃចាប់ផ្ដើមមិនអាចក្រោយថ្ងៃបញ្ចប់បានទេ។', 'Start date cannot be after end date.'));
        event.currentTarget.elements.namedItem('from')?.focus();
        return;
      }
      setRangeError('');
      setRange({ ...draft });
    }}>
      <h2 id="analytics-range-title">{copy('រយៈពេល', 'Date range')}</h2>
      <label className="workspace-field">
        {copy('ចាប់ពី', 'From')}
        <input type="date" name="from" required value={draft.from} max={draft.to}
          aria-invalid={fromInvalid || undefined} aria-describedby={fromInvalid ? 'analytics-range-error' : undefined}
          onChange={event => { setRangeError(''); setDraft(value => ({ ...value, from: event.target.value })); }} />
      </label>
      <label className="workspace-field">
        {copy('ដល់', 'To')}
        <input type="date" name="to" required value={draft.to} min={draft.from}
          aria-invalid={toInvalid || undefined} aria-describedby={toInvalid ? 'analytics-range-error' : undefined}
          onChange={event => { setRangeError(''); setDraft(value => ({ ...value, to: event.target.value })); }} />
      </label>
      <button className="workspace-button primary" type="submit" disabled={state.loading}>{copy('មើលរបាយការណ៍', 'Apply dates')}</button>
      <button className="workspace-button" type="button" disabled={state.loading} onClick={() => setRetry(value => value + 1)}>{copy('ផ្ទុកឡើងវិញ', 'Refresh')}</button>
      {rangeError && <p id="analytics-range-error" role="alert" className="analytics-range-error">{rangeError}</p>}
      <p>{copy('១–៣៦៦ ថ្ងៃ រាប់បញ្ចូលថ្ងៃទាំងពីរ · ម៉ោងកម្ពុជា (UTC+07)', '1–366 days, inclusive · Cambodia time (UTC+07)')}</p>
    </form>
    {state.loading && (!data ? <PageSkeleton layout="analytics" label={copy('កំពុងផ្ទុកទិន្នន័យ…', 'Loading attendance facts…')} /> : <LoadingRegion label={copy('កំពុងធ្វើបច្ចុប្បន្នភាព…', 'Refreshing…')} />)}
    {state.error && <AccessFailureState error={state.failure || state.error} feature="ADVANCED_ANALYTICS" permission="VIEW_REPORTS" onRetry={() => setRetry(value => value + 1)} />}
    {data && <>
      <section className="workspace-section"><h2>{copy('ស្ថានភាពបច្ចុប្បន្នទាំងកម្មវិធី', 'Current event totals')}</h2><p>{copy('កាលបរិច្ឆេទទាំងអស់', 'All dates')}</p>
        <dl className="analytics-totals">{[[copy('កំណត់ត្រាភ្ញៀវ', 'Guest records'), current.guestRecords], [copy('កៅអីកក់', 'Reserved seats'), current.reservedSeats], [copy('អត្រាឆ្លើយតប RSVP', 'RSVP response rate'), responseRate], [copy('អ្នកចូលរួមបញ្ជាក់', 'Confirmed attendees'), current.confirmedAttendees], [copy('កំណត់ត្រាវត្តមាន', 'Checked-in guest records'), current.checkedInRecords]].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <details><summary>{copy('របៀបរាប់', 'How this is counted')}</summary><p>{copy('អត្រាឆ្លើយតប = កំណត់ត្រាភ្ញៀវមាន RSVP / កំណត់ត្រាភ្ញៀវទាំងអស់។ វត្តមានរាប់កំណត់ត្រាភ្ញៀវ មិនមែនចំនួនមនុស្សមកដល់។', 'Response rate = guest records with a linked RSVP ÷ all guest records. Check-ins count guest records, not individual arrivals.')}</p></details>
      </section>
      <section className="workspace-section"><h2>{copy('RSVP ចុងក្រោយតាមថ្ងៃ', 'Latest stored RSVP records by date')}</h2><p>{data.from} – {data.to} · {data.timezone} · {copy('ឯកតា៖ កំណត់ត្រា', 'Unit: records')}</p>
        <details><summary>{copy('របៀបរាប់', 'How this is counted')}</summary><p>{copy('ប្រភព៖ កំណត់ត្រាភ្ញៀវ RSVP និងវត្តមានសកម្មលើម៉ាស៊ីនមេ។ ការកែ RSVP ផ្លាស់ទៅថ្ងៃឆ្លើយតបចុងក្រោយ។ នេះមិនមែនប្រវត្តិរាល់ការកែ ឬអត្រាបម្លែងទេ។ ការលុបភ្ញៀវ និងដកវត្តមានអាចប្ដូរលទ្ធផល។', 'Source: server guest rows, current linked RSVPs and active check-ins. Editing an RSVP moves it to its latest response date. This is not a history of every change or a conversion chart. Guest deletion and check-in undo can change the results.')}</p></details>
        {!hasFacts && <p role="status">{copy('មិនមានកំណត់ត្រាក្នុងរយៈពេលនេះ។', 'No stored activity in this date range.')}</p>}
        <div className="analytics-table-scroll" role="region" aria-label={copy('ទិន្នន័យប្រចាំថ្ងៃ អាចរុញផ្ដេក', 'Daily data, scroll horizontally')} tabIndex={0}><table><caption>{copy('កំណត់ត្រាវត្តមានប្រចាំថ្ងៃ', 'Daily attendance records')}</caption><thead><tr>{labels.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{data.days.map(day => <tr key={day.date}><th scope="row">{day.date}</th>{['guestRecordsCreated','latestRsvpRecords','attendingRecords','declinedRecords','maybeRecords','activeCheckInRecords'].map(key => <td key={key}>{day[key]}</td>)}</tr>)}</tbody></table></div>
      </section>
    </>}
  </main>;
}
