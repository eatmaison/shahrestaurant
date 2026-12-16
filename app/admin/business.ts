import { inAmsterdam } from "../lib/orderOrigin";
import type { Order, Reservation } from "../lib/types";
import { amsterdamDateKey, shiftCalendarDate } from "../lib/adminMetrics";
import { cents } from "./statistics";

export const kitchens = ["tandoor", "eattogo"] as const;
export type Kitchen = typeof kitchens[number];
export type Period = 1 | 7 | 30;
export type TillDay = { day:string; cents:number; receipts:number; adjustments:number };
export type TillReport = { through:string; daily:TillDay[] };

function blankKitchen() {
  return { orders:0, units:0, amount:0, products:new Map<string,{name:string; units:number; amount:number}>() };
}

/** Input is deduplicated and checked by prepareStatistics. Charge the order only once,
 * then attribute individual lines before discounts and delivery to the proper kitchen. */
export function kitchenReport(orders:readonly Order[]) {
  const sources = { tandoor:blankKitchen(), eattogo:blankKitchen() };
  let paid = 0, count = 0, mixed = 0, other = 0;
  for (const order of orders) {
    if (!order.paid || !inAmsterdam(order)) continue;
    paid += cents(order.total);
    count++;
    const used = new Set<Kitchen>();
    for (const item of order.items) {
      const amount = cents(item.price) * item.qty;
      if (item.brand !== "eattogo" && item.brand !== "tandoor") { other += amount; continue; }
      used.add(item.brand);
      const group = sources[item.brand];
      group.amount += amount; group.units += item.qty;
      const key = item.productId || item.name;
      const row = group.products.get(key) ?? { name:item.name, units:0, amount:0 };
      row.amount += amount; row.units += item.qty; group.products.set(key,row);
    }
    if (used.size > 1) mixed++;
    for (const id of used) sources[id].orders++;
  }
  return { sources, paid, count, mixed, other };
}

export function restaurantVisits(reservations:readonly Reservation[], today:string) {
  const visits = reservations.filter(r => r.date === today &&
    ["tandoor","tandoorcompany","thetandoorcompany"].includes(r.site) &&
    ["confirmed","arrived","pending"].includes(r.status));
  const confirmed = visits.filter(r => r.status !== "pending");
  return { guests:confirmed.reduce((n,r)=>n+r.guests,0), bookings:confirmed.length, pending:visits.length-confirmed.length };
}

/** Missing days are not zero-sales days. Do not mix till totals into web receipts. */
export function tillReport(data:TillReport, now:number, days:Period) {
  const end = amsterdamDateKey(now), first = shiftCalendarDate(end, 1-days);
  const known = data.daily.filter(row => row.day <= end && row.day <= data.through).sort((a,b)=>a.day.localeCompare(b.day));
  const selected = known.filter(row => row.day >= first);
  const amount = selected.reduce((n,row)=>n+row.cents,0);
  const receipts = selected.reduce((n,row)=>n+row.receipts,0);
  const adjustments = selected.reduce((n,row)=>n+row.adjustments,0);
  return { selected, amount, receipts, adjustments, last:known.at(-1)?.day,
    average:receipts > 0 ? Math.round(amount / receipts) : null };
}
