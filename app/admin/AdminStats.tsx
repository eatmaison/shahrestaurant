"use client";

import { inAmsterdam } from "../lib/orderOrigin";
import { useEffect, useMemo, useState } from "react";
import { contentLang } from "../lib/locale";
import { useLang, useStore } from "../providers";
import type { RangeFilter } from "../lib/adminMetrics";
import { rangeFilename } from "../lib/adminComparison";
import { AdminDateRange } from "./AdminDateRange";
import { LifetimeRevenueChart } from "./LifetimeRevenueChart";
import { ReportScope } from "./ReportScope";
import { selectOrders, type ReportGroup } from "./reportScopeData";
import { CustomerInsights } from "./CustomerInsights";
import TaurusSales from "./TaurusSales";
import { prepareStatistics, statisticsForRange, type Comparison } from "./statistics";
import { StatisticsPatterns, StatisticsQuality, StatisticsSummary } from "./StatisticsSummary";
import { StatisticsTrend } from "./StatisticsTrend";
import { StatisticsDays, StatisticsProducts } from "./StatisticsTables";
import { PaidOrders } from "./RestaurantOperations";
import styles from "./admin.module.css";
import { StatsLifetime, StatsPeriod } from "./stats/StatsControls";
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
  const [group, setGroup] = useState<ReportGroup>("all");
  const all = useMemo(() => prepareStatistics(orders.filter(inAmsterdam), now), [orders, now]);
  const data = useMemo(() => group === "all" ? all : prepareStatistics(selectOrders(all.clean, "restaurant", group), now), [all, group, now]);
  const source = group === "restaurant" ? "Shah Restaurant" : group === "toGo" ? "Shah To Go" : nl ? "Beide websites" : "Both websites";
  const report = useMemo(() => now ? statisticsForRange(data, range, now, compare) : undefined, [data, range, now, compare]);
  // Dashboard links can arrive before the asynchronous admin snapshot.
  const ready = Boolean(now);
  useEffect(() => {
    if (!ready) return;
    const id = window.location.hash.slice(1);
    if (id === "taurus-sales" || id === "kitchen-report") document.getElementById(id)?.scrollIntoView({ block:"start" });
  }, [ready]);
  const rangeKey = now ? "amsterdam-" + group + "-" + rangeFilename(range, now) : "";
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
        <a href="#statistics-history">{nl ? "Historie" : "History"}</a>
        <a href="#customer-insights-title">{nl ? "Klantgroepen" : "Customer groups"}</a>
      </>}
      <a href="#taurus-sales">{nl ? "Taurus kassaverkoop" : "Taurus till sales"}</a>
      <a href="/admin/stock">{nl?"Drankvoorraad":"Drinks stock"}</a>
    </nav>
    <section className={ui.panel} aria-labelledby="statistics-dates">
      <div className={ui.top}>
        <h2 tabIndex={-1} id="statistics-dates">{nl ? "Bestelperiode" : "Order dates"}</h2>
      </div>
      <p className={ui.note}>{nl ? "Online bestellingen in Amsterdam-Noord. Reserveringen en kassabonnen zijn niet inbegrepen. Taurus heeft een eigen periodefilter." : "Online orders in Amsterdam-Noord. Reservations and till receipts are excluded. Taurus uses a separate date filter."}</p>
      <AdminDateRange value={range} onChange={change} now={now} lang={lang}/>
      <StatsPeriod range={range} now={now} snapshot={dataUpdatedAt} nl={nl} change={change} scope="Amsterdam-Noord"/>
      {priorSelection && <div className={ui.tools}>
        {priorSelection && <button type="button" className={styles.button} onClick={() => {change(priorSelection); focusDates();}}>← {nl ? "Vorige selectie" : "Restore selection"}</button>}
      </div>}
      <StatisticsQuality data={all} lang={lang}/>
    </section>
    {!report ? <p role="status" className={styles.notice}>{nl ? "Kies een geldige periode vanaf 1970 om de bestellingen te bekijken." : "Select valid dates from 1970 onward to view orders."}</p> : <>
      <ReportScope orders={all.clean} desk="restaurant" matches={report.matches} lang={lang} group={group} onSelect={setGroup} />
      <StatisticsSummary source={source} report={report} lang={lang} compare={compare} onCompare={setCompare}/>
      <PaidOrders orders={data.clean} matches={report.matches}/>
      <div id="workspace-progress" tabIndex={-1}>
        <StatisticsTrend key={rangeKey} days={report.daily} lang={lang} onInspect={inspect}/>
      </div>
      <StatisticsDays key={rangeKey} report={report} lang={lang} rangeKey={rangeKey}/>
      <StatisticsPatterns report={report} lang={lang}/>
      <StatisticsProducts report={report} products={products} lang={lang} rangeKey={rangeKey}/>
      <StatsLifetime nl={nl}><LifetimeRevenueChart orders={data.clean} now={now} lang={lang}/></StatsLifetime>
      <CustomerInsights orders={data.clean} matches={report.matches} rangeKey={rangeKey}/>
    </>}
    <TaurusSales nl={nl}/>
  </div>;
}
