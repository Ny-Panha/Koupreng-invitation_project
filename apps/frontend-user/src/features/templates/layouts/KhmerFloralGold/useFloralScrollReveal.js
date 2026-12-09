import { useEffect } from 'react';

/** Reveal each details section once; unsupported and motion-saving guests stay static. */
export default function useFloralScrollReveal(rootRef, enabled) {
  useEffect(() => {
    if (!enabled || !rootRef.current || typeof IntersectionObserver !== 'function'
      || window.matchMedia?.('(update: slow)').matches) return undefined;
    const sections = [...rootRef.current.querySelectorAll('.kfg-content > .kfg-section, .kfg-content > .kfg-footer')];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.dataset.scrollReveal = 'visible';
        observer.unobserve(entry.target);
      }
    }, { threshold: .06, rootMargin: '0px 0px -5% 0px' });

    const revealVisibleInViewport = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 844;
      for (const section of sections) {
        if (section.dataset.scrollReveal === 'visible') continue;
        const rect = section.getBoundingClientRect();
        if (rect.top < vh * 1.05 && rect.bottom > 0) {
          section.dataset.scrollReveal = 'visible';
          observer.unobserve(section);
        }
      }
    };

    for (const section of sections) {
      section.dataset.scrollReveal = 'pending';
      observer.observe(section);
    }

    const rafId = window.requestAnimationFrame(revealVisibleInViewport);
    window.addEventListener('scroll', revealVisibleInViewport, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', revealVisibleInViewport);
      observer.disconnect();
      for (const section of sections) delete section.dataset.scrollReveal;
    };
  }, [rootRef, enabled]);
}
