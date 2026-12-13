import { memo } from 'react';
import { CalendarDays, MapPin, Images, Palette, Heart, Ticket } from 'lucide-react';
import { STUDIO_TABS, studioTabForSection, resolveStudioSection } from './studioNavigation';

const icons = { eventInformation: CalendarDays, scheduleVenue: MapPin, mediaOpening: Images, designCover: Palette, guestExperience: Heart, ticketsQr: Ticket };

function StudioSections({ sections, active, onChange, english }) {
  const tabs = STUDIO_TABS.filter(tab => tab.id === 'ticketsQr' || tab.sections.some(section => sections.includes(section)));
  const current = studioTabForSection(resolveStudioSection(active, sections));
  const choose = id => onChange(resolveStudioSection(id, sections));

  const handleKeyDown = (event, index) => {
    const next = {
      ArrowDown: (index + 1) % tabs.length,
      ArrowUp: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(tabs[next].id);
    event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
  };

  return <nav className="studio-sections" aria-label={english ? 'Invitation sections' : 'ផ្នែកសំបុត្រអញ្ជើញ'}>
    <label className="studio-section-select">{english ? 'Edit section' : 'កែសម្រួលផ្នែក'}
      <select value={current.id} onChange={event => choose(event.target.value)}>
        {tabs.map(tab => <option key={tab.id} value={tab.id}>{tab.labels[english ? 1 : 0]}</option>)}
      </select>
    </label>
    <div className="studio-section-list">
      {tabs.map((tab, index) => {
        const Icon = icons[tab.id];
        const isCurrent = current.id === tab.id;
        return <button
          type="button"
          key={tab.id}
          data-studio-tab={tab.id}
          aria-current={isCurrent ? 'page' : undefined}
          className={`studio-section-tab-btn ${isCurrent ? 'is-active' : ''}`}
          onKeyDown={e => handleKeyDown(e, index)}
          onClick={() => choose(tab.id)}
        >
          <Icon size={19} className="studio-section-icon" aria-hidden="true" />
          <span className="studio-section-title">{tab.labels[english ? 1 : 0]}</span>
        </button>;
      })}
    </div>
  </nav>;
}

export default memo(StudioSections);
