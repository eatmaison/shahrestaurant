"use client";

import { ShahArrow } from "./ShahArrow";
import { useState } from "react";
import Link from "./LocaleLink";
import { pick3 } from "../lib/locale";
import { useLang } from "../providers";
import { formatOrderNumber } from "../lib/data";
import { formatEuro } from "../lib/money";
import { grillSideLabel } from "../lib/cart";
import type { Order } from "../lib/types";
import { OrderSheet } from "../order/OrderSheet";
import { pickupMap, receiptTime, scheduleLabel } from "../order/checkoutReview";
import ui from "../order/Checkout.module.css";
import { OrderTotals } from "./OrderTotals";

export function OrderConfirmation({ order, onClose }: { order: Order; onClose: () => void }) {
  const { lang, t } = useLang();
  const [copyState, setCopyState] = useState<"copied" | "manual" | null>(null);
  const number = formatOrderNumber(order.orderNumber);
  const pickup = order.fulfillment === "pickup";
  const created = receiptTime(order.createdAt, lang);
  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopyState("copied");
    } catch {
      setCopyState("manual");
    }
  };

  return (
    <OrderSheet titleId="order-confirmed-title" onClose={onClose}>
      <article className={ui.confirmation} data-order-receipt>
        <header>
          <h2 className="font-display" id="order-confirmed-title">{pick3(lang, "Bestelling ontvangen", "Order received", "Заказ получен")}</h2>
          <button autoFocus type="button" className={ui.link} onClick={onClose}>{pick3(lang, "Sluiten", "Close", "Закрыть")}</button>
        </header>
        <div>
          <p role="status">{pick3(lang, "Je bestelling is opgeslagen. Je hoeft niet opnieuw te bestellen.", "Your order has been saved. You do not need to order again.", "Ваш заказ сохранён. Повторно заказывать не нужно.")}</p>
          <div className={ui.row}>
            <strong className={ui.number}>{number}</strong>
            <button type="button" onClick={copyNumber} className={ui.link} data-copy-number>
              {pick3(lang, "Nummer kopiëren", "Copy order number", "Копировать номер заказа")}
            </button>
          </div>
          <p role="status">{copyState === "copied" ? pick3(lang, "Gekopieerd", "Copied", "Скопировано") : copyState === "manual"
            ? pick3(lang, "Selecteer het nummer en kopieer het handmatig.", "Select the number and copy it manually.", "Выделите номер и скопируйте вручную.") : ""}</p>
          {created && <p><time dateTime={new Date(order.createdAt).toISOString()}>{created} · Amsterdam</time></p>}
        </div>
        <section>
          <h3>{pickup ? t.order.methodPickup : t.common.delivery}</h3>
          {pickup ? <>
            <p>{t.order.pickupInfo}</p>
            <a className={ui.link} href={pickupMap} target="_blank" rel="noopener noreferrer">
              {pick3(lang, "Bekijk op de kaart", "View on map", "Показать на карте")} <ShahArrow />
            </a>
          </> : <p>{[order.address, order.postcode].filter(Boolean).join(" · ")}</p>}
          {order.schedule && <p><strong>
            {order.schedule.type === "workdays" ? t.schedule.workdays : scheduleLabel(order.schedule.date || "", lang)}
            {" · "}{order.schedule.time} · Amsterdam
          </strong></p>}
        </section>
        <section className={ui.review}>
          <h3>{t.common.yourOrder}</h3>
          <ul>{order.items.map((item, index) => {
            const side = item.sideChoice
              ? lang === "ru" ? item.sideChoice === "rice" ? "Рис" : "Картофель фри" : grillSideLabel(item.sideChoice, lang)
              : item.sideLabel;
            return (
              <li key={index}>
                <strong>{item.qty} × {item.name}</strong>
                <span>{formatEuro(item.price * item.qty, lang)}</span>
                {side && <small>{side}</small>}
              </li>
            );
          })}</ul>
          {order.note && <p className="mt-2 whitespace-pre-wrap">{t.order.note} · {order.note}</p>}
        </section>
        <div className={ui.receipt}>
          <OrderTotals order={order} />
          {order.paid && <p>{pick3(lang, "Betaald", "Paid", "Оплачено")}</p>}
          {!order.paid && order.accountType === "company" && <p>{pick3(lang, "Betaling op factuur binnen 7 dagen. De factuur wordt apart per e-mail verstuurd.", "Pay by invoice within 7 days. The invoice is sent separately by email.", "Оплата по счёту в течение 7 дней. Счёт придёт отдельным письмом.")}</p>}
          {order.userId && order.pointsEarned > 0 && <p>{pick3(lang, "Verdiende punten", "Points earned", "Начислено баллов")} · {order.pointsEarned}</p>}
        </div>
        <div className={ui.row}>
          <a className={ui.link} href="tel:+31203412995">{pick3(lang, "Bel Shah", "Call Shah", "Позвонить в Shah")}</a>
          {order.userId && <Link href="/account" onClick={onClose} className={ui.link}>{pick3(lang, "Bekijk mijn bestellingen", "View my orders", "Мои заказы")}</Link>}
        </div>
        <button type="button" onClick={onClose} className={ui.primary}>{pick3(lang, "Sluiten", "Close", "Закрыть")}</button>
      </article>
    </OrderSheet>
  );
}
