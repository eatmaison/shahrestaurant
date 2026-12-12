import Link from "next/link";
import { CHRISTMAS_DATES, type ChristmasDate } from "../lib/christmas";
import { FESTIVE_COPY } from "../lib/festive";
import { localizedPath, PUBLIC_PATHS, type SiteLocale } from "../lib/locale";
import styles from "./ChristmasDates.module.css";

export function ChristmasDates({ dates, lang }: { dates: readonly ChristmasDate[]; lang: SiteLocale }) {
  const copy = FESTIVE_COPY[lang];
  const reservations = localizedPath(PUBLIC_PATHS.reservations, lang);
  return (
    <nav className={styles.calendar} aria-label={copy.choose}>
      <p>{copy.choose}</p>
      <div>
        {dates.map(day => (
          <Link key={day} href={`${reservations}?kerst=${day}`} prefetch={false}>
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
