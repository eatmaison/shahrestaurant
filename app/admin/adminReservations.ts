import { CHRISTMAS_DATES, CHRISTMAS_LATER_OCCASION, CHRISTMAS_OCCASION, isChristmasDate, type ChristmasDate } from "../lib/christmas";
import { SITE_ID } from "../lib/data";
import type { Reservation } from "../lib/types";

export type ChristmasFilter = {
  day?: ChristmasDate;
  group: "active" | "online" | "later" | "other" | "pending" | "inactive";
};
export type ReservationFilter = "upcoming" | "all" | ChristmasFilter;

// The operations snapshot includes sibling restaurants. Only Shah's bookings
// consume these seats. Occasion identifies the package, not the current balance.
export function christmasPackage(row: Reservation) {
  if (row.site !== SITE_ID || !isChristmasDate(row.date)) return null;
  if (row.occasion === CHRISTMAS_OCCASION) return "online";
  if (row.occasion === CHRISTMAS_LATER_OCCASION) return "later";
  return "other";
}

function countsTowardsSeats(row: Reservation) {
  return row.status === "pending" || row.status === "confirmed" || row.status === "arrived";
}

export function christmasTotals(rows: Reservation[]) {
  return CHRISTMAS_DATES.map(day => {
    const totals = { day, bookings: 0, guests: 0, online: 0, later: 0, other: 0, pending: 0 };
    for (const row of rows) {
      if (row.date !== day || !countsTowardsSeats(row)) continue;
      const option = christmasPackage(row);
      if (!option) continue;
      totals.bookings++;
      totals.guests += row.guests;
      totals[option] += row.guests;
      if (row.status === "pending") totals.pending++;
    }
    return totals;
  });
}

export function filterReservations(rows: Reservation[], filter: ReservationFilter, today: string) {
  return rows.filter(row => {
    if (filter === "all") return true;
    if (filter === "upcoming") return row.date >= today && (row.status === "pending" || row.status === "confirmed");
    const option = christmasPackage(row);
    if (!option || (filter.day && row.date !== filter.day)) return false;
    if (filter.group === "inactive") return !countsTowardsSeats(row);
    if (filter.group === "pending") return row.status === "pending";
    return countsTowardsSeats(row) && (filter.group === "active" || option === filter.group);
  }).sort((a, b) => (filter === "all" ? -1 : 1) * (a.date + a.time).localeCompare(b.date + b.time));
}

export function shiftReservationMonth(month: string, delta: number) {
  const date = new Date(month + "-01T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

// Missing or failed availability must never look like a sold-out evening.
export function availableSeats(data: unknown, day: ChristmasDate) {
  const count = (data as { available?: Record<string, unknown> } | null)?.available?.[day];
  return typeof count === "number" && Number.isSafeInteger(count) && count >= 0 ? count : null;
}
