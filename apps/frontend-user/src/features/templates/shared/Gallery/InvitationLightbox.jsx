import { safeIntroMedia } from '@/features/templates/shared/cinematicIntro';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Modal from '@/shared/ui/Modal';
import './invitation-lightbox.css';

// Original presentation over the project's tested stacked-modal focus contract.
function photoSource(item) {
  return safeIntroMedia(typeof item === 'string' ? item : item?.src || item?.url) || undefined;
}

function DissolvingPhoto({ src, alt }) {
  const [frame, setFrame] = useState(null);
  const ready = frame?.src === src;
  const previous = ready ? frame?.previous : frame?.src;
  return <div className="invitation-lightbox-stage">
    {previous && <img src={previous} className="invitation-lightbox-previous" alt="" aria-hidden="true" data-fading={ready || undefined} />}
    <img key={src} src={src} alt={alt} data-photo-loaded={ready || undefined}
      onLoad={() => setFrame(current => current?.src === src ? current : { src, previous: current?.src })}
      onError={() => setFrame({ src })}
      onAnimationEnd={() => setFrame(current => current?.src === src ? { src } : current)} />
  </div>;
}

export default function InvitationLightbox({ images, index, onIndexChange, onClose, className = '', animatePhotos = false, directional = false }) {
  const items = (images || []).filter(Boolean);
  const activeIndex = Math.min(Math.max(index ?? 0, 0), items.length - 1);
  const active = items[activeIndex];
  const touchStart = useRef(null);
  const [direction, setDirection] = useState(null);
  const close = () => {
    if (directional) setDirection(null);
    onClose();
  };
  const move = step => {
    if (directional) setDirection(step === 1 ? 'next' : 'previous');
    onIndexChange((activeIndex + step + items.length) % items.length);
  };
  const previous = index !== null && items.length > 1 ? photoSource(items[(activeIndex - 1 + items.length) % items.length]) : undefined;
  const next = index !== null && items.length > 1 ? photoSource(items[(activeIndex + 1) % items.length]) : undefined;
  useEffect(() => {
    if (!animatePhotos) return;
    for (const url of new Set([previous, next].filter(Boolean))) {
      const photo = new Image();
      photo.fetchPriority = 'low';
      photo.src = url;
    }
  }, [animatePhotos, previous, next]);
  return <Modal isOpen={index !== null && Boolean(active)} onClose={close} ariaLabel="មើលរូបថតធំ / Photo gallery" showHeader={false} size="xl" className={`invitation-lightbox ${className}`} backdropClassName="invitation-lightbox-backdrop">
    <div className="invitation-lightbox-content" data-photo-direction={direction || undefined} onPointerDown={event => {
      if (event.pointerType === 'touch' && event.isPrimary && event.target.tagName === 'IMG') {
        touchStart.current = { x: event.clientX, y: event.clientY };
      }
    }} onPointerCancel={() => { touchStart.current = null; }} onPointerUp={event => {
      const start = touchStart.current;
      touchStart.current = null;
      if (!start || items.length < 2) return;
      const x = event.clientX - start.x;
      const y = event.clientY - start.y;
      if (Math.abs(x) >= 45 && Math.abs(x) > Math.abs(y) * 1.5) move(x < 0 ? 1 : -1);
    }} onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || items.length < 2) return;
      event.preventDefault(); event.stopPropagation(); move(event.key === 'ArrowLeft' ? -1 : 1);
    }}>
      <button type="button" className="invitation-lightbox-close" onClick={close} aria-label="បិទ / Close lightbox"><X aria-hidden="true" /></button>
      {index !== null && active && (animatePhotos
        ? <DissolvingPhoto src={photoSource(active)} alt={active.alt || `រូបថត / Photo ${activeIndex + 1}`} />
        : <img src={photoSource(active)} alt={active.alt || `រូបថត / Photo ${activeIndex + 1}`} />)}
      {items.length > 1 && <div className="invitation-lightbox-controls">
        <button type="button" onClick={() => move(-1)} aria-label="រូបមុន / Previous photo"><ChevronLeft aria-hidden="true" /></button>
        <span aria-live="polite">{activeIndex + 1} / {items.length}</span>
        <button type="button" onClick={() => move(1)} aria-label="រូបបន្ទាប់ / Next photo"><ChevronRight aria-hidden="true" /></button>
      </div>}
    </div>
  </Modal>;
}
