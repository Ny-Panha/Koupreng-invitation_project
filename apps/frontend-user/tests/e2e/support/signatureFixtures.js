import { modernizationFixtures } from './modernizationFixtures';

// Synthetic contract data, never imported by the application.
export async function signatureFixtures(page, options = {}) {
  const state = await modernizationFixtures(page, options);
  const dashboard = {totalGuests:31,totalInvited:31,attending:10,declined:3,maybe:2,pending:16,deliverySent:12};
  await page.route('**/api/v1/invitations/101/dashboard', route => route.fulfill({json:{data:dashboard}}));
  await page.route('**/api/v1/invitations/101/analytics?*', route => {
    const query=new URL(route.request().url()).searchParams;
    return route.fulfill({json:{data:{from:query.get('from'),to:query.get('to'),timezone:'Asia/Phnom_Penh',
      current:{guestRecords:31,reservedSeats:62,respondedRecords:15,confirmedAttendees:20,checkedInRecords:7},
      days:[{date:'2026-11-21',guestRecordsCreated:10,latestRsvpRecords:5,attendingRecords:3,declinedRecords:1,maybeRecords:1,activeCheckInRecords:2},
        {date:'2026-11-25',guestRecordsCreated:21,latestRsvpRecords:10,attendingRecords:7,declinedRecords:2,maybeRecords:1,activeCheckInRecords:5}]}}});
  });
  return state;
}
