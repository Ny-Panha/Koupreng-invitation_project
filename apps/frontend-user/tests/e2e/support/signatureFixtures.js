import { modernizationFixtures } from './modernizationFixtures';

// Synthetic contract data, never imported by the application.
export async function signatureFixtures(page, options = {}) {
  const state = await modernizationFixtures(page, options);
  const dashboard = {totalGuests:31,totalInvited:31,attending:10,declined:3,maybe:2,pending:16,deliverySent:12};
  await page.route('**/api/v1/invitations/101/dashboard', route => route.fulfill({json:{data:dashboard}}));
  await page.route('**/api/v1/invitations/101/check-in/summary', route => route.fulfill({
    json: { data: { totalGuests: 31, checkedIn: 7, attendingCheckedIn: 7, remaining: 24 } },
  }));
  await page.route('**/api/v1/invitations/101/analytics?*', route => {
    const query = new URL(route.request().url()).searchParams;
    const from = query.get('from');
    const to = query.get('to');
    const dayMs = 86_400_000;
    const start = Date.parse(from);
    const end = Date.parse(to);
    const span = Number.isFinite(start) && Number.isFinite(end) && end >= start ? Math.floor((end - start) / dayMs) + 1 : 0;
    const earlierIdx = span > 4 ? span - 5 : 0;
    const lastIdx = Math.max(0, span - 1);
    const days = Array.from({ length: span }, (_, index) => {
      const date = new Date(start + index * dayMs).toISOString().slice(0, 10);
      if (span === 1) {
        return { date, guestRecordsCreated: 31, latestRsvpRecords: 15, attendingRecords: 10, declinedRecords: 3, maybeRecords: 2, activeCheckInRecords: 7 };
      }
      if (index === earlierIdx) {
        return { date, guestRecordsCreated: 10, latestRsvpRecords: 5, attendingRecords: 3, declinedRecords: 1, maybeRecords: 1, activeCheckInRecords: 2 };
      }
      if (index === lastIdx) {
        return { date, guestRecordsCreated: 21, latestRsvpRecords: 10, attendingRecords: 7, declinedRecords: 2, maybeRecords: 1, activeCheckInRecords: 5 };
      }
      return { date, guestRecordsCreated: 0, latestRsvpRecords: 0, attendingRecords: 0, declinedRecords: 0, maybeRecords: 0, activeCheckInRecords: 0 };
    });
    return route.fulfill({
      json: {
        data: {
          from,
          to,
          timezone: 'Asia/Phnom_Penh',
          current: { guestRecords: 31, reservedSeats: 62, respondedRecords: 15, confirmedAttendees: 20, checkedInRecords: 7 },
          days,
        },
      },
    });
  });
  return state;
}
