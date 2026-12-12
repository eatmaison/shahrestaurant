import Link from "next/link";
import { CHRISTMAS_DATES, CHRISTMAS_MAX_GUESTS, type ChristmasDate } from "../lib/christmas";
import { FESTIVE_COPY } from "../lib/festive";
import { localizedPath, pick3, PUBLIC_PATHS, type SiteLocale } from "../lib/locale";
import styles from "./ChristmasDates.module.css";

type DateProps = {
  dates: readonly ChristmasDate[];
  lang: SiteLocale;
  guests?: number;
  today?: string;
};

export function ChristmasDates({ dates, lang, guests, today }: DateProps) {
  const copy = FESTIVE_COPY[lang];
  const reservations = localizedPath(PUBLIC_PATHS.reservations, lang);
  const count = guests && Number.isInteger(guests) && guests > 0 && guests <= CHRISTMAS_MAX_GUESTS ? guests : null;
  const weekday = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "Europe/Amsterdam" });
  return (
    <nav className={styles.calendar} aria-label={copy.choose}>
      <p>{copy.choose}</p>
      <div>
        {dates.map(day => (
          <Link key={day} href={reservations + "?kerst=" + day + (count ? "&guests=" + count : "")} prefetch={false}>
            <span className={styles.weekday}>
              {today === day ? pick3(lang, "Vandaag", "Today", "Сегодня") : weekday.format(new Date(day + "T12:00:00Z"))}
            </span>
            <time dateTime={day}>{day.slice(-2)} {copy.month}</time>
            <span>{copy.dates[CHRISTMAS_DATES.indexOf(day)]}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M3 12h17m-7-7 7 7-7 7" />
            </svg>
          </Link>
        ))}
      </div>
    </nav>
  );
}
