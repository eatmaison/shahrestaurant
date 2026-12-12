import Link from "next/link";
import { absoluteTime, downloadCsv, money } from "./adminFormat";
import { orderSheet, type DiningOverview, type OrdersOverview } from "./overviewData";
import styles from "./overview.module.css";

type Props = {
  dining: DiningOverview;
  work: OrdersOverview;
  lang: "nl" | "en";
  accounts: number;
  unverified: number;
  vip: number;
};

export function AdminAttention({ dining, work, lang, accounts, unverified, vip }: Props) {
  const nl = lang === "nl";
  const { paid, prior, queue } = work;
  const delta = paid.cents - prior.cents;
  const checks: [number, string, string][] = [
    [dining.days[0].elapsed.length, nl ? "Shah · aankomst nakijken" : "Shah · check arrival", "reservations"],
    [dining.pending, nl ? "Shah · aanvragen vanaf vandaag" : "Shah · pending from today", "reservations"],
    [work.pickupDue, nl ? "Afgehaald, betaling controleren" : "Collected, check payment", "orders"],
    [work.invoiceDue, nl ? "Geleverd, factuur niet verstuurd" : "Delivered, invoice not sent", "orders"],
    [work.failed, nl ? "Betaalpoging vandaag niet geslaagd" : "Unsuccessful online payment today", "orders"],
    [vip, nl ? "Open VIP-aanvragen" : "Pending VIP requests", "vip"],
  ];
  const tasks = checks.filter(([count]) => count > 0);
  const audit = [
    [dining.invalid, nl ? "Ongeldige reserveringen overgeslagen" : "Invalid bookings skipped"],
    [dining.duplicates, nl ? "Dubbele reserveringen samengevoegd" : "Duplicate bookings merged"],
    [work.duplicates, nl ? "Dubbele bestellingen samengevoegd" : "Duplicate orders merged"],
    [work.badTime, nl ? "Ongeldige of toekomstige besteldatum" : "Invalid or future order date"],
    [work.badValue, nl ? "Ongeldig bedrag buiten de omzet" : "Invalid amount excluded from sales"],
    [work.conflicts, nl ? "Tegenstrijdige betaalstatus overgeslagen" : "Conflicting payment flags skipped"],
  ].filter(([value]) => !!value);
  return <div className={styles.side}>
    <section className={styles.attention} aria-labelledby="attention-title">
      <h3 id="attention-title">{nl ? "Eerst controleren" : "Review first"}</h3>
      <p className={styles.muted}>{nl ? "Shah voor reserveringen, alle locaties voor de overige controles." : "Shah bookings and group-wide order and VIP checks."}</p>
      {tasks.length ? <ul>
        {tasks.map(([count, label, section]) => <li key={label}>
          <a href={"#workspace-" + section}><b>{count}</b><span>{label}</span><span aria-hidden="true">→</span></a>
        </li>)}
      </ul> : <p className={styles.empty}>{nl ? "Geen open punten in deze controles." : "No outstanding items in these checks."}</p>}
      {dining.oldest && <p className={styles.muted}>{nl ? "Oudste open aanvraag" : "Oldest pending request"} · {absoluteTime(dining.oldest, lang)}</p>}
    </section>
    <section className={styles.work} aria-labelledby="orders-overview-title">
      <div className={styles.heading}>
        <h3 id="orders-overview-title">{nl ? "Alle locaties" : "All locations"}</h3>
        <a href="#workspace-orders">{nl ? "Bestellingen" : "Orders"} →</a>
      </div>
      <dl className={styles.workload}>
        {([
          [nl ? "Nieuw" : "New", queue.new],
          [nl ? "In bereiding" : "Preparing", queue.preparing],
          [nl ? "Onderweg" : "En route", queue.delivery],
          [nl ? "Afhaalklaar" : "Ready for pickup", queue.pickup],
        ] as const).map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
      </dl>
      <p className={styles.muted}>{nl ? "Open zonder planning" : "Open, unscheduled"} {work.open} · {nl ? "Apart ingepland" : "Scheduled separately"} {work.scheduled}</p>
      <div className={styles.paid}>
        <p>{nl ? "Vandaag besteld en als betaald gemarkeerd" : "Placed today and marked paid"}</p>
        <strong>{money(paid.cents / 100, lang)}</strong>
        <p>{nl ? "Bestellingen" : "Orders"} {paid.count}
          {paid.count > 0 && <> · {nl ? "Gemiddeld" : "Average"} {money(paid.cents / paid.count / 100, lang)}</>}</p>
        {work.history ? <p>{delta > 0 ? "+" : ""}{money(delta / 100, lang)} {nl ? "t.o.v." : "vs"} {work.priorDay} {nl ? "tot" : "through"} {dining.clock}
          {" · "}{money(prior.cents / 100, lang)} ({prior.count})</p> :
          <p>{nl ? "Onvoldoende historie voor dezelfde dag vorige week." : "Insufficient history for the same day last week."}</p>}
        <Link prefetch={false} href="/admin/stats">{nl ? "Naar statistieken" : "View statistics"} →</Link>
      </div>
      <details className={styles.details}>
        <summary>{nl ? "Gegevens en export" : "Data and export"}{audit.length > 0 && <b> · {nl ? "Controle nodig" : "Review needed"}</b>}</summary>
        <p>{nl
          ? "De vergelijking gebruikt de huidige betaalstatus en de besteltijd in Amsterdam. Reserveringen en losse tafelbetalingen tellen niet mee. De daglijst bevat alle actieve reserveringen op de gekozen dag, zonder namen of notities."
          : "The comparison uses current payment flags and Amsterdam order creation times. It excludes reservations and separate table payments. The day sheet includes all active bookings for the selected date, without names or note text."}</p>
        {audit.length > 0 && <ul>{audit.map(([count, label]) => <li key={label}>{label} · {count}</li>)}</ul>}
        <Link prefetch={false} href="/admin/customers">{accounts} accounts · {unverified} {nl ? "e-mails niet bevestigd" : "unverified emails"} →</Link>
        <button type="button" className={styles.textButton} disabled={!work.unique.length}
          onClick={() => downloadCsv("orders.csv", orderSheet(work.unique))}>
          {nl ? "Alle bestellingen met klantnamen · CSV" : "All orders with customer names · CSV"} ↓
        </button>
      </details>
    </section>
  </div>;
}
