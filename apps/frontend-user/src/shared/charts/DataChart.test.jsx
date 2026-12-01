import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLanguageStore } from '@/stores/useLanguageStore';
import DataChart from './DataChart';

vi.mock('./ChartRenderer', () => ({
  default: function MockChartRenderer({ kind, rows, series, gauge, hiddenKeys }) {
    const hidden = hiddenKeys instanceof Set ? [...hiddenKeys].join(',') : '';
    return (
      <div
        data-testid="mock-chart-renderer"
        data-kind={kind}
        data-row-count={rows?.length || 0}
        data-series-count={series?.length || 0}
        data-gauge-value={gauge?.value ?? ''}
        data-hidden={hidden}
      />
    );
  },
}));

describe('DataChart', () => {
  beforeEach(() => {
    useLanguageStore.setState({ lang: 'en' });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders donut with interactive legend toggling, reset button, and center KPI', async () => {
    const onSelect = vi.fn();
    render(
      <DataChart
        kind="donut"
        title="Response distribution"
        description="Guest records by response"
        centerLabel="Guest records"
        onSelect={onSelect}
        rows={[
          { key: 'attending', label: 'Attending', value: 180, tone: 'success' },
          { key: 'declined', label: 'Declined', value: 20, tone: 'muted' },
        ]}
      />,
    );

    expect(await screen.findByTestId('mock-chart-renderer')).toHaveAttribute('data-kind', 'donut');
    expect(screen.getByText('200')).toBeInTheDocument();

    const attendingToggle = screen.getByRole('button', { name: /Attending 180/ });
    expect(attendingToggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(attendingToggle);

    expect(attendingToggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('mock-chart-renderer')).toHaveAttribute('data-hidden', 'attending');
    expect(screen.getAllByText('20').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Declined/, pressed: true }));
    expect(screen.getByText('All series are hidden.')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Show all' })[0]);
    expect(screen.getByText('200')).toBeInTheDocument();
  });

  it('renders stacked-bar and smooth line multi-series charts with accessible data table', async () => {
    const { rerender } = render(
      <DataChart
        kind="stacked-bar"
        title="Daily RSVPs"
        categories={[{ key: '2026-11-29', date: '2026-11-29', label: '2026-11-29' }]}
        series={[
          { key: 'attending', label: 'Attending', tone: 'success', data: [12] },
          { key: 'declined', label: 'Declined', tone: 'muted', data: [3] },
        ]}
      />,
    );

    expect(await screen.findByTestId('mock-chart-renderer')).toHaveAttribute('data-kind', 'stacked-bar');
    expect(screen.getByRole('table')).toBeInTheDocument();

    rerender(
      <DataChart
        kind="line"
        title="Activity trend"
        categories={[{ key: '2026-11-29', date: '2026-11-29', label: '2026-11-29' }]}
        series={[
          { key: 'guests', label: 'Guests added', tone: 'info', data: [5] },
          { key: 'checkins', label: 'Check-ins', tone: 'success', data: [4] },
        ]}
      />,
    );

    expect(await screen.findByTestId('mock-chart-renderer')).toHaveAttribute('data-kind', 'line');
  });

  it('renders semicircular gauge with valid denominator and unavailable state when denominator is zero', async () => {
    const { rerender } = render(
      <DataChart
        kind="gauge"
        title="Confirmation progress"
        gauge={{ value: 180, total: 250, label: 'Confirmed', subtitle: '180 / 250', tone: 'success' }}
      />,
    );

    expect(await screen.findByTestId('mock-chart-renderer')).toHaveAttribute('data-kind', 'gauge');
    expect(screen.getAllByText('72%')).toHaveLength(2);
    expect(screen.getByText('180 / 250')).toBeInTheDocument();

    useLanguageStore.setState({ lang: 'km' });
    rerender(
      <DataChart
        kind="gauge"
        title="អត្រាបញ្ជាក់ចូលរួម"
        gauge={{ value: 0, total: 0, label: 'Confirmed', unavailableLabel: 'មិនមានទិន្នន័យ' }}
      />,
    );
    expect(screen.getByText('មិនមានទិន្នន័យ')).toBeInTheDocument();
  });
});
