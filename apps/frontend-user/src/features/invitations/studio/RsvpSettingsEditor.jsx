import { useMemo } from 'react';
import { CalendarClock, CheckSquare, Users } from 'lucide-react';

function normalizeRsvpConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    headingKm: src.headingKm ?? 'សូមបញ្ជាក់ការចូលរួម',
    headingEn: src.headingEn ?? 'RSVP',
    descriptionKm: src.descriptionKm ?? 'សូមមេត្តាបញ្ជាក់ការចូលរួមរបស់លោកអ្នកដើម្បីងាយស្រួលក្នុងការរៀបចំតុអាហារ។',
    descriptionEn: src.descriptionEn ?? 'Kindly let us know if you can celebrate with us.',
    deadline: src.deadline ?? '',
    enableMaybe: src.enableMaybe !== false,
    maxGuests: Number(src.maxGuests) > 0 ? Math.min(20, Number(src.maxGuests)) : 5,
    collectMessage: src.collectMessage !== false,
  };
}

export default function RsvpSettingsEditor({
  value,
  onChange,
  enabled = true,
  onEnabled,
  english = false,
}) {
  const copy = (km, en) => (english ? en : km);
  const cfg = useMemo(() => normalizeRsvpConfig(value), [value]);

  const patch = (next) => onChange?.({ ...cfg, ...next });

  return (
    <section className="pe-section-card studio-rsvp-settings" aria-label={copy('ការកំណត់ RSVP', 'RSVP settings')}>
      <h4 className="pe-section-heading">
        <span className="pe-sec-icon-badge"><CheckSquare size={17} /></span>
        <span>{copy('ការកំណត់ការបញ្ជាក់ការចូលរួម (RSVP)', 'RSVP Form Settings')}</span>
      </h4>

      {onEnabled && (
        <label className="pe-label studio-inline-check">
          <input
            type="checkbox"
            checked={enabled !== false}
            onChange={(e) => onEnabled(e.target.checked)}
          />
          <span>{copy('បង្ហាញទម្រង់ RSVP លើធៀបអញ្ជើញ', 'Show RSVP section on invitation')}</span>
        </label>
      )}

      <div className="pe-grid-2">
        <label className="pe-label">
          {copy('ចំណងជើង RSVP (ខ្មែរ)', 'RSVP heading (Khmer)')}
          <input
            type="text"
            className="pe-input"
            maxLength={120}
            value={cfg.headingKm}
            onChange={(e) => patch({ headingKm: e.target.value })}
          />
        </label>
        <label className="pe-label">
          {copy('ចំណងជើង RSVP (អង់គ្លេស)', 'RSVP heading (English)')}
          <input
            type="text"
            className="pe-input"
            maxLength={120}
            value={cfg.headingEn}
            onChange={(e) => patch({ headingEn: e.target.value })}
          />
        </label>
      </div>

      <div className="pe-grid-2">
        <label className="pe-label">
          {copy('សេចក្តីណែនាំ RSVP (ខ្មែរ)', 'RSVP description (Khmer)')}
          <textarea
            className="pe-textarea"
            rows="2"
            maxLength={400}
            value={cfg.descriptionKm}
            onChange={(e) => patch({ descriptionKm: e.target.value })}
          />
        </label>
        <label className="pe-label">
          {copy('សេចក្តីណែនាំ RSVP (អង់គ្លេស)', 'RSVP description (English)')}
          <textarea
            className="pe-textarea"
            rows="2"
            maxLength={400}
            value={cfg.descriptionEn}
            onChange={(e) => patch({ descriptionEn: e.target.value })}
          />
        </label>
      </div>

      <div className="pe-grid-2">
        <label className="pe-label">
          <span className="pe-label-icon"><CalendarClock size={14} /></span>
          {copy('ថ្ងៃផុតកំណត់នៃការឆ្លើយតប', 'RSVP deadline')}
          <input
            type="date"
            className="pe-input"
            value={cfg.deadline}
            onChange={(e) => patch({ deadline: e.target.value })}
          />
        </label>
        <label className="pe-label">
          <span className="pe-label-icon"><Users size={14} /></span>
          {copy('ចំនួនភ្ញៀវរួមដំណើរអតិបរមា', 'Default max guests per invitation')}
          <input
            type="number"
            min="1"
            max="20"
            className="pe-input"
            value={cfg.maxGuests}
            onChange={(e) => patch({ maxGuests: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })}
          />
        </label>
      </div>

      <div className="pe-grid-2">
        <label className="pe-label studio-inline-check">
          <input
            type="checkbox"
            checked={cfg.enableMaybe}
            onChange={(e) => patch({ enableMaybe: e.target.checked })}
          />
          <span>{copy('អនុញ្ញាតជម្រើស "ប្រហែលជាចូលរួម"', 'Allow "Maybe attending" choice')}</span>
        </label>
        <label className="pe-label studio-inline-check">
          <input
            type="checkbox"
            checked={cfg.collectMessage}
            onChange={(e) => patch({ collectMessage: e.target.checked })}
          />
          <span>{copy('អនុញ្ញាតឱ្យភ្ញៀវសរសេរសារបន្ថែម', 'Collect guest message / note')}</span>
        </label>
      </div>
    </section>
  );
}
