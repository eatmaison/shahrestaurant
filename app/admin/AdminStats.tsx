"use client";

import { useEffect, useMemo, useState } from "react";
import { contentLang } from "../lib/locale";
import { useLang, useStore } from "../providers";
import type { RangeFilter } from "../lib/adminMetrics";
import { rangeFilename } from "../lib/adminComparison";
import { absoluteTime } from "./adminFormat";
import { AdminDateRange } from "./AdminDateRange";
import { LifetimeRevenueChart } from "./LifetimeRevenueChart";
import { CustomerInsights } from "./CustomerInsights";
import TaurusSales from "./TaurusSales";
import { prepareStatistics, quickRange, statisticsForRange, type Comparison } from "./statistics";
import { StatisticsPatterns, StatisticsQuality, StatisticsSummary } from "./StatisticsSummary";
import { StatisticsTrend } from "./StatisticsTrend";
import { StatisticsDays, StatisticsProducts } from "./StatisticsTables";
import { PaidOrders } from "./RestaurantOperations";
import styles from "./admin.module.css";
import ui from "./statistics.module.css";

export default function AdminStats() {
  const { orders, products, dataUpdatedAt } = useStore();
  const lang = contentLang(useLang().lang), nl = lang === "nl";
  const [range, setRange] = useState<RangeFilter>({ preset: "30d" });
  const [compare, setCompare] = useState<Comparison>("previous");
  const [priorSelection, setPriorSelection] = useState<RangeFilter>();
  // Only compare through the loaded snapshot. A paused or offline tab must not
  // silently extend today's empty period while the order list stays unchanged.
  const now = dataUpdatedAt;
  const data = useMemo(() => prepareStatistics(orders.filter(o=>o.shopLocation !== "utrecht"), now), [orders, now]);
  const report = useMemo(() => now ? statisticsForRange(data, range, now, compare) : undefined, [data, range, now, compare]);
  // Dashboard links can arrive before the asynchronous admin snapshot.
  const ready = Boolean(now);
  useEffect(() => {
    if (!ready) return;
    const id = window.location.hash.slice(1);
    if (id === "taurus-sales" || id === "kitchen-report") document.getElementById(id)?.scrollIntoView({ block:"start" });
  }, [ready]);
  const rangeKey = now ? rangeFilename(range, now) : "";
  const change = (next: RangeFilter) => { setPriorSelection(undefined); setRange(next); };
  const focusDates = () => requestAnimationFrame(() => document.getElementById("statistics-dates")?.focus());
  const inspect = (startDate: string, endDate: string) => {
    setPriorSelection(range); setRange({ preset: "date", startDate, endDate }); focusDates();
  };
  if (!now) return <p role="status">{nl ? "Wachten op bestelgegevens…" : "Waiting for order data…"}</p>;
  return <div className={ui.dashboard}>
    <nav aria-label={nl ? "Statistieken" : "Statistics"} className={ui.tools}>
      <a href="#statistics-dates">{nl ? "Besteloverzicht" : "Order overview"}</a>
      {report && <>
        <a href="#kitchen-report">{nl?"Keukens":"Kitchens"}</a>
        <a href="#workspace-progress">{nl ? "Bestelverloop" : "Order trends"}</a>
        <a href="#statistics-products">{nl ? "Menuprestaties" : "Menu performance"}</a>
        <a href="#customer-insights-title">{nl ? "Klantgroepen" : "Customer groups"}</a>
      </>}
      <a href="#taurus-sales">{nl ? "Taurus kassaverkoop" : "Taurus till sales"}</a>
      <a href="/admin/stock">{nl?"Drankvoorraad":"Drinks stock"}</a>
    </nav>
    <section className={ui.panel} aria-labelledby="statistics-dates">
      <div className={ui.top}>
        <h2 tabIndex={-1} id="statistics-dates">{nl ? "Bestelperiode" : "Order dates"}</h2>
        <p className={ui.note}>{nl ? "Geladen op " : "Loaded "}{absoluteTime(now, lang)} · Amsterdam</p>
      </div>
      <p className={ui.note}>{nl ? "Online bestellingen in Amsterdam-Noord. Reserveringen en kassabonnen zijn niet inbegrepen. Taurus heeft een eigen periodefilter." : "Online orders in Amsterdam-Noord. Reservations and till receipts are excluded. Taurus uses a separate date filter."}</p>
      <AdminDateRange value={range} onChange={change} now={now} lang={lang}/>
      <div className={ui.tools}>
        {([["yesterday", nl ? "Gisteren" : "Yesterday"], ["completeWeek", nl ? "7 volledige dagen" : "7 complete days"], ["month", nl ? "Deze maand" : "Month to date"], ["year", nl ? "Dit jaar" : "Year to date"]] as const)
          .map(([key, title]) => <button type="button" key={key} className={ui.link} onClick={() => change(quickRange(key, now))}>{title}</button>)}
        {priorSelection && <button type="button" className={styles.button} onClick={() => {change(priorSelection); focusDates();}}>← {nl ? "Vorige selectie" : "Restore selection"}</button>}
      </div>
      <StatisticsQuality data={data} lang={lang}/>
    </section>
    {!report ? <p role="status" className={styles.notice}>{nl ? "Kies een geldige periode vanaf 1970 om de bestellingen te bekijken." : "Select valid dates from 1970 onward to view orders."}</p> : <>
      <StatisticsSummary report={report} lang={lang} compare={compare} onCompare={setCompare}/>
      <PaidOrders orders={data.clean} matches={report.matches}/>
      <div id="workspace-progress" tabIndex={-1}>
        <StatisticsTrend key={rangeKey} days={report.daily} lang={lang} onInspect={inspect}/>
      </div>
      <StatisticsDays key={rangeKey} report={report} lang={lang} rangeKey={rangeKey}/>
      <StatisticsPatterns report={report} lang={lang}/>
      <StatisticsProducts report={report} products={products} lang={lang} rangeKey={rangeKey}/>
      <LifetimeRevenueChart orders={data.clean} now={now} lang={lang}/>
      {!!data.audit.conflictingPayments && <p className={styles.notice}>{nl ? "Klantgroepen gebruiken de oorspronkelijke betaalvlaggen. Controleer de tegenstrijdige betaalstatussen bij verschillen." : "Customer groups use the original paid flags. Check conflicting payment flags if totals differ."}</p>}
      <CustomerInsights matches={report.matches} rangeKey={rangeKey}/>
    </>}
    <TaurusSales nl={nl}/>
  </div>;
}
