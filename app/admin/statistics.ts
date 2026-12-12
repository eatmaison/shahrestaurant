import { amsterdamDateKey, makeRangeCheck, rangeFilterError, shiftCalendarDate, type RangeFilter } from "../lib/adminMetrics";
import { rangeBounds } from "../lib/adminComparison";
import { amsterdamDateTime } from "../lib/restaurantClock";
import { isBookedOrder } from "../lib/adminCustomerMetrics";
import { uniqueAdminOrders, validOrderAmount, validOrderItem } from "../lib/adminOrderQuality";
import type { Order, Product } from "../lib/types";

export type Language = "en" | "nl";
export type Grouping = "day" | "week" | "month";
export type Comparison = "previous" | "weekday";
export type SalesDay = { date: string; end: string; revenue: number; orders: number; paid: number; unpaid: number; paidOrders: number };
export const cents = (value: number) => Math.round(value * 100);
const blank = (date: string): SalesDay => ({ date, end: date, revenue: 0, orders: 0, paid: 0, unpaid: 0, paidOrders: 0 });
const weekday = (date: string) => (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7;

export function prepareStatistics(orders: readonly Order[], now: number) {
  const unique = uniqueAdminOrders(orders);
  const audit = { duplicates: orders.length - unique.length, invalidDates: 0, future: 0, invalidAmounts: 0,
    invalidItems: 0, noItems: 0, conflictingPayments: 0, missingId: 0 };
  const clean: Order[] = [];
  let earliest = Infinity;
  for (const order of unique) {
    const badDate = !Number.isFinite(order.createdAt) || order.createdAt <= 0 || !Number.isFinite(new Date(order.createdAt).getTime());
    const badAmount = !validOrderAmount(order.total);
    const conflict = (order.paid && ["canceled", "expired", "failed"].includes(order.paymentStatus ?? "")) ||
      (!order.paid && order.paymentStatus === "paid");
    if (badDate) audit.invalidDates++;
    else if (order.createdAt > now) audit.future++;
    if (badAmount) audit.invalidAmounts++;
    if (conflict) audit.conflictingPayments++;
    if (!order.id) audit.missingId++;
    const rows = Array.isArray(order.items) ? order.items : [];
    const items = rows.filter(row => row && validOrderItem(row));
    audit.invalidItems += rows.length - items.length;
    if (!items.length) audit.noItems++;
    if (badDate || badAmount || conflict || order.createdAt > now) continue;
    earliest = Math.min(earliest, order.createdAt);
    clean.push(items.length === order.items?.length ? order : { ...order, items });
  }
  return { clean, audit, firstDate: Number.isFinite(earliest) ? amsterdamDateKey(earliest) : undefined };
}

export function quickRange(key: "yesterday" | "completeWeek" | "month" | "year", now: number): RangeFilter {
  const today = amsterdamDateKey(now), yesterday = shiftCalendarDate(today, -1);
  if (key === "month") return { preset: "date", startDate: today.slice(0, 8) + "01", endDate: today };
  if (key === "year") return { preset: "date", startDate: today.slice(0, 5) + "01-01", endDate: today };
  return { preset: "date", startDate: key === "completeWeek" ? shiftCalendarDate(today, -7) : yesterday, endDate: yesterday };
}

export function comparisonWindow(range: RangeFilter, now: number, mode: Comparison) {
  const bounds = rangeBounds(range, now);
  if (!bounds || bounds.start < "1970-01-01") return;
  const offset = mode === "weekday" ? Math.ceil(bounds.days / 7) * 7 : bounds.days;
  const startDate = shiftCalendarDate(bounds.start, -offset), endDate = shiftCalendarDate(bounds.end, -offset);
  const within = makeRangeCheck({ preset: "date", startDate, endDate }, now);
  const today = amsterdamDateTime(new Date(now));
  const until = bounds.end === today.slice(0, 10) ? today.slice(11) : undefined;
  // Compare local clock values, not a fixed multiple of 24 hours across DST transitions.
  const matches = (time: number) => {
    if (!within(time)) return false;
    if (!until) return true;
    const local = amsterdamDateTime(new Date(time)), end = endDate + "T" + until;
    return local < end || (local === end && time % 60000 <= now % 60000);
  };
  return { startDate, endDate, until, matches };
}

export function totals(orders: readonly Order[]) {
  let paid = 0, unpaid = 0, sent = 0, paidOrders = 0, count = 0;
  const amounts: number[] = [];
  for (const order of orders) {
    if (!isBookedOrder(order)) continue;
    const amount = cents(order.total);
    count++;
    amounts.push(amount);
    if (order.paid) { paid += amount; paidOrders++; }
    else { unpaid += amount; if (order.invoiceSent) sent += amount; }
  }
  amounts.sort((a, b) => a - b);
  const mid = Math.floor(count / 2);
  const median = count ? (amounts[mid] + amounts[Math.floor((count - 1) / 2)]) / 200 : undefined;
  return { paid: paid / 100, unpaid: unpaid / 100, invoiced: sent / 100, toInvoice: (unpaid - sent) / 100, paidOrders, count, median,
    value: (paid + unpaid) / 100, average: count ? (paid + unpaid) / 100 / count : undefined, excluded: orders.length - count };
}

export function statisticsForRange(data: ReturnType<typeof prepareStatistics>, range: RangeFilter, now: number, mode: Comparison) {
  // A typed year can briefly be centuries old. Avoid constructing huge day arrays while editing.
  if (rangeFilterError(range, now) || (range.preset === "date" && range.startDate! < "1970-01-01")) return;
  const check = makeRangeCheck(range, now);
  const matches = (time: number) => time > 0 && check(time);
  const selected = data.clean.filter(order => matches(order.createdAt));
  const booked = selected.filter(isBookedOrder);
  const bounds = rangeBounds(range, now);
  const today = amsterdamDateKey(now), start = bounds?.start ?? data.firstDate, end = bounds?.end ?? today;
  const days = new Map<string, SalesDay>();
  if (start) for (let date = start; date <= end; date = shiftCalendarDate(date, 1)) days.set(date, blank(date));
  const channels = new Map<string, { count: number; cents: number }>();
  const byHour = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0, cents: 0 }));
  for (const order of booked) {
    const local = amsterdamDateTime(new Date(order.createdAt));
    const day = days.get(local.slice(0, 10))!, amount = cents(order.total);
    day.revenue += amount; day.orders++;
    if (order.paid) { day.paid += amount; day.paidOrders++; } else day.unpaid += amount;
    const key = ["delivery", "pickup"].includes(order.fulfillment) ? order.fulfillment : "unknown";
    const channel = channels.get(key) ?? { count: 0, cents: 0 };
    channel.count++; channel.cents += amount; channels.set(key, channel);
    const hour = byHour[Number(local.slice(11, 13))];
    hour.count++; hour.cents += amount;
  }
  const daily = [...days.values()].map(day => ({ ...day, revenue: day.revenue / 100, paid: day.paid / 100, unpaid: day.unpaid / 100 }));
  const weekdays = Array.from({ length: 7 }, (_, index) => ({ index, count: 0, days: 0, cents: 0 }));
  for (const day of daily) {
    if (day.date === today || !data.firstDate || day.date < data.firstDate) continue;
    const bin = weekdays[weekday(day.date)];
    bin.count += day.orders; bin.days++; bin.cents += cents(day.revenue);
  }
  const previous = comparisonWindow(range, now, mode);
  const prior = previous ? totals(data.clean.filter(order => previous.matches(order.createdAt))) : undefined;
  return { daily, booked, weekdays, byHour, channels: [...channels].sort((a, b) => b[1].count - a[1].count),
    matches, previous, prior, current: totals(selected), today, end, start,
    observedStart: data.firstDate, activeDays: daily.filter(row => row.orders).length };
}

export type Statistics = NonNullable<ReturnType<typeof statisticsForRange>>;

/** Group only dates actually in the selection, including partial weeks and months. */
export function groupDays(days: readonly SalesDay[], mode: Grouping) {
  if (mode === "day") return days;
  const buckets = new Map<string, SalesDay>();
  for (const day of days) {
    const key = mode === "month" ? day.date.slice(0, 7) : shiftCalendarDate(day.date, -weekday(day.date));
    const bucket = buckets.get(key) ?? blank(day.date);
    bucket.end = day.end; bucket.paid += cents(day.paid); bucket.unpaid += cents(day.unpaid);
    bucket.orders += day.orders; bucket.paidOrders += day.paidOrders;
    buckets.set(key, bucket);
  }
  return [...buckets.values()].map(b => ({ ...b, paid: b.paid / 100, unpaid: b.unpaid / 100, revenue: (b.paid + b.unpaid) / 100 }));
}

export function itemPerformance(orders: readonly Order[], products: readonly Product[], site: string, shahOnly: boolean) {
  const catalogue = new Map(products.map(product => [product.id, product.category]));
  const categories = new Map<string, number>();
  const productsById = new Map<string, { name: string; quantity: number; gross: number; baskets: number; at: number }>();
  let gross = 0, shahGross = 0, units = 0, mixed = 0, fallback = 0;
  for (const order of orders) {
    const seen = new Set<string>();
    const hasShah = order.items.some(row => row.brand === site);
    if (hasShah && order.items.some(row => row.brand !== site)) mixed++;
    for (const row of order.items) {
      const amount = cents(row.price) * row.qty;
      if (row.brand === site) shahGross += amount;
      else if (shahOnly) continue;
      const category = row.category?.trim() || catalogue.get(row.productId)?.trim() || "";
      if (!row.category?.trim()) fallback++;
      categories.set(category, (categories.get(category) ?? 0) + amount);
      gross += amount; units += row.qty;
      const id = row.productId;
      const product = productsById.get(id) ?? { name: row.name, quantity: 0, gross: 0, baskets: 0, at: 0 };
      product.quantity += row.qty; product.gross += amount;
      if (!seen.has(id)) { product.baskets++; seen.add(id); }
      if (order.createdAt >= product.at) { product.name = row.name; product.at = order.createdAt; }
      productsById.set(id, product);
    }
  }
  return { gross: gross / 100, shahGross: shahGross / 100, units, mixed, fallback,
    categories: [...categories].map(([name, amount]) => ({ name, gross: amount / 100 })).sort((a, b) => b.gross - a.gross || a.name.localeCompare(b.name)),
    products: [...productsById].map(([id, row]) => ({ id, ...row, gross: row.gross / 100 })) };
}

export type Measure = "revenue" | "paid" | "unpaid";
export function trendPoints(buckets: readonly SalesDay[], basis: Measure, lifetime: boolean) {
  let cumulative = 0;
  return buckets.map(day => {
    cumulative += cents(day.paid);
    return { date: day.date, revenue: lifetime ? cumulative / 100 : day[basis],
      orders: lifetime || basis === "paid" ? day.paidOrders : basis === "unpaid" ? day.orders - day.paidOrders : day.orders };
  });
}
