import { useLayoutEffect, useRef, useState } from 'react';
import { programDayAnchor, programDayHeading, visibleProgramDays, PROGRAM_PERIODS } from './program';
import { eventToday, formatEventDate, formatEventTime, formatNumerals, wallTimeToInstant } from './eventDateTime';
import './event-sections.css';
import CeremonyIcon from './CeremonyIcon';
import PalaceCeremonyIcon from './PalaceCeremonyIcon';
import { invitationStyles } from './invitationStyles';
import { safeIntroMedia } from './cinematicIntro';
import './invitation-styles.css';

function PalaceAgendaRoad({ children }) {
  const list = useRef(null);
  const route = useRef(null);
  const [road, setRoad] = useState(null);
  useLayoutEffect(() => {
    const element = list.current;
    const track = route.current;
    const markers = Array.from(element.querySelectorAll('.pp-agenda-marker'));
    const measure = () => {
      const width = element.clientWidth;
      const height = element.offsetHeight;
      if (!width || !height || !markers.length) return;
      const middle = (markers[0].offsetLeft + (markers[1]?.offsetLeft ?? width / 2)) / 2;
      const points = [{ x: middle, y: 0 }, ...markers.map(marker => ({
        x: marker.offsetLeft,
        y: marker.parentElement.offsetTop + marker.offsetTop,
      })), { x: middle, y: height }];
      const path = points.slice(1).reduce((curve, to, index) => {
        const from = points[index];
        const bend = (to.y - from.y) * .58;
        return `${curve} C${from.x} ${from.y + bend} ${to.x} ${to.y - bend} ${to.x} ${to.y}`;
      }, `M${middle} 0`);
      setRoad(previous => previous?.path === path && previous.width === width && previous.height === height ? previous : { width, height, path });
    };
    measure();
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    resize?.observe(element);
    markers.forEach(marker => resize?.observe(marker.parentElement));
    const visibility = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      track.toggleAttribute('data-flowing', entry.isIntersecting);
    }, { rootMargin: '100px 0px' }) : null;
    visibility?.observe(track);
    return () => {
      resize?.disconnect();
      visibility?.disconnect();
    };
  }, [children]);
  return <div ref={route} className="pp-agenda-route">
    {road && <svg viewBox={`0 0 ${road.width} ${road.height}`} preserveAspectRatio="none" fill="none" className="pp-agenda-curve" aria-hidden="true">
      <path className="pp-agenda-riverbed" d={road.path} vectorEffect="non-scaling-stroke" />
      <path className="pp-agenda-stream" d={road.path} vectorEffect="non-scaling-stroke" />
      <path className="pp-agenda-flow" d={road.path} vectorEffect="non-scaling-stroke" />
    </svg>}
    <ol ref={list} className="kp-timeline">{children}</ol>
  </div>;
}

export default function ProgramTimeline({ content = {}, english = String(content.languageMode).toLowerCase() === 'en', days: suppliedDays, idPrefix, naturalTime = false, ceremonyArt, appearance, dayPicker = false, showDetails = dayPicker, printedCopy = false }) {
  const numerals = content.saveTheDate?.numerals || (english ? 'latin' : 'khmer');
  const bilingual = ['both', 'bilingual'].includes(String(content.languageMode).toLowerCase());
  const [selectedDay, setSelectedDay] = useState(1);
  const allDays = suppliedDays || visibleProgramDays(content, dayPicker);
  const days = dayPicker ? allDays.filter((day, index) => (Number(day.day || index + 1) <= 1 ? 1 : 2) === selectedDay) : allDays;
  const eventZone = content.eventTimezone || 'Asia/Phnom_Penh';
  const now = dayPicker ? Date.now() : null;
  const today = dayPicker ? eventToday(eventZone, now) : '';
  const time = value => naturalTime ? formatEventTime(value, english, numerals) : formatNumerals(value, numerals);
  const style = appearance || (content.invitationStyleV1 ? invitationStyles(content).program : null);
  const Timeline = style === 'palace-road' ? PalaceAgendaRoad : 'ol';
  if (!allDays.length && !dayPicker) return null;
  return <div className={`kp-program${style ? ` kp-program--${style}` : ''}`} data-program-style={style || undefined} lang={english ? 'en' : 'km'}>
    {dayPicker && <div className="kp-program-day-switch" role="group" aria-label={english ? 'Programme days' : 'ថ្ងៃនៃកម្មវិធី'}>
      {[1, 2].map(day => <button type="button" key={day} aria-pressed={selectedDay === day} onClick={() => setSelectedDay(day)}>
        {english ? `Day ${day}` : `ថ្ងៃទី${formatNumerals(String(day), 'khmer')}`}
      </button>)}
    </div>}
    {!days.length && <p>{english ? 'No ceremonies are scheduled for this day.' : 'មិនទាន់មានកាលវិភាគសម្រាប់ថ្ងៃនេះទេ។'}</p>}
    {days.map((day, index) => <div className="kp-program-day" key={day.id} id={idPrefix ? programDayAnchor(idPrefix, day.id) : undefined} tabIndex={idPrefix ? -1 : undefined}>
    <h3 className="kp-program-day-title">{!(style === 'gold-curve' && day.resolvedDate && !day.title && !(english ? day.titleEn : day.titleKm)) && programDayHeading(day, index, english, value => formatNumerals(value, numerals))}
      {day.resolvedDate && !(printedCopy && !english && day.titleKm) && <time dateTime={day.resolvedDate}>{formatEventDate(day.resolvedDate, english, numerals, { weekday: 'long' })}</time>}
      {bilingual && !english && day.titleEn && <span lang="en">{day.titleEn}</span>}
    </h3>
    <Timeline className="kp-timeline">{day.items.filter(item => item.enabled !== false).map((item, rowIndex) => {
      const timeLabel = <span className="kp-timeline-time"><span>{(printedCopy && !english && item.timeLabelKm) || time(item.time || '')}</span>{item.endTime && <><span aria-hidden="true">–</span><span>{time(item.endTime)}</span></>}{!dayPicker && item.period && <small>{PROGRAM_PERIODS[item.period]?.[english ? 1 : 0] || item.period}</small>}</span>;
      const description = english ? item.descriptionEn || item.description : item.descriptionKm || item.description || item.desc;
      const location = english ? item.locationEn || item.location : item.locationKm || item.location;
      const image = dayPicker ? safeIntroMedia(item.imageUrl) : '';
      const start = dayPicker && day.resolvedDate === today ? wallTimeToInstant(today, item.time, eventZone) : null;
      const end = start !== null && item.endTime ? wallTimeToInstant(today, item.endTime, eventZone) : null;
      const status = start === null ? '' : start > now ? (english ? 'Upcoming' : 'នឹងចាប់ផ្តើម') :
        end !== null && end > now ? (english ? 'In progress' : 'កំពុងប្រព្រឹត្តទៅ') : '';
      const entry = <div className="kp-timeline-copy"><h4>{(english ? item.titleEn : item.titleKm) || item.title || item.titleEn}</h4>
        {bilingual && !english && item.titleEn && <p lang="en">{item.titleEn}</p>}
        {showDetails && description && <p>{description}</p>}
        {showDetails && bilingual && !english && item.descriptionEn && <p lang="en">{item.descriptionEn}</p>}
        {status && <p className="kp-timeline-status">{status}</p>}
        {showDetails && location && <p className="kp-timeline-location">{location}</p>}
        {image && <img className="kp-timeline-photo" src={image} alt="" loading="lazy" decoding="async" />}
      </div>;
      if (style === 'botanical-road') return <li key={item.id} data-program-item-id={item.id} style={{ '--ci-current-phase': `${-(rowIndex % 4) * 600}ms` }}>
        <span className="kp-timeline-marker" aria-hidden="true"><BotanicalRoadMarker item={item} ceremonyArt={ceremonyArt} /></span>
        <div className="kp-botanical-card">{timeLabel}{entry}</div>
      </li>;
      if (style === 'palace-road') return <li key={item.id} data-program-item-id={item.id}>
        <span className="pp-agenda-marker" aria-hidden="true">
          {item.iconKey !== "none" && <span className="pp-agenda-icon"><PalaceCeremonyIcon name={item.iconKey} /></span>}
        </span>
        <div className="pp-agenda-entry">{timeLabel}{entry}</div>
      </li>;
      return <li key={item.id} data-program-item-id={item.id}>{timeLabel}
        <span className="kp-timeline-marker" aria-hidden="true">{style === 'gold-curve' ? <><svg className="kp-program-curve" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path d="M50 0C50 18 82 20 82 50S50 82 50 100" vectorEffect="non-scaling-stroke" /></svg><i className="kp-curve-dot" /></> : (
          ceremonyArt && Object.hasOwn(ceremonyArt, item.iconKey || 'calendar')
            ? <img className="kp-ceremony-art" src={ceremonyArt[item.iconKey || 'calendar']} alt="" loading="lazy" decoding="async" />
            : <CeremonyIcon iconKey={item.iconKey} />
        )}</span>{entry}
      </li>;
    })}</Timeline>
  </div>)}</div>;
}

function BotanicalRoadMarker({ item, ceremonyArt = {} }) {
  const curve = "M50 -.5C50 19 82 22 82 50S50 81 50 100.5";
  const iconKey = Object.hasOwn(ceremonyArt, item.id) ? item.id : item.iconKey;
  const icon = item.iconKey === 'none' ? null : Object.hasOwn(ceremonyArt, iconKey) ? ceremonyArt[iconKey] : ceremonyArt.calendar;
  return <>
    <svg className="kp-botanical-road" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
      <path className="kp-botanical-road-edge" d={curve} vectorEffect="non-scaling-stroke" />
      <path className="kp-botanical-road-center" d={curve} vectorEffect="non-scaling-stroke" />
      <path className="kp-botanical-road-current" d={curve} pathLength="100" vectorEffect="non-scaling-stroke" />
    </svg>
    <span className="kp-botanical-road-stop" data-no-icon={!icon || undefined}>
      {icon && <img className="kp-ceremony-art" src={icon} alt="" loading="lazy" decoding="async" />}
    </span>
  </>;
}
