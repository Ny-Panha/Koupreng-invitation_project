import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminSkeleton, RefreshStatus } from './AdminSkeleton';
import AdminRouteSkeleton from './AdminRouteSkeleton';
import { AdminLanguageProvider } from '../../app/providers/AdminLanguageProvider';

afterEach(cleanup);

function wrap(ui, route = '/dashboard') {
  return render(
    <AdminLanguageProvider>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AdminLanguageProvider>
  );
}

for (const layout of ['shell', 'studio', 'dashboard', 'reports', 'user-detail', 'payments', 'system-logs', 'notifications', 'operations', 'pricing', 'template', 'chart', 'table']) {
  it(`renders contextual ${layout} admin skeleton cleanly`, () => {
    const { container } = wrap(<AdminSkeleton layout={layout} label={`Loading ${layout}`} />);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent(`Loading ${layout}`);
    expect(screen.getByRole('status').closest('[aria-busy="true"]')).toBeNull();
    expect(container.querySelector(`[data-loading-layout="${layout}"] .admin-skeleton-stack`)).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('a,button,input,select,textarea,[tabindex]')).toHaveLength(0);
    expect(container.querySelectorAll('.admin-skeleton-shape').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.admin-skeleton-shape').length).toBeLessThan(80);
  });
}

it('maps admin routes to contextual skeleton layouts while preserving /users table contract', () => {
  for (const [path, expected] of [
    ['/dashboard', 'dashboard'],
    ['/users', 'table'],
    ['/users/42', 'user-detail'],
    ['/payments', 'payments'],
    ['/system-logs', 'system-logs'],
    ['/packages', 'pricing'],
    ['/templates', 'template'],
    ['/notifications', 'notifications'],
    ['/reports', 'reports'],
    ['/operations', 'operations'],
  ]) {
    const { container, unmount } = wrap(<AdminRouteSkeleton />, path);
    expect(container.querySelector('[data-loading-layout]')).toHaveAttribute('data-loading-layout', expected);
    unmount();
  }
});

it('reserves the Creative Studio canvas on direct editor navigation', () => {
  const { container } = wrap(<AdminRouteSkeleton outer />, '/templates/42');
  expect(container.querySelector('[data-loading-layout="studio"] .admin-skeleton-studio-canvas')).toBeInTheDocument();
});

it('renders non-destructive RefreshStatus for background refresh and retry', () => {
  const { rerender } = wrap(<RefreshStatus active />);
  expect(screen.getByRole('status')).toBeInTheDocument();
  rerender(
    <AdminLanguageProvider>
      <MemoryRouter>
        <RefreshStatus error onRetry={() => {}} />
      </MemoryRouter>
    </AdminLanguageProvider>
  );
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('button')).toBeInTheDocument();
});
