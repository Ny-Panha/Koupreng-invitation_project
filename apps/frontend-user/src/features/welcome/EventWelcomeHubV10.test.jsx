import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EventWelcomeHubPage from './EventWelcomeHubPage';
import InteractiveFloorPlan from './components/InteractiveFloorPlan';
import { DEMO_FLOOR_PLAN } from '@/features/templates/data/khmerWeddingDemoV10';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderWelcomeRoute(initialEntry) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/templates/:id/welcome" element={<EventWelcomeHubPage demoMode />} />
        <Route path="/templates/:id/welcome/guest/:guestToken" element={<EventWelcomeHubPage demoMode />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('V10 Mobile-First 6-Tab Guest Portal & Find Your Seat', () => {
  it('supports Khmer search, assigned seating, two programme days, and an empty demo gallery', async () => {
    renderWelcomeRoute('/templates/khmer-celestial/welcome');

    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((el) => el.textContent.trim())).toEqual([
      'កន្លែងអង្គុយ',
      'កម្មវិធីមង្គលការ',
      'មុខម្ហូប និងភេសជ្ជៈ',
      'អំណោយ',
      'ពាក្យជូនពរ',
      'អនុស្សាវរីយ៍',
    ]);

    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'សុខ' } });

    fireEvent.click(screen.getByRole('button', { name: 'ស្វែងរកឈ្មោះរបស់ខ្ញុំ' }));
    const candidateBtn = await screen.findByRole('button', { name: /សុខ វណ្ណា/ });
    fireEvent.click(candidateBtn);

    expect(screen.getAllByText(/តុ ០៣/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/០៨/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/ផ្នែកខាងស្តាំនៃសាល/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /កម្មវិធីមង្គលការ/ }));
    fireEvent.click(screen.getByRole('button', { name: 'ថ្ងៃទី២' }));
    expect(screen.getByText(/ពិធីហែជំនូន/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /មុខម្ហូប និងភេសជ្ជៈ/ }));
    fireEvent.click(screen.getByRole('button', { name: 'ថ្ងៃទី២' }));
    expect(screen.getAllByText(/ស៊ុបគ្រឿងសមុទ្រ/).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: 'អំណោយ' }));
    expect(screen.getAllByText(/DEMO — NOT A REAL PAYMENT QR|គំរូបង្ហាញ/).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /ពាក្យជូនពរ/ }));
    expect(screen.getAllByText(/សូមជូនពរឱ្យអ្នកទាំងពីរមានសុភមង្គល/).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /អនុស្សាវរីយ៍/ }));
    expect(screen.getByRole('heading', { name: 'អនុស្សាវរីយ៍' })).toBeVisible();
    expect(document.querySelectorAll('.welcome-memory-tile')).toHaveLength(0);
  });

  it('shows a truthful unassigned-seat message for unassigned guest tokens and never invents a seat', () => {
    renderWelcomeRoute('/templates/silk-heritage/welcome/guest/demo-guest-heng-sokly');
    expect(screen.getByText(/មិនទាន់មានការរៀបចំតុសម្រាប់លោកអ្នកនៅឡើយទេ/)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /ប្លង់សាល/ })).toBeNull();
  });

  it('supports floor plan zoom/reset/simple list and only shows walking route when entrance coordinates exist', () => {
    const { container, rerender } = render(
      <InteractiveFloorPlan
        floorPlan={DEMO_FLOOR_PLAN}
        matchedTableId={3}
        matchedTableName="03"
        guestSeatLabel="០៨"
        english={false}
      />
    );

    expect(container.querySelector('.fp-route-path')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ពង្រីកប្លង់' }));
    expect(screen.getByText('125%')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'កំណត់ប្លង់ដើមវិញ' }));
    expect(screen.getByText('100%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /បញ្ជីតុ/ }));
    expect(container.querySelector('.welcome-floorplan-simple-list')).toBeInTheDocument();

    rerender(
      <InteractiveFloorPlan
        floorPlan={{ ...DEMO_FLOOR_PLAN, venue: null }}
        matchedTableId={3}
        matchedTableName="03"
        guestSeatLabel="០៨"
        english={false}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /មើលផែនទី/ }));
    expect(container.querySelector('.fp-route-path')).toBeNull();
  });
});
