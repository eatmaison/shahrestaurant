"use client";

import { useState } from "react";
import Image from "next/image";
import type { Order } from "../lib/types";
import { formatOrderNumber, ORDER_STATUS_FLOW } from "../lib/data";
import { formatEuro } from "../lib/money";
import { useLang, useStore } from "../providers";
import { OrderTotals } from "../components/OrderTotals";
import { WorkspaceDialog } from "../components/WorkspaceDialog";
import css from "./shift.module.css";

type Props = { order: Order; onProfile: (order: Order) => void };

export function OrderDetails({ order:o, onProfile }: Props) {
  const { t, lang } = useLang();
  const { currentUser, users, setInvoiceSent, setOrderPaid, updateOrderStatus, deleteOrder, staffWriteFailed } = useStore();
  const [saving, setSaving] = useState(false);
  const [confirmAmount, setConfirmAmount] = useState<number | null>(null);
  const [copy, setCopy] = useState<"ok" | "error" | null>(null);
  const admin = currentUser?.role === "admin";
  const account = o.userId ? users.find(user => user.id === o.userId) : undefined;
  const pickup = o.fulfillment === "pickup";
  const company = o.accountType === "company";
  const number = formatOrderNumber(o.orderNumber);
  const step = ORDER_STATUS_FLOW.indexOf(o.status);
  const next = ORDER_STATUS_FLOW[step+1];
  const tr = (nl: string, en: string, ru: string) => lang === "nl" ? nl : lang === "ru" ? ru : en;
  const ready = tr("Klaar voor afhalen", "Ready for pickup", "Можно забрать");
  const collected = tr("Afgehaald", "Collected", "Заказ получен");
  const flow = { new:t.fulfillment.statusNew, preparing:t.fulfillment.statusPreparing,
    delivery:pickup ? ready : t.fulfillment.statusDelivery, delivered:pickup ? collected : t.fulfillment.statusDelivered };
  const action = { new:t.fulfillment.startPreparing, preparing:pickup ? ready : t.fulfillment.sendToCourier,
    delivery:pickup ? collected : t.fulfillment.markDelivered, delivered:t.fulfillment.completed };

  async function save(callback: () => Promise<void>) {
    if (saving) return;
    setSaving(true);
    try { await callback(); } finally { setSaving(false); }
  }
  async function copyNumber() {
    try { await navigator.clipboard.writeText(number); setCopy("ok"); }
    catch { setCopy("error"); }
  }

  return <div className={css.detailBody}>
    <div className={css.dishes}>
      <h3>{t.admin.itemsToPrepare}</h3>
      {o.note && <p className={css.note}><strong>{t.fulfillment.customerNote}</strong> · {o.note}</p>}
      {[...new Set(o.items.map(i => i.brand))].map(brand => {
        const toGo = brand === "eattogo";
        return <div key={brand}>
          <h4><Image unoptimized alt="" data-mark={toGo ? "toGo" : "restaurant"} width={32} height={32} src={toGo ? "/brand/shah-mark-teal-v1.svg" : "/brand/shah-mark-gold-v1.svg"} />
            {toGo ? "Shah To Go" : "Shah Restaurant"}</h4>
          <ul>{o.items.filter(i => i.brand === brand).map((item,index) =>
            <li key={index}>
              <b>{item.qty}×</b>
              <div><strong>{item.name}</strong>
                {item.category && <small>{item.category}</small>}
                {(item.sideLabel || item.sideChoice) && <small>{item.sideLabel ?? item.sideChoice}</small>}
              </div>
              <span>{formatEuro(item.price*item.qty,lang)}</span>
            </li>)}</ul>
        </div>;
      })}
      <ol className={css.steps} aria-label={tr("Voortgang","Order progress","Статус заказа")}>
        {ORDER_STATUS_FLOW.map((status,index) => <li key={status} data-reached={index <= step}
          aria-current={index === step ? "step" : undefined}>{flow[status]}</li>)}
      </ol>
      {next && <button type="button" className={css.advance} disabled={saving} onClick={() => void save(() => updateOrderStatus(o.id,next))}>
        {action[o.status]} <span aria-hidden>→</span>
      </button>}
    </div>
    <div className={css.receipt}>
      <h3>{tr("Bestelgegevens","Order details","О заказе")}</h3>
      <p>{new Date(o.createdAt).toLocaleString(lang === "nl" ? "nl-NL" : lang === "ru" ? "ru-RU" : "en-GB",
        { dateStyle:"medium", timeStyle:"short", timeZone:"Europe/Amsterdam" })} · {o.userId ? t.admin.registeredCustomer : t.admin.guestCustomer}</p>
      <div className={css.contact}>
        <button type="button" onClick={() => onProfile(o)}>{o.customerName} <span aria-hidden>↗</span></button>
        {o.phone && <a href={"tel:"+o.phone}>{o.phone}</a>}
        {account?.email && <a href={"mailto:"+account.email}>{account.email}</a>}
        {!pickup && o.address && <a href={"https://maps.google.com/?q="+encodeURIComponent(o.address+" "+o.postcode)}
          target="_blank" rel="noopener noreferrer">{o.address} {o.postcode} ↗</a>}
      </div>
      {company && <p>{t.fulfillment.companyDetails}
        {account?.btw && <span> · {t.company.btw} {account.btw}</span>}
        {account?.kvk && <span> · {t.company.kvk} {account.kvk}</span>}
      </p>}
      <OrderTotals order={o} />
      {!o.paid && admin && <>
        {o.paymentFailureReason && <p>{t.fulfillment.paymentReason} · {o.paymentFailureReason}</p>}
        {o.molliePaymentId && <p>{t.fulfillment.molliePaymentId} · {o.molliePaymentId}</p>}
      </>}
      <div className={css.actions}>
        <button type="button" onClick={() => void copyNumber()}>{copy === "ok" ? tr("Nummer gekopieerd","Number copied","Номер скопирован") : t.admin.copyOrderNumber}</button>
        {copy === "error" && <span role="status">{number}</span>}
        {company && admin && <button type="button" disabled={saving} aria-pressed={o.invoiceSent}
          onClick={() => void save(() => setInvoiceSent(o.id, !o.invoiceSent))}>{o.invoiceSent ? t.fulfillment.invoiceSent : t.fulfillment.markInvoiceSent}</button>}
        {admin && !o.paid && <button type="button" disabled={saving} onClick={() => setConfirmAmount(o.total)}>{t.fulfillment.markPaid}</button>}
        {admin && !o.paid && ["expired","canceled","failed"].includes(o.paymentStatus ?? "") && <button type="button" disabled={saving}
          onClick={() => { if (window.confirm(t.admin.deleteOrderConfirm)) void save(() => deleteOrder(o.id)); }}>{t.fulfillment.deleteExpiredOrder}</button>}
      </div>
    </div>
    {staffWriteFailed && <p role="alert" className={css.note}>{tr("Wijziging niet bevestigd. Controleer de status.", "Change not confirmed. Check the status.", "Изменение не подтверждено. Проверьте статус.")}</p>}
    {confirmAmount !== null && admin && <WorkspaceDialog titleId="confirm-paid-title" onClose={() => setConfirmAmount(null)}>
      <div className={css.confirm}>
        <h2 id="confirm-paid-title">{tr("Betaling ontvangen?", "Payment received?", "Оплата получена?")}</h2>
        <p>{number} · {o.customerName} · {formatEuro(confirmAmount,lang)}</p>
        <p>{tr("Controleer de betaling voordat je bevestigt.", "Verify the payment before confirming.", "Сначала проверьте оплату.")}</p>
        <div className={css.actions}>
          <button type="button" onClick={() => setConfirmAmount(null)}>{tr("Annuleren","Cancel","Отмена")}</button>
          <button type="button" disabled={saving || o.paid || o.total !== confirmAmount}
            onClick={() => { setConfirmAmount(null); void save(() => setOrderPaid(o.id,true)); }}>{t.fulfillment.markPaid}</button>
        </div>
      </div>
    </WorkspaceDialog>}
  </div>;
}
