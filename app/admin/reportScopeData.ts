import { validOrderAmount, uniqueAdminOrders } from "../lib/adminOrderQuality";
import type { Order } from "../lib/types";
import { belongsHere, paymentConflict, type Desk } from "./shift";

// The website that took a receipt and the kitchens that prepared its items
// are different dimensions. A mixed receipt still has just one origin.
export type ReportGroup = "all" | "restaurant" | "toGo" | "delivery" | "pickup" | "other";

export function reportGroup(order: Order, desk: Desk): Exclude<ReportGroup, "all"> {
  if (desk === "restaurant") return order.shopLocation === "amsterdam" ? "toGo" : "restaurant";
  return order.fulfillment === "pickup" || order.fulfillment === "delivery" ? order.fulfillment : "other";
}

export function selectOrders(orders: readonly Order[], desk: Desk | null, group: ReportGroup = "all") {
  if (!desk) return [];
  const local = uniqueAdminOrders(orders.filter(order => belongsHere(order, desk)));
  return group === "all" ? local : local.filter(order => reportGroup(order, desk) === group);
}

export function reportTotals(orders: readonly Order[], desk: Desk, matches: (at: number) => boolean) {
  const groups: ReportGroup[] = desk === "restaurant" ? ["all", "restaurant", "toGo"] : ["all", "pickup", "delivery", "other"];
  const totals = groups.map(key => ({ key, count: 0, paid: 0, outstanding: 0, cents: 0, openCents: 0 }));
  for (const order of selectOrders(orders, desk)) {
    if (paymentConflict(order) || (!order.paid && order.accountType !== "company") || !validOrderAmount(order.total) ||
      !Number.isFinite(order.createdAt) || order.createdAt <= 0 || !matches(order.createdAt)) continue;
    const group = reportGroup(order, desk);
    const cents = Math.round(order.total * 100);
    for (const row of totals) {
      if (row.key !== "all" && row.key !== group) continue;
      row.count++;
      if (order.paid) { row.paid++; row.cents += cents; }
      else { row.outstanding++; row.openCents += cents; }
    }
  }
  return totals;
}
