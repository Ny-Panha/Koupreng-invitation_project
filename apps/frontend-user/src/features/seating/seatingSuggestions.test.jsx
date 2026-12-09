import { describe, expect, it } from "vitest";
import { suggestSeatingDraft } from "./seatingSuggestions";

describe("V5.3 Smart Seating Suggestions", () => {
  it("matches guest groups to matching table labels while strictly enforcing remaining capacity", () => {
    const tables = [
      { id: 1, tableName: "Table VIP", tableLabel: "Family", remainingSeats: 3 },
      { id: 2, tableName: "Friends Table", tableLabel: "Friends", remainingSeats: 2 },
    ];
    const unassigned = [
      { id: 10, guestName: "Sokha", seatCount: 2, guestGroup: "Friends" },
      { id: 11, guestName: "Dara", seatCount: 3, guestGroup: "Family" },
      { id: 12, guestName: "Too Large Party", seatCount: 5, guestGroup: "Family" },
    ];

    const result = suggestSeatingDraft(tables, unassigned);
    expect(result.suggestions).toEqual([
      expect.objectContaining({
        guestId: 10,
        tableId: 2,
        tableName: "Friends Table",
        reason: "group-match",
      }),
      expect.objectContaining({
        guestId: 11,
        tableId: 1,
        tableName: "Table VIP",
        reason: "group-match",
      }),
    ]);
    expect(result.unplacedCount).toBe(1);
    expect(result.unplaced[0].id).toBe(12);
    // Input arrays must remain unmodified
    expect(tables[0].remainingSeats).toBe(3);
  });
});
