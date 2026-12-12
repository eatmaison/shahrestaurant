import type { Reservation } from "../lib/types";
import { shiftReservationMonth } from "./adminReservations";
import { calendarGrid } from "./serviceModel";
import styles from "./service.module.css";

type Props = {
  rows: Reservation[]; month: string; today: string; nl: boolean; fixed: boolean; upcoming: boolean;
  onMonth: (month: string) => void; onDate: (date: string) => void;
};

export function ServiceCalendar({ rows, month, today, nl, fixed, upcoming, onMonth, onDate }: Props) {
  const { offset, days } = calendarGrid(rows, month);
  const maxGuests = Math.max(1, ...days.map(day => day.booked + day.pending));
  const locale = nl ? "nl-NL" : "en-GB";
  const navLabel = nl ? "Kies een maand" : "Choose month";
  const title = new Date(month + "-01T00:00Z").toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const weekdays = nl ? ["ma","di","wo","do","vr","za","zo"] : ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const current = today.slice(0, 7);
  const earliest = upcoming ? current : "1000-01";
  return <section className={styles.calendar} aria-label={navLabel}>
    <div className={styles.month}>
      <button type="button" className={styles.button} aria-label={nl ? "Vorige maand" : "Previous month"}
        disabled={fixed || month <= earliest} onClick={() => onMonth(shiftReservationMonth(month, -1))}>←</button>
      <h3 aria-live="polite">{title}</h3>
      <button type="button" className={styles.button} aria-label={nl ? "Volgende maand" : "Next month"}
        disabled={fixed || month >= "9999-12"} onClick={() => onMonth(shiftReservationMonth(month, 1))}>→</button>
      {!fixed && <>
        <input aria-label={navLabel} type="month" min={earliest} max="9999-12" value={month}
          onChange={event => {
            const value = event.target.value;
            if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= earliest) onMonth(value);
          }} />
        <button type="button" className={styles.button} onClick={() => onMonth(current)}>
          {nl ? "Deze maand" : "This month"}
        </button>
      </>}
    </div>
    <p>{nl ? "Per dag zie je de geboekte gasten en open aanvragen. Balken vergelijken gasten binnen deze maand." :
      "Each date shows booked guests and pending guests. Bars compare guest counts within this month."}</p>
    <div className={styles.grid}>
      {weekdays.map(name => <span aria-hidden="true" key={name}>{name}</span>)}
      {days.map(({ date, count, booked, pending }, i) => {
        const description = new Date(date + "T12:00Z").toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
        return <button type="button" key={date} style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
          aria-label={description + " · " + count + (nl ? " reserveringen, " : " bookings, ") + booked + (nl ? " geboekt, " : " booked, ") + pending + (nl ? " in afwachting" : " pending")}
          disabled={!count} aria-current={date === today ? "date" : undefined} onClick={() => onDate(date)}>
          <span><b>{Number(date.slice(8))}</b> <span>{weekdays[(i + offset) % 7]}</span></span>
          {count > 0 && <>
            <span>{booked} {nl ? "geboekt" : "booked"}{pending > 0 && <em> +{pending}</em>}</span>
            <span>{count} {nl ? "res." : "bookings"}</span>
            <span aria-hidden="true" className={styles.track}><i style={{width: 100 * booked / maxGuests + "%"}} />
              <em style={{width: 100 * pending / maxGuests + "%"}} /></span>
          </>}
        </button>;
      })}
    </div>
  </section>;
}
