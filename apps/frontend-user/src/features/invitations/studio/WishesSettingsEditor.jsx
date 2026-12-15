import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MessageSquareHeart, ShieldCheck } from 'lucide-react';

function normalizeWishesConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    headingKm: src.headingKm ?? 'ពាក្យជូនពរ',
    headingEn: src.headingEn ?? 'Wedding Wishes',
    descriptionKm: src.descriptionKm ?? 'សូមផ្ញើពាក្យជូនពរដ៏ល្អប្រពៃជូនគូស្វាមីភរិយាថ្មី។',
    descriptionEn: src.descriptionEn ?? 'Send warm blessings and heartfelt wishes to the happy couple.',
    showPublicWishes: src.showPublicWishes !== false,
  };
}

export default function WishesSettingsEditor({
  value,
  onChange,
  enabled = true,
  onEnabled,
  eventId,
  english = false,
}) {
  const copy = (km, en) => (english ? en : km);
  const cfg = useMemo(() => normalizeWishesConfig(value), [value]);
  const canonicalEvent = /^[1-9]\d*$/.test(String(eventId || ''));
  const patch = (next) => onChange?.({ ...cfg, ...next });

  return (
    <section className="pe-section-card studio-wishes-settings" aria-label={copy('ពាក្យជូនពរ', 'Wedding wishes')}>
      <h4 className="pe-section-heading">
        <span className="pe-sec-icon-badge"><MessageSquareHeart size={17} /></span>
        <span>{copy('ការកំណត់ពាក្យជូនពរ (Wishes)', 'Wedding Wishes Settings')}</span>
      </h4>

      {onEnabled && (
        <label className="pe-label studio-inline-check">
          <input
            type="checkbox"
            checked={enabled !== false}
            onChange={(e) => onEnabled(e.target.checked)}
          />
          <span>{copy('បង្ហាញផ្នែកពាក្យជូនពរលើធៀប និងទំព័រភ្ញៀវ', 'Show wishes section on invitation & guest portal')}</span>
        </label>
      )}

      <div className="pe-grid-2">
        <label className="pe-label">
          {copy('ចំណងជើង (ខ្មែរ)', 'Heading (Khmer)')}
          <input
            type="text"
            className="pe-input"
            maxLength={120}
            value={cfg.headingKm}
            onChange={(e) => patch({ headingKm: e.target.value })}
          />
        </label>
        <label className="pe-label">
          {copy('ចំណងជើង (អង់គ្លេស)', 'Heading (English)')}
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
          {copy('ការណែនាំ (ខ្មែរ)', 'Subtitle (Khmer)')}
          <textarea
            className="pe-textarea"
            rows="2"
            maxLength={320}
            value={cfg.descriptionKm}
            onChange={(e) => patch({ descriptionKm: e.target.value })}
          />
        </label>
        <label className="pe-label">
          {copy('ការណែនាំ (អង់គ្លេស)', 'Subtitle (English)')}
          <textarea
            className="pe-textarea"
            rows="2"
            maxLength={320}
            value={cfg.descriptionEn}
            onChange={(e) => patch({ descriptionEn: e.target.value })}
          />
        </label>
      </div>

      <label className="pe-label studio-inline-check">
        <input
          type="checkbox"
          checked={cfg.showPublicWishes}
          onChange={(e) => patch({ showPublicWishes: e.target.checked })}
        />
        <span>{copy('បង្ហាញពាក្យជូនពរដែលបានអនុម័តជាសាធារណៈ', 'Display approved wishes publicly to guests')}</span>
      </label>

      <div className="studio-v10-callout">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>
          {copy(
            'ពាក្យជូនពរថ្មីអាចត្រូវបានពិនិត្យ អនុម័ត ឬលាក់ មុនពេលបង្ហាញជាសាធារណៈ។',
            'Submitted guest wishes can be reviewed, approved, or hidden before appearing publicly.'
          )}
        </span>
        {canonicalEvent && (
          <Link className="workspace-button" to={`/app/events/${eventId}/wishes`}>
            {copy('គ្រប់គ្រង និងអនុម័តពាក្យជូនពរ', 'Moderate wishes')} <ExternalLink size={13} aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}
