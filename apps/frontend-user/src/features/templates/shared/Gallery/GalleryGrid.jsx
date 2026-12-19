import { safeIntroMedia } from '@/features/templates/shared/cinematicIntro';
import { useEffect, useRef, useState } from 'react';
import { IoCameraOutline } from 'react-icons/io5';
import InvitationLightbox from './InvitationLightbox';

export default function GalleryGrid({ images = [], className = '', itemClassName = '', lightboxClassName, animateLightbox = false, directionalLightbox = false,
  revealPhotos = false, useThumbnails = false, onImageClick, emptyMessage = 'រូបភាពអនុស្សាវរីយ៍នឹងបង្ហាញនៅទីនេះ' }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const gridRef = useRef(null);
  const items = (images || []).filter(image => typeof image === 'string' ? image : image?.src || image?.url);
  useEffect(() => {
    const grid = gridRef.current;
    if (!revealPhotos || !grid || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.dataset.photoRevealed = '';
        observer.unobserve(target);
      }
    }, { threshold: .14 });
    grid.querySelectorAll('.gallery-item:not([data-photo-revealed])').forEach(photo => observer.observe(photo));
    grid.dataset.scrollReveal = '';
    return () => {
      observer.disconnect();
      delete grid.dataset.scrollReveal;
    };
  }, [images, revealPhotos]);
  if (!items.length) return <div className="gallery-empty-state" style={{ textAlign: 'center', padding: '32px 16px', color: 'inherit' }}>
    <IoCameraOutline size={32} style={{ margin: '0 auto 8px' }} aria-hidden="true" /><p style={{ fontSize: 14, margin: 0 }}>{emptyMessage}</p>
  </div>;
  return <>
    <div ref={gridRef} className={`gallery-grid-root ${className}`}>
      {items.map((image, index) => {
        const src = typeof image === 'string' ? image : image.src || image.url;
        const alt = image.alt || `Photo ${index + 1}`;
        const thumbnail = useThumbnails ? safeIntroMedia(image.thumbnail) : "";
        return <button type="button" key={`${src}-${index}`} className={`gallery-item ${itemClassName}`} data-photo-wide={image.wide}
          aria-label={`មើលរូបថត / View ${alt}`} onClick={event => {
          if (onImageClick) return onImageClick(index, image);
          // WebKit does not move focus to a button on pointer activation.
          event.currentTarget.focus({ preventScroll: true });
          setLightboxIndex(index);
        }} style={{ cursor: 'pointer', padding: 0, border: 0, background: 'transparent', minHeight: 44 }}>
          <img src={thumbnail || safeIntroMedia(src) || undefined} alt={alt} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </button>;
      })}
    </div>
    <InvitationLightbox images={items} index={lightboxIndex} onIndexChange={setLightboxIndex} onClose={() => setLightboxIndex(null)}
      className={lightboxClassName} animatePhotos={animateLightbox} directional={directionalLightbox} />
  </>;
}
