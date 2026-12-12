import { useMemo, useState } from "react";
import { useLang, useStore } from "../providers";
import { CHRISTMAS_DATES } from "../lib/christmas";
import { SITE_ID } from "../lib/data";
import { amsterdamDateKey, shiftCalendarDate } from "../lib/adminMetrics";
import { listPage } from "../lib/adminList";
import { AdminChristmas } from "./AdminChristmas";
import { AdminPagination, focusResults, usePageSize } from "./AdminPagination";
import { filterReservations, type ReservationFilter } from "./adminReservations";
import { ServiceCard, useServiceLabels } from "./ServiceCard";
import { ServiceCalendar } from "./ServiceCalendar";
import { ServicePrint } from "./ServicePrint";
import { arrivalBands, attendance, emptySearch, searchBookings, searchError, siteName, type ServiceSearch } from "./serviceModel";
import styles from "./service.module.css";

const resultsId = "workspace-service-results";

export function ServiceDesk({ now }: { now: number }) {
  const { t, lang } = useLang();
  const { reservations } = useStore();
  const nl = lang === "nl";
  const labels = useServiceLabels();
  const today = amsterdamDateKey(now);
  const tomorrow = shiftCalendarDate(today, 1);
  const [scope, setScope] = useState<ReservationFilter>("upcoming");
  const [calendar, setCalendar] = useState(false);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [search, setSearch] = useState(emptySearch);
  const [privateMode, setPrivateMode] = useState(false);
  const [page, setPage] = useState(1);
  const [size, setSize] = usePageSize("service", 10);
  const christmas = typeof scope === "object" ? scope : null;
  const sites = useMemo(() => Array.from(new Set([SITE_ID, ...reservations.map(row => row.site).filter(Boolean)])), [reservations]);
  const source = useMemo(() => filterReservations(reservations, scope, today), [reservations, scope, today]);
  const view = useMemo(() => searchBookings(source, search), [source, search]);
  const visible = useMemo(() => calendar ? view.filter(row => row.date.startsWith(month)) : view, [calendar, month, view]);
  const totals = attendance(visible);
  const result = listPage(visible, page, size);
  const problem = searchError(search);
  const singleDate = search.date || christmas?.day;
  const bands = useMemo(() => singleDate && !calendar && !problem
    ? arrivalBands(searchBookings(source, { ...search, from: "", to: "" })) : [], [singleDate, calendar, problem, search, source]);
  const maximum = Math.max(1, ...bands.map(item => item.booked + item.pending));

  function change(patch: Partial<ServiceSearch>) {
    setSearch(previous => ({ ...previous, ...patch }));
    setPage(1);
  }
  function choose(filter: ReservationFilter) {
    setScope(filter);
    setSearch({ ...emptySearch, sort: filter === "all" ? "reverse" : "arrival" });
    setMonth((typeof filter === "object" ? filter.day ?? CHRISTMAS_DATES[0] : today).slice(0, 7));
    setCalendar(false);
    setPage(1);
  }
  function chooseDate(date: string) {
    setScope("all");
    setCalendar(false);
    setMonth((date || today).slice(0, 7));
    change({ date, sort: "arrival", status: christmas ? "" : search.status, site: christmas ? SITE_ID : search.site });
  }
  function showMonth() {
    if (search.date) {
      setMonth(search.date.slice(0, 7));
      change({ date: "" });
    }
    setCalendar(true);
  }

  return <section className={styles.desk} aria-labelledby="workspace-reservations">
    <div className={styles.heading}>
      <div>
        <h2 id="workspace-reservations" tabIndex={-1}>{t.admin.reservationsTitle}</h2>
        <p>{t.admin.reservationsSub} · {nl ? "Amsterdamse tijd" : "Amsterdam time"}</p>
      </div>
      <button type="button" className={styles.jump} onClick={() => focusResults(resultsId)}>
        {nl ? "Naar resultaten" : "Jump to matches"} ({visible.length}) ↓
      </button>
      <div className={styles.tools} role="group" aria-label={nl ? "Weergave" : "View"}>
        <button type="button" aria-pressed={!calendar} onClick={() => setCalendar(false)}>{nl ? "Lijst" : "List"}</button>
        <button type="button" aria-pressed={calendar} onClick={showMonth}>{nl ? "Kalender" : "Calendar"}</button>
      </div>
    </div>
    <div className={styles.tools} role="group" aria-label={nl ? "Periode" : "Period"}>
      <button type="button" aria-pressed={scope === "upcoming" && !search.date} onClick={() => choose("upcoming")}>{t.admin.resUpcoming}</button>
      <button type="button" aria-pressed={scope === "all" && !search.date} onClick={() => choose("all")}>{t.admin.resAll}</button>
      <button type="button" aria-pressed={today === search.date} onClick={() => chooseDate(today)}>{nl ? "Vandaag" : "Today"}</button>
      <button type="button" aria-pressed={tomorrow === search.date} onClick={() => chooseDate(tomorrow)}>{nl ? "Morgen" : "Tomorrow"}</button>
      <button type="button" aria-pressed={!!christmas} onClick={() => choose({ group: "active" })}>{nl ? "Kerst" : "Christmas"} {CHRISTMAS_DATES[0].slice(0, 4)}</button>
    </div>
    {(christmas || today <= CHRISTMAS_DATES[CHRISTMAS_DATES.length - 1]) &&
      <AdminChristmas today={today} filter={christmas} onSelect={choose} />}

    <div className={styles.filters}>
      <label>{nl ? "Zoek een reservering" : "Find a booking"}
        <input type="search" autoComplete="off" spellCheck={false} value={search.query}
          placeholder={nl ? "Naam, RSV-, telefoon, e-mail, notitie" : "Name, RSV-, phone, email, note"}
          onChange={event => change({ query: event.target.value })} />
      </label>
      <label>{nl ? "Datum" : "Date"}
        <input type="date" min="1000-01-01" max="9999-12-31" value={search.date} onChange={event => chooseDate(event.target.value)} />
      </label>
      {!christmas && <label>{nl ? "Locatie" : "Location"}
        <select value={search.site} onChange={event => change({ site: event.target.value })}>
          <option value="">{nl ? "Alle locaties" : "All locations"}</option>
          {sites.map(site => <option key={site} value={site}>{siteName(site)}</option>)}
        </select>
      </label>}
      {!christmas && <label>Status
        <select value={search.status} onChange={event => {
          const status = event.target.value;
          if (scope === "upcoming" && status && status !== "confirmed" && status !== "pending") setScope("all");
          change({ status });
        }}>
          <option value="">{nl ? "Alle in selectie" : "All in scope"}</option>
          <option value="active">{nl ? "Alle actieve" : "All active"}</option>
          {Object.entries(labels).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select>
      </label>}
      {!calendar && <label>{nl ? "Sorteren" : "Sort"}
        <select value={search.sort} onChange={event => change({ sort: event.target.value })}>
          <option value="arrival">{nl ? "Vroegste aankomst" : "Earliest arrival"}</option>
          <option value="reverse">{nl ? "Laatste aankomst" : "Latest arrival"}</option>
          <option value="recent">{nl ? "Net geboekt" : "Recently booked"}</option>
          <option value="largest">{nl ? "Grootste groep" : "Largest party"}</option>
          <option value="name">{nl ? "Gastnaam" : "Guest name"}</option>
        </select>
      </label>}
    </div>
    <div className={styles.controls}>
      <label><input type="checkbox" checked={search.notes} onChange={event => change({ notes: event.target.checked })} />
        {nl ? "Alleen met notitie" : "With notes only"}</label>
      <label><input type="checkbox" checked={privateMode} onChange={event => {
        setPrivateMode(event.target.checked);
        if (event.target.checked && search.query) change({ query: "" });
      }} />
        {nl ? "Gastgegevens verbergen" : "Hide guest details"}</label>
      <button type="button" className={styles.button} onClick={() => choose("upcoming")}>{nl ? "Filters wissen" : "Reset filters"}</button>
    </div>
    <details className={styles.refine}>
      <summary>{nl ? "Aankomsttijd en groepsgrootte" : "Arrival time and party size"}
        {(search.from || search.to) && <b> · {search.from || "00:00"}–{search.to || "23:59"}</b>}
        {(search.minimum || search.maximum) && <b> · {search.minimum || "1"}–{search.maximum || "∞"} {nl ? "gasten" : "guests"}</b>}
      </summary>
      <div className={styles.range}>
        <label>{nl ? "Van" : "From"}<input type="time" value={search.from} aria-invalid={problem === "time"} onChange={event => change({ from: event.target.value })} /></label>
        <label>{nl ? "Tot en met" : "Through"}<input type="time" value={search.to} aria-invalid={problem === "time"} onChange={event => change({ to: event.target.value })} /></label>
        <label>{nl ? "Min. gasten" : "Min. guests"}<input type="number" min={1} value={search.minimum} aria-invalid={problem === "size"} onChange={event => change({ minimum: event.target.value })} /></label>
        <label>{nl ? "Max. gasten" : "Max. guests"}<input type="number" min={1} value={search.maximum} aria-invalid={problem === "size"} onChange={event => change({ maximum: event.target.value })} /></label>
        <button type="button" className={styles.button} onClick={() => change({ from: "", to: "", minimum: "", maximum: "" })}>{nl ? "Bereik wissen" : "Clear range"}</button>
      </div>
    </details>
    {problem && <p role="alert">{problem === "time" ? (nl ? "Kies een eindtijd na de begintijd." : "End time must not precede the start time.") :
      (nl ? "Kies positieve gehele aantallen, met het minimum eerst." : "Enter positive whole numbers, minimum first.")}</p>}

    {bands.length > 0 && <section className={styles.bands}>
      <h3>{nl ? "Aankomsten per halfuur" : "Arrivals per half hour"}</h3>
      <p>{nl ? "Geboekte gasten en open aanvragen vóór het tijdfilter. Kies een blok om te filteren." :
        "Booked and pending guests before time filtering. Select a slot to filter."}</p>
      <div>
        {bands.map(item => {
          const selected = search.from === item.from && search.to === item.to;
          return <button type="button" key={item.from} aria-pressed={selected}
            onClick={() => change(selected ? { from: "", to: "" } : { from: item.from, to: item.to })}>
            <strong>{item.from}</strong>
            <span className={styles.track} aria-hidden="true"><i style={{width: 100 * item.booked / maximum + "%"}} />
              <em style={{width: 100 * item.pending / maximum + "%"}} /></span>
            <span>{item.booked} {nl ? "geboekt" : "booked"}</span>
            {!!item.pending && <span>+{item.pending} {nl ? "in afwachting" : "pending"}</span>}
          </button>;
        })}
      </div>
    </section>}
    <div className={styles.summary}>
      <h3 id={resultsId} tabIndex={-1} aria-live="polite">{nl ? "Resultaten" : "Matches"} {visible.length}
        {calendar && <> · {month}</>}</h3>
      <span>{christmas ? siteName(SITE_ID) : search.site ? siteName(search.site) : nl ? "Alle locaties" : "All locations"}</span>
      <span>{nl ? "Geboekte gasten" : "Booked guests"} <b>{totals.booked}</b></span>
      <span>{nl ? "Gasten in afwachting" : "Pending guests"} <b>{totals.pending}</b></span>
      <span>{nl ? "Grootste actieve groep" : "Largest active party"} <b>{totals.largest || "—"}</b></span>
      {totals.notes > 0 && <span>{nl ? "Actief met notitie" : "Active with notes"} <b>{totals.notes}</b></span>}
      {totals.inactive > 0 && <span>{nl ? "Inactieve reserveringen" : "Inactive bookings"} <b>{totals.inactive}</b></span>}
      <ServicePrint rows={visible} nl={nl} disabled={!totals.active} />
    </div>
    {!problem && calendar ? <ServiceCalendar rows={visible} month={month} today={today} nl={nl} fixed={!!christmas}
      upcoming={scope === "upcoming"} onMonth={setMonth} onDate={date => {
        if (christmas && CHRISTMAS_DATES.some(day => day === date)) {
          setScope({ ...christmas, day: CHRISTMAS_DATES.find(day => day === date) });
          setCalendar(false);
          setPage(1);
        } else {
          change({ date, sort: "arrival" });
          setCalendar(false);
        }
        focusResults(resultsId);
      }} /> : !problem && !result.total ? <p className={styles.empty}>{nl ? "Geen reserveringen in deze selectie." : "No bookings match these filters."}</p> :
      !problem && <>
        <ul className={styles.cards}>{result.items.map(row => <ServiceCard key={row.id} row={row} privateMode={privateMode} />)}</ul>
        <AdminPagination page={result.page} pages={result.pages} total={result.total} size={size}
          onPage={setPage} onSize={setSize} target={resultsId} label={t.admin.reservationsTitle} />
      </>}
    <button type="button" className={styles.jump} onClick={() => focusResults("workspace-reservations")}>
      {nl ? "Terug naar filters" : "Back to filters"} ↑
    </button>
  </section>;
}
