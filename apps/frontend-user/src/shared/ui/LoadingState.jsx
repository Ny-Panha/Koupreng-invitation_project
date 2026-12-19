import { Skeleton, SkeletonCard, SkeletonTable } from './Skeleton';
import { useState } from 'react';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { STUDIO_SPLIT_KEY } from '@/features/invitations/studio/useStudioSplit';

// One announcement per pending region. Shapes carry no business data or controls.
export function LoadingRegion({ label, children, className = '', layout }) {
  const copy = useUiCopy();
  return (
    <div className={`k-loading-region ${className}`} data-loading-layout={layout}>
      <p className="k-loading-label" role="status">{label || copy('កំពុងផ្ទុក…', 'Loading…')}</p>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

function CardShapes({ variant = 'event', count = 3 }) {
  return (
    <div className={`k-loading-grid k-loading-grid--${variant}`}>
      {Array.from({ length: Math.min(8, Math.max(1, count)) }, (_, i) => (
        <div className="k-skeleton-card" key={i}>
          {['event', 'template', 'gallery'].includes(variant) && (
            <Skeleton className={`k-loading-image k-loading-image--${variant}`} height="auto" />
          )}
          <Skeleton width="62%" height="1.35rem" />
          <Skeleton width="88%" />
          <Skeleton width="48%" />
          {variant === 'pricing' && (
            <>
              <Skeleton height="2.4rem" width="50%" />
              <Skeleton />
              <Skeleton width="74%" />
              <Skeleton height="2.75rem" borderRadius="999px" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ variant = 'event', count = 3, label }) {
  return (
    <LoadingRegion label={label} layout={variant}>
      {variant === 'gallery' && (
        <div className="k-skeleton-dropzone">
          <Skeleton width="2.5rem" height="2.5rem" borderRadius="999px" />
          <Skeleton width="12rem" height="1rem" />
          <Skeleton width="8rem" height="0.8rem" />
        </div>
      )}
      <CardShapes variant={variant} count={count} />
    </LoadingRegion>
  );
}

export function ShellSkeleton({ label }) {
  return (
    <LoadingRegion label={label} layout="shell" className="k-skeleton-shell">
      <div className="k-skeleton-shell-topbar">
        <Skeleton width="8.5rem" height="1.75rem" borderRadius="10px" />
        <div className="k-skeleton-toolbar-pills">
          <Skeleton width="5.5rem" height="1.75rem" borderRadius="999px" />
          <Skeleton width="2.25rem" height="2.25rem" borderRadius="999px" />
        </div>
      </div>
      <div className="k-skeleton-shell-body">
        <div className="k-skeleton-shell-rail">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} height="2.5rem" borderRadius="10px" />
          ))}
        </div>
        <div className="k-skeleton-shell-main">
          <Skeleton width="14rem" height="1.65rem" />
          <CardShapes variant="stat" count={4} />
          <SkeletonCard height="14rem" />
        </div>
      </div>
      <div className="k-skeleton-shell-dock">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} height="2.25rem" borderRadius="10px" />
        ))}
      </div>
    </LoadingRegion>
  );
}

export function InvitationStudioSkeleton({ label }) {
  const [split] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STUDIO_SPLIT_KEY));
      return typeof saved === 'number' && saved >= 30 && saved <= 75 ? saved : 60;
    } catch {
      return 60;
    }
  });
  return (
    <LoadingRegion label={label} layout="studio" className="k-studio-loading">
      <div className="k-studio-loading-toolbar">
        <Skeleton width="38%" height="2rem" borderRadius="10px" />
        <Skeleton width="7.5rem" height="2.5rem" borderRadius="999px" />
      </div>
      <div className="k-studio-loading-mobile-bar">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} width="4.75rem" height="2rem" borderRadius="999px" />
        ))}
      </div>
      <div
        className="k-studio-loading-body"
        style={{ '--skeleton-editor-ratio': `${split}fr`, '--skeleton-preview-ratio': `${100 - split}fr` }}
      >
        <div className="k-studio-loading-sidebar">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height="2.75rem" borderRadius="10px" />
          ))}
        </div>
        <div className="k-studio-loading-editor">
          <Skeleton width="58%" height="1.75rem" />
          <div className="k-studio-loading-chips">
            <Skeleton width="5.5rem" height="2rem" borderRadius="999px" />
            <Skeleton width="6.5rem" height="2rem" borderRadius="999px" />
            <Skeleton width="5rem" height="2rem" borderRadius="999px" />
          </div>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i}>
              <Skeleton width="35%" height="0.85rem" />
              <Skeleton height="2.75rem" borderRadius="10px" />
            </div>
          ))}
        </div>
        <div className="k-studio-loading-preview">
          <div className="k-loading-phone">
            <Skeleton height="100%" borderRadius="inherit" />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

export function PageSkeleton({ layout = 'form', label, rows = 5, columns = 4 }) {
  if (layout === 'shell') return <ShellSkeleton label={label} />;
  if (layout === 'studio') return <InvitationStudioSkeleton label={label} />;
  if (['event', 'template', 'gallery', 'pricing'].includes(layout)) {
    return <CardGridSkeleton variant={layout} label={label} />;
  }

  return (
    <LoadingRegion label={label} layout={layout}>
      {layout === 'table' || layout === 'guests' ? (
        <>
          <div className="k-skeleton-toolbar">
            <div className="k-skeleton-toolbar-pills">
              <Skeleton width="13rem" height="2.5rem" borderRadius="12px" />
              <Skeleton width="6.5rem" height="2.5rem" borderRadius="999px" />
            </div>
            <Skeleton width="8rem" height="2.5rem" borderRadius="999px" />
          </div>
          <SkeletonTable rows={rows} columns={layout === 'guests' ? 5 : columns} />
        </>
      ) : layout === 'dashboard' || layout === 'overview' ? (
        <>
          <div className="k-skeleton-hero">
            <div className="k-skeleton-hero-col">
              <Skeleton width="35%" height="0.9rem" />
              <Skeleton width="78%" height="2rem" />
              <Skeleton width="64%" height="1rem" />
              <div className="k-skeleton-toolbar-pills">
                <Skeleton width="7.5rem" height="2.5rem" borderRadius="999px" />
                <Skeleton width="6.5rem" height="2.5rem" borderRadius="999px" />
              </div>
            </div>
            <Skeleton height="9.5rem" borderRadius="14px" />
          </div>
          <CardShapes variant="stat" count={4} />
          <div className="k-loading-grid">
            <SkeletonCard height="16rem" />
            <SkeletonCard height="16rem" />
          </div>
        </>
      ) : layout === 'rsvp' || layout === 'budget' ? (
        <>
          <CardShapes variant="stat" count={4} />
          <div className="k-skeleton-toolbar">
            <div className="k-skeleton-toolbar-pills">
              <Skeleton width="12rem" height="2.5rem" borderRadius="12px" />
              <Skeleton width="6rem" height="2.5rem" borderRadius="999px" />
            </div>
            <Skeleton width="7.5rem" height="2.5rem" borderRadius="999px" />
          </div>
          <SkeletonTable rows={rows} columns={columns} />
        </>
      ) : layout === 'seating' ? (
        <>
          <div className="k-skeleton-toolbar">
            <div className="k-skeleton-toolbar-pills">
              <Skeleton width="8.5rem" height="2.5rem" borderRadius="10px" />
              <Skeleton width="7rem" height="2.5rem" borderRadius="10px" />
            </div>
            <Skeleton width="7.5rem" height="2.5rem" borderRadius="999px" />
          </div>
          <div className="k-skeleton-seating-stage">
            <Skeleton width="10rem" height="2.5rem" borderRadius="999px" />
          </div>
        </>
      ) : layout === 'notifications' || layout === 'list' ? (
        <div className="k-loading-list">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="k-loading-notification-row">
              <Skeleton width="2.25rem" height="2.25rem" borderRadius="999px" />
              <div style={{ display: 'grid', gap: '0.45rem' }}>
                <Skeleton width="62%" height="1rem" />
                <Skeleton width="84%" height="0.85rem" />
              </div>
              <Skeleton width="4rem" height="0.85rem" />
            </div>
          ))}
        </div>
      ) : layout === 'analytics' || layout === 'chart' ? (
        <>
          <CardShapes variant="stat" count={4} />
          <div className="k-loading-grid">
            <Skeleton height="16rem" borderRadius="16px" />
            <Skeleton height="16rem" borderRadius="16px" />
          </div>
        </>
      ) : layout === 'profile' ? (
        <div className="k-loading-form">
          <div className="k-skeleton-profile-header">
            <Skeleton width="4.5rem" height="4.5rem" borderRadius="999px" />
            <div style={{ display: 'grid', gap: '0.5rem', flex: 1 }}>
              <Skeleton width="11rem" height="1.35rem" />
              <Skeleton width="15rem" height="0.9rem" />
            </div>
          </div>
          <div className="k-loading-form-grid">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i}>
                <Skeleton width="40%" height="0.85rem" />
                <Skeleton height="2.75rem" borderRadius="10px" />
              </div>
            ))}
          </div>
        </div>
      ) : layout === 'wizard' ? (
        <div className="k-loading-form">
          <div className="k-skeleton-wizard-steps">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} height="2.25rem" borderRadius="10px" />
            ))}
          </div>
          <div className="k-loading-form-grid">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i}>
                <Skeleton width="42%" height="0.85rem" />
                <Skeleton height="2.75rem" borderRadius="10px" />
              </div>
            ))}
          </div>
        </div>
      ) : layout === 'public' || layout === 'preview' ? (
        <div className="k-loading-invitation">
          <Skeleton width="35%" height="2rem" />
          <Skeleton width="66%" height="3rem" />
          <Skeleton className="k-loading-portrait" height="auto" borderRadius="16px" />
          <Skeleton width="55%" />
        </div>
      ) : layout === 'ticket' || layout === 'qr' ? (
        <div className={`k-loading-ticket${layout === 'qr' ? ' k-loading-ticket--qr' : ''}`}>
          <Skeleton height="100%" borderRadius="20px" />
        </div>
      ) : (
        <div className="k-loading-form">
          <Skeleton width="50%" height="1.75rem" />
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i}>
              <Skeleton width="35%" height="0.85rem" />
              <Skeleton height="2.75rem" borderRadius="10px" />
            </div>
          ))}
        </div>
      )}
    </LoadingRegion>
  );
}
