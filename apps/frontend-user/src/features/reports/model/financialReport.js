import { cambodiaDay } from '@/shared/charts/chartFormat';

const CURRENCY_FIELDS = ["currency", "currencyCode", "amountCurrency", "currencyType"];

export function asList(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.content)) return value.content;
  return [];
}

export function normalizeCurrency(record) {
  const currency = CURRENCY_FIELDS.map((field) => record?.[field]).find(Boolean);
  const normalized = String(currency || "USD").trim().toUpperCase();
  return normalized === "KHR" || normalized === "RIEL" || normalized === "៛" ? "KHR" : normalized;
}

function numericAmount(record, fields) {
  for (const field of fields) {
    const value = record?.[field];
    if (value !== null && value !== undefined && value !== "") {
      const amount = Number(value);
      return Number.isFinite(amount) ? amount : 0;
    }
  }
  return 0;
}
function expenseNote(value) {
  try {
    const notes = typeof value === 'string' ? JSON.parse(value) : value;
    return typeof notes?.text === 'string' ? notes.text : '';
  } catch { return typeof value === 'string' ? value : ''; }
}

function guestSide(guest) {
  const value = String(guest?.sideType || guest?.side || guest?.guestGroup || "").toUpperCase();
  if (value.includes("GROOM") || value.includes("GROOM_SIDE")) return "ខាងកូនកំលោះ";
  if (value.includes("BRIDE") || value.includes("BRIDE_SIDE")) return "ខាងកូនក្រមុំ";
  if (value.includes("FRIEND")) return "មិត្តភក្តិ";
  return "មិនបានកំណត់";
}

function paymentMethod(value) {
  const method = String(value || "").trim();
  if (!method) return "—";
  if (/aba|bakong|qr/i.test(method)) return "ABA QR";
  if (/cash/i.test(method)) return "សាច់ប្រាក់ / Cash";
  return method;
}

function addByCurrency(totals, amount, currency) {
  // Sum integer minor units; avoid accumulating floating-point currency errors.
  const minor = Math.round(totals[currency] * 100) + Math.round(amount * 100);
  if (!Number.isSafeInteger(minor)) throw new RangeError('The financial total is too large to represent accurately. Narrow the report period or correct the source records.');
  totals[currency] = minor / 100;
}

const validMoney = value => value == null || value === '' || (/^\d+(?:\.\d{1,2})?$/.test(String(value)) && Number.isSafeInteger(Math.round(Number(value) * 100)));
const received = record => record.verified !== false && [record.status, record.paymentStatus, record.verificationStatus].filter(Boolean)
  .every(status => ['RECEIVED', 'PAID', 'COMPLETED', 'CONFIRMED', 'SUCCESS', 'VERIFIED'].includes(String(status).toUpperCase()));

export function filterFinancialSource(source, { currency = '', from = '', to = '', kind = 'all' } = {}) {
  const matches = record => {
    const date = cambodiaDay(record.date || record.giftDate || record.expenseDate || record.createdAt) || '';
    return (!currency || normalizeCurrency(record) === currency) && (!from || date >= from) && (!to || Boolean(date) && date <= to);
  };
  // Whole-event authoritative totals cannot represent a date-filtered subset.
  const budget = from || to || kind !== 'all' ? null : source.budget && currency ? { ...source.budget,
    estimatedByCurrency: { [currency]:source.budget.estimatedByCurrency?.[currency] },
    actualByCurrency: { [currency]:source.budget.actualByCurrency?.[currency] },
    currency:source.budget.currency === currency ? currency : null,
  } : source.budget;
  return { ...source, budget, gifts: kind === 'expenses' ? [] : (source.gifts || []).filter(matches), expenses: kind === 'income' ? [] : (source.expenses || []).filter(matches) };
}

export function buildFinancialReport({ invitation, budget, gifts = [], expenses = [], guests = [], rsvps = [], checkIns = [] }) {
  const validRecord = (record, fields) => ['USD', 'KHR'].includes(normalizeCurrency(record)) && fields.every(field => validMoney(record[field]));
  const invalidRecords = gifts.filter(row => !validRecord(row, ['amount', 'totalAmount'])).length
    + expenses.filter(row => !validRecord(row, ['budget', 'estimatedCost', 'plannedCost', 'amount', 'actualCost'])).length;
  const pendingContributions = gifts.filter(row => validRecord(row, ['amount', 'totalAmount']) && !received(row)).length;
  gifts = gifts.filter(row => validRecord(row, ['amount', 'totalAmount']) && received(row));
  expenses = expenses.filter(row => validRecord(row, ['budget', 'estimatedCost', 'plannedCost', 'amount', 'actualCost']));
  const guestById = new Map(guests
    .filter((guest) => guest.id != null || guest.guestId != null)
    .map((guest) => [String(guest.id ?? guest.guestId), guest]));
  const guestsByName = new Map();
  guests.forEach((guest) => {
    const nameKey = String(guest.guestName || guest.name || "").trim().toLowerCase();
    if (!nameKey) return;
    const matches = guestsByName.get(nameKey) || [];
    matches.push(guest);
    guestsByName.set(nameKey, matches);
  });
  const incomeRows = gifts.map((gift, index) => {
    const name = gift.name || gift.giverName || gift.guestName || "";
    const guestId = gift.guestId ?? gift.guest_id;
    const sameNameGuests = guestsByName.get(String(name).trim().toLowerCase()) || [];
    const linkedGuest = guestId != null
      ? guestById.get(String(guestId))
      : sameNameGuests.length === 1 ? sameNameGuests[0] : null;
    return {
      id: gift.id || `gift-${index}`,
      guestId: guestId ?? null,
      name,
      side: guestSide(linkedGuest || gift),
      amount: numericAmount(gift, ["amount", "totalAmount"]),
      currency: normalizeCurrency(gift),
      method: paymentMethod(gift.method || gift.paymentMethod),
      note: gift.note || "",
      date: cambodiaDay(gift.date || gift.giftDate || gift.createdAt) || '',
    };
  });
  const expenseRows = expenses.map((expense, index) => ({
    id: expense.id || `expense-${index}`,
    name: expense.name || expense.itemName || '',
    note: expenseNote(expense.notes),
    category: expense.category || "ផ្សេងៗ / Other",
    vendor: expense.vendorName || expense.vendor || "",
    budget: numericAmount(expense, ["estimatedCost", "budget", "plannedCost"]),
    amount: numericAmount(expense, ["actualCost", "amount"]),
    hasActual: ["actualCost", "amount"].some((field) => expense?.[field] !== null && expense?.[field] !== undefined && expense?.[field] !== ""),
    currency: normalizeCurrency(expense),
    date: cambodiaDay(expense.date || expense.expenseDate || expense.createdAt) || '',
  }));

  const totalIncome = { USD: 0, KHR: 0 };
  const digitalIncome = { USD: 0, KHR: 0 };
  const cashIncome = { USD: 0, KHR: 0 };
  const otherIncome = { USD: 0, KHR: 0 };
  const plannedBudget = { USD: 0, KHR: 0 };
  const totalExpenses = { USD: 0, KHR: 0 };
  incomeRows.forEach((row) => {
    addByCurrency(totalIncome, row.amount, row.currency);
    const channel = paymentChannel(row.method);
    addByCurrency(channel === "digital" ? digitalIncome : channel === "cash" ? cashIncome : otherIncome, row.amount, row.currency);
  });
  expenseRows.forEach((row) => {
    addByCurrency(plannedBudget, row.budget, row.currency);
    if (row.hasActual) addByCurrency(totalExpenses, row.amount, row.currency);
  });
  const allocatedBudget={USD:null,KHR:null};
  let aggregateMismatch = false;
  if (budget && invalidRecords === 0) {
    for (const code of ['USD','KHR']) {
      const comparable=budget.totalsComparable !== false && budget.currency === code;
      const estimate=budget.estimatedByCurrency?.[code] ?? (comparable ? budget.totalEstimated : undefined);
      const actual=budget.actualByCurrency?.[code] ?? (comparable ? budget.totalActual : undefined);
      if (estimate != null && validMoney(estimate) && Math.round(Number(estimate) * 100) !== Math.round(plannedBudget[code] * 100)) aggregateMismatch = true;
      if (actual != null && validMoney(actual) && Math.round(Number(actual) * 100) !== Math.round(totalExpenses[code] * 100)) aggregateMismatch = true;
      if (comparable && budget.totalBudget != null && validMoney(budget.totalBudget)) allocatedBudget[code]=Number(budget.totalBudget);
    }
  }

  const attending = rsvps.filter((rsvp) => {
    const status = String(rsvp.responseStatus || rsvp.status || "").toUpperCase();
    return ["ATTENDING", "ACCEPTED", "YES"].includes(status);
  }).reduce((total, rsvp) => total + Math.max(1, Number(rsvp.attendeeCount ?? rsvp.count) || 1), 0);

  const unpaidBalance = {
    USD: (Math.round((allocatedBudget.USD ?? plannedBudget.USD) * 100) - Math.round(totalExpenses.USD * 100)) / 100,
    KHR: (Math.round((allocatedBudget.KHR ?? plannedBudget.KHR) * 100) - Math.round(totalExpenses.KHR * 100)) / 100,
  };
  const checkedIn = checkIns.filter((checkIn) => checkIn?.active !== false).length;
  const netBalance = Object.fromEntries(['USD', 'KHR'].map(code => {
    const minor = Math.round(totalIncome[code] * 100) - Math.round(totalExpenses[code] * 100);
    if (!Number.isSafeInteger(minor)) throw new RangeError('The financial balance exceeds safe precision.');
    return [code, minor / 100];
  }));
  const categories = new Map();
  for (const row of expenseRows) {
    const key = `${row.category}:${row.currency}`;
    const category = categories.get(key) || { category:row.category, currency:row.currency, budget:{USD:0,KHR:0}, amount:{USD:0,KHR:0} };
    addByCurrency(category.budget,row.budget,row.currency);
    if (row.hasActual) addByCurrency(category.amount,row.amount,row.currency);
    categories.set(key,category);
  }

  return {
    invitation,
    aggregateMismatch,
    invalidRecords,
    pendingContributions,
    incomeRows,
    expenseRows,
    categoryTotals:[...categories.values()],
    totalIncome,
    digitalIncome,
    cashIncome,
    otherIncome,
    plannedBudget,
    allocatedBudget,
    totalExpenses,
    unpaidBalance,
    remainingBudget: unpaidBalance,
    netBalance,
    paidExpenses: { ...totalExpenses },
    // The API records payments and estimates, not invoiced/accrued liabilities.
    outstandingExpenses: { USD: null, KHR: null },
    profit: Object.fromEntries(['USD', 'KHR'].map(code => [code, Math.max(0, netBalance[code])])),
    loss: Object.fromEntries(['USD', 'KHR'].map(code => [code, Math.max(0, -netBalance[code])])),
    guestStats: {
      invited: guests.length,
      attending,
      gifted: incomeRows.length,
      checkedIn,
    },
  };
}

function paymentChannel(method) {
  if (/aba|bakong|khqr|qr/i.test(String(method || ""))) return "digital";
  if (/cash|សាច់ប្រាក់/i.test(String(method || ""))) return "cash";
  return "other";
}
