import { Link } from 'react-router-dom';
import { Armchair, ExternalLink, QrCode } from 'lucide-react';

export default function SeatingStudioCard({
  eventId,
  slug,
  welcomeToken,
  templateCode,
  english = false,
}) {
  const copy = (km, en) => (english ? en : km);
  const canonicalEvent = /^[1-9]\d*$/.test(String(eventId || ''));
  const guestPortalPreviewUrl = slug && welcomeToken
    ? `/welcome/${encodeURIComponent(slug)}?w=${encodeURIComponent(welcomeToken)}`
    : templateCode
      ? `/templates/${encodeURIComponent(templateCode)}/welcome`
      : '/templates/khmer-celestial/welcome';

  return (
    <section className="pe-section-card studio-seating-card" aria-label={copy('ប្លង់កន្លែងអង្គុយ និង Find Your Seat', 'Seating Plan & Find Your Seat')}>
      <h4 className="pe-section-heading">
        <span className="pe-sec-icon-badge"><Armchair size={17} /></span>
        <span>{copy('ការរៀបចំតុ និង "ស្វែងរកកន្លែងអង្គុយ"', 'Seating Plan & Find Your Seat')}</span>
      </h4>

      <p className="pe-hint">
        {copy(
          'កំណត់តុ កៅអី និងប្លង់សាលរបស់កម្មវិធី បន្ទាប់មកពិនិត្យមើលទំព័រភ្ញៀវដែលបើកពីកាត Event Access QR។',
          'Assign guests to tables and seats in your venue floor plan, then preview the mobile Find Your Seat guest experience.'
        )}
      </p>

      <div className="workspace-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {canonicalEvent && (
          <Link className="workspace-button primary" to={`/app/events/${eventId}/seating`}>
            <Armchair size={15} aria-hidden="true" />
            <span>{copy('បើកកម្មវិធីរៀបចំតុ និងប្លង់សាល', 'Open Seating & Floor Plan')}</span>
          </Link>
        )}
        <Link className="workspace-button" to={guestPortalPreviewUrl} target="_blank" rel="noreferrer">
          <QrCode size={15} aria-hidden="true" />
          <span>{copy('មើលជាមុន Find Your Seat', 'Preview Find Your Seat')}</span>
          <ExternalLink size={13} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
