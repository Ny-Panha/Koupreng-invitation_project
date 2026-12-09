import { describe, expect, it } from "vitest";
import { buildFilteredGiftsCsv } from "./giftCsv";

describe("V5.4 Gift CSV Export", () => {
  it("keeps USD and KHR subtotals strictly separated and neutralizes spreadsheet formulas", () => {
    const csv = buildFilteredGiftsCsv([
      { id: 1, name: "=HYPERLINK(\"http://evil\")", currency: "USD", amount: 150, method: "ABA", date: "2026-11-20", note: "Table VIP" },
      { id: 2, name: "Dara", currency: "KHR", amount: 200000, method: "Cash", date: "2026-11-20", note: "@note" },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("\"'=HYPERLINK");
    expect(csv).toContain("\"'@note\"");
    expect(csv).toContain("\"Subtotal (USD)\"");
    expect(csv).toContain("\"Subtotal (KHR)\"");
    expect(csv).not.toContain("200150");
  });
});
