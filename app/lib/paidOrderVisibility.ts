import type { Order } from "./types";

/** The server marks reconciled, manually settled, and covered zero-total orders
 * as paid. Status strings and amounts alone do not prove settlement. */
export function isPaidOrder(order: Pick<Order, "paid">): boolean {
  return order.paid === true;
}

export function paidPersonalOrders(orders: readonly Order[]): Order[] {
  return orders.filter(order => order.accountType !== "company" && isPaidOrder(order));
}

export function pickupPaymentsDue(orders: readonly Order[]): Order[] {
  return orders.filter(order => order.accountType !== "company" && !isPaidOrder(order)
    && order.paymentMethod === "pay_on_pickup"
    && !["failed", "expired", "canceled"].includes(order.paymentStatus ?? ""));
}
