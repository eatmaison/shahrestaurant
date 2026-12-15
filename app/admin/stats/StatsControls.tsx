import type { ReactNode } from "react";
import { amsterdamDateKey, shiftCalendarDate, type RangeFilter } from "../../lib/adminMetrics";
import styles from "./statsControls.module.css";

export function StatsPeriod({ range, now, snapshot, nl, change, scope }: {
  range: RangeFilter; now: number; snapshot: number; nl: boolean; change: (range: RangeFilter) => void; scope: string;
}) {
  const today = amsterdamDateKey(now), yesterday = shiftCalendarDate(today, -1);
  const items = [
    [nl ? "Gisteren" : "Yesterday", yesterday, yesterday],
    [nl ? "7 volledige dagen" : "7 complete days", shiftCalendarDate(today, -7), yesterday],
    [nl ? "Deze maand" : "Month to date", today.slice(0, 8) + "01", today],
    [nl ? "Dit jaar" : "Year to date", today.slice(0, 5) + "01-01", today],
  ];
  return <>
    <div className={styles.context}>
      <strong>{scope}</strong>
      {snapshot > 0 && <span>{nl ? "Gegevens geladen:" : "Data loaded:"} <time dateTime={new Date(snapshot).toISOString()}>
        {new Intl.DateTimeFormat(nl ? "nl-NL" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" }).format(snapshot)}
      </time> · Amsterdam</span>}
    </div>
    <div className={styles.actions} role="group" aria-label={nl ? "Extra periodekeuzes" : "Additional date shortcuts"}>
      {items.map(([title, startDate, endDate]) => <button key={title} type="button" aria-pressed={range.preset === "date" && range.startDate === startDate && range.endDate === endDate}
        onClick={() => change({ preset: "date", startDate, endDate })}>{title}</button>)}
      <button type="button" className={styles.reset} disabled={range.preset === "30d"} onClick={() => change({ preset: "30d" })}>{nl ? "Terug naar 30 dagen" : "Reset to 30 days"}</button>
    </div>
  </>;
}

export function StatsLifetime({ nl, children }: { nl: boolean; children: ReactNode }) {
  return <details open className={styles.history} id="statistics-history">
    <summary>{nl ? "Historisch overzicht · alle tijd" : "Historical overview · all time"}</summary>
    <p>{nl ? "Dit overzicht staat los van de gekozen periode hierboven." : "This overview is independent of the dates selected above."}</p>
    {children}
  </details>;
}
