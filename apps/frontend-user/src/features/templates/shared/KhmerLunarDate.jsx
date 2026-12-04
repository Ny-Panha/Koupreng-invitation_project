import { formatKhmerLunarDate, resolveEvent } from './eventDateTime';
import './event-sections.css';

export default function KhmerLunarDate({ content, date, english = String(content?.languageMode).toLowerCase() === 'en', className }) {
  if (english) return null;
  const eventDate = date || content?.eventDate || (content && resolveEvent(content).date);
  const text = formatKhmerLunarDate(eventDate);
  return text ? <p className={`kp-lunar-date${className ? ` ${className}` : ''}`} lang="km">{text}</p> : null;
}
