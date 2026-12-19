import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import TemplateWishesSection from './TemplateWishesSection';
import WishesScrollViewport from './WishesScrollViewport';
import { sortWishesLatestFirst } from './wishesSort';

describe('WishesScrollViewport & RSVP-only wishes', () => {
  it('places the latest wish on top when sorting chronological wishes', () => {
    const oldestFirst = [
      { id: 'w1', guestName: 'Older', message: 'First', respondedAt: '2026-12-01T08:00:00Z' },
      { id: 'w2', guestName: 'Middle', message: 'Second', respondedAt: '2026-12-02T08:00:00Z' },
      { id: 'w3', guestName: 'Latest', message: 'Third', respondedAt: '2026-12-03T08:00:00Z' },
    ];
    const sorted = sortWishesLatestFirst(oldestFirst);
    expect(sorted.map((w) => w.id)).toEqual(['w3', 'w2', 'w1']);
  });

  it('bounds large 500-wish lists cleanly to 4 visible slots without rendering all 500 nodes upfront', () => {
    const largeWishes = Array.from({ length: 500 }, (_, i) => ({
      id: `wish-${i + 1}`,
      guestName: `Guest ${i + 1}`,
      message: `Wedding blessing #${i + 1}`,
      respondedAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
    }));

    const { container } = render(
      <WishesScrollViewport
        items={largeWishes}
        english
        renderItem={(w) => (
          <li key={w.id} data-wish-id={w.id}>
            {w.message}
          </li>
        )}
      />,
    );

    const feed = container.querySelector('.kp-wishes-feed');
    expect(feed).toHaveAttribute('data-total-wishes', '500');
    expect(feed).toHaveAttribute('data-visible-limit', '4');

    const renderedCards = container.querySelectorAll('.kp-wishes-list > li');
    expect(renderedCards.length).toBe(24);
    expect(renderedCards[0].getAttribute('data-wish-id')).toBe('wish-500');
    expect(renderedCards[1].getAttribute('data-wish-id')).toBe('wish-499');
    expect(screen.getByText('Showing 4 of 500 · Latest first')).toBeInTheDocument();
  });

  it('renders TemplateWishesSection without any standalone wishes form', () => {
    const { container } = render(<TemplateWishesSection english />);
    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('input, textarea')).toBeNull();
    expect(container.querySelectorAll('.kp-v10-wish-card').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByRole('link', { name: /Leave a Blessing with RSVP/i })).toHaveAttribute('href', '#rsvp');
  });
});
