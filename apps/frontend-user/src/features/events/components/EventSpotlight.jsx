import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import EventIdentityArtwork from './EventIdentityArtwork';
import { eventDay } from '../model/eventListModel';
import { formatLocalDate } from '@/shared/utils/localDate';
import { KbachCornerOrnament } from '@/shared/ui/KouprengOrnaments';
import { SpotlightCard } from '@/shared/ui/vendor';
import './EventSpotlight.css';

// A collection-level entry point. It only uses events already visible to this account.
export default function EventSpotlight({ events, today, en, onManage }) {
  const upcoming = events.filter(event => eventDay(event) >= today && event.status !== 'ARCHIVED')
    .sort((a, b) => eventDay(a).localeCompare(eventDay(b)));
  const event = upcoming[0];
  if (!event) return null;
  const date = eventDay(event);
  const locale = en ? 'en-US' : 'km-KH';
  const month = new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(`${date}T12:00:00`));
  return <SpotlightCard as="section" className="event-spotlight" aria-labelledby="event-spotlight-title">
    <div className="event-spotlight-story">
      <div className="event-spotlight-context"><CalendarDays size={17} aria-hidden="true" />{en ? 'Your next celebration' : 'កម្មវិធីបន្ទាប់របស់អ្នក'}</div>
      <h2 id="event-spotlight-title">{event.title || (en ? 'Untitled event' : 'កម្មវិធីមិនទាន់ដាក់ឈ្មោះ')}</h2>
      <p className="event-spotlight-date">{formatLocalDate(date, locale)}{event.eventTime && ` · ${event.eventTime.slice(0, 5)}`}</p>
      {event.venueName && <p className="event-spotlight-venue"><MapPin size={16} aria-hidden="true" />{event.venueName}</p>}
      <button type="button" className="event-spotlight-open" onClick={() => onManage(event)}>{en ? 'Open event workspace' : 'បើកកន្លែងគ្រប់គ្រងកម្មវិធី'}<ArrowUpRight size={19} aria-hidden="true" /></button>
    </div>
    <div className="event-spotlight-art" aria-hidden="true">
      <KbachCornerOrnament corner="top-left" size={34} className="event-spotlight-ornament event-spotlight-ornament--tl" />
      <KbachCornerOrnament corner="bottom-right" size={34} className="event-spotlight-ornament event-spotlight-ornament--br" />
      <div className="event-spotlight-print"><EventIdentityArtwork event={event} alt="" /></div>
      <div className="event-spotlight-calendar"><span>{month}</span><strong>{Number(date.slice(8, 10)).toLocaleString(locale)}</strong><span>{date.slice(0, 4)}</span></div>
    </div>
    <div className="event-spotlight-agenda">
      <h3>{en ? 'Coming up' : 'កម្មវិធីដែលនឹងមកដល់'}</h3>
      {upcoming.slice(0, 3).map(item => <button type="button" key={item.id} onClick={() => onManage(item)}>
        <span className="event-agenda-day">{Number(eventDay(item).slice(8, 10)).toLocaleString(locale)}</span>
        <span><strong>{item.title || (en ? 'Untitled event' : 'កម្មវិធីមិនទាន់ដាក់ឈ្មោះ')}</strong><small>{formatLocalDate(eventDay(item), locale)}</small></span><ArrowUpRight size={16} aria-hidden="true" />
      </button>)}
    </div>
  </SpotlightCard>;
}
