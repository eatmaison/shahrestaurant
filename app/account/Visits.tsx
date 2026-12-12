import { useMemo, useState } from "react";
import Link from "next/link";
import { FaCalendarCheck, FaLocationDot, FaPhone } from "react-icons/fa6";
import { useLang, useStore } from "../providers";
import { useRestaurantClock } from "../lib/useRestaurantClock";
import { CHRISTMAS_LATER_OCCASION, CHRISTMAS_OCCASION, CHRISTMAS_TITLE } from "../lib/christmas";
import { downloadReservationCalendar } from "../lib/reservationCalendar";
import { pick3, PUBLIC_PATHS } from "../lib/locale";
import type { Reservation, ReservationStatus, User } from "../lib/types";
import { guestVisits, localDate } from "./activity";
import styles from "./dashboard.module.css";

const directions = "https://www.google.com/maps/dir/?api=1&destination=Klaprozenweg+36a,+1032+KL+Amsterdam";
const address = "Klaprozenweg 36a, 1032 KL Amsterdam";

function Visit({ row, upcoming, today }: { row: Reservation; upcoming: boolean; today: string }) {
  const { t, lang } = useLang();
  const booking = t.reservations;
  const [calendarError, setCalendarError] = useState(false);
  const statuses: Record<ReservationStatus, string> = {
    confirmed: booking.statusConfirmed, pending: booking.statusPending, cancelled: booking.statusCancelled,
    declined: booking.statusDeclined, arrived: pick3(lang, "Aanwezig", "Arrived", "Гости пришли"),
    no_show: pick3(lang, "Niet verschenen", "No-show", "Гости не пришли"),
  };
  const labels: Record<string, string> = {
    birthday: booking.occasionBirthday, romantic: booking.occasionRomantic, business: booking.occasionBusiness,
    family: booking.occasionFamily, other: booking.occasionOther,
    [CHRISTMAS_OCCASION]: CHRISTMAS_TITLE + pick3(lang, " · Online betaald", " · Prepaid", " · Оплачено онлайн"),
    [CHRISTMAS_LATER_OCCASION]: CHRISTMAS_TITLE + pick3(lang, " · Betalen in het restaurant", " · Pay at the restaurant", " · Оплата в ресторане"),
  };
  const occasion = row.occasion && Object.hasOwn(labels, row.occasion) ? labels[row.occasion] : "";
  const repeat = PUBLIC_PATHS.reservations[lang] + (Number.isInteger(row.guests) && row.guests >= 1 && row.guests <= 8 ? "?guests=" + row.guests : "");
  return <article className={styles.visit} data-upcoming={upcoming} aria-label={`RSV-${row.reservationNumber}`}>
    <div>
      <div className={styles.line}>
        <strong className={styles.badge}>{statuses[row.status]}</strong>
        <span>RSV-{row.reservationNumber}</span>
      </div>
      <h3>{upcoming && today === row.date && <>{pick3(lang, "Vandaag", "Today", "Сегодня")} · </>}
        <time dateTime={row.date}>{localDate(row.date, lang)}</time>
      </h3>
      <p className={styles.line}>
        <time dateTime={row.time}>{row.time} · Amsterdam</time>
        <span>{booking.guests} · {row.guests}</span>
      </p>
      {occasion && <p className={styles.detail}>{occasion}</p>}
      {upcoming && <p className={styles.detail}>{address}</p>}
    </div>
    {upcoming ? <div className={styles.actions}>
      <button type="button" className={styles.action} onClick={() => {
        try { downloadReservationCalendar(row); setCalendarError(false); } catch { setCalendarError(true); }
      }}>
        <FaCalendarCheck aria-hidden="true" />
        {pick3(lang, "In agenda", "Add to calendar", "В календарь")}
      </button>
      <a className={styles.action} href={directions} target="_blank" rel="noopener noreferrer">
        <FaLocationDot aria-hidden="true" />{booking.getDirections}
      </a>
      {calendarError && <p role="alert">{pick3(lang, "Downloaden lukt niet. Noteer de tijd hierboven.",
        "Calendar download unavailable. Save the time shown above.", "Загрузить файл не удалось. Сохраните время, указанное выше.")}</p>}
    </div> : <Link prefetch={false} href={repeat} className={styles.action}>
      {pick3(lang, "Nieuwe reservering", "Book another table", "Забронировать ещё раз")}
    </Link>}
  </article>;
}

export function Visits({ user }: { user: User }) {
  const { reservations, catalogStatus } = useStore();
  const { lang, t } = useLang();
  const now = useRestaurantClock();
  const { upcoming, archive } = useMemo(() => guestVisits(reservations, user, now), [reservations, user, now]);
  const [limit, setLimit] = useState(4);
  const today = now.slice(0, 10);
  return <section id="account-visits" className={styles.panel} aria-labelledby="visits-title" tabIndex={-1}>
    <div className={styles.heading}>
      <h2 id="visits-title">{t.reservations.myReservations}</h2>
      <Link prefetch={false} href={PUBLIC_PATHS.reservations[lang]!} className={styles.primary}>
        {pick3(lang, "Tafel reserveren", "Book a table", "Забронировать столик")}
      </Link>
    </div>
    {!now || (!upcoming.length && !archive.length && catalogStatus === "loading")
      ? <p role="status">{pick3(lang, "Reserveringen laden…", "Loading reservations…", "Загрузка бронирований…")}</p>
      : <>
        {upcoming.length ? <div data-next-visit>
          <Visit row={upcoming[0]} upcoming today={today} />
          {upcoming.length > 1 && <details className={styles.fold}>
            <summary>{pick3(lang, "Andere geplande bezoeken", "Other upcoming visits", "Другие предстоящие визиты")} · {upcoming.length - 1}</summary>
            {upcoming.slice(1).map(row => <Visit key={row.id} row={row} upcoming today={today} />)}
          </details>}
        </div> : catalogStatus === "ready" && <p className={styles.detail}>
          {pick3(lang, "Geen geplande bezoeken aan Shah.", "No upcoming visits to Shah.", "Нет предстоящих визитов в Shah.")}
        </p>}
        {archive.length > 0 && <details className={styles.fold} data-visit-archive>
          <summary>{pick3(lang, "Eerdere en geannuleerde reserveringen", "Past and cancelled bookings", "Прошлые и отменённые бронирования")} · {archive.length}</summary>
          {archive.slice(0, limit).map(row => <Visit row={row} key={row.id} upcoming={false} today={today} />)}
          {archive.length > limit && <button className={styles.action} type="button" onClick={() => {
            setLimit(n => n + 4);
            requestAnimationFrame(() => document.querySelectorAll<HTMLElement>("[data-visit-archive] article a")[limit]?.focus());
          }}>
            {pick3(lang, "Meer reserveringen", "More reservations", "Ещё бронирования")}
          </button>}
        </details>}
      </>}
    <div className={styles.links}>
      <Link prefetch={false} href={PUBLIC_PATHS.reservations[lang] + "#my-reservations"}>
        {pick3(lang, "Reserveringen beheren", "Manage reservations", "Управление бронированиями")}
      </Link>
      <a href="tel:+31203412995"><FaPhone aria-hidden="true" /> +31 20 341 2995</a>
    </div>
  </section>;
}
