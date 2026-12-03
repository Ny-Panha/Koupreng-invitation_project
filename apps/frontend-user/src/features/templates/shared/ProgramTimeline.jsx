import { programDayAnchor, programDayHeading, visibleProgramDays, PROGRAM_PERIODS } from './program';
import { formatEventDate, formatEventTime, formatNumerals } from './eventDateTime';
import './event-sections.css';
import CeremonyIcon from './CeremonyIcon';
import PalaceCeremonyIcon from './PalaceCeremonyIcon';
import { invitationStyles } from './invitationStyles';
import './invitation-styles.css';

export default function ProgramTimeline({ content = {}, english = String(content.languageMode).toLowerCase() === 'en', days: suppliedDays, idPrefix, naturalTime = false, ceremonyArt, appearance }) {
  const numerals = content.saveTheDate?.numerals || (english ? 'latin' : 'khmer');
  const bilingual = ['both', 'bilingual'].includes(String(content.languageMode).toLowerCase());
  const days = suppliedDays || visibleProgramDays(content);
  const time = value => naturalTime ? formatEventTime(value, english, numerals) : formatNumerals(value, numerals);
  if (!days.length) return null;
  const style = appearance || (content.invitationStyleV1 ? invitationStyles(content).program : null);
  return <div className={`kp-program${style ? ` kp-program--${style}` : ''}`} data-program-style={style || undefined} lang={english ? 'en' : 'km'}>{days.map((day, index) => <div className="kp-program-day" key={day.id} id={idPrefix ? programDayAnchor(idPrefix, day.id) : undefined} tabIndex={idPrefix ? -1 : undefined}>
    <h3 className="kp-program-day-title">{!(style === 'gold-curve' && day.resolvedDate && !day.title && !(english ? day.titleEn : day.titleKm)) && programDayHeading(day, index, english, value => formatNumerals(value, numerals))}
      {day.resolvedDate && <time dateTime={day.resolvedDate}>{formatEventDate(day.resolvedDate, english, numerals, { weekday: 'long' })}</time>}
      {bilingual && !english && day.titleEn && <span lang="en">{day.titleEn}</span>}
    </h3>
    <ol className="kp-timeline">{day.items.filter(item => item.enabled !== false).map((item, rowIndex) => {
      const timeLabel = <span className="kp-timeline-time"><span>{time(item.time || '')}</span>{item.endTime && <><span aria-hidden="true">–</span><span>{time(item.endTime)}</span></>}{item.period && <small>{PROGRAM_PERIODS[item.period]?.[english ? 1 : 0] || item.period}</small>}</span>;
      const entry = <div className="kp-timeline-copy"><h4>{(english ? item.titleEn : item.titleKm) || item.title || item.titleEn}</h4>
        {bilingual && !english && item.titleEn && <p lang="en">{item.titleEn}</p>}
        {((english ? item.descriptionEn : item.descriptionKm) || item.description) && <p>{(english ? item.descriptionEn : item.descriptionKm) || item.description}</p>}
        {(english ? item.locationEn || item.location : item.location) && <p>{english ? item.locationEn || item.location : item.location}</p>}
        {bilingual && !english && item.descriptionEn && <p lang="en">{item.descriptionEn}</p>}
      </div>;
      if (style === 'botanical-road') return <li key={item.id} style={{ '--ci-current-phase': `${-(rowIndex % 4) * 600}ms` }}>
        <span className="kp-timeline-marker" aria-hidden="true"><BotanicalRoadMarker item={item} ceremonyArt={ceremonyArt} /></span>
        <div className="kp-botanical-card">{timeLabel}{entry}</div>
      </li>;
      if (style === 'palace-road') return <li key={item.id}>
        <span className="pp-agenda-marker" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" className="pp-agenda-curve">
            <path d="M50 -.5C50 17 80 23 80 50S50 81 50 100.5" vectorEffect="non-scaling-stroke" />
          </svg>
          {item.iconKey !== "none" && <span className="pp-agenda-icon"><PalaceCeremonyIcon name={item.iconKey} /></span>}
        </span>
        <div className="pp-agenda-entry">{timeLabel}{entry}</div>
      </li>;
      return <li key={item.id}>{timeLabel}
        <span className="kp-timeline-marker" aria-hidden="true">{style === 'gold-curve' ? <><svg className="kp-program-curve" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path d="M50 0C50 18 82 20 82 50S50 82 50 100" vectorEffect="non-scaling-stroke" /></svg><i className="kp-curve-dot" /></> : (
          ceremonyArt && Object.hasOwn(ceremonyArt, item.iconKey || 'calendar')
            ? <img className="kp-ceremony-art" src={ceremonyArt[item.iconKey || 'calendar']} alt="" loading="lazy" decoding="async" />
            : <CeremonyIcon iconKey={item.iconKey} />
        )}</span>{entry}
      </li>;
    })}</ol>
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
