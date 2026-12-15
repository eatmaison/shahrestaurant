"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { contentLang } from "../lib/locale";
import { useLang } from "../providers";
import type { Order } from "../lib/types";
import { adminMatches, listPage } from "../lib/adminList";
import { absoluteTime, money } from "./adminFormat";
import { AdminPagination, usePageSize } from "./AdminPagination";
import styles from "./admin.module.css";
export function AdminOrderHistory({ orders, id }: { orders: readonly Order[]; id: string }) {
  const { lang: siteLang } = useLang(), lang = contentLang(siteLang), nl = lang === "nl";
  const [open, setOpen] = useState(false), [query, setQuery] = useState(""), [page, setPage] = useState(1);
  const [size, setSize] = usePageSize("history", 10), deferred = useDeferredValue(query), target = `history-${encodeURIComponent(id)}`;
  const paidOrders = useMemo(() => orders.filter(order => order.paid === true), [orders]);
  const filtered = useMemo(() => paidOrders.filter(order => adminMatches(deferred, [order.orderNumber, ...order.items.map(item => item.name)])).sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id)), [paidOrders, deferred]);
  const result = listPage(filtered, page, size);
  return <details className="mt-4" open={open} onToggle={event => setOpen(event.currentTarget.open)}><summary className={`${styles.button} cursor-pointer`}>{nl ? "Geladen bestelgeschiedenis" : "Loaded order history"} · {paidOrders.length}</summary>{open && <div className="mt-3">
    <h3 id={target} tabIndex={-1} className={styles.resultHeading}>{nl ? "Bestellingen in deze browser geladen" : "Orders loaded in this browser"}</h3>
    <div className={styles.filters}><label className={styles.search}>{nl ? "Bestelnummer of gerecht" : "Order number or dish"}<input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} /></label></div>
    <ul aria-busy={query !== deferred} className={styles.rows}>{result.items.map(order => <li key={order.id} className={`${styles.row} py-3 text-sm`}><div className={styles.panelHeader}><strong>#{order.orderNumber}</strong><strong>{money(order.total, lang)}</strong></div><p className={styles.muted}>{absoluteTime(order.createdAt, lang)} · {order.paid ? (nl ? "Betaald" : "Paid") : (nl ? "Onbetaald" : "Unpaid")} · {order.accountType === "company" ? (nl ? "Zakelijk" : "Company") : (nl ? "Particulier" : "Personal")}</p><p>{order.items.map(item => `${item.qty}× ${item.name}`).join(", ")}</p></li>)}</ul>
    {!result.total && <p role="status" className={styles.empty}>{nl ? "Geen bestellingen voor deze selectie." : "No orders match this selection."}</p>}
    <AdminPagination {...result} size={size} onPage={setPage} onSize={setSize} target={target} label={nl ? "Bestellingen" : "Orders"} />
  </div>}</details>;
}
