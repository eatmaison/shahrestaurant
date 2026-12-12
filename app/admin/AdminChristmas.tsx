import { useEffect, useMemo, useState } from "react";
import { CHRISTMAS_DATES, CHRISTMAS_DEFAULT_SEATS } from "../lib/christmas";
import { useLang, useStore } from "../providers";
import { availableSeats, christmasTotals, type ChristmasFilter } from "./adminReservations";
import styles from "./admin.module.css";

type Props = {
  today: string;
  filter: ChristmasFilter | null;
  onSelect: (next: ChristmasFilter) => void;
};

export function AdminChristmas({ today, filter, onSelect }: Props) {
  const nl = useLang().lang === "nl";
  const { reservations, dataUpdatedAt } = useStore();
  const totals = useMemo(() => christmasTotals(reservations), [reservations]);
  const [snapshot, setSnapshot] = useState<{ at: number; data: unknown }>();
  const season = today <= CHRISTMAS_DATES[CHRISTMAS_DATES.length - 1];

  // Follow the dashboard's refresh controls. Holds and configured capacity
  // live on the server and cannot be inferred from the reservation list.
  useEffect(() => {
    if (!season) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let disposed = false;
    async function load() {
      let data: unknown = null;
      try {
        const response = await fetch("/api/christmas/checkout", { cache: "no-store", signal: controller.signal });
        if (response.ok) data = await response.json();
      } catch {
        // Keep reservation counts usable even if availability is offline.
      } finally {
        clearTimeout(timeout);
        if (!disposed) setSnapshot({ at: dataUpdatedAt, data });
      }
    }
    void load();
    return () => { disposed = true; clearTimeout(timeout); controller.abort(); };
  }, [dataUpdatedAt, season]);

  const groups = {
    active: nl ? "Alle actieve reserveringen" : "All active bookings",
    online: nl ? "Online vooruitbetaald" : "Prepaid online",
    later: nl ? "Betalen in het restaurant" : "Pay at restaurant",
    other: nl ? "Andere reserveringen" : "Other bookings",
    pending: nl ? "Wacht op bevestiging" : "Pending confirmation",
    inactive: nl ? "Inactieve reserveringen" : "Inactive bookings",
  };
  return (
    <section className={styles.christmas} aria-label={nl ? "Kerst bij Shah" : "Christmas at Shah"}>
      <div className={styles.tools}>
        <h3>{nl ? "Kerst bij Shah" : "Christmas at Shah"} · {CHRISTMAS_DATES[0].slice(0, 4)}</h3>
        <span className={styles.muted}>
          {nl ? "Actieve reserveringen" : "Active bookings"} {totals.reduce((sum, day) => sum + day.bookings, 0)}
          {" · "}{nl ? "Gasten" : "Guests"} {totals.reduce((sum, day) => sum + day.guests, 0)}
        </span>
      </div>
      <div className={styles.twoColumns}>
        {totals.map(({ day, guests, bookings, online, later, other, pending }) => {
          const free = availableSeats(snapshot?.data, day);
          return (
            <button type="button" className={styles.evening} key={day} aria-pressed={filter?.day === day}
              onClick={() => onSelect({ day, group: filter?.group ?? "active" })}>
              <span className={styles.eveningTitle}>
                <time dateTime={day}>{new Date(day + "T12:00:00Z").toLocaleDateString(nl ? "nl-NL" : "en-GB", {
                  weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Amsterdam",
                })}</time>
                {day >= today && <span>{nl ? "Vrije plaatsen" : "Free seats"} {snapshot?.at !== dataUpdatedAt
                  ? "…" : free ?? (nl ? "onbekend" : "unknown")}</span>}
              </span>
              <span><strong>{guests}</strong> {guests === 1 ? (nl ? "gast" : "guest") : (nl ? "gasten" : "guests")} · {nl ? "Reserveringen" : "Bookings"} {bookings}
                {pending > 0 && <span className={styles.gold}> · {groups.pending} {pending}</span>}
              </span>
              {guests > CHRISTMAS_DEFAULT_SEATS && <strong className={styles.capacityWarning}>
                {nl ? "Meer dan 100 gasten. Controleer de tafels." : "Over 100 guests. Check the seating plan."}
              </strong>}
              <span className={styles.muted}>
                {nl ? "Gasten per optie" : "Guests by option"} · {nl ? "Vooruitbetaald" : "Prepaid"} {online}
                {" · "}{nl ? "Ter plaatse" : "Pay later"} {later}
                {other > 0 && <> · {nl ? "Overig" : "Other"} {other}</>}
              </span>
            </button>
          );
        })}
      </div>
      {season && <p className={styles.muted}>{nl
        ? "Bij vrije plaatsen zijn tijdelijke betaalreserveringen al afgetrokken. Kies een avond om de lijst te openen."
        : "Free seats exclude temporary checkout holds. Select an evening to open its list."}</p>}
      {filter && <div className={styles.filters}>
        <button type="button" className={styles.button} aria-pressed={!filter.day}
          onClick={() => onSelect({ group: filter.group })}>{nl ? "Beide avonden" : "Both evenings"}</button>
        <label>{nl ? "Toon reserveringen" : "Show bookings"}
          <select value={filter.group} onChange={event => onSelect({ ...filter, group: event.target.value as ChristmasFilter["group"] })}>
            {Object.entries(groups).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select>
          {filter.group === "inactive" && <span>{nl ? "Geannuleerd, afgewezen of niet gekomen" : "Cancelled, declined or no-show"}</span>}
        </label>
      </div>}
    </section>
  );
}
