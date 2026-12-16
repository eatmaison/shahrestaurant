/**
 * Shared Shah database. SQL fragments only use fixed aliases and constants.
 * Restaurant receipts predate shop_location. A null value alone is not
 * evidence of a Shah order. A tagged To Go receipt must belong to Amsterdam.
 * No guess from postcodes, browser cookies, customer identity or payment state.
 */
const location = "(to_jsonb(o)->>'shop_location')";
const shahItems = `EXISTS (
    SELECT 1 FROM order_items i WHERE i.order_id = o.id AND i.brand IN ('tandoor','eattogo')
  ) AND NOT EXISTS (
    SELECT 1 FROM order_items i WHERE i.order_id = o.id AND (
      i.brand IS NULL OR i.brand NOT IN ('tandoor','eattogo')
      OR NULLIF(BTRIM(i.product_id), '') IS NULL
      OR i.product_id ~* '^(bogo-free:|menu-(upgrade|fries|drink):)?(utrecht[-:]|v5-|stg-)'
      OR ((${location} IS NULL OR i.brand <> 'eattogo') AND i.product_id ~* '^(bogo-free:|menu-(upgrade|fries|drink):)?ams:')
    )
  )`;

// Used for staff reads, mutations, guest attribution and order-linked reviews.
// The official staff filter is by shop. The individual kitchen is a line attribute.
export const amsterdamOrderSQL = `(
  (${location} = 'amsterdam' OR ${location} IS NULL) AND ${shahItems}
)`;

// A Restaurant webhook must not process a To Go transaction, even in Amsterdam.
export const restaurantPaymentSQL = `(${location} IS NULL AND ${shahItems})`;

export class OrderUnavailable extends Error {
  constructor() { super("Order unavailable in this workspace"); }
}

/** Recheck the latest payment at the actual write, including a stale terminal.
 * These predicates use only static aliases. Old Restaurant rows can predate payment_method. */
export function kitchenEligibleSQL(alias: "o" | "orders") {
  return `(
    (${alias}.paid OR ${alias}.account_type = 'company' OR to_jsonb(${alias})->>'payment_method' = 'pay_on_pickup')
    AND NOT EXISTS (
      SELECT 1 FROM (
        SELECT p.status FROM payments p WHERE p.order_id = ${alias}.id AND p.kind = 'order'
        ORDER BY p.created_at DESC LIMIT 1
      ) latest
      WHERE (NOT ${alias}.paid AND latest.status = 'paid')
        OR ((${alias}.paid OR ${alias}.account_type <> 'company') AND latest.status IN ('failed', 'canceled', 'expired'))
    )
  )`;
}
