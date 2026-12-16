import type { Order } from "../lib/types";
import { paymentConflict } from "../lib/orderPaymentReview";
export { paymentConflict } from "../lib/orderPaymentReview";
import { makeRangeCheck } from "../lib/adminMetrics";
import { uniqueAdminOrders, validOrderAmount } from "../lib/adminOrderQuality";
import { arrivalUtc } from "../lib/restaurantClock";

export type Desk = "restaurant" | "amsterdam" | "utrecht";
export type Stage = "new" | "preparing" | "delivery" | "planned" | "delivered";
export type Queue = Stage | "all" | "paid" | "due";
type Channel = "restaurant" | "toGo";

export function belongsHere(order: Order, desk: Desk) {
  return desk === "restaurant" ? order.shopLocation === undefined || order.shopLocation === "amsterdam"
    : order.shopLocation === desk;
}

function committed(order: Order) {
  return order.paid === true || order.accountType === "company" ||
    (order.paymentMethod === "pay_on_pickup" && !["failed","canceled","expired"].includes(order.paymentStatus ?? ""));
}

export function kitchenOrders(orders: readonly Order[], desk: Desk | null) {
  const local = desk ? uniqueAdminOrders(orders.filter(o => belongsHere(o, desk))) : [];
  const held: Order[] = [], ready: Order[] = [];
  for (const order of local) {
    if (paymentConflict(order)) held.push(order);
    else if (committed(order)) ready.push(order);
  }
  return { held, ready };
}

function getSchedule(order: Order): number | "workdays" | "invalid" | null {
  const slot = order.schedule;
  if (!slot) return null;
  if (slot.type === "workdays" && /^([01]\d|2[0-3]):[0-5]\d$/.test(slot.time)) return "workdays";
  try { return arrivalUtc(slot.date ?? "", slot.time).getTime(); }
  catch { return "invalid"; }
}

const priority = { new:0, preparing:1, delivery:2, planned:3, delivered:4 };
export function shiftSnapshot(orders: readonly Order[], desk: Desk, now: number) {
  const today = makeRangeCheck({ preset:"today" }, now);
  const counts = { all:0, new:0, preparing:0, delivery:0, planned:0, delivered:0, due:0, paid:0 };
  let paidCents = 0, dueCents = 0, invalid = 0;
  const { held, ready } = kitchenOrders(orders, desk);
  const sorted = ready
    .flatMap(order => {
      if (!order.id || order.createdAt <= 0 || !Number.isFinite(new Date(order.createdAt).getTime()) || !validOrderAmount(order.total) || order.createdAt > now ||
          !Object.hasOwn(priority, order.status)) {
        invalid++;
        return [];
      }
      const schedule = getSchedule(order);
      const planned = schedule === "workdays" || (typeof schedule === "number" && schedule > now);
      const stage: Stage = order.status === "new" && planned ? "planned" : order.status;
      const due = !order.paid;
      const paid = order.paid && today(order.createdAt);
      const cents = Math.round(order.total * 100);
      counts.all++;
      counts[stage]++;
      if (paid) { counts.paid++; paidCents += cents; }
      if (due) { counts.due++; dueCents += cents; }
      const channel: Channel = order.shopLocation ? "toGo" : "restaurant";
      const rank = priority[stage] + (stage === "delivered" && !due ? 1 : 0);
      // A scheduled ticket doesn't age from the day on which the booking was made.
      const sortAt = stage === "delivered" ? -order.createdAt : typeof schedule === "number" ? schedule
        : schedule === "workdays" ? Number.MAX_SAFE_INTEGER : order.createdAt;
      return [{ order, stage, schedule, channel, due, paid, rank, sortAt }];
    }).sort((a,b) => a.rank-b.rank || a.sortAt-b.sortAt || a.order.id.localeCompare(b.order.id));
  return { sorted, counts, paidCents, dueCents, invalid, held };
}

export type Ticket = ReturnType<typeof shiftSnapshot>["sorted"][number];

export function inQueue(ticket: Ticket, queue: Queue) {
  if (queue === "all") return true;
  if (queue === "paid" || queue === "due") return ticket[queue];
  return queue === ticket.stage;
}

export function kitchenName(order: Order) {
  const toGo = order.items.some(item => item.brand === "eattogo");
  const dine = order.items.some(item => item.brand === "tandoor");
  if (toGo && dine) return "To Go + Restaurant";
  if (dine) return "Restaurant";
  if (toGo) return "To Go";
  return "—";
}
