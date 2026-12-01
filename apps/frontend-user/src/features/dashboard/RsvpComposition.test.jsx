import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RsvpComposition, { CheckInProgress } from './RsvpComposition';

vi.mock('@/shared/charts/ChartRenderer', () => ({
  default: ({ kind }) => <div data-testid="chart-renderer" data-kind={kind} />,
}));

describe('RsvpComposition', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders a classified response donut and an independent check-in gauge', async () => {
    render(
      <MemoryRouter>
        <RsvpComposition
          en
          eventId="42"
          dashboard={{ totalGuests: 100, attending: 60, declined: 10, maybe: 10, pending: 20 }}
        />
        <CheckInProgress en eventId="42" summary={{ totalGuests: 100, checkedIn: 45 }} />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Guest responses' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Check-in progress' })).toBeInTheDocument();
    expect(await screen.findAllByTestId('chart-renderer')).toHaveLength(2);
    expect(screen.getAllByText('45%').length).toBeGreaterThan(0);
  });

  it('keeps pending guest records separate even when response counts exceed the roster', async () => {
    const { rerender } = render(
      <MemoryRouter>
        <RsvpComposition
          en
          eventId="42"
          dashboard={{ totalGuests: 100, attending: 60, declined: 10, maybe: 5, pending: 20 }}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText('75')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <RsvpComposition
          en
          eventId="42"
          dashboard={{ totalGuests: 2, attending: 80, declined: 10, maybe: 10, pending: 2 }}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText('100')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Awaiting reply' })).toHaveAttribute('href', '/app/events/42/rsvp?status=PENDING');
    expect(screen.queryByText('Unknown / other')).not.toBeInTheDocument();
  });

  it('shows unavailable states cleanly when breakdown or check-in denominators are missing', () => {
    render(
      <MemoryRouter>
        <RsvpComposition
          en
          eventId="42"
          dashboard={{ totalGuests: 0, attending: 0, declined: 0, maybe: 0, pending: 0 }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('No RSVP responses yet.')).toBeInTheDocument();
  });
});
