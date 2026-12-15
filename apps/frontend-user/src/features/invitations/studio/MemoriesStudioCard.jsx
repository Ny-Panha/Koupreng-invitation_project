import { Images } from 'lucide-react';
import MemoriesManager from '@/features/memories/MemoriesManager';

export default function MemoriesStudioCard({
  eventId,
  enabled = true,
  onEnabled,
  english = false,
}) {
  const copy = (km, en) => (english ? en : km);
  const canonicalEvent = /^[1-9]\d*$/.test(String(eventId || ''));

  return (
    <section className="pe-section-card studio-memories-card" aria-label={copy('អនុស្សាវរីយ៍នៃថ្ងៃពិសេស', 'Wedding Memories')}>
      <h4 className="pe-section-heading">
        <span className="pe-sec-icon-badge"><Images size={17} /></span>
        <span>{copy('វិចិត្រសាលអនុស្សាវរីយ៍ (Wedding Memories)', 'Wedding Memories & Albums')}</span>
      </h4>

      {onEnabled && (
        <label className="pe-label studio-inline-check">
          <input
            type="checkbox"
            checked={enabled !== false}
            onChange={(e) => onEnabled(e.target.checked)}
          />
          <span>{copy('បង្ហាញវិចិត្រសាលអនុស្សាវរីយ៍ក្នុងធៀប និងផ្ទាំងភ្ញៀវ', 'Show memories gallery on invitation & guest portal')}</span>
        </label>
      )}

      {canonicalEvent ? (
        <MemoriesManager invitationId={eventId} english={english} />
      ) : (
        <p className="pe-hint">
          {copy(
            'សូមចុចរក្សាទុកពង្រាងជាមុនសិន ដើម្បីអាចផ្ទុកឡើងរូបភាព និងរៀបចំអាល់ប៊ុមថ្ងៃទី ១ / ថ្ងៃទី ២។',
            'Save this invitation first to upload wedding photos and organize Day 1 / Day 2 memory albums.'
          )}
        </p>
      )}
    </section>
  );
}
