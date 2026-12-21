import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import { Skeleton, SkeletonCard, SkeletonTable } from './Skeleton';
import { PageSkeleton, CardGridSkeleton } from './LoadingState';
import RouteLoadingSkeleton from './RouteLoadingSkeleton';
import { useLanguageStore } from '@/stores/useLanguageStore';

afterEach(cleanup);

it('keeps the legacy primitive geometry and decorative contract', () => {
  const { container } = render(<><Skeleton width={0} height="24px" className="custom" style={{ borderRadius: '4px' }} /><SkeletonCard /><SkeletonTable rows={1000} columns={1000} /></>);
  expect(container.querySelector('.custom')).toHaveStyle({ width: '0px', height: '24px', borderRadius: '4px' });
  expect(container.querySelector('.k-skeleton-card')).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelectorAll('.k-skeleton-table-row')).toHaveLength(10);
  expect(container.querySelector('.k-skeleton-table-header').children).toHaveLength(8);
  expect(screen.queryByRole('button')).toBeNull();
});

for (const layout of ['shell', 'studio', 'dashboard', 'overview', 'public', 'preview', 'table', 'guests', 'rsvp', 'seating', 'budget', 'notifications', 'profile', 'analytics', 'wizard', 'form', 'list', 'chart', 'ticket', 'qr', 'event', 'template', 'gallery', 'pricing']) {
  it(`announces one ${layout} region with no interactive or fake content`, () => {
    const { container } = render(<PageSkeleton layout={layout} label="Loading content" />);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Loading content');
    expect(screen.getByRole('status').closest('[aria-busy="true"]')).toBeNull();
    expect(container.querySelector(`[data-loading-layout="${layout}"] > div`)).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('a,button,input,select,textarea,[tabindex]')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/\$|PAID|PUBLISHED|199/);
    expect(container.querySelectorAll('.k-skeleton').length).toBeLessThan(100);
  });
}

it('maps authenticated routes to contextual skeletons in RouteLoadingSkeleton', () => {
  for (const [path, expected] of [
    ['/app/events', 'event'],
    ['/app/events/new', 'wizard'],
    ['/app/events/101', 'dashboard'],
    ['/app/events/101/invitation', 'studio'],
    ['/app/events/102/preview', 'preview'],
    ['/app/events/102/tickets/design', 'ticket'],
    ['/app/events/102/qr', 'qr'],
    ['/app/events/101/guests', 'guests'],
    ['/app/events/101/rsvp', 'rsvp'],
    ['/app/events/101/seating', 'seating'],
    ['/app/events/101/budget', 'budget'],
    ['/app/events/101/analytics', 'analytics'],
    ['/app/notifications', 'notifications'],
    ['/app/profile', 'profile'],
    ['/app/packages', 'pricing'],
  ]) {
    const { container, unmount } = render(<MemoryRouter initialEntries={[path]}><RouteLoadingSkeleton /></MemoryRouter>);
    expect(container.querySelector('[data-loading-layout]')).toHaveAttribute('data-loading-layout', expected);
    unmount();
  }
});

it('uses localized default status and deterministic geometry', () => {
  useLanguageStore.setState({ lang: 'en' });
  const { container, rerender } = render(<CardGridSkeleton variant="template" count={1000} />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  expect(container.querySelectorAll('.k-skeleton-card')).toHaveLength(8);
  const geometry = [...container.querySelectorAll('.k-skeleton')].map(el => el.style.cssText);
  rerender(<CardGridSkeleton variant="template" count={1000} />);
  expect([...container.querySelectorAll('.k-skeleton')].map(el => el.style.cssText)).toEqual(geometry);
  useLanguageStore.setState({ lang: 'km' });
});

it('keeps static marketing loading on the current document canvas', () => {
  render(<MemoryRouter initialEntries={['/contact']}><RouteLoadingSkeleton /></MemoryRouter>);
  const loading = screen.getByRole('status').closest('[data-loading-layout]');
  expect(loading).toHaveAttribute('data-loading-layout', 'route');
  expect(loading.querySelector('.k-skeleton')).toBeNull();
});

it('keeps the ceremonial theme while an authored template preview opens', () => {
  render(<MemoryRouter initialEntries={['/templates/silk-heritage/preview']}><RouteLoadingSkeleton /></MemoryRouter>);
  expect(screen.getByRole('status').closest('[data-loading-layout]')).toHaveAttribute('data-loading-layout', 'public');
});
