import { searchText } from "../lib/adminList";
import { shiftCalendarDate } from "../lib/adminMetrics";
import type { Reservation } from "../lib/types";
import { christmasPackage } from "./adminReservations";

export const emptySearch = {
  query: "", site: "", date: "", status: "", notes: false, from: "", to: "", minimum: "", maximum: "", sort: "arrival",
};
export type ServiceSearch = typeof emptySearch;
const locations = new Map([
  ["tandoor", "Shah Restaurant"], ["themaison", "The Maison"], ["eattogo", "Eat to go"],
]);
export const siteName = (site: string) => locations.get(site) ?? site;
export const isActive = (row: Reservation) => ["pending", "confirmed", "arrived"].includes(row.status);
export const byArrival = (a: Reservation, b: Reservation) =>
  (a.date + a.time).localeCompare(b.date + b.time) || a.reservationNumber - b.reservationNumber;

export function searchError(s: ServiceSearch) {
  if (s.from && s.to && s.from > s.to) return "time";
  if ([s.minimum, s.maximum].some(value => value && (!Number.isSafeInteger(Number(value)) || Number(value) < 1))
    || (s.minimum && s.maximum && Number(s.minimum) > Number(s.maximum))) return "size";
  return null;
}

function searchable(row: Reservation, query: string) {
  const match = /^(?:rsv[\s-]*|#)(\d+)$/.exec(query);
  if (match) return String(row.reservationNumber) === match[1];
  const digits = query.replace(/\D/g, "");
  if (digits.length >= 3 && /^[+\d\s().-]+$/.test(query)) {
    const phone = (row.phone ?? "").replace(/\D/g, "");
    const local = (value: string) => value.replace(/^(?:0031|31)0?(?=\d{9}$)/, "0");
    if (phone.includes(digits) || local(phone).includes(local(digits))) return true;
  }
  const text = searchText([row.guestName, row.email, row.phone, "RSV-" + row.reservationNumber,
    row.occasion, row.note, siteName(row.site)].join(" "));
  return query.split(" ").every(part => text.includes(part));
}

export function searchBookings(rows: Reservation[], s: ServiceSearch) {
  if (searchError(s)) return [];
  const query = searchText(s.query);
  return rows.filter(row => (!s.site || row.site === s.site) && (!s.date || row.date === s.date)
    && (!s.status || (s.status === "active" ? isActive(row) : row.status === s.status))
    && (!s.from || row.time >= s.from) && (!s.to || row.time <= s.to)
    && (!s.minimum || row.guests >= Number(s.minimum)) && (!s.maximum || row.guests <= Number(s.maximum))
    && (!s.notes || !!row.note?.trim()) && (!query || searchable(row, query)))
    .sort((a, b) => {
      if (s.sort === "recent") return b.createdAt - a.createdAt || byArrival(a, b);
      if (s.sort === "largest") return b.guests - a.guests || byArrival(a, b);
      if (s.sort === "name") return a.guestName.localeCompare(b.guestName, "nl", { sensitivity: "base" }) || byArrival(a, b);
      return s.sort === "reverse" ? byArrival(b, a) : byArrival(a, b);
    });
}

export function attendance(rows: Reservation[]) {
  const result = { booked: 0, pending: 0, active: 0, inactive: 0, notes: 0, largest: 0 };
  for (const row of rows) {
    if (!isActive(row)) { result.inactive++; continue; }
    result.active++;
    if (row.note?.trim()) result.notes++;
    if (!Number.isSafeInteger(row.guests) || row.guests < 1) continue;
    if (row.status === "pending") result.pending += row.guests;
    else result.booked += row.guests;
    result.largest = Math.max(row.guests, result.largest);
  }
  return result;
}

export function arrivalBands(rows: Reservation[]) {
  const buckets = new Map<string, Reservation[]>();
  for (const row of rows) {
    if (!isActive(row) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)) continue;
    const slot = row.time.slice(0, 3) + (row.time.slice(3) < "30" ? "00" : "30");
    if (!buckets.has(slot)) buckets.set(slot, []);
    buckets.get(slot)!.push(row);
  }
  return [...buckets.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([from, group]) => ({
    from, to: from.slice(0, 3) + (from.endsWith("00") ? "29" : "59"), ...attendance(group),
  }));
}

export function calendarGrid(rows: Reservation[], month: string) {
  const first = month + "-01";
  const offset = (new Date(first + "T00:00Z").getUTCDay() + 6) % 7;
  const size = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  const buckets = new Map<string, Reservation[]>();
  for (const row of rows) {
    if (!buckets.has(row.date)) buckets.set(row.date, []);
    buckets.get(row.date)!.push(row);
  }
  return { offset, days: Array.from({ length: size }, (_, i) => {
    const date = shiftCalendarDate(first, i);
    const group = buckets.get(date) ?? [];
    return { date, count: group.length, ...attendance(group) };
  }) };
}

export function printableRows(rows: Reservation[], nl: boolean) {
  return rows.filter(isActive).sort(byArrival).map(row => {
    const pack = christmasPackage(row);
    return [
      row.date, row.time, siteName(row.site), "RSV-" + row.reservationNumber, String(row.guests),
      row.status === "pending" ? (nl ? "In afwachting" : "Pending") :
        row.status === "arrived" ? (nl ? "Aangekomen" : "Arrived") : (nl ? "Bevestigd" : "Confirmed"),
      pack === "online" ? "Cocktail" : pack === "later" ? (nl ? "Ter plaatse betalen" : "Pay later") : "",
      row.note?.trim() ? (nl ? "Nakijken" : "Check") : "",
    ];
  });
}
