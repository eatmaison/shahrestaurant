import type { Order } from "./types";

/** Additional client check. SQL, including write predicates, is authoritative. */
export function inAmsterdam(order: Pick<Order, "shopLocation">): boolean {
  return order.shopLocation === undefined || order.shopLocation === "amsterdam";
}

export function restaurantReceipt(receipt: {
  shopLocation?: unknown;
  items?: ReadonlyArray<{ brand?: string; productId?: string }>;
}) {
  return receipt.shopLocation == null && Array.isArray(receipt.items) && receipt.items.length > 0 &&
    receipt.items.every(item => (item.brand === "tandoor" || item.brand === "eattogo") &&
      typeof item.productId === "string" && item.productId.trim().length > 0 && !/^(?:bogo-free:|menu-(?:upgrade|fries|drink):)?(?:utrecht[-:]|ams:|v5-|stg-)/i.test(item.productId));
}
