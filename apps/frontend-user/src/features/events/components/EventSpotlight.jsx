import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { backendEventId, eventPath } from '../workspace/eventRoutes';
import { recentEventModule } from '../workspace/recentEventModule';
import { ALL_EVENT_LINKS } from '../workspace/eventNavigationModel';
import EventIdentityArtwork from './EventIdentityArtwork';
import { eventDay } from '../model/eventListModel';
import { formatLocalDate } from '@/shared/utils/localDate';
import { KbachCornerOrnament } from '@/shared/ui/KouprengOrnaments';
import { SpotlightCard } from '@/shared/ui/vendor';
import './EventSpotlight.css';

// A collection-level entry point. It only uses events already visible to this account.
export default function EventSpotlight({ events, today, en, onManage, subject }) {
  const upcoming = events.filter(event => eventDay(event) >= today && event.status !== 'ARCHIVED')
    .sort((a, b) => eventDay(a).localeCompare(eventDay(b)));
  const past = events.filter(event => event.status === 'PUBLISHED' && eventDay(event) && eventDay(event) < today)
    .sort((a, b) => eventDay(b).localeCompare(eventDay(a)));
  const event = upcoming[0] || past[0] || events.find(item => item.status === 'DRAFT' && backendEventId(item));
  if (!event) return null;
  const date = eventDay(event);
  const locale = en ? 'en-US' : 'km-KH';
  const month = date && new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(date + 'T12:00:00'));
  const id = backendEventId(event);
  const owned = id && !event.shared;
  const finished = Boolean(date && date < today && event.status === 'PUBLISHED');
  const recent = owned && ALL_EVENT_LINKS.find(item => item.path === recentEventModule(subject, id));
  const countdown = date && Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
  const next = finished ? ['wishes', en ? 'Read wishes' : 'អានពាក្យជូនពរ']
    : event.status === 'PUBLISHED' ? ['rsvp', en ? 'Review guest replies' : 'ពិនិត្យការឆ្លើយតប']
      : !date || !event.venueName ? ['settings', en ? 'Complete event details' : 'បំពេញព័ត៌មានកម្មវិធី']
        : ['invitation', en ? 'Review invitation' : 'ពិនិត្យធៀបអញ្ជើញ'];
  return <SpotlightCard as="section" className="event-spotlight" aria-labelledby="event-spotlight-title">
    <div className="event-spotlight-story">
      <div className="event-spotlight-context"><CalendarDays size={17} aria-hidden="true" />{finished ? (en ? 'Past celebration' : 'កម្មវិធីកន្លងមក') : (en ? 'Your next step' : 'ការងារបន្ទាប់')}</div>
      <h2 id="event-spotlight-title">{event.title || (en ? 'Untitled event' : 'កម្មវិធីមិនទាន់ដាក់ឈ្មោះ')}</h2>
      <p className="event-spotlight-date">{date && formatLocalDate(date, locale)}{event.eventTime && ` · ${event.eventTime.slice(0, 5)}`}</p>
      {event.venueName && <p className="event-spotlight-venue"><MapPin size={16} aria-hidden="true" />{event.venueName}</p>}
      {countdown >= 0 && date && <p className="event-spotlight-countdown">{en ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(countdown, 'day') : countdown ? countdown + ' ថ្ងៃទៀត' : 'ថ្ងៃនេះ'}</p>}
      <div className="event-spotlight-actions">
        {owned && <Link className="event-spotlight-open" to={eventPath(id, next[0])}>{next[1]}<ArrowUpRight size={18} aria-hidden="true" /></Link>}
        {recent && recent.path !== next[0] && <Link className="workspace-button" to={eventPath(id, recent.path)}>{en ? 'Resume ' : 'បន្ត '}{en ? recent.en : recent.km}</Link>}
        {owned && <Link className="workspace-button" to={eventPath(id, finished ? 'reports' : 'guests')}>{finished ? (en ? 'Event report' : 'របាយការណ៍កម្មវិធី') : (en ? 'Guests' : 'បញ្ជីភ្ញៀវ')}</Link>}
      <button type="button" className={owned ? "workspace-button" : "event-spotlight-open"} onClick={() => onManage(event)}>{en ? 'Open event workspace' : 'បើកកន្លែងគ្រប់គ្រងកម្មវិធី'}<ArrowUpRight size={19} aria-hidden="true" /></button>
      </div>
    </div>
    <div className="event-spotlight-art" aria-hidden="true">
      <KbachCornerOrnament corner="top-left" size={34} className="event-spotlight-ornament event-spotlight-ornament--tl" />
      <KbachCornerOrnament corner="bottom-right" size={34} className="event-spotlight-ornament event-spotlight-ornament--br" />
      <div className="event-spotlight-print"><EventIdentityArtwork event={event} alt="" /></div>
      {date && <div className="event-spotlight-calendar"><span>{month}</span><strong>{Number(date.slice(8, 10)).toLocaleString(locale)}</strong><span>{date.slice(0, 4)}</span></div>}
    </div>
    {upcoming.length > 1 && <div className="event-spotlight-agenda">
      <h3>{en ? 'Coming up' : 'កម្មវិធីដែលនឹងមកដល់'}</h3>
      {upcoming.slice(1, 4).map(item => <button type="button" key={item.id} onClick={() => onManage(item)}>
        <span className="event-agenda-day">{Number(eventDay(item).slice(8, 10)).toLocaleString(locale)}</span>
        <span><strong>{item.title || (en ? 'Untitled event' : 'កម្មវិធីមិនទាន់ដាក់ឈ្មោះ')}</strong><small>{formatLocalDate(eventDay(item), locale)}</small></span><ArrowUpRight size={16} aria-hidden="true" />
      </button>)}
    </div>}
  </SpotlightCard>;
}
