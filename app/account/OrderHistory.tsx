import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FaStar } from "react-icons/fa6";
import { useLang, useStore } from "../providers";
import { OrderTotals } from "../components/OrderTotals";
import { formatOrderNumber, ORDER_STATUS_FLOW } from "../lib/data";
import { pick3, PUBLIC_PATHS } from "../lib/locale";
import { formatEuro } from "../lib/money";
import type { Order, OrderStatus, Review } from "../lib/types";
import { filterOrders, guestPayment, isActiveOrder, localDate, personalOrders, personalReviews,
  type Method, type OrderFilter, type OrderSort } from "./activity";
import styles from "./dashboard.module.css";

type Draft = { rating: number; text: string };

function OrderReview({ review, draft, busy, onEdit, onSave, error }: {
  review?: Review; draft: Draft; busy: boolean; error: boolean; onEdit: (value: Draft) => void; onSave: () => void;
}) {
  const { t, lang } = useLang();
  if (review) return <div className={styles.feedback}>
    <strong>{t.reviews.reviewed} · {review.rating}/5</strong>
    {review.text && <p>{review.text}</p>}
  </div>;
  return <details className={styles.fold}>
    <summary>{t.reviews.leaveReview}</summary>
    <div className={styles.feedback}>
      <div role="group" aria-label={t.reviews.yourRating}>
        <p>{t.reviews.yourRating} · {draft.rating}/5</p>
        <div className={styles.stars}>
          {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" disabled={busy}
            onClick={() => onEdit({ ...draft, rating: n })} aria-pressed={draft.rating === n}
            aria-label={`${n}/5`} data-lit={n <= draft.rating}>
            <FaStar aria-hidden="true" />
          </button>)}
        </div>
      </div>
      <label>{pick3(lang, "Uw ervaring", "Your experience", "Ваши впечатления")}
        <textarea maxLength={500} disabled={busy} value={draft.text} rows={3}
          onChange={event => onEdit({ ...draft, text: event.target.value })} placeholder={t.reviews.placeholder} />
      </label>
      <p className={styles.detail}>{draft.text.length}/500</p>
      {error && <p role="alert">{pick3(lang, "Verzenden mislukt. Uw tekst staat hierboven.",
        "Couldn’t send your review. Your text is still above.", "Отправить отзыв не удалось. Текст остался в форме.")}</p>}
      <button type="button" disabled={busy} aria-busy={busy} onClick={onSave} className={styles.primary}>{t.reviews.submit}</button>
    </div>
  </details>;
}

function Receipt({ order, feedback }: { order: Order; feedback: React.ReactNode }) {
  const { t, lang } = useLang();
  const pickup = order.fulfillment === "pickup";
  const progress = isActiveOrder(order) || order.status === "delivered";
  const status: Record<OrderStatus, string> = {
    new: t.fulfillment.statusNew, preparing: t.fulfillment.statusPreparing,
    delivery: pickup ? pick3(lang, "Klaar voor afhalen", "Ready for pickup", "Можно забрать") : t.fulfillment.statusDelivery,
    delivered: pickup ? pick3(lang, "Afgehaald", "Collected", "Заказ выдан") : t.fulfillment.statusDelivered,
  };
  const quantity = order.items.reduce((sum, item) => sum + item.qty, 0);
  const number = formatOrderNumber(order.orderNumber);
  return <li className={styles.receipt}>
    <details>
      <summary>
        <span className={styles.receiptSummary}>
          <span>
            <strong>{number}</strong>
            <span className={styles.detail}>{localDate(order.createdAt, lang, true)} · Amsterdam</span>
          </span>
          <strong className={styles.amount}>{formatEuro(order.total, lang)}</strong>
          <span className={styles.line}>
            <span>{pickup ? t.order.methodPickup : t.order.methodDelivery}</span>
            {progress && <span className={styles.badge}>{status[order.status]}</span>}
            <span>{guestPayment(order, lang)}</span>
          </span>
          {order.schedule && <span className={styles.schedule}>
            {order.schedule.type === "workdays" ? t.schedule.everyWorkday : order.schedule.date && localDate(order.schedule.date, lang)}
            {" · "}{order.schedule.time} · Amsterdam
          </span>}
        </span>
      </summary>
      <div className={styles.receiptBody}>
        {progress && <ol className={styles.tracker} aria-label={t.fulfillment.trackOrder}>
          {ORDER_STATUS_FLOW.map((step, index) => <li key={step} data-reached={index <= ORDER_STATUS_FLOW.indexOf(order.status)}
            aria-current={step === order.status ? "step" : undefined}>{status[step]}</li>)}
        </ol>}
        <h3>{pick3(lang, "Bestelde items", "Items ordered", "Состав заказа")} · {quantity}</h3>
        <ul className={styles.items}>
          {order.items.map((item, index) => <li key={index}>
            <b>{item.qty} ×</b>
            <span>{item.name}{item.sideLabel && <small className={styles.detail}>{item.sideLabel}</small>}</span>
            <span>{formatEuro(item.price, lang)} {pick3(lang, "p.st.", "each", "за шт.")}</span>
          </li>)}
        </ul>
        <OrderTotals order={order} />
        {progress && order.pointsEarned > 0 && <p className={styles.detail}>{pick3(lang, "Punten verdiend", "Points earned", "Начислено баллов")} · {order.pointsEarned}</p>}
        {feedback}
      </div>
    </details>
  </li>;
}

export function OrderHistory({ userId }: { userId: string }) {
  const { t, lang } = useLang();
  const { orders, reviews, addReview, catalogStatus } = useStore();
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState<Method>("all");
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [sort, setSort] = useState<OrderSort>("latest");
  const [limit, setLimit] = useState(6);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const reviewLock = useRef(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const mine = useMemo(() => personalOrders(orders, userId), [orders, userId]);
  const byOrder = useMemo(() => personalReviews(reviews, userId), [reviews, userId]);
  const results = useMemo(() => filterOrders(mine, byOrder, query, method, filter, sort),
    [mine, byOrder, query, method, filter, sort]);
  const filtered = query !== "" || method !== "all" || filter !== "all" || sort !== "latest";
  function reset() {
    setQuery(""); setMethod("all"); setFilter("all"); setSort("latest"); setLimit(6);
    search.current?.focus();
  }
  async function saveReview(orderId: string, draft: Draft) {
    if (reviewLock.current) return;
    reviewLock.current = true;
    setBusy(orderId);
    setFailed(null);
    try {
      const result = await addReview({ orderId, rating: draft.rating, text: draft.text });
      if (!result.ok) setFailed(orderId);
      else setDrafts(current => { const next = { ...current }; delete next[orderId]; return next; });
    } catch { setFailed(orderId); }
    finally { reviewLock.current = false; setBusy(null); }
  }
  return <section className={styles.panel} id="account-orders" aria-labelledby="orders-title" tabIndex={-1}>
    <div className={styles.heading}>
      <h2 id="orders-title">{pick3(lang, "Mijn bestellingen", "My orders", "Мои заказы")}</h2>
      <Link prefetch={false} href={PUBLIC_PATHS.menu[lang]!} className={styles.primary}>
        {pick3(lang, "Bekijk de menukaart", "Browse menu", "Посмотреть меню")}
      </Link>
    </div>
    {!mine.length ? catalogStatus === "ready" && <p className={styles.detail}>
      {pick3(lang, "Nog geen bestellingen bij dit account.", "No orders on this account yet.", "На этом аккаунте ещё нет заказов.")}
    </p> : <>
      <div className={styles.filters}>
        <label>{pick3(lang, "Zoek op nummer of gerecht", "Order number or dish", "Номер заказа или блюдо")}
          <input type="search" autoComplete="off" ref={search} value={query} placeholder={pick3(lang, "Zoeken", "Search", "Поиск")}
            onChange={e => { setQuery(e.target.value); setLimit(6); }} />
        </label>
        <label>{pick3(lang, "Bestelwijze", "Order method", "Получение")}
          <select value={method} onChange={e => { setMethod(e.target.value as Method); setLimit(6); }}>
            <option value="all">{pick3(lang, "Alle", "All", "Все")}</option>
            <option value="pickup">{t.order.methodPickup}</option>
            <option value="delivery">{t.order.methodDelivery}</option>
          </select>
        </label>
        <label>{t.fulfillment.statusTitle}
          <select value={filter} onChange={e => { setFilter(e.target.value as OrderFilter); setLimit(6); }}>
            <option value="all">{pick3(lang, "Alle", "All", "Все")}</option>
            <option value="active">{pick3(lang, "Lopend", "In progress", "В работе")}</option>
            <option value="finished">{t.fulfillment.completed}</option>
            <option value="payment">{pick3(lang, "Online niet betaald", "Online unpaid", "Онлайн не оплачено")}</option>
            <option value="unreviewed">{pick3(lang, "Nog geen review", "Awaiting review", "Без отзыва")}</option>
          </select>
        </label>
        <label>{pick3(lang, "Sorteren", "Sort", "Сортировка")}
          <select value={sort} onChange={e => { setSort(e.target.value as OrderSort); setLimit(6); }}>
            <option value="latest">{pick3(lang, "Nieuwste eerst", "Newest first", "Сначала новые")}</option>
            <option value="oldest">{pick3(lang, "Oudste eerst", "Oldest first", "Сначала старые")}</option>
            <option value="largest">{pick3(lang, "Hoogste bedrag", "Highest total", "Сначала дорогие")}</option>
          </select>
        </label>
      </div>
      <div className={styles.links}>
        <p role="status">{results.length
          ? pick3(lang, `${Math.min(limit, results.length)} van ${results.length} getoond`, `Showing ${Math.min(limit, results.length)} of ${results.length}`, `Показано ${Math.min(limit, results.length)} из ${results.length}`)
          : pick3(lang, "Geen resultaten voor deze selectie.", "No matching orders.", "Заказов не найдено.")}</p>
        {filtered && <button type="button" className={styles.textButton} onClick={reset}>
          {pick3(lang, "Filters wissen", "Reset filters", "Сбросить фильтры")}
        </button>}
      </div>
      <ul id="account-order-list" className={styles.orders}>
        {results.slice(0, limit).map(order => {
          const draft = drafts[order.id] ?? { text: "", rating: 5 };
          return <Receipt order={order} key={order.id} feedback={<OrderReview review={byOrder.get(order.id)}
            draft={draft} busy={busy !== null} error={failed === order.id}
            onEdit={value => setDrafts(current => ({ ...current, [order.id]: value }))}
            onSave={() => void saveReview(order.id, draft)} />} />;
        })}
      </ul>
      {results.length > 6 && <div className={styles.links}>
        {results.length > limit && <button type="button" className={styles.action} aria-controls="account-order-list" onClick={() => {
          setLimit(n => n + 6);
          requestAnimationFrame(() => document.querySelectorAll<HTMLElement>("#account-order-list > li > details > summary")[limit]?.focus());
        }}>{pick3(lang, "Meer bestellingen", "Show more orders", "Ещё заказы")}</button>}
        {limit > 6 && <button type="button" className={styles.textButton} onClick={() => {
          setLimit(6); document.getElementById("account-orders")?.focus();
        }}>{pick3(lang, "Minder tonen", "Show fewer", "Свернуть")}</button>}
      </div>}
    </>}
  </section>;
}
