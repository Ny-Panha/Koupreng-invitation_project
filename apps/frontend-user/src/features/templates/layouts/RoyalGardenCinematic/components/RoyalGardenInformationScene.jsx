import { safeIntroMedia } from '@/features/templates/shared/cinematicIntro';
import { useEffect, useRef } from 'react';
import { ROYAL_ASSETS } from '../model/royalGardenPresentation';
import RoyalGardenMotionLayer from './RoyalGardenMotionLayer';
import RoyalGardenArtworkFrame from './RoyalGardenArtworkFrame';
import { useInvitationLocale } from '../../../shared/invitationLocaleContext';

export default function RoyalGardenInformationScene({ presentation, reduced, active = true, gated = false, controls, children }) {
  const root = useRef(null), info = presentation.information;
  const heritage = info.background === ROYAL_ASSETS.heritageFrame;
  const customBackground = !heritage && info.background !== ROYAL_ASSETS.information ? safeIntroMedia(info.background) : '';
  const locale = useInvitationLocale();
  useEffect(() => {
    if (!active || !info.enabled || reduced || info.reveal === 'none' || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      // Content is visible before observation and stays visible if animation fails.
      entry.target.animate?.([{ opacity: .75, transform: info.reveal === 'rise' && !entry.target.matches('.rg-footer') ? 'translateY(14px) scale(.99)' : 'none' }, { opacity: 1, transform: 'none' }], { duration: 580, easing: 'cubic-bezier(.2,.7,.2,1)' });
      observer.unobserve(entry.target);
    }), { threshold: .08 });
    root.current?.querySelectorAll('.rg-section:not(.rg-section--closing), .rg-ceremonial-letter, .rg-footer, .rg-photo-tile, .kp-program-day, .rg-month-calendar').forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [active, info.enabled, info.reveal, reduced]);
  return <div ref={root} inert={gated || undefined} className="rg-paper" data-invitation-canvas={active || undefined}
    data-royal={info.enabled} data-fixed={info.fixed} data-view={active ? 'information' : 'video'} data-reveal={info.reveal} data-spacing={info.spacing}
    style={{ '--rg-information-overlay': info.overlay, '--rg-panel-opacity': info.panelOpacity,
      '--rg-information-image': customBackground ? `url(${JSON.stringify(customBackground)})` : undefined, '--rg-information-position': info.position }}>
    {info.enabled && <>
      <RoyalGardenArtworkFrame source={info.background ? (heritage ? ROYAL_ASSETS.heritageFrame : ROYAL_ASSETS.information) : ''} smallSource={heritage ? ROYAL_ASSETS.heritageFrameSmall : ROYAL_ASSETS.informationSmall} variant="information" className="rg-information-background" fill={info.background === ROYAL_ASSETS.information} />
      {active && <RoyalGardenMotionLayer settings={presentation.motion} reduced={reduced} />}
    </>}
    {info.enabled ? <div className="rg-content-scroll" role={active ? 'region' : undefined} aria-label={active ? (locale === 'EN' ? 'Invitation content' : 'ព័ត៌មានធៀបអញ្ជើញ') : undefined}>{children}</div> : children}
    {controls}
  </div>;
}
