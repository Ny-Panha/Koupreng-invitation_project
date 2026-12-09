import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/shared/api/httpClient';
import DashboardAnalytics, { AttendanceTrendCard } from './DashboardAnalytics';

vi.mock('@/shared/api/httpClient', () => ({ api: { get: vi.fn() } }));
vi.mock('@/shared/charts/ChartRenderer', () => ({
  default: ({ kind, series = [], rows = [] }) => (
    <div
      data-testid="mock-echarts"
      data-kind={kind}
      data-series={series.map((entry) => entry.key).join(',')}
      data-rows={rows.length}
    />
  ),
}));

const baseStats = {
  guestTotal: 50,
  totalInvited: 45,
  rsvpYes: 30,
  checkedInCount: 15,
  estimatedAmounts: { USD: 3000, KHR: 4000000 },
  expenseAmounts: { USD: 2100, KHR: 1200000 },
  giftAmounts: { USD: 1500, KHR: 2000000 },
};

describe('DashboardAnalytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation(async (_url, { params }) => {
      const { from, to } = params;
      const days = [];
      for (const day = new Date(`${from}T00:00:00Z`); day.toISOString().slice(0, 10) <= to; day.setUTCDate(day.getUTCDate() + 1)) {
        days.push({ date: day.toISOString().slice(0, 10), guestRecordsCreated: 2, latestRsvpRecords: 5,
          attendingRecords: 3, declinedRecords: 1, maybeRecords: 1, activeCheckInRecords: 4 });
      }
      return { data: { ...params, days, timezone: 'Asia/Phnom_Penh', current: { guestRecords: 50 } } };
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('loads dated attendance analytics, switches between smooth trend and rounded stacked RSVP bars, and changes date window', async () => {
    render(
      <MemoryRouter>
        <AttendanceTrendCard en eventId="42" access={{ owner: true, ownerFeatures: ['ADVANCED_ANALYTICS'] }} />
        <DashboardAnalytics
          en
          eventId="42"
          stats={baseStats}
          dashboard={{ deliverySent: 40 }}
          budgetItems={[
            { category: 'Venue', estimatedCost: 3000, actualCost: 2100, currency: 'USD' },
            { category: 'Decor', estimatedCost: 4000000, actualCost: 1200000, currency: 'KHR' },
          ]}
          gifts={[
            { amount: 1400, currency: 'USD', method: 'ABA QR', date: '2026-11-29' },
            { amount: 100, currency: 'USD', method: 'Cash', date: '2026-11-30' },
            { amount: 2000000, currency: 'KHR', method: 'Cash', date: '2026-11-30' },
          ]}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Daily activity trend' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Invitation reach & attendance' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Financial comparison (USD)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Financial comparison (KHR)' })).toBeInTheDocument();
    expect(screen.getAllByText(/separate from (KHR|USD)/i)).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Daily RSVPs' }));
    expect(await screen.findByRole('heading', { name: 'Daily RSVP breakdown' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '7D' }));
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));

    // Switch USD card to Categories (stacked bar), Budget % (gauge), and Gifts trend (line)
    const usdCard = within(screen.getByLabelText('USD financial summary'));
    fireEvent.click(usdCard.getByRole('button', { name: 'Categories' }));
    await waitFor(() => expect(screen.getByLabelText('USD financial summary').querySelector('[data-kind="stacked-bar"]')).toBeInTheDocument());

    fireEvent.click(usdCard.getByRole('button', { name: 'Budget %' }));
    await waitFor(() => expect(screen.getByLabelText('USD financial summary').querySelector('[data-kind="gauge"]')).toBeInTheDocument());

    fireEvent.click(usdCard.getByRole('button', { name: 'Gifts trend' }));
    await waitFor(() => expect(screen.getByLabelText('USD financial summary').querySelector('[data-kind="line"]')).toBeInTheDocument());
  });

  it('shows truthful feature-locked and permission-restricted notices without calling /analytics', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AttendanceTrendCard
          en
          eventId="42"
          access={{ owner: true, ownerFeatures: [] }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Advanced Analytics/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View packages' })).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();

    rerender(
      <MemoryRouter>
        <AttendanceTrendCard
          en
          eventId="42"
          access={{ owner: false, permissions: ['VIEW_EVENT'], ownerFeatures: ['ADVANCED_ANALYTICS'] }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/requires report viewing permission/i)).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });
});
