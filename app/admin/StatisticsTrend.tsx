"use client";
import { useMemo, useState } from "react";
import { DailySalesChart } from "./DailySalesChart";
import { trendPoints, groupDays, type Measure, type Language, type Grouping, type SalesDay } from "./statistics";
import { money } from "./adminFormat";
import ui from "./statistics.module.css";
import styles from "./admin.module.css";


export function StatisticsTrend({ days, lang, lifetime = false, onInspect }: {
  days: readonly SalesDay[]; lang: Language; lifetime?: boolean; onInspect?: (start: string, end: string) => void;
}) {
  const nl = lang === "nl";
  const [basis, setBasis] = useState<Measure>("revenue");
  const [grouping, setGrouping] = useState<Grouping>(days.length > 365 ? "month" : days.length > 62 ? "week" : "day");
  const [chosen, setChosen] = useState<string>();
  const buckets = useMemo(() => groupDays(days, grouping), [days, grouping]);
  const data = useMemo(() => trendPoints(buckets, basis, lifetime), [buckets, basis, lifetime]);
  if (!buckets.length) return <p role="status" className={styles.empty}>{nl ? "Geen gegevens in deze periode." : "No data in this period."}</p>;
  const found = chosen ? buckets.findIndex(d => d.date <= chosen && d.end >= chosen) : -1;
  const index = found < 0 ? buckets.length - 1 : found;
  const current = buckets[index], point = data[index];
  const jump = (i: number) => setChosen(buckets[i]?.date);
  const highest = data.reduce((best, row, i) => row.revenue > data[best].revenue ? i : best, 0);
  const title = lifetime ? (nl ? "Cumulatief betaald" : "Cumulative paid value") : (nl ? "Bestelverloop" : "Order trends");
  const labels = { revenue: nl ? "Bestelwaarde" : "Order value", paid: nl ? "Betaald" : "Paid", unpaid: nl ? "Zakelijk onbetaald" : "Company unpaid" };
  const measure = lifetime ? title : labels[basis];
  const period = current.date === current.end ? current.date : current.date + " – " + current.end;
  // Limit SVG node count on long histories. The slider can still reach every point.
  const windowSize = 90, offset = Math.max(0, Math.min(index - 45, data.length - windowSize));
  const visible = data.slice(offset, offset + windowSize);
  return <section className={ui.panel} aria-label={title}>
    <div className={ui.top}>
      <div>
        <p className={ui.eyebrow}>{lifetime ? (nl ? "Alle geladen dagen" : "All loaded days") : (nl ? "Gekozen periode" : "Selected dates")}</p>
        <h2>{title}</h2>
      </div>
      <div className={ui.controls}>
        {!lifetime && <label>{nl ? "Meetwaarde" : "Metric"}<select value={basis} onChange={event => setBasis(event.target.value as Measure)}>
          {(["revenue", "paid", "unpaid"] as const).map(key => <option value={key} key={key}>{labels[key]}</option>)}
        </select></label>}
        <label>{nl ? "Groepeer per" : "Group by"}<select value={grouping} onChange={event => setGrouping(event.target.value as Grouping)}>
          <option value="day">{nl ? "Dag" : "Day"}</option>
          <option value="week">{nl ? "Week vanaf maandag" : "Week from Monday"}</option>
          <option value="month">{nl ? "Maand" : "Month"}</option>
        </select></label>
      </div>
    </div>
    <p className={ui.note}>{lifetime
      ? (nl ? "Betaald volgens de huidige status, opgeteld vanaf de eerste betaalde bestelling. Het periodefilter geldt hier niet." : "Marked paid now, accumulated from the first paid order by order date. The date filter does not apply here.")
      : (nl ? "Kies een punt of verschuif de regelaar. Alleen dagen binnen de selectie tellen mee." : "Select a point or move the slider. Weeks and months include only the selected days.")}</p>
    <div className={ui.readout} aria-live="polite" aria-atomic="true">
      <div><small>{period}</small><strong>{money(point.revenue, lang)}</strong></div>
      <div><small>{nl ? "Bestellingen in dit tijdvak" : "Orders in this interval"}</small><strong>{point.orders}</strong></div>
      <div><small>{lifetime ? (nl ? "Betaald in dit tijdvak" : "Paid in this interval") : (nl ? "Gemiddeld per bestelling" : "Per order")}</small>
        <strong>{lifetime ? money(current.paid, lang) : point.orders ? money(point.revenue / point.orders, lang) : "—"}</strong></div>
    </div>
    <p className={ui.note}>{nl ? "Beide schalen lopen van nul tot het zichtbare maximum." : "Each scale runs from zero to the visible maximum."} {data.length > visible.length && (nl ? "Zichtbare punten " : "Showing points ") + (offset + 1) + "–" + (offset + visible.length) + " / " + data.length}</p>
    <DailySalesChart data={visible} index={index - offset} select={n => jump(n + offset)} title={title} lang={lang}
      tone={ui.figure} noData={nl ? "Geen gegevens" : "No data"} revenueLabel={measure} ordersLabel={nl ? "Bestellingen" : "Orders"} />
    {data.length > 1 && <div className={ui.scrub}>
      <button type="button" className={styles.button} aria-label={nl ? "Vorig punt" : "Previous point"} disabled={!index} onClick={() => jump(index - 1)}>←</button>
      <input type="range" min={0} max={data.length - 1} aria-label={nl ? "Tijdvak kiezen" : "Choose interval"} aria-valuetext={period + " · " + money(point.revenue, lang)} value={index} onChange={event => jump(Number(event.target.value))}/>
      <button type="button" className={styles.button} aria-label={nl ? "Volgend punt" : "Next point"} disabled={index === data.length - 1} onClick={() => jump(index + 1)}>→</button>
    </div>}
    <div className={ui.tools}>
      {!lifetime && data[highest].revenue > 0 && data.length > 1 && <button type="button" className={ui.link} onClick={() => jump(highest)}>{nl ? "Ga naar hoogste waarde" : "Jump to highest value"}</button>}
      {chosen && <button type="button" className={ui.link} onClick={() => setChosen(undefined)}>{nl ? "Naar laatste punt" : "Jump to latest"}</button>}
      {onInspect && data.length > 1 && <button type="button" className={ui.link} onClick={() => onInspect(current.date, current.end)}>{nl ? "Dit tijdvak bekijken" : "Inspect this interval"} →</button>}
    </div>
  </section>;
}
