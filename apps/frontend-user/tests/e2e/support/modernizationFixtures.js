import { readFile } from 'node:fs/promises';
import { phase9Fixtures } from './phase9Fixtures';
import { qrPayload } from './studioFixtures';
import { installGuestDashboardFixtures } from './guestDashboardFixtures';

// Synthetic HTTP fixtures exercise browser contracts, not production integration.
export async function modernizationFixtures(page, options = {}) {
  await phase9Fixtures(page, options);
  const state = {
    guests: Array.from({ length: 31 }, (_, n) => ({ id: 501 + n, guestName: `Example guest ${n + 1}`, seatCount: 2, guestGroup: 'Family', sideType: 'Groom' })),
    gifts: Array.from({ length: 42 }, (_, n) => ({ id: 601 + n, name: n === 0 ? 'លោក សុខ និងក្រុមគ្រួសារ' : `Contributor ${n + 1}`, amount: n % 2 ? '10000.25' : '25.10', currency: n % 2 ? 'KHR' : 'USD', method: n % 3 ? 'Cash' : 'ABA', date: n < 5 ? '2026-11-01' : '2026-11-29' })),
    expenses: [{ id: 801, name: 'Venue deposit', itemName: 'Venue deposit', category: 'Venue & Transport', budget: 1000, estimatedCost: 1000, amount: 600, actualCost: 600, currency: 'USD', date: '2026-11-29', vendorName: 'Example venue', notes: JSON.stringify({ payments: [{ desc: 'Deposit', amount: '600', date: '2026-11-29' }] }) },
      { id: 802, name: 'Flowers', itemName: 'Flowers', category: 'Decor & Flowers', budget: 250000, estimatedCost: 250000, amount: 180000, actualCost: 180000, currency: 'KHR', date: '2026-11-29' }],
    creates: 0, failSave: false, giftRequestIds: [],
    design: { version: 0, layout: 'GOLD', accent: '#926c34', font: 'MOUL', frame: 'DOUBLE', header: options.lang === 'kh' ? 'សូមគោរពអញ្ជើញ' : 'Welcome to our celebration', footer: options.lang === 'kh' ? 'សូមបង្ហាញសំបុត្រនេះនៅច្រកចូល' : 'Present this ticket at the entrance', coverMediaId: 90, showTable: true, showSeatCount: true },
  };
  await installGuestDashboardFixtures(page, state);
  await page.route('**/api/v1/invitations/101/**', async route => {
    const request = route.request(), path = new URL(request.url()).pathname;
    const reply = (data, status = 200) => route.fulfill({ status, json: { data } });
    if (path.endsWith('/access')) return reply({ owner: true, permissions: ['MANAGE_GUESTS'], ownerFeatures: ['QR_INVITATIONS', 'SEATING', 'QR_CHECK_IN', 'TEAM_MEMBERS', 'ADVANCED_ANALYTICS'] });
    if (path.endsWith('/guests') && request.method() === 'POST') {
      state.creates++;
      if (state.failSave) return route.fulfill({ status: 500, json: { message: 'Fixture save failed. Retry.' } });
      const guest = { id: 900 + state.creates, ...request.postDataJSON() }; state.guests.push(guest); return reply(guest, 201);
    }
    if (path.endsWith('/gifts')) {
      if (request.method() === 'POST') {
        state.creates++;
        state.giftRequestIds.push(request.postDataJSON().clientRequestId);
        if (state.failSave) return route.fulfill({ status: 500, json: { message: 'Fixture save failed. Retry.' } });
        const gift = { id: 900 + state.creates, ...request.postDataJSON() }; state.gifts.unshift(gift); return reply(gift, 201);
      }
      return reply(state.gifts);
    }
    if (path.endsWith('/budget')) return reply({ items: state.expenses });
    if (/\/gifts\/\d+$/.test(path) && request.method() === 'PUT') {
      if (state.failSave) return route.fulfill({ status:500, json:{ message:'Fixture edit failed. Retry.' } });
      const id=Number(path.split('/').at(-1)), updated={ id,...request.postDataJSON() };
      state.gifts=state.gifts.map(row => row.id===id ? updated : row); return reply(updated);
    }
    if (path.endsWith('/budget-items')) {
      if (request.method() === 'POST') {
        state.creates++;
        if (state.failSave) return route.fulfill({ status: 500, json: { message: 'Fixture save failed. Retry.' } });
        const expense = { id: 900 + state.creates, ...request.postDataJSON() }; state.expenses.unshift(expense); return reply(expense, 201);
      }
      return reply(state.expenses);
    }
    if (path.endsWith('/ticket-design')) {
      if (request.method() === 'PUT') state.design = { ...request.postDataJSON(), version: state.design.version + 1 };
      return reply({ design: state.design, coverUrl: '/invitations/khmer-celestial/burgundy-bokeh-poster.webp', backgroundUrl: null });
    }
    if (path.endsWith('/ticket')) {
      const qr = (await readFile(new URL('./fixtures/ticket-qr.png', import.meta.url))).toString('base64');
      return reply({ kind: path.includes('/guests/') ? 'GUEST' : 'GENERAL', title: 'សិរីមង្គលអាពាហ៍ពិពាហ៍', hostName: 'សុខ', partnerName: 'ស្រីពេជ្រ', languageMode: options.lang === 'kh' ? 'KH' : 'EN', guestName: path.includes('/guests/') ? 'លោក សុខ សុវណ្ណ និងក្រុមគ្រួសារ' : null,
        eventDate: '2027-12-05', eventTime: '17:30', venueName: 'Example venue · Phnom Penh', tableName: 'Lotus 8', seatCount: 2, invitationUrl: qrPayload, qrPayload, qrCodeDataUri: `data:image/png;base64,${qr}`,
        appearance: { coverUrl: '/invitations/khmer-celestial/burgundy-bokeh-poster.webp', backgroundUrl: null, design: state.design } });
    }
    return route.fallback();
  });
  return state;
}
