import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import { sortWishesLatestFirst } from './wishesSort';
import './v10-sections.css';

/**
 * Bounded scrollable container that displays up to `visibleLimit` (default 4) wishes at once,
 * fading previous/incoming wishes smoothly in opacity on scroll without overflowing or
 * hijacking parent invitation scrolling even when an event receives 100-500+ wishes.
 */
export default function WishesScrollViewport({
  items = [],
  visibleLimit = 4,
  batchSize = 24,
  as = 'ul',
  className = '',
  listClassName = '',
  ariaLabel,
  english = false,
  sortLatest = true,
  renderItem,
}) {
  const reducedMotion = usePrefersReducedMotion();
  const orderedItems = useMemo(
    () => (sortLatest ? sortWishesLatestFirst(items) : (Array.isArray(items) ? items : [])),
    [items, sortLatest],
  );
  const totalCount = orderedItems.length;
  const hasOverflow = totalCount > visibleLimit;

  const [extraCount, setExtraCount] = useState(0);
  const renderedItems = useMemo(
    () => orderedItems.slice(0, Math.max(visibleLimit, batchSize) + extraCount),
    [orderedItems, visibleLimit, batchSize, extraCount],
  );

  const viewportRef = useRef(null);
  const listRef = useRef(null);
  const rafRef = useRef(0);
  const [boundedHeight, setBoundedHeight] = useState(null);
  const [scrollState, setScrollState] = useState({
    topFade: false,
    bottomFade: false,
    canUp: false,
    canDown: false,
  });

  const syncCardsAndHeight = useCallback(() => {
    const viewport = viewportRef.current;
    const listEl = listRef.current;
    if (!viewport || !listEl) return;

    if (!hasOverflow) {
      setBoundedHeight((prev) => (prev === null ? prev : null));
      setScrollState((prev) => (
        !prev.topFade && !prev.bottomFade && !prev.canUp && !prev.canDown
          ? prev
          : { topFade: false, bottomFade: false, canUp: false, canDown: false }
      ));
      const cards = listEl.children;
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        card.style.opacity = '';
        card.style.transform = '';
        card.removeAttribute('data-wish-state');
      }
      return;
    }

    if (listEl.children.length >= visibleLimit && listEl.offsetHeight > 0) {
      const firstCard = listEl.children[0];
      const limitCard = listEl.children[visibleLimit - 1];
      if (firstCard && limitCard) {
        const measured = Math.round(limitCard.offsetTop + limitCard.offsetHeight - firstCard.offsetTop + 14);
        const clamped = Math.min(Math.max(measured, 220), 620);
        setBoundedHeight((prev) => (prev !== null && Math.abs(prev - clamped) <= 1 ? prev : clamped));
      }
    }

    const vRect = viewport.getBoundingClientRect();
    if (vRect.height <= 0) {
      const cards = listEl.children;
      for (let i = 0; i < cards.length; i += 1) {
        cards[i].style.opacity = '';
        cards[i].style.transform = '';
      }
      return;
    }

    const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    const canUp = viewport.scrollTop > 6;
    const canDown = viewport.scrollTop < maxScroll - 6 || renderedItems.length < totalCount;
    setScrollState((prev) => (
      prev.topFade === canUp
      && prev.bottomFade === canDown
      && prev.canUp === canUp
      && prev.canDown === canDown
        ? prev
        : { topFade: canUp, bottomFade: canDown, canUp, canDown }
    ));

    if (
      renderedItems.length < totalCount
      && viewport.scrollHeight - (viewport.scrollTop + viewport.clientHeight) < 180
    ) {
      setExtraCount((prev) => prev + batchSize);
    }

    const cards = listEl.children;
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const cRect = card.getBoundingClientRect();
      if (cRect.height <= 0) continue;

      const overlap = Math.min(cRect.bottom, vRect.bottom) - Math.max(cRect.top, vRect.top);
      const ratio = Math.max(0, Math.min(1, overlap / Math.min(cRect.height, vRect.height)));
      if (ratio >= 0.72) {
        card.style.opacity = '1';
        card.style.transform = reducedMotion ? '' : 'translate3d(0, 0, 0) scale(1)';
        card.setAttribute('data-wish-state', 'visible');
      } else {
        const isAbove = cRect.top < vRect.top;
        const fadedOpacity = ratio <= 0.04 ? 0.05 : Math.min(1, 0.12 + ratio * 1.15);
        card.style.opacity = fadedOpacity.toFixed(3);
        if (!reducedMotion) {
          const shiftY = isAbove ? -Math.round((1 - ratio) * 10) : Math.round((1 - ratio) * 10);
          const scale = (0.96 + 0.04 * ratio).toFixed(3);
          card.style.transform = `translate3d(0, ${shiftY}px, 0) scale(${scale})`;
        } else {
          card.style.transform = '';
        }
        card.setAttribute('data-wish-state', ratio <= 0.04 ? 'hidden' : 'fading');
      }
    }
  }, [hasOverflow, visibleLimit, renderedItems.length, totalCount, batchSize, reducedMotion]);

  useLayoutEffect(() => {
    syncCardsAndHeight();
  }, [syncCardsAndHeight, orderedItems]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(() => syncCardsAndHeight());
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [syncCardsAndHeight]);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const handleScroll = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      syncCardsAndHeight();
    });
  };

  const stepScroll = (direction) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const step = Math.max(160, Math.round(viewport.clientHeight * 0.65));
    viewport.scrollBy({
      top: direction * step,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const ListTag = as === 'div' ? 'div' : 'ul';

  return (
    <div
      className={`kp-wishes-feed ${hasOverflow ? 'is-bounded' : ''} ${className}`.trim()}
      data-total-wishes={totalCount}
      data-visible-limit={visibleLimit}
    >
      <div
        ref={viewportRef}
        className={`kp-wishes-scroll ${hasOverflow ? 'is-scrollable' : ''}`.trim()}
        style={hasOverflow ? { maxHeight: `${boundedHeight ?? 420}px` } : undefined}
        data-fade-top={scrollState.topFade ? 'true' : undefined}
        data-fade-bottom={scrollState.bottomFade ? 'true' : undefined}
        tabIndex={hasOverflow ? 0 : undefined}
        role={hasOverflow ? 'region' : undefined}
        aria-label={hasOverflow ? (ariaLabel || (english ? 'Guest wishes list' : 'បញ្ជីពាក្យជូនពរ')) : undefined}
        onScroll={hasOverflow ? handleScroll : undefined}
      >
        <ListTag
          ref={listRef}
          className={`kp-wishes-list ${listClassName}`.trim()}
          aria-label={as === 'ul' ? ariaLabel : undefined}
        >
          {renderedItems.map((item, idx) => renderItem(item, idx))}
        </ListTag>
      </div>

      {hasOverflow && (
        <div className="kp-wishes-scroll-bar" aria-live="polite">
          <span className="kp-wishes-scroll-count">
            {english
              ? `Showing ${visibleLimit} of ${totalCount} · Latest first`
              : `បង្ហាញ ${visibleLimit} / ${totalCount} · ថ្មីបំផុតនៅលើគេ`}
          </span>
          <div className="kp-wishes-scroll-controls">
            <button
              type="button"
              className="kp-wishes-step-btn"
              onClick={() => stepScroll(-1)}
              disabled={!scrollState.canUp}
              aria-label={english ? 'Scroll to newer wishes' : 'រំកិលឡើងដើម្បីមើលពាក្យជូនពរថ្មីជាង'}
            >
              <ChevronUp size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="kp-wishes-step-btn"
              onClick={() => stepScroll(1)}
              disabled={!scrollState.canDown}
              aria-label={english ? 'Scroll to earlier wishes' : 'រំកិលចុះដើម្បីមើលពាក្យជូនពរមុនៗ'}
            >
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
