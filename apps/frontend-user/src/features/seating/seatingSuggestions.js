/**
 * Computes optional, review-required seating assignment suggestions for unassigned guests.
 * Never mutates backend state and strictly respects each table's remainingSeats capacity.
 */
export function suggestSeatingDraft(tables = [], unassignedGuests = []) {
  const pool = (Array.isArray(tables) ? tables : [])
    .filter((t) => t && Number(t.remainingSeats) > 0)
    .map((t) => ({
      id: t.id,
      tableName: t.tableName || `Table ${t.id}`,
      tableLabel: String(t.tableLabel || "").trim().toLowerCase(),
      remaining: Number(t.remainingSeats) || 0,
    }));

  const guests = Array.isArray(unassignedGuests) ? unassignedGuests : [];
  const suggestions = [];
  const unplaced = [];

  for (const guest of guests) {
    if (!guest) continue;
    const seats = Math.max(1, Number(guest.seatCount) || 1);
    const groupText = String(guest.guestGroup || guest.sideType || "").trim().toLowerCase();

    const eligible = pool.filter((t) => t.remaining >= seats);
    if (!eligible.length) {
      unplaced.push(guest);
      continue;
    }

    const groupMatch = groupText
      ? eligible.find(
          (t) =>
            (t.tableLabel && (t.tableLabel.includes(groupText) || groupText.includes(t.tableLabel))) ||
            t.tableName.toLowerCase().includes(groupText)
        )
      : null;

    const chosen = groupMatch || eligible[0];
    chosen.remaining -= seats;

    suggestions.push({
      guestId: guest.id,
      guestName: guest.guestName || "Guest",
      seatCount: seats,
      guestGroup: guest.guestGroup || guest.sideType || "",
      tableId: chosen.id,
      tableName: chosen.tableName,
      reason: groupMatch ? "group-match" : "next-available",
    });
  }

  return {
    suggestions,
    unplaced,
    unplacedCount: unplaced.length,
  };
}
