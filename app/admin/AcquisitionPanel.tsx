"use client";

import { useMemo, useState } from "react";
import type { RecentVisitor } from "../lib/types";
import { OBSERVATION_RETENTION_DAYS, observedPublicPath, type VisitorTelemetryStatus } from "../lib/visitorSignals";
import { absoluteTime } from "./adminFormat";
import {
  acquisitionSnapshot, channels, initialFilters, rankAcquisition, sections, selectAcquisition,
  type Channel, type Dimension, type Filters, type Section, type Sort,
} from "./acquisition";
import ui from "./acquisition.module.css";

type Language = "en" | "nl";
type Snapshot = ReturnType<typeof acquisitionSnapshot>;
type Report = ReturnType<typeof selectAcquisition>;
type Update = (change: Partial<Filters>) => void;

function share(n: number, total: number, lang: Language) {
  return total ? new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 1 }).format(n / total) : "—";
}

function channelNames(nl: boolean): Record<Channel, string> {
  return {
    search: nl ? "Zoekmachine" : "Search", social: "Social", campaign: nl ? "Campagne" : "Tagged campaign",
    referral: nl ? "Verwijzing" : "Referral", unknown: nl ? "Bron onbekend" : "Unknown source",
  };
}

function sectionNames(nl: boolean): Record<Section, string> {
  return {
    home: nl ? "Startpagina" : "Home", menu: nl ? "Menukaart" : "Menu",
    christmas: nl ? "Kerstdiner" : "Christmas dinner", reservations: nl ? "Reserveren" : "Reservations",
    events: nl ? "Evenementen" : "Events", other: nl ? "Niet herkend" : "Unrecognized",
  };
}

export function AcquisitionPanel({ visitors, status, at, lang }: {
  visitors: readonly RecentVisitor[]; status: VisitorTelemetryStatus; at: number; lang: Language;
}) {
  const nl = lang === "nl";
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filters>(initialFilters);
  const snapshot = useMemo(() => status === "available" && at > 0 ? acquisitionSnapshot(visitors, at) : undefined, [visitors, status, at]);
  const report = useMemo(() => snapshot && selectAcquisition(snapshot, filter), [snapshot, filter]);
  // The parent explains unavailable and unconfigured states. Do not present zero
  // traffic when the observation store cannot supply data.
  if (!snapshot || !report) return null;
  const { totals, excludedAutomation } = report;
  const update: Update = change => setFilter(previous => ({ ...previous, ...change }));
  const periods = { today: nl ? "Vandaag" : "Today", "24h": nl ? "Laatste 24 uur" : "Past 24 hours", "7d": nl ? "7 kalenderdagen" : "7 calendar days", retained: nl ? "Alle bewaarde gegevens" : "All retained" };
  const names = channelNames(nl), pages = sectionNames(nl);
  const clear = () => setFilter(initialFilters);
  const applied: { title: string; reset: Partial<Filters> }[] = [];
  if (filter.channel !== "all") applied.push({ title: names[filter.channel], reset: { channel: "all", engine: "" } });
  if (filter.engine) applied.push({ title: filter.engine, reset: { engine: "" } });
  if (filter.section !== "all") applied.push({ title: pages[filter.section], reset: { section: "all" } });
  if (filter.language !== "all") applied.push({ title: filter.language.toUpperCase(), reset: { language: "all" } });
  if (filter.audience !== "all") applied.push({ title: filter.audience === "guest" ? (nl ? "Gastbrowsers" : "Guest browsers") : "Accounts", reset: { audience: "all" } });
  if (filter.signal !== "exclude") {
    const labels = {
      all: nl ? "Alle signalen" : "All signals",
      "interaction-reported": nl ? "Interactie gemeld" : "Interaction reported",
      "possible-automation": nl ? "Mogelijke bots" : "Possible bots",
      unknown: nl ? "Onbekend signaal" : "Unknown signal",
    };
    applied.push({ title: labels[filter.signal], reset: { signal: "exclude" } });
  }
  const engineList = [...new Set(snapshot.contexts.map(context => context.engine).filter(Boolean).concat(filter.engine ? [filter.engine] : []))].sort();
  const metrics = [
    [nl ? "Waarnemingen" : "Contexts", totals.count],
    [nl ? "Zoekmachine" : "Search", totals.search],
    [nl ? "Google-verwijzer" : "Google referrer", totals.google],
    [nl ? "Kerstpagina als laatste" : "Christmas page last", totals.christmas],
    [nl ? "Reserveren als laatste" : "Reservation page last", totals.reservation],
  ] as const;
  const basis = filter.basis === "first" ? (nl ? "Eerste waarneming" : "First observed") : (nl ? "Laatste waarneming" : "Last observed");
  const filtered = Object.keys(initialFilters).some(key => filter[key as keyof Filters] !== initialFilters[key as keyof Filters]);
  return <section className={ui.panel} aria-labelledby="acquisition-title" id="workspace-acquisition">
    <div className={ui.top}>
      <div>
        <p className={ui.eyebrow}>{basis} · {report.activeDate || periods[filter.period]}</p>
        <h3 id="acquisition-title">{nl ? "Hoe gasten ons vinden" : "How guests find us"}</h3>
      </div>
      <button className={ui.action} type="button" aria-expanded={open} aria-controls="acquisition-body" onClick={() => setOpen(!open)}>
        {open ? (nl ? "Inklappen" : "Collapse") : (nl ? "Bronnen verkennen" : "Explore sources")} {open ? "−" : "+"}
      </button>
    </div>
    <p>{nl ? "Eén record per geladen account of gastbrowser met toestemming. Een laatst bekeken pagina bewijst geen reservering. De bezoekersfilters hieronder werken apart." : "One record per loaded account or guest browser with permission. The last observed page cannot confirm a booking. Visitor filters below work separately."}</p>
    {!!applied.length && <div role="group" aria-label={nl ? "Actieve bronfilters" : "Active source filters"} className={ui.applied}>
      {applied.map(({ title, reset }) => <button key={title} type="button" aria-label={(nl ? "Verwijder filter " : "Remove filter ") + title}
        onClick={() => update(reset)}>{title} <span aria-hidden="true">×</span></button>)}
    </div>}
    {!!snapshot.contexts.length && <dl className={ui.cards} aria-live="polite">
      {metrics.map(([label, amount], index) => <div key={label}>
        <dt>{label}</dt><dd>{amount}{index !== 0 && <small>{share(amount, totals.count, lang)}</small>}</dd>
      </div>)}
    </dl>}
    <div className={ui.line}>
      {!snapshot.contexts.length ? <p role="status">{nl ? "Geen bruikbare bronwaarnemingen geladen. We kunnen hieruit geen bezoekersaantal afleiden." : "No usable source observations loaded. Traffic volume is unknown."}</p>
        : !totals.count ? <p role="status">{nl ? "Geen waarnemingen voor deze selectie." : "No observations match this selection."}</p>
        : <p>{nl ? "Google valt onder zoekmachines. Betaald en organisch zijn niet te onderscheiden. " : "Google is part of search. Paid and organic placements cannot be distinguished. "}
          {filter.signal === "exclude" && <>{excludedAutomation} {nl ? "mogelijk geautomatiseerde records uitgesloten." : "possible automation records excluded."}</>}
        </p>}
      {filtered && <button className={ui.textAction} type="button" onClick={clear}>{nl ? "Bronfilters herstellen" : "Reset source filters"}</button>}
    </div>
    <div id="acquisition-body" hidden={!open}>
      {open && <>
        <p className={ui.note}>{nl ? "Geladen op " : "Loaded "}{absoluteTime(at, lang)} · Europe/Amsterdam. {nl
          ? "Anonieme browsers zijn meestal alleen de laatste 24 uur beschikbaar. Gekoppelde records kunnen langer zichtbaar zijn. Oudere datums zijn daardoor onvolledig."
          : "Most anonymous browsers are available for only 24 hours. Linked records may remain longer, so earlier dates have incomplete coverage."}</p>
        <div className={ui.controls}>
          <label>{nl ? "Periode" : "Period"}<select value={filter.period} onChange={event => update({ period: event.target.value as Filters["period"], date: "" })}>
            {Object.entries(periods).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select></label>
          <label>{nl ? "Datum op basis van" : "Date basis"}<select value={filter.basis} onChange={event => update({ basis: event.target.value as Filters["basis"], date: "" })}>
            <option value="first">{nl ? "Eerste waarneming" : "First observed"}</option>
            <option value="last">{nl ? "Laatste waarneming" : "Last observed"}</option>
          </select></label>
          <label>{nl ? "Brontype" : "Channel"}<select value={filter.channel} onChange={event => update({ channel: event.target.value as Filters["channel"], engine: "" })}>
            <option value="all">{nl ? "Alle bronnen" : "All channels"}</option>
            {channels.map(key => <option key={key} value={key}>{names[key]}</option>)}
          </select></label>
          <label>{nl ? "Zoekmachine" : "Search engine"}<select value={filter.engine} onChange={event => update({ engine: event.target.value, channel: event.target.value ? "search" : filter.channel })}>
            <option value="">{nl ? "Geen beperking" : "Any engine"}</option>
            {engineList.map(name => <option key={name}>{name}</option>)}
          </select></label>
          <label>{nl ? "Laatste onderdeel" : "Last page type"}<select value={filter.section} onChange={event => update({ section: event.target.value as Filters["section"] })}>
            <option value="all">{nl ? "Alle onderdelen" : "All pages"}</option>
            {sections.map(key => <option key={key} value={key}>{pages[key]}</option>)}
          </select></label>
          <label>{nl ? "Taal laatste pagina" : "Last page language"}<select value={filter.language} onChange={event => update({ language: event.target.value as Filters["language"] })}>
            <option value="all">{nl ? "Alle talen" : "All languages"}</option><option value="nl">Nederlands</option><option value="en">English</option><option value="ru">Русский</option>
          </select></label>
          <label>{nl ? "Soort record" : "Record type"}<select value={filter.audience} onChange={event => update({ audience: event.target.value as Filters["audience"] })}>
            <option value="all">{nl ? "Alle records" : "All records"}</option>
            <option value="guest">{nl ? "Gastbrowsers" : "Guest browsers"}</option>
            <option value="user">{nl ? "Accounts" : "Accounts"}</option>
          </select></label>
          <label>{nl ? "Browsersignaal" : "Browser signal"}<select value={filter.signal} onChange={event => update({ signal: event.target.value as Filters["signal"] })}>
            <option value="exclude">{nl ? "Zonder mogelijke bots" : "Exclude possible bots"}</option>
            <option value="interaction-reported">{nl ? "Interactie gemeld" : "Interaction reported"}</option>
            <option value="unknown">{nl ? "Onbekend signaal" : "Unknown signal"}</option>
            <option value="possible-automation">{nl ? "Mogelijke bots" : "Possible bots"}</option>
            <option value="all">{nl ? "Alle signalen" : "All signals"}</option>
          </select></label>
        </div>
        {filter.basis === "first" && <p>{nl ? "Alleen de datum van de eerste bron bepaalt deze selectie. De laatst bekende pagina kan later zijn waargenomen." : "This selection uses the first source date. The last known page may have been observed later."}</p>}
        {report.days.length > 1 && <ObservationDays report={report} update={update} lang={lang}/>}
        <AcquisitionBreakdown selected={report.selected} lang={lang} update={update}/>
        <SourceNotes snapshot={snapshot} report={report} filter={filter} lang={lang}/>
      </>}
    </div>
  </section>;
}

function ObservationDays({ report, lang, update }: { report: Report; lang: Language; update: Update }) {
  const nl = lang === "nl";
  const format = new Intl.DateTimeFormat(nl ? "nl-NL" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const max = Math.max(1, ...report.days.map(row => row.count));
  return <div className={ui.block}>
    <div className={ui.top}><h4>{nl ? "Bewaarde records per dag" : "Retained records by day"}</h4>
      {report.activeDate && <button className={ui.textAction} type="button" onClick={() => update({ date: "" })}>{nl ? "Alle dagen" : "All dates"}</button>}
    </div>
    <p>{nl ? "Nieuwste eerst. Goud toont zoekmachines binnen het dagtotaal. Kies een datum om de selectie te beperken. Randdagen kunnen onvolledig zijn." : "Newest first. Gold shows search within each total. Select a date to narrow the results. Boundary dates can be partial."}</p>
    <div className={ui.days} role="group" aria-label={nl ? "Datum kiezen" : "Select date"}>
      {[...report.days].reverse().map(row => <button key={row.date} type="button" aria-pressed={report.activeDate === row.date}
        aria-label={row.date + " · " + row.count + (nl ? " totaal, " : " total, ") + row.search + (nl ? " via zoekmachines" : " from search")}
        onClick={() => update({ date: report.activeDate === row.date ? "" : row.date })}>
        <span>{row.count}</span>
        <i aria-hidden="true"><b style={{ height: row.count / max * 100 + "%" }}/><em style={{ height: row.search / max * 100 + "%" }}/></i>
        <span>{format.format(Date.parse(row.date + "T12:00Z"))}</span>
        <small>{row.search} {nl ? "zoek" : "search"}</small>
      </button>)}
    </div>
  </div>;
}

function AcquisitionBreakdown({ selected, lang, update }: { selected: Report["selected"]; lang: Language; update: Update }) {
  const nl = lang === "nl";
  const [dimension, setDimension] = useState<Dimension>("channel"), [sort, setSort] = useState<Sort>("volume");
  const [limit, setLimit] = useState(8);
  const { ranked, total } = useMemo(() => rankAcquisition(selected, dimension, sort), [selected, dimension, sort]);
  const names = channelNames(nl);
  const groups: Record<Dimension, string> = {
    channel: nl ? "Brontype" : "Channel",
    search: nl ? "Zoekmachine" : "Search engine", referral: nl ? "Verwijzende site" : "Referral host",
    social: nl ? "Sociaal netwerk" : "Social network", source: nl ? "Campagnebron" : "Campaign source",
    campaign: nl ? "Campagnenaam" : "Campaign name", medium: nl ? "Campagnemedium" : "Campaign medium",
    page: nl ? "Laatste openbare pagina" : "Last public page", language: nl ? "Taal laatste pagina" : "Last page language",
  };
  const sensitive = ["source", "medium", "campaign", "referral"].includes(dimension);
  const drill = (key: string) => {
    if (dimension === "channel") { update({ channel: key as Channel, engine: "" }); setDimension("page"); }
    if (dimension === "search") { update({ channel: "search", engine: key }); setDimension("page"); }
    if (dimension === "language") { update({ language: key as Filters["language"] }); setDimension("channel"); }
    setLimit(8);
    requestAnimationFrame(() => document.getElementById("acquisition-ranking")?.focus());
  };
  return <div className={ui.block}>
    <h4 id="acquisition-ranking" tabIndex={-1}>{nl ? "Herkomst en laatste pagina" : "Source and latest page"}</h4>
    <div className={ui.controls}>
      <label>{nl ? "Groeperen op" : "Group by"}<select value={dimension} onChange={event => { setDimension(event.target.value as Dimension); setLimit(8); }}>
        {Object.entries(groups).map(([key, title]) => <option value={key} key={key}>{title}</option>)}
      </select></label>
      <label>{nl ? "Rangschikken op" : "Rank by"}<select value={sort} onChange={event => { setSort(event.target.value as Sort); setLimit(8); }}>
        <option value="volume">{nl ? "Aantal records" : "Record count"}</option>
        <option value="reservation">{nl ? "Reserveren als laatste" : "Reservation page last"}</option>
        <option value="christmas">{nl ? "Kerstpagina als laatste" : "Christmas page last"}</option>
        <option value="interaction">{nl ? "Interactie gemeld" : "Interaction reported"}</option>
        <option value="name">{nl ? "Naam" : "Name"}</option>
      </select></label>
    </div>
    <p role="status">{total} / {selected.length} {nl ? "records hebben dit kenmerk. Het percentage gebruikt alle geselecteerde records." : "records have this attribute. Shares use all selected records."}</p>
    {sensitive && <p>{nl ? "Labels met minder dan drie records en mogelijk identificerende codes worden samengevoegd. Tags zijn opgegeven door de afzender." : "Labels with fewer than three records and possible identifying codes are pooled. Campaign tags are sender supplied."}</p>}
    {dimension === "search" && <p>{nl ? "Een Google-verwijzer bewijst geen organisch zoekresultaat. Getagde links blijven onder campagnes." : "A Google referrer does not establish organic placement. Tagged links stay under campaigns."}</p>}
    {dimension === "page" && <p>{nl ? "Alleen de laatste waargenomen pagina is bekend. Open de pagina om de inhoud en de reserveerknop te controleren." : "Only the last observed page is available. Open a page to review its content and reservation link."}</p>}
    {!total && <p className={ui.note}>{nl ? "Geen resultaten voor deze groepering. Kies een ander kenmerk of verruim de filters." : "No results for this grouping. Change the attribute or widen the filters."}</p>}
    <ol className={ui.list}>
      {ranked.slice(0, limit).map(row => {
        const label = !row.key ? (nl ? "Samengevoegde labels" : "Pooled labels")
          : dimension === "channel" ? names[row.key as Channel]
          : dimension === "language" ? row.key.toUpperCase() : row.key;
        const path = dimension === "page" && observedPublicPath(row.key);
        const clickable = ["channel", "language", "search"].includes(dimension);
        return <li key={row.key}>
          <div className={ui.line}>
            {path ? <a href={path} target="_blank" rel="noopener noreferrer">{label} ↗</a>
              : clickable ? <button className={ui.textAction} type="button" onClick={() => drill(row.key)}
                  aria-label={(nl ? "Filter op " : "Filter by ") + label}>{label} →</button>
                : <strong>{label}</strong>}
            <strong>{row.count} · {share(row.count, selected.length, lang)}</strong>
          </div>
          <div className={ui.bar} aria-hidden="true"><i style={{ width: row.count * 100 / selected.length + "%" }}/></div>
          <div className={ui.split}>
            <span>{nl ? "Interactie" : "Interaction"} <b>{row.interaction}</b></span>
            <span>{nl ? "Laatste pagina reserveren" : "Reservation page last"} <b>{row.reservation}</b></span>
            <span>{nl ? "Laatste pagina kerst" : "Christmas page last"} <b>{row.christmas}</b></span>
            {dimension !== "search" && dimension !== "channel" && <span>{nl ? "Zoekmachine" : "Search"} <b>{row.search}</b></span>}
          </div>
        </li>;
      })}
    </ol>
    {ranked.length > limit && <button className={ui.textAction} type="button" onClick={() => setLimit(limit + 8)}>
      {nl ? "Meer tonen" : "Show more"} · {limit} / {ranked.length}
    </button>}
  </div>;
}

function SourceNotes({ snapshot, report, filter, lang }: { snapshot: Snapshot; report: Report; filter: Filters; lang: Language }) {
  const nl = lang === "nl", { totals } = report;
  return <div className={ui.block}>
    <h4>{nl ? "Controleer de brongegevens" : "Check the evidence"}</h4>
    <div className={ui.columns}>
      <div>
        <dl className={ui.audit}>
          <div><dt>{nl ? "Interactie gemeld" : "Reported interaction"}</dt><dd>{totals.interaction}</dd></div>
          <div><dt>{nl ? "Signaal onbekend" : "Unclassified signal"}</dt><dd>{totals.count - totals.automation - totals.interaction}</dd></div>
          <div><dt>{nl ? "Mogelijke automatisering" : "Possible automation"}</dt><dd>{totals.automation}</dd></div>
          <div><dt>{nl ? "Bron onbekend" : "Unknown origin"}</dt><dd>{totals.unknown}</dd></div>
          <div><dt>{nl ? "Onvolledige campagnetags" : "Incomplete campaign tags"}</dt><dd>{totals.partialTag}</dd></div>
        </dl>
        <p>{nl ? "Een interactie garandeert geen menselijke bezoeker. Een onbekende bron kan ook een ontbrekende verwijzer zijn." : "Interaction is a browser signal, not proof of a person. Unknown origins include missing referrers."}</p>
      </div>
      <div className={ui.note}>
        <strong>{nl ? "Volgende controles" : "What to check next"}</strong>
        <ul>
          {(filter.channel === "all" || filter.channel === "search") && <li>{nl
            ? "Controleer in Search Console de vertoningen, klikken en zoekopdrachten voor de kerstpagina per taal. Vergelijk dezelfde datums."
            : "In Search Console, check impressions, clicks and queries for each language’s Christmas page using the same dates."}</li>}
          {Boolean(totals.partialTag || totals.unknown || filter.channel === "campaign") && <li>{nl
            ? "Controleer gedeelde links op een vaste bron, medium en campagnenaam. Houd namen en contactgegevens uit de tags."
            : "Check shared links for a consistent source, medium and campaign name. Keep names and contact details out of tags."}</li>}
          {Boolean(totals.christmas || totals.reservation || filter.section === "christmas" || filter.section === "reservations") && <li>{nl
            ? "Controleer op mobiel of de gekozen kerstdatum en taal in het formulier blijven staan. Controleer bevestigde boekingen apart in het reserveringsoverzicht."
            : "Check that the chosen Christmas date and language persist on mobile. Check confirmed bookings separately in the reservation register."}</li>}
          {(filter.channel === "social" || filter.channel === "referral") && <li>{nl
            ? "Controleer of externe vermeldingen naar de actuele menukaart of reserveerpagina verwijzen."
            : "Review directory and social links for the current menu and booking page."}</li>}
        </ul>
      </div>
    </div>
    <details className={ui.method}>
      <summary>{nl ? "Wat laten de gegevens zien?" : "What can this data show?"}</summary>
      <p>{nl
        ? "De bron is de eerste bron na toestemming binnen de laatst bekende browsercontext. Bij beide datumfilters blijven de pagina en het signaal de laatst beschikbare gegevens. We kennen de eerste pagina, zoekwoorden en volledige route niet."
        : "The source is the first recorded after consent in the latest available browser context. Both date modes use the latest page and retained signal. Entry pages, keywords and complete journeys are unavailable."}</p>
      <p>{nl
        ? "Eén persoon kan meerdere records hebben. Adminaccounts en losse bestelcontacten tellen niet mee. De bewaartermijn is "
        : "One person can have multiple records. Admin accounts and standalone order contacts are excluded. Retention is "}{OBSERVATION_RETENTION_DAYS} {nl ? "dagen." : "days."}</p>
      <p>{nl ? "In alle geladen gegevens" : "Across the loaded snapshot"} · {snapshot.invalidDates} {nl ? "ongeldige of toekomstige tijden uitgesloten" : "invalid or future times excluded"} · {snapshot.expired} {nl ? "verlopen records uitgesloten" : "expired records excluded"} · {snapshot.hiddenPaths} {nl ? "niet-herkende paden verborgen" : "unrecognized paths hidden"}.</p>
    </details>
  </div>;
}
