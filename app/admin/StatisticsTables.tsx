"use client";
import { useState, useMemo, useDeferredValue } from "react";
import { SITE_ID } from "../lib/data";
import { listPage, adminMatches } from "../lib/adminList";
import { itemPerformance, type Statistics, type Language } from "./statistics";
import type { Product } from "../lib/types";
import { money } from "./adminFormat";
import { AdminExport } from "./AdminExport";
import { usePageSize, AdminPagination } from "./AdminPagination";
import styles from "./admin.module.css";
import ui from "./statistics.module.css";

type Common = { report: Statistics; lang: Language; rangeKey: string };

export function StatisticsDays({ report, lang, rangeKey }: Common) {
  const nl = lang === "nl";
  const [sort, setSort] = useState("newest"), [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = usePageSize("daily");
  const rows = useMemo(() => report.daily.filter(d => filter === "all" ||
    (filter === "active" ? d.orders > 0 : filter === "zero" ? d.orders === 0 : d.unpaid > 0))
    .sort((a, b) => (sort === "orders" ? b.orders - a.orders : sort === "revenue" ? b.revenue - a.revenue : 0)
      || (sort === "oldest" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date))), [report.daily, sort, filter]);
  const paged = listPage(rows, page, size);
  const csv = useMemo(() => [["Amsterdam date", "Order value EUR", "Orders", "Paid EUR", "Paid orders", "Unpaid company EUR", "Average EUR", "Partial day"],
    ...rows.map(d => [d.date, d.revenue.toFixed(2), d.orders, d.paid.toFixed(2), d.paidOrders, d.unpaid.toFixed(2),
      d.orders ? (d.revenue / d.orders).toFixed(2) : "", d.date === report.today ? "yes" : "no"])], [rows, report.today]);
  const title = nl ? "Dagtabel" : "Daily table";
  return <details className={ui.panel} id="statistics-days">
    <summary>{title} · {report.daily.length} {nl ? "dagen" : "days"}</summary>
    <div className={ui.controls}>
      <label>{nl ? "Dagen tonen" : "Show days"}<select value={filter} onChange={event => { setFilter(event.target.value); setPage(1); }}>
        <option value="all">{nl ? "Alle dagen" : "All days"}</option>
        <option value="active">{nl ? "Met bestellingen" : "With orders"}</option>
        <option value="zero">{nl ? "Zonder bestellingen" : "Without orders"}</option>
        <option value="unpaid">{nl ? "Openstaand bedrag" : "Unpaid value"}</option>
      </select></label>
      <label>{nl ? "Volgorde" : "Sort days"}<select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}>
        <option value="newest">{nl ? "Nieuwste eerst" : "Newest first"}</option>
        <option value="oldest">{nl ? "Oudste eerst" : "Oldest first"}</option>
        <option value="revenue">{nl ? "Hoogste waarde" : "Highest value"}</option>
        <option value="orders">{nl ? "Meeste bestellingen" : "Most orders"}</option>
      </select></label>
      <AdminExport filename={"daily-progress-" + rangeKey + "-" + filter + ".csv"} title={nl ? "Dagen exporteren" : "Export days"} rows={csv} description=""/>
    </div>
    <h3 id="daily-results" tabIndex={-1}>{rows.length} {nl ? "dagen" : "days"} · Europe/Amsterdam</h3>
    {!!rows.length && <div tabIndex={0} role="region" aria-label={title} className={ui.table}>
      <table><caption>{nl ? "Besteldatum in Amsterdam. De export bevat alle overeenkomende dagen." : "Order date in Amsterdam. The export includes every matching day."}</caption>
        <thead><tr>{[nl ? "Datum" : "Date", nl ? "Bestellingen" : "Orders", nl ? "Bestelwaarde" : "Order value", nl ? "Betaald" : "Paid", nl ? "Zakelijk onbetaald" : "Company unpaid", nl ? "Gemiddeld" : "Average"].map(key => <th scope="col" key={key}>{key}</th>)}</tr></thead>
        <tbody>{paged.items.map(d => <tr key={d.date}><th scope="row">{d.date}{d.date === report.today ? (nl ? " · lopend" : " · partial") : ""}</th>
          <td>{d.orders}</td><td>{money(d.revenue, lang)}</td><td>{money(d.paid, lang)}</td><td>{money(d.unpaid, lang)}</td><td>{d.orders ? money(d.revenue / d.orders, lang) : "—"}</td></tr>)}</tbody>
      </table>
    </div>}
    {!rows.length && <p role="status">{nl ? "Geen dagen voor dit filter." : "No days match this filter."}</p>}
    <AdminPagination {...paged} size={size} onPage={setPage} onSize={setSize} target="daily-results" label={title}/>
  </details>;
}

export function StatisticsProducts({ report, products, lang, rangeKey }: Common & { products: readonly Product[] }) {
  const nl = lang === "nl";
  const [shah, setShah] = useState(false), [query, setQuery] = useState("");
  const [sort, setSort] = useState<"gross" | "baskets" | "quantity">("quantity");
  const [page, setPage] = useState(1);
  const [size, setSize] = usePageSize("statistics-products", 10);
  const deferred = useDeferredValue(query);
  const stats = useMemo(() => itemPerformance(report.booked, products, SITE_ID, shah), [report.booked, products, shah]);
  const rows = useMemo(() => stats.products.filter(p => adminMatches(deferred, [p.name, p.id]))
    .sort((a, b) => b[sort] - a[sort] || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)), [deferred, stats.products, sort]);
  const paged = listPage(rows, page, size);
  const categoryPercent = new Intl.NumberFormat(nl ? "nl-NL" : "en-GB", { style: "percent", maximumFractionDigits: 1 });
  const title = nl ? "Artikelen" : "Items";
  return <section className={ui.panel} id="statistics-products" aria-labelledby="statistics-products-heading">
    <div className={ui.top}>
      <div><p className={ui.eyebrow}>{nl ? "Bruto artikelwaarde" : "Gross item value"}</p><h2 id="statistics-products-heading">{nl ? "Menuprestaties" : "Menu performance"}</h2></div>
      <div role="group" aria-label={nl ? "Artikelen per merk" : "Items by brand"} className={ui.tools}>
        {[false, true].map(only => <button key={String(only)} type="button" className={styles.button} aria-pressed={only === shah} onClick={() => { setShah(only); setPage(1); }}>
          {only ? (nl ? "Alleen Shah" : "Shah only") : (nl ? "Alle merken" : "All brands")}
        </button>)}
      </div>
    </div>
    <p className={ui.note}>{nl ? "Dit filter geldt alleen voor artikelen en categorieën. Artikelbedragen zijn vóór korting, punten en bezorgkosten." : "This filter affects items and categories only. Line values precede discounts, points and delivery charges."}</p>
    <div className={ui.readout}>
      <div><small>{nl ? "Geselecteerde artikelen" : "Selected units"}</small><strong>{stats.units}</strong></div>
      <div><small>{nl ? "Artikelwaarde" : "Item value"}</small><strong>{money(stats.gross, lang)}</strong></div>
      <div><small>{nl ? "Waarvan Shah" : "Shah within selection"}</small><strong>{money(stats.shahGross, lang)}</strong></div>
    </div>
    <p className={ui.note}>{stats.mixed} {nl ? "bestellingen bevatten Shah en andere merken. We rekenen alleen Shah-regels aan Shah toe." : "orders include Shah and other brands. Only Shah lines count toward the Shah subtotal."}</p>
    <div className={ui.split}>
      <div><h3>{nl ? "Categorieën" : "Categories"}</h3>
        {stats.categories.map(item => <div key={item.name} className={ui.category}><div className={ui.row}><span>{item.name || (nl ? "Onbekend" : "Unknown")}</span>
          <strong>{money(item.gross, lang)} {stats.gross > 0 && " · " + categoryPercent.format(item.gross / stats.gross)}</strong></div>
          <i aria-hidden="true"><b style={{ width: (stats.gross ? 100 * item.gross / stats.gross : 0) + "%" }}/></i>
        </div>)}
        {!stats.categories.length && <p className={ui.note}>{nl ? "Geen categorieën gevonden." : "No categories found."}</p>}
        {!!stats.fallback && <p className={ui.note}>{stats.fallback} {nl ? "regels zonder historische categorie gebruiken de huidige catalogus of ‘Onbekend’." : "lines without a saved category use the current catalogue or ‘Unknown’."}</p>}
      </div>
      <div><h3>{title}</h3><div className={ui.controls}>
        <label>{nl ? "Artikel zoeken" : "Find an item"}<input type="search" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></label>
        <label>{nl ? "Rangschikken op" : "Rank by"}<select value={sort} onChange={e => { setSort(e.target.value as typeof sort); setPage(1); }}>
          <option value="quantity">{nl ? "Aantal" : "Quantity"}</option><option value="gross">{nl ? "Bruto artikelwaarde" : "Gross item value"}</option><option value="baskets">{nl ? "Bestellingen" : "Orders containing item"}</option>
        </select></label>
      </div>
      <p className={ui.note} id="statistics-item-results" tabIndex={-1}>{rows.length} / {stats.products.length} {title}</p>
      <ol aria-busy={deferred !== query}>{paged.items.map(item => <li className={ui.row} key={item.id}>
        <span>{item.name}<small>{item.quantity}× · {item.baskets} {nl ? "bestellingen" : "orders"}</small></span><strong>{money(item.gross, lang)}</strong>
      </li>)}</ol>
      {!rows.length && <p role="status">{nl ? "Geen artikelen gevonden." : "No items match."}</p>}
      {paged.total > 10 && <AdminPagination {...paged} size={size} onPage={setPage} onSize={setSize} target="statistics-item-results" label={title}/>}
      {deferred === query && <AdminExport filename={"items-" + (shah ? "shah-" : "all-") + rangeKey + ".csv"} title={nl ? "Artikelen exporteren" : "Export items"} description=""
        rows={[["Item", "Quantity", "Orders containing item", "Gross EUR"], ...rows.map(p => [p.name, p.quantity, p.baskets, p.gross.toFixed(2)])]}/>}
      </div>
    </div>
  </section>;
}
