"use client";

import { useMemo, useState } from "react";
import { useLang, useStore } from "../providers";
import { contentLang } from "../lib/locale";
import { christmasPackage } from "./adminReservations";
import { downloadCsv } from "./adminFormat";
import { AdminAttention } from "./AdminAttention";
import { diningOverview, hasTimestamp, ordersOverview, serviceSheet, type DiningOverview } from "./overviewData";
import styles from "./overview.module.css";

type Language = "nl" | "en";
type Day = DiningOverview["days"][number];
type Group = "upcoming" | "elapsed" | "pending" | "arrived" | "active";
const dateText = (date: string, nl: boolean, short = false) => new Date(date + "T12:00Z").toLocaleDateString(nl ? "nl-NL" : "en-GB", {
  weekday: short ? "short" : "long", day: "numeric", month: short ? undefined : "long", timeZone: "Europe/Amsterdam",
});

function Arrivals({ day, nl, today }: { day: Day; nl: boolean; today: boolean }) {
  const [group, setGroup] = useState<Group>(day.upcoming.length ? "upcoming" : "active");
  const [limit, setLimit] = useState(4);
  const labels = {
    upcoming: nl ? "Verwacht" : "Upcoming", elapsed: nl ? "Aankomst nakijken" : "Check arrival",
    pending: nl ? "In afwachting" : "Pending", arrived: nl ? "Aanwezig gemeld" : "Checked in",
    active: nl ? "Alle actieve" : "All active",
  };
  const rows = day[group];
  const options: Group[] = today ? ["upcoming", "elapsed", "pending", "arrived", "active"] : ["upcoming", "pending", "active"];
  return (
    <div className={styles.arrivals}>
      <div role="group" aria-label={nl ? "Selectie reserveringen" : "Filter reservations"} className={styles.groups}>
        {options.map(key => <button key={key} type="button" aria-pressed={key === group}
          onClick={() => { setGroup(key); setLimit(4); }}>{labels[key]} <b>{day[key].length}</b></button>)}
      </div>
      {group === "elapsed" && <p className={styles.muted}>{nl
        ? "De gereserveerde tijd is voorbij. Controleer bij de bediening of de gasten al zijn aangekomen."
        : "The booked time has passed. Check with the team before updating attendance."}</p>}
      {rows.length ? (
        <ol className={styles.list} aria-label={labels[group]} id="service-list">
          {rows.slice(0, limit).map(row => {
            const option = christmasPackage(row);
            return <li key={row.id}>
              <time dateTime={day.date + "T" + row.time}>{row.time}</time>
              <div>
                <strong>RSV-{row.reservationNumber}</strong>
                <span> · {row.guests} {row.guests === 1 ? (nl ? "gast" : "guest") : (nl ? "gasten" : "guests")}</span>
                {row.note?.trim() && <small>{nl ? "Lees notitie" : "Check note"}</small>}
                {option === "online" && <small>{nl ? "Kerst met cocktail" : "Christmas with cocktail"}</small>}
                {option === "later" && <small>{nl ? "Kerst · ter plaatse betalen" : "Christmas · pay later"}</small>}
              </div>
              <span className={styles.status}>{row.status === "arrived" ? labels.arrived : row.status === "pending"
                ? labels.pending : nl ? "Bevestigd" : "Confirmed"}</span>
            </li>;
          })}
        </ol>
      ) : <p className={styles.empty}>{nl ? "Geen reserveringen in deze selectie." : "No bookings in this selection."}</p>}
      {rows.length > 4 && <button className={styles.textButton} type="button" aria-controls="service-list" aria-expanded={limit > 4}
        onClick={() => setLimit(limit < rows.length ? limit + 8 : 4)}>
        {limit < rows.length ? (nl ? "Meer tonen" : "Show more") + " (" + (rows.length - limit) + ")" : nl ? "Minder tonen" : "Show less"}
      </button>}
    </div>
  );
}

function DiningPlanner({ dining, lang }: { dining: DiningOverview; lang: Language }) {
  const nl = lang === "nl";
  const [index, setIndex] = useState(0);
  const day = dining.days[index];
  const title = dateText(day.date, nl);
  const guestLabel = nl ? "geboekte gasten" : "booked guests";
  return (
    <section className={styles.planner} aria-labelledby="dining-title">
      <div className={styles.heading}>
        <h3 id="dining-title">{nl ? "Zaalplanning" : "Dining room"}</h3>
        <span className={styles.muted}>{nl ? "7 dagen" : "7 days"} · {dining.weekGuests} {guestLabel} · {dining.weekPending} {nl ? "in afwachting" : "pending"}</span>
      </div>
      <div role="group" aria-label={nl ? "Kies een dag" : "Select service day"} className={styles.week}>
        {dining.days.map((item, position) => (
          <button key={item.date} type="button" aria-pressed={position === index} aria-controls="service-day"
            aria-label={(position === 0 ? (nl ? "Vandaag" : "Today") : dateText(item.date, nl, true)) + " · " + dateText(item.date, nl) + " · " + item.bookedGuests + " " + guestLabel + " · " + item.pendingGuests + (nl ? " in afwachting" : " pending")}
            onClick={() => setIndex(position)}>
            <span>{position === 0 ? (nl ? "Vandaag" : "Today") : dateText(item.date, nl, true)}</span>
            <strong>{item.bookedGuests}</strong>
            {item.pending.length > 0 && <span className={styles.dot} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p className={styles.legend}>{nl ? "Gasten met bevestiging of aankomstregistratie" : "Confirmed and checked-in guests"}
        <span><i />{nl ? "Open aanvraag" : "Pending request"}</span></p>
      <div id="service-day" className={styles.day}>
        <div role="status" className={styles.focusDay}>
          <div>
            <h4>{title}</h4>
            <p>{day.bookedGuests} {guestLabel} · {day.pendingGuests} {nl ? "in afwachting" : "pending"}</p>
          </div>
          {day.peak && <div>
            <span>{nl ? "Drukste aankomstuur" : "Peak arrival hour"}</span>
            <p>{day.peak[0]} · {day.peak[1]} {day.peak[1] === 1 ? (nl ? "gast" : "guest") : (nl ? "gasten" : "guests")}</p>
          </div>}
        </div>
        <Arrivals key={day.date} day={day} nl={nl} today={index === 0} />
        <div className={styles.foot}>
          {day.withNotes > 0 && <span>{nl ? "Met notitie" : "With a note"} {day.withNotes}</span>}
          {day.noShows > 0 && <span>{nl ? "Niet gekomen" : "No-shows"} {day.noShows}</span>}
          <button className={styles.textButton} type="button" disabled={!day.active.length}
            title={nl ? "Alle actieve reserveringen op deze datum, zonder contactgegevens" : "All active bookings for this date without contact details"}
            onClick={() => downloadCsv("shah-" + day.date + ".csv", serviceSheet(day))}>{nl ? "Daglijst CSV" : "Day sheet CSV"} ↓</button>
          <a className={styles.primary} href="#workspace-reservations">{nl ? "Reserveringen beheren" : "Manage bookings"} →</a>
        </div>
      </div>
    </section>
  );
}

export function AdminOverview() {
  const lang = contentLang(useLang().lang);
  const nl = lang === "nl";
  const { orders, reservations, dataUpdatedAt, users, vipRequests } = useStore();
  const dining = useMemo(() => hasTimestamp(dataUpdatedAt) ? diningOverview(reservations, dataUpdatedAt) : null, [reservations, dataUpdatedAt]);
  const work = useMemo(() => hasTimestamp(dataUpdatedAt) ? ordersOverview(orders, dataUpdatedAt) : null, [orders, dataUpdatedAt]);
  if (!dining || !work) return <p role="status">{nl ? "Wacht op de eerste gegevens." : "Waiting for the first update."}</p>;
  const today = dining.days[0];
  return <section id="workspace-overview" className={styles.overview} aria-labelledby="overview-title">
    <header className={styles.hero}>
      <div>
        <p>Shah · Amsterdam-Noord</p>
        <h2 id="overview-title">{dateText(dining.today, nl)}</h2>
        <span>{nl ? "Bijgewerkt om" : "Updated at"} <time dateTime={new Date(dataUpdatedAt).toISOString()}>{dining.clock}</time> · Amsterdam</span>
      </div>
      <dl>
        <div><dt>{nl ? "Geboekte gasten" : "Booked guests"}</dt><dd>{today.bookedGuests}</dd></div>
        <div><dt>{nl ? "Aangekomen" : "Checked in"}</dt><dd>{today.arrivedGuests}</dd></div>
        <div><dt>{nl ? "Verwacht binnen 1 uur" : "Due in next hour"}</dt><dd>{today.nextHourGuests}</dd></div>
      </dl>
    </header>
    <div className={styles.columns}>
      <DiningPlanner key={dining.today} dining={dining} lang={lang} />
      <AdminAttention dining={dining} work={work} lang={lang} accounts={users.length}
        unverified={users.filter(user => !user.emailVerified).length} vip={vipRequests.filter(request => request.status === "pending").length} />
    </div>
  </section>;
}
