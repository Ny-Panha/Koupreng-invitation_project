import { useState } from 'react';
import { CalendarHeart } from 'lucide-react';
import { eventCoverCandidates } from '../model/eventCover';
import { formatLocalDate } from '@/shared/utils/localDate';
import { useLanguageStore } from '@/stores/useLanguageStore';
import './EventIdentityArtwork.css';

// Owner chrome only. Invitation renderers retain their own fallback rules.
export default function EventIdentityArtwork({ event, className = '', alt = '', loading = 'lazy', useTemplateArtwork = false }) {
  const en = useLanguageStore(state => state.lang) === 'en';
  const [failedUrls, setFailedUrls] = useState([]);
  const photo = eventCoverCandidates(event).find(item => !failedUrls.includes(item.url) &&
    (item.source === 'owner' || item.source === 'invitation' || (useTemplateArtwork && item.source === 'template')));
  if (photo) return <img className={className} src={photo.url} data-source={photo.source} alt={alt} loading={loading} onError={() => setFailedUrls(urls => [...urls, photo.url])} />;
  if (useTemplateArtwork) return <div className="overview-cover-placeholder" aria-hidden="true"><CalendarHeart size={44} strokeWidth={1.15} /></div>;
  const date = event?.eventDate || event?.event?.date;
  return <div className={`event-identity-artwork ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
    <CalendarHeart size={26} strokeWidth={1.2} aria-hidden="true" />
    <strong>{event?.title || [event?.groomName, event?.brideName].filter(Boolean).join(' & ') || (en ? 'Your celebration' : 'កម្មវិធីរបស់អ្នក')}</strong>
    {date && <span>{formatLocalDate(date, en ? 'en-US' : 'km-KH')}</span>}
  </div>;
}
