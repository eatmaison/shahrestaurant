import { SITE_ID, formatOrderNumber } from "../lib/data";
import { pick3 } from "../lib/locale";
import { isPersonalReservation } from "../lib/reservationOwnership";
import type { Lang, Order, Reservation, Review, User } from "../lib/types";

const locales = { nl: "nl-NL", en: "en-GB", ru: "ru-RU" };
const dates = new Map<string, Intl.DateTimeFormat>();

/** Date-only reservations are civil dates in Amsterdam, independent of the guest's timezone. */
export function localDate(value: string | number, lang: Lang, withTime = false) {
  const key = lang + withTime;
  const date = new Date(typeof value === "number" ? value : value + "T12:00:00Z");
  if (!Number.isFinite(date.getTime())) return "—";
  if (!dates.has(key)) dates.set(key, new Intl.DateTimeFormat(locales[lang], {
    timeZone: "Europe/Amsterdam", dateStyle: withTime ? "medium" : "full",
    timeStyle: withTime ? "short" : undefined, hourCycle: "h23",
  }));
  return dates.get(key)!.format(date);
}

const slot = (r: Reservation) => r.date + "T" + r.time;
export function guestVisits(rows: Reservation[], user: User, now: string) {
  const upcoming: Reservation[] = [];
  const archive: Reservation[] = [];
  for (const row of rows) {
    if (row.site !== SITE_ID || !isPersonalReservation(row, user)) continue;
    if ((row.status === "pending" || row.status === "confirmed") && slot(row) >= now) upcoming.push(row);
    else archive.push(row);
  }
  upcoming.sort((a, b) => slot(a).localeCompare(slot(b)));
  archive.sort((a, b) => slot(b).localeCompare(slot(a)));
  return { upcoming, archive };
}

export function personalOrders(orders: Order[], userId: string) {
  return orders.filter(order => order.userId === userId);
}

export function personalReviews(reviews: Review[], userId: string) {
  const byOrder = new Map<string, Review>();
  for (const review of reviews) if (review.orderId && review.userId === userId) byOrder.set(review.orderId, review);
  return byOrder;
}

export type OrderFilter = "all" | "active" | "finished" | "payment" | "unreviewed";
export type OrderSort = "latest" | "oldest" | "largest";
export type Method = "all" | Order["fulfillment"];

const unsuccessful = (o: Order) => !o.paid && ["canceled", "failed", "expired"].includes(o.paymentStatus ?? "");
export function isActiveOrder(order: Order) {
  return order.status !== "delivered" && !unsuccessful(order)
    && (order.paid || order.accountType === "company" || order.paymentMethod === "pay_on_pickup");
}

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function filterOrders(orders: Order[], reviews: Map<string, Review>, query: string, method: Method, filter: OrderFilter, sort: OrderSort) {
  const terms = normalize(query).split(" ").filter(Boolean);
  return orders.filter(order => {
    if (method !== "all" && order.fulfillment !== method) return false;
    if (filter === "active" && !isActiveOrder(order)) return false;
    if (filter === "finished" && order.status !== "delivered") return false;
    if (filter === "payment" && (order.paid || order.paymentMethod === "pay_on_pickup" || order.accountType === "company")) return false;
    if (filter === "unreviewed" && (order.status !== "delivered" || reviews.has(order.id))) return false;
    if (!terms.length) return true;
    const haystack = normalize([formatOrderNumber(order.orderNumber), ...order.items.flatMap(i => [i.name, i.sideLabel])].join(" "));
    return terms.every(term => haystack.includes(term));
  }).sort((a, b) => {
    if (sort === "largest" && a.total !== b.total) return b.total - a.total;
    return sort === "oldest" ? a.createdAt - b.createdAt : b.createdAt - a.createdAt;
  });
}

export function guestPayment(order: Order, lang: Lang) {
  if (order.paid) return pick3(lang, "Betaald", "Paid", "Оплачено");
  if (order.paymentMethod === "pay_on_pickup") return pick3(lang, "Betalen bij afhalen", "Pay on pickup", "Оплата при получении");
  if (order.accountType === "company") return order.invoiceSent
    ? pick3(lang, "Factuur verzonden", "Invoice sent", "Счёт отправлен")
    : pick3(lang, "Op factuur", "By invoice", "По счёту");
  switch (order.paymentStatus) {
    case "failed": return pick3(lang, "Betaling mislukt", "Payment failed", "Ошибка оплаты");
    case "canceled": return pick3(lang, "Betaling geannuleerd", "Payment cancelled", "Оплата отменена");
    case "expired": return pick3(lang, "Betaling verlopen", "Payment expired", "Срок оплаты истёк");
    case "pending":
    case "authorized": return pick3(lang, "Betaling in behandeling", "Payment pending", "Ожидается подтверждение оплаты");
    default: return pick3(lang, "Betaling open", "Unpaid", "Не оплачено");
  }
}
