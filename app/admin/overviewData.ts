import { amsterdamDateKey, shiftCalendarDate } from "../lib/adminMetrics";
import { uniqueAdminOrders, validOrderAmount } from "../lib/adminOrderQuality";
import { amsterdamDateTime, arrivalUtc } from "../lib/restaurantClock";
import { SITE_ID } from "../lib/data";
import type { Order, Reservation } from "../lib/types";
import { christmasPackage } from "./adminReservations";

export function hasTimestamp(value: number) {
  return Number.isFinite(value) && value > 0 && value <= 8640000000000000;
}

const guests = (rows: Reservation[]) => rows.reduce((total, row) => total + row.guests, 0);
const byTime = (a: Reservation, b: Reservation) => a.time.localeCompare(b.time) || a.reservationNumber - b.reservationNumber;
const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));

function serviceDay(date: string, rows: Reservation[], clock: string | null) {
  const active = rows.filter(row => row.status === "arrived" || row.status === "confirmed" || row.status === "pending").sort(byTime);
  const pending = active.filter(row => row.status === "pending");
  const arrived = active.filter(row => row.status === "arrived");
  const expected = active.filter(row => row.status === "confirmed");
  const upcoming = expected.filter(row => !clock || row.time >= clock);
  const elapsed = expected.filter(row => clock && row.time < clock);
  const nextHour = clock ? upcoming.filter(row => minutes(row.time) < minutes(clock) + 60) : [];
  const hours = new Map<string, number>();
  for (const row of active) {
    if (row.status === "pending") continue;
    const hour = row.time.slice(0, 2) + ":00";
    hours.set(hour, (hours.get(hour) ?? 0) + row.guests);
  }
  const peak = [...hours.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    date, active, upcoming, elapsed, pending, arrived, peak,
    bookedGuests: guests(expected) + guests(arrived), arrivedGuests: guests(arrived),
    nextHourGuests: guests(nextHour), pendingGuests: guests(pending),
    noShows: rows.filter(row => row.status === "no_show").length,
    withNotes: active.filter(row => row.note?.trim()).length,
  };
}

export function diningOverview(reservations: Reservation[], at: number) {
  const [today, clock] = amsterdamDateTime(new Date(at)).split("T");
  const week = Array.from({ length: 7 }, (_, index) => shiftCalendarDate(today, index));
  const byDay = new Map(week.map(day => [day, [] as Reservation[]]));
  const unique = new Map<string, Reservation>();
  let invalid = 0;
  let duplicates = 0;
  for (const row of reservations) {
    if (row.site !== SITE_ID) continue;
    if (row.id && unique.has(row.id)) duplicates++;
    unique.set(row.id || "unnamed-" + unique.size, row);
  }
  const pending: Reservation[] = [];
  for (const row of unique.values()) {
    if (!/^\d{4}-\d\d-\d\d$/.test(row.date) || !Number.isFinite(Date.parse(row.date)) ||
      new Date(row.date).toISOString().slice(0, 10) !== row.date || !/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)
      || !Number.isSafeInteger(row.guests) || row.guests <= 0) {
      invalid++;
      continue;
    }
    byDay.get(row.date)?.push(row);
    if (row.status === "pending" && row.date >= today) pending.push(row);
  }
  const days = week.map(day => serviceDay(day, byDay.get(day)!, day === today ? clock : null));
  const oldest = pending.filter(row => hasTimestamp(row.createdAt) && row.createdAt <= at).sort((a, b) => a.createdAt - b.createdAt)[0];
  return {
    today, clock, days, invalid, duplicates, pending: pending.length, oldest: oldest?.createdAt,
    weekGuests: days.reduce((total, day) => total + day.bookedGuests, 0),
    weekPending: days.reduce((total, day) => total + day.pendingGuests, 0),
  };
}

export type DiningOverview = ReturnType<typeof diningOverview>;
type PaidTotals = { count: number; cents: number };
function addPaid(totals: PaidTotals, row: Order) {
  totals.count++;
  totals.cents += Math.round(row.total * 100);
}

export function ordersOverview(orders: Order[], at: number) {
  const unique = uniqueAdminOrders(orders);
  const today = amsterdamDateKey(at);
  const start = arrivalUtc(today, "00:00").getTime();
  const priorDay = shiftCalendarDate(today, -7);
  const priorStart = arrivalUtc(priorDay, "00:00").getTime();
  const priorEnd = arrivalUtc(shiftCalendarDate(priorDay, 1), "00:00").getTime();
  const clock = amsterdamDateTime(new Date(at)).slice(11);
  const paid = { count: 0, cents: 0 };
  const prior = { count: 0, cents: 0 };
  const queue = { new: 0, preparing: 0, delivery: 0, pickup: 0 };
  let history = false;
  let failed = 0;
  let pickupDue = 0;
  let invoiceDue = 0;
  let badTime = 0;
  let badValue = 0;
  let conflicts = 0;
  let scheduled = 0;
  for (const row of unique) {
    if (!hasTimestamp(row.createdAt) || row.createdAt > at) {
      badTime++;
      continue;
    }
    if (row.createdAt <= priorStart) history = true;
    const valid = validOrderAmount(row.total);
    if (!valid) badValue++;
    const rejected = ["cancelled", "canceled", "expired", "failed"].includes(row.paymentStatus ?? "");
    if (!row.paid && row.paymentStatus === "paid") { conflicts++; continue; }
    if (rejected && row.paid) conflicts++;
    if (rejected) {
      if (!row.paid && row.accountType === "personal" && row.paymentMethod !== "pay_on_pickup" && row.createdAt >= start) failed++;
      continue;
    }
    if (row.paid && valid) {
      if (row.createdAt >= start) addPaid(paid, row);
      // Compare the same Amsterdam wall-clock instant, including seconds, across DST weekends.
      if (row.createdAt >= priorStart && row.createdAt < priorEnd) {
        const time = amsterdamDateTime(new Date(row.createdAt)).slice(11);
        if (time < clock || (time === clock && row.createdAt % 60000 <= at % 60000)) addPaid(prior, row);
      }
    }
    const pickup = row.paymentMethod === "pay_on_pickup";
    if (row.status === "delivered") {
      if (!row.paid && pickup) pickupDue++;
      if (row.accountType === "company" && !row.invoiceSent && !row.paid) invoiceDue++;
    } else if (row.paid || row.accountType === "company" || pickup) {
      if (row.schedule) scheduled++;
      else if (row.status === "delivery" && (pickup || row.fulfillment === "pickup")) queue.pickup++;
      else queue[row.status]++;
    }
  }
  return {
    unique, paid, prior, priorDay, history, queue, scheduled, failed, pickupDue, invoiceDue,
    open: queue.new + queue.preparing + queue.delivery + queue.pickup,
    badTime, badValue, conflicts, duplicates: orders.length - unique.length,
  };
}

export type OrdersOverview = ReturnType<typeof ordersOverview>;

export function serviceSheet(day: DiningOverview["days"][number]) {
  return [
    ["Amsterdam date", "Arrival", "Reservation", "Guests", "Status", "Christmas option", "Check note"],
    ...day.active.map(row => [day.date, row.time, "RSV-" + row.reservationNumber, row.guests, row.status,
      christmasPackage(row) ?? "", row.note?.trim() ? "yes" : "no"]),
  ];
}

export function orderSheet(orders: Order[]) {
  return [
    ["Order", "Customer", "Created (UTC)", "Status", "Total EUR", "Paid", "Payment status", "Fulfilment"],
    ...orders.map(row => [row.orderNumber, row.customerName,
      hasTimestamp(row.createdAt) ? new Date(row.createdAt).toISOString() : "", row.status,
      validOrderAmount(row.total) ? row.total.toFixed(2) : "", row.paid ? "yes" : "no", row.paymentStatus, row.fulfillment]),
  ];
}
