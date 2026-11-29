import { useState } from 'react';
import { CalendarHeart } from 'lucide-react';
import { eventCoverCandidates } from '../model/eventCover';
import { formatLocalDate } from '@/shared/utils/localDate';
import { useLanguageStore } from '@/stores/useLanguageStore';
import './EventIdentityArtwork.css';

// Owner chrome only. Invitation renderers retain their own fallback rules.
export default function EventIdentityArtwork({ event, className = '', alt = '', loading = 'lazy' }) {
  const en = useLanguageStore(state => state.lang) === 'en';
  const photo = eventCoverCandidates(event).find(item => item.source === 'owner' || item.source === 'invitation');
  const [failedUrl, setFailedUrl] = useState('');
  if (photo && photo.url !== failedUrl) return <img className={className} src={photo.url} alt={alt} loading={loading} onError={() => setFailedUrl(photo.url)} />;
  const date = event?.eventDate || event?.event?.date;
  return <div className={`event-identity-artwork ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
    <CalendarHeart size={26} strokeWidth={1.2} aria-hidden="true" />
    <strong>{event?.title || [event?.groomName, event?.brideName].filter(Boolean).join(' & ') || (en ? 'Your celebration' : 'កម្មវិធីរបស់អ្នក')}</strong>
    {date && <span>{formatLocalDate(date, en ? 'en-US' : 'km-KH')}</span>}
  </div>;
}
