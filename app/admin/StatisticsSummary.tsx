"use client";
import { useState } from "react";
import { percentageChange } from "../lib/adminComparison";
import type { Language, Statistics, Comparison, prepareStatistics } from "./statistics";
import { money } from "./adminFormat";
import ui from "./statistics.module.css";
import styles from "./admin.module.css";

type Common = { report: Statistics; lang: Language };
const percent = (n: number, lang: Language) =>
  new Intl.NumberFormat(lang === "nl" ? "nl-NL" : "en-GB", { maximumFractionDigits: 1 }).format(n) + "%";

export function StatisticsSummary({ report, lang, source, compare, onCompare }: Common & {
  source: string;
  compare: Comparison; onCompare: (mode: Comparison) => void;
}) {
  const nl = lang === "nl";
  const { current, previous, prior, observedStart, activeDays, daily } = report;
  const eur = (amount: number | undefined) => amount === undefined ? "—" : money(amount, lang);
  const rows = [
    { key: "value", title: nl ? "Bestelwaarde" : "Order value", format: eur },
    { key: "paid", title: nl ? "Betaald" : "Marked paid", format: eur },
    { key: "unpaid", title: nl ? "Zakelijk onbetaald" : "Company unpaid", format: eur },
    { key: "count", title: nl ? "Bestellingen" : "Orders", format: String },
    { key: "average", title: nl ? "Gemiddeld per bestelling" : "Average order", format: eur },
    { key: "median", title: nl ? "Mediaan per bestelling" : "Median order", format: eur },
  ] as const;
  const partial = previous && (!observedStart || observedStart > previous.startDate);
  return <section className={ui.panel} aria-labelledby="comparison-title">
    <div className={ui.top}>
      <div>
        <p className={ui.eyebrow}>Amsterdam-Noord · {source}</p>
        <h2 id="comparison-title">{nl ? "Besteloverzicht" : "Order overview"}</h2>
      </div>
      {previous && <div className={ui.controls}><label>{nl ? "Vergelijken met" : "Compare with"}
        <select value={compare} onChange={event => onCompare(event.target.value as Comparison)}>
          <option value="previous">{nl ? "Vorige periode" : "Previous period"}</option>
          <option value="weekday">{nl ? "Dezelfde weekdagen" : "Matching weekdays"}</option>
        </select>
      </label></div>}
    </div>
    {previous && <p className={ui.note}>
      {nl ? "Vergelijkingsperiode " : "Comparison dates "}{previous.startDate} – {previous.endDate}
      {previous.until && (nl ? " tot " : " through ") + previous.until + " · Europe/Amsterdam"}
      {compare === "weekday" && (nl ? ". Meest recente eerdere reeks met dezelfde weekdagen zonder overlap." : ". Most recent non-overlapping window with the same weekdays.")}
    </p>}
    {partial && <p className={styles.notice}>{nl ? "De vergelijking begint vóór de eerste geladen bestelling. De cijfers van die periode zijn verborgen omdat de historie onvolledig kan zijn." : "The comparison starts before the first loaded order. Prior figures are hidden because the history may be incomplete."}</p>}
    {!current.count && <p role="status" className={styles.notice}>{nl ? "Geen meetellende bestellingen gevonden. Controleer de periode en de geladen historie." : "No qualifying orders found. Check the dates and the loaded history."}</p>}
    <dl className={ui.tiles}>
      {rows.map(({ title, key, format }) => {
        const value = current[key], before = partial ? undefined : prior?.[key];
        const diff = before !== undefined && value !== undefined ? Math.round((value - before) * 100) / 100 : undefined;
        const change = before !== undefined && value !== undefined && !partial ? percentageChange(value, before) : undefined;
        return <div key={key}>
          <dt>{title}</dt><dd>{format(value)}</dd>
          {previous && !partial && <dd className={ui.delta}>
            <span>{nl ? "Vorige" : "Prior"} {before === undefined ? "—" : format(before)}</span>
            {diff !== undefined && <span>{diff > 0 ? "+" : ""}{format(diff)}{change !== undefined && " (" + (change > 0 ? "+" : "") + percent(change, lang) + ")"}</span>}
          </dd>}
        </div>;
      })}
    </dl>
    <p className={ui.note}>{nl ? "Dagen met bestellingen" : "Days with orders"} {activeDays}/{daily.length} · {nl ? "Betaalde bestellingen" : "Paid orders"} {current.paidOrders}/{current.count}
      {current.value > 0 && " · " + (nl ? "Betaald aandeel " : "Paid share ") + percent(current.paid / current.value * 100, lang)}</p>
    {current.unpaid > 0 && <p className={styles.notice}>{nl ? "Onbetaalde zakelijke bestellingen" : "Unpaid company orders"} · {nl ? "Factuur verzonden " : "Invoice sent "}{eur(current.invoiced)} · {nl ? "Niet als verzonden gemarkeerd " : "No sent flag "}{eur(current.toInvoice)}</p>}
    <details className={ui.notes}>
      <summary>{nl ? "Wat tellen we mee?" : "How are orders counted?"}</summary>
      <p>{nl ? "Bestelwaarde omvat betaalde bestellingen en openstaande zakelijke bestellingen, inclusief kortingen en bezorgkosten. De huidige betaalstatus wordt getoond op de besteldatum. Betalingsdatum, terugbetalingen en winst zijn hier niet beschikbaar." : "Order value includes paid orders and outstanding company orders, with discounts and delivery fees. We use today’s payment flag on the order date. Settlement dates, refunds and profit are unavailable here."}</p>
      <p>{current.excluded} {nl ? "onbetaalde particuliere bestellingen uitgesloten. Percentages vereisen een positieve basis." : "unpaid personal orders excluded. Percentages require a positive baseline."}</p>
    </details>
  </section>;
}

export function StatisticsQuality({ data, lang }: { data: ReturnType<typeof prepareStatistics>; lang: Language }) {
  const nl = lang === "nl";
  const names = {
    duplicates: nl ? "Dubbele ID’s" : "Repeated IDs",
    missingId: nl ? "Zonder ID" : "Missing ID",
    invalidDates: nl ? "Ongeldige tijdstippen" : "Invalid timestamps",
    future: nl ? "Toekomstige bestellingen" : "Future timestamps",
    invalidAmounts: nl ? "Ongeldige bedragen" : "Invalid amounts",
    conflictingPayments: nl ? "Tegenstrijdige betaalstatus" : "Conflicting payment flags",
    invalidItems: nl ? "Ongeldige artikelregels" : "Invalid item lines",
    noItems: nl ? "Geen geldige artikelen" : "No usable item lines",
  };
  const keys = Object.keys(names) as (keyof typeof names)[];
  const issues = keys.filter(key => data.audit[key]).length;
  return <details className={ui.notes}>
    <summary>{nl ? "Kwaliteit van de geladen historie" : "Loaded history quality"} · {issues} {nl ? "aandachtspunten" : "checks flagged"}</summary>
    <p>{nl ? "Eerste geldige bestelling" : "Earliest valid order"} {data.firstDate ?? "—"}</p>
    <dl className={ui.audit}>{keys.map(key => <div key={key}><dt>{names[key]}</dt><dd>{data.audit[key]}</dd></div>)}</dl>
    <p>{nl ? "Bij gelijke ID telt het laatste geladen exemplaar. Bestellingen zonder ID blijven afzonderlijk. Ongeldige bedragen, datums, toekomstige bestellingen en tegenstrijdige betaalstatussen vallen buiten de analyse. Foutieve artikelregels wijzigen het besteltotaal niet." : "For repeated IDs the last loaded copy counts. Orders without IDs stay separate. Invalid amounts, invalid or future dates and conflicting payment flags are left out of the analysis. Missing or invalid item lines do not change order totals."}</p>
  </details>;
}

export function StatisticsPatterns({ report, lang }: Common) {
  const [basis, setBasis] = useState<"count" | "value">("count");
  const nl = lang === "nl", values = basis === "value";
  const dayFormat = new Intl.DateTimeFormat(nl ? "nl-NL" : "en-GB", { weekday: "short", timeZone: "UTC" });
  const decimal = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  const number = (v: number) => values ? money(v / 100, lang) : decimal.format(v);
  const scores = report.weekdays.map(bin => bin.days ? (values ? bin.cents : bin.count) / bin.days : 0);
  const maximum = Math.max(...scores, 1);
  const hours = report.byHour.filter(item => item.count).sort((a, b) => (values ? b.cents - a.cents : b.count - a.count) || a.hour - b.hour);
  return <section className={ui.panel} aria-label={nl ? "Bestelpatronen" : "Ordering patterns"}>
    <div className={ui.top}><h2>{nl ? "Wanneer wordt er besteld?" : "When do orders come in?"}</h2>
      <div className={ui.controls}><label>{nl ? "Bekijken op" : "Analyze by"}<select value={basis} onChange={e => setBasis(e.target.value as typeof basis)}>
        <option value="count">{nl ? "Aantal" : "Orders"}</option><option value="value">{nl ? "Bestelwaarde" : "Order value"}</option>
      </select></label></div>
    </div>
    <div className={ui.split}>
      <div><h3>{nl ? "Gemiddelde per weekdag" : "Weekday average"}</h3>
        <p className={ui.note}>{nl ? "Volledige dagen vanaf de eerste bestelling, inclusief dagen zonder orders. Het aantal dagen staat tussen haakjes." : "Complete days from the first order, including days with no orders. Sample days in parentheses."}</p>
        {report.weekdays.map((bin, i) => <div className={ui.weekday} key={i}>
          <span>{dayFormat.format(Date.UTC(2024, 0, i + 1))} ({bin.days})</span>
          <i aria-hidden="true"><b style={{ width: 100 * scores[i] / maximum + "%" }}/></i>
          <strong>{bin.days ? number(scores[i]) : "—"}</strong>
        </div>)}
      </div>
      <div><h3>{nl ? "Topuren" : "Top hours"}</h3>
        <p className={ui.note}>{nl ? "Besteltijd in Amsterdam, inclusief vandaag indien geselecteerd. Dit is geen afhaaltijd of aankomsttijd." : "Order creation time in Amsterdam, including today if selected. Pickup and arrival times can differ."}</p>
        {hours.slice(0, 3).map(row => <div className={ui.row} key={row.hour}><span>{String(row.hour).padStart(2, "0")}:00 – {String(row.hour).padStart(2, "0")}:59</span><strong>{row.count} · {money(row.cents / 100, lang)}</strong></div>)}
        {!hours.length && <p className={ui.note}>{nl ? "Geen bestellingen" : "No orders"}</p>}
        <h3>{nl ? "Bezorging en afhalen" : "Delivery and pickup"}</h3>
        {report.channels.map(([name, row]) => <div className={ui.row} key={name}>
          <span>{name === "pickup" ? (nl ? "Afhalen" : "Pickup") : name === "delivery" ? (nl ? "Bezorging" : "Delivery") : (nl ? "Onbekend" : "Unknown")} · {row.count} ({percent(row.count / report.current.count * 100, lang)})</span>
          <strong>{money(row.cents / 100, lang)}<small>{nl ? "Gem." : "Avg."} {money(row.cents / 100 / row.count, lang)}</small></strong>
        </div>)}
      </div>
    </div>
  </section>;
}
