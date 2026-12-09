import { addMoney } from "@/shared/utils/money";
import { safeCsvCell } from "@/features/guests/model/guestImport";

export function buildFilteredGiftsCsv(gifts = []) {
  const headers = [
    "Contributor",
    "Currency",
    "Amount",
    "Method",
    "Date",
    "Note",
  ];

  const rows = gifts.map((gift) => [
    safeCsvCell(gift.name || gift.giverName || ""),
    safeCsvCell(gift.currency || "USD"),
    safeCsvCell(Number(gift.amount ?? 0)),
    safeCsvCell(gift.method || "Cash"),
    safeCsvCell(gift.date || gift.giftDate || ""),
    safeCsvCell(gift.note || ""),
  ]);

  const byCurrency = new Map();
  for (const gift of gifts) {
    const currency = gift.currency || "USD";
    const total = addMoney(byCurrency.get(currency) || 0, Number(gift.amount ?? 0) || 0);
    byCurrency.set(currency, total);
  }

  for (const [currency, total] of byCurrency.entries()) {
    rows.push([
      safeCsvCell(`Subtotal (${currency})`),
      safeCsvCell(currency),
      safeCsvCell(Math.round(total * 100) / 100),
      safeCsvCell("Summary (no currency mixing)"),
      safeCsvCell(""),
      safeCsvCell(""),
    ]);
  }

  return "\uFEFF" + [headers.map(safeCsvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}

export function exportFilteredGiftsCsv(gifts = [], eventTitle = "gifts") {
  if (!gifts.length) return false;
  const csv = buildFilteredGiftsCsv(gifts);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const slug = String(eventTitle || "gifts")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "gifts";

  link.href = url;
  link.download = `${slug}-gifts.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
