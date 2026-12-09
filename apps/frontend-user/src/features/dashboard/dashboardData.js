import { reportsApi } from '@/features/reports/api/reportsApi';
import { budgetService } from '@/features/budget/api/budgetApi';
import { planningService } from '@/features/planning/api/planningApi';
import { guestService } from '@/features/guests/api/guestApi';
import notificationService from '@/features/notifications/notificationService';
import { api } from '@/shared/api/httpClient';
import { unwrap } from '@/shared/api/helpers';
import { addMoney } from '@/shared/utils/money';
import { cambodiaDay, isFiniteNonNegativeInt } from '@/shared/charts/chartFormat';

export async function loadServerDashboard(invitationId) {
  const [dashboard, budgetItems, gifts, notifications, checkInSummary] = await Promise.all([
    reportsApi.invitationDashboard(invitationId),
    budgetService.listItems(invitationId),
    planningService.listGifts(invitationId),
    notificationService.listByInvitation(invitationId),
    guestService.checkInSummary(invitationId),
  ]);
  return { dashboard, budgetItems, gifts, notifications, checkInSummary, guests: [], rsvps: [], rsvpSummary: null };
}

export function cambodiaToday() {
  return cambodiaDay(new Date().toISOString());
}

export function cambodiaRange(daysCount = 30) {
  const bounded = Math.max(1, Math.min(366, Number(daysCount) || 30));
  const to = cambodiaToday();
  const fromDate = new Date(`${to}T00:00:00Z`);
  fromDate.setUTCDate(fromDate.getUTCDate() - (bounded - 1));
  return {
    from: fromDate.toISOString().slice(0, 10),
    to,
  };
}

export async function loadAttendanceAnalytics(invitationId, range, signal) {
  const data = await api.get(`/v1/invitations/${invitationId}/analytics`, { params: range, signal }).then(unwrap);
  const start = Date.parse(`${range.from}T00:00:00Z`);
  const end = Date.parse(`${range.to}T00:00:00Z`);
  const dayMs = 86_400_000;
  const records = ['guestRecordsCreated', 'latestRsvpRecords', 'activeCheckInRecords', 'attendingRecords', 'declinedRecords', 'maybeRecords'];
  if (data?.from !== range.from || data?.to !== range.to || data?.timezone !== 'Asia/Phnom_Penh'
    || !data?.current || !Array.isArray(data.days) || data.days.length !== (end - start) / dayMs + 1
    || !data.days.every((day, index) => day?.date === new Date(start + index * dayMs).toISOString().slice(0, 10)
      && records.every((key) => isFiniteNonNegativeInt(day[key]))
      && day.attendingRecords + day.declinedRecords + day.maybeRecords <= day.latestRsvpRecords)) {
    throw new Error('Invalid analytics response');
  }
  return data;
}

export function groupAmounts(items, field) {
  return items.reduce((totals, item) => {
    const currency = item?.currency;
    if (!['USD', 'KHR'].includes(currency)) return totals;
    totals[currency] = sumRecordedMoney(totals[currency], item[field]);
    return totals;
  }, {});
}

function sumRecordedMoney(total, raw) {
  if (total === null) return null;
  const amount = typeof raw === 'number' || (typeof raw === 'string' && raw.trim()) ? Number(raw) : NaN;
  if (!Number.isFinite(amount) || amount < 0) return null;
  try {
    return addMoney(total, amount);
  } catch {
    return null;
  }
}

export function recordedRsvpStatuses(dashboard, en) {
  // The reporting API counts RSVP rows, including responses without a guest ID.
  // Its pending count comes from the guest roster and has a different population.
  const rows = [
    ['attending', 'ATTENDING', en ? 'Attending' : 'ចូលរួម', 'success'],
    ['declined', 'NOT_ATTENDING', en ? 'Declined' : 'មិនចូលរួម', 'muted'],
    ['maybe', 'MAYBE', en ? 'Maybe' : 'ប្រហែល', 'info'],
  ].map(([key, status, label, tone]) => ({
    key,
    status,
    label,
    tone,
    value: dashboard?.[key],
  }));

  const complete = rows.every((row) => isFiniteNonNegativeInt(row.value));
  const total = complete ? rows.reduce((sum, row) => sum + row.value, 0) : null;
  return { rows, total: isFiniteNonNegativeInt(total) ? total : null };
}

export function summarizeBudgetByCurrency(budgetItems = [], currency, en = true) {
  const scoped = (Array.isArray(budgetItems) ? budgetItems : []).filter((item) => item?.currency === currency);
  if (!scoped.length) {
    return { hasItems: false, categories: [], invalidEstimatedCount: 0, invalidActualCount: 0 };
  }

  const byCategory = new Map();
  let invalidEstimatedCount = 0;
  let invalidActualCount = 0;

  for (const item of scoped) {
    const category = String(item.category || '').trim() || (en ? 'Uncategorized' : 'មិនទាន់កំណត់ប្រភេទ');
    if (sumRecordedMoney(0, item.estimatedCost) === null) invalidEstimatedCount += 1;
    if (sumRecordedMoney(0, item.actualCost) === null) invalidActualCount += 1;

    const current = byCategory.get(category) || {
      category,
      estimated: 0,
      actual: 0,
    };
    current.estimated = sumRecordedMoney(current.estimated, item.estimatedCost);
    current.actual = sumRecordedMoney(current.actual, item.actualCost);
    byCategory.set(category, current);
  }

  const categories = [...byCategory.values()]
    .filter((entry) => entry.estimated !== null && entry.actual !== null)
    .map((entry) => {
      const withinBudget = Math.min(entry.actual, entry.estimated);
      const remaining = Math.max(0, addMoney(entry.estimated, -entry.actual));
      const overrun = Math.max(0, addMoney(entry.actual, -entry.estimated));
      return {
        ...entry,
        withinBudget,
        remaining,
        overrun,
        maxAmount: Math.max(entry.estimated, entry.actual),
      };
    })
    .sort((a, b) => b.maxAmount - a.maxAmount);

  return {
    hasItems: true,
    categories,
    unavailableCategoryCount: byCategory.size - categories.length,
    invalidEstimatedCount,
    invalidActualCount,
  };
}

export function summarizeGiftsByCurrency(gifts = [], currency) {
  const scoped = (Array.isArray(gifts) ? gifts : []).filter((gift) => gift?.currency === currency);
  if (!scoped.length) {
    return { hasItems: false, timelineRows: [], undatedCount: 0, invalidCount: 0 };
  }

  const byDay = new Map();
  let undatedCount = 0;
  let invalidCount = 0;

  for (const gift of scoped) {
    if (sumRecordedMoney(0, gift.amount) === null) {
      invalidCount += 1;
      continue;
    }

    const day = cambodiaDay(gift.date);
    if (day) {
      byDay.set(day, sumRecordedMoney(byDay.get(day), gift.amount));
    } else {
      undatedCount += 1;
    }

  }

  const timelineRows = [...byDay.entries()].filter(([, amount]) => amount !== null)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ key: date, date, label: date, value, tone: 'success' }));

  return {
    hasItems: true,
    timelineRows,
    undatedCount,
    invalidCount,
    unavailableDayCount: byDay.size - timelineRows.length,
  };
}
