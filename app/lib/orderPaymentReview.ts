import type { Order } from "./types";

export function paymentConflict(order: Pick<Order, "paid" | "paymentStatus">) {
  return order.paid ? ["canceled","expired","failed"].includes(order.paymentStatus ?? "") : order.paymentStatus === "paid";
}

/** Only a receipt number may cross the wire for a mismatched payment.
 * Called after the database has checked the location and every item. */
export function prepareKitchenSnapshot(localOrders: Order[]) {
  const paymentReview: number[] = [];
  const orders = localOrders.filter(order => {
    if (!paymentConflict(order)) return true;
    paymentReview.push(order.orderNumber);
    return false;
  });
  return { orders, paymentReview };
}
