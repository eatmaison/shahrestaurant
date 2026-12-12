import { useRef, useState } from "react";
import type { Reservation } from "../lib/types";
import { printableRows } from "./serviceModel";
import styles from "./service.module.css";

export function ServicePrint({ rows, nl, disabled }: { rows: Reservation[]; nl: boolean; disabled: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [failed, setFailed] = useState(false);
  function print() {
    setFailed(false);
    // Construct an isolated document from an allow-list. No dashboard fields,
    // free-text notes, phone numbers, emails or names enter the print frame.
    try {
      const target = frame.current?.contentWindow;
      if (!target) throw new Error();
      const doc = target.document;
      doc.documentElement.lang = nl ? "nl" : "en";
      doc.title = nl ? "Reserveringen" : "Reservations";
      const style = doc.createElement("style");
      style.textContent = "@page { margin: 12mm; } body {font:10pt Arial,sans-serif} h1{font-size:15pt} table {width:100%;border-collapse:collapse} th,td {padding:5pt 3pt;border-bottom:1px solid #999;text-align:left} tr{break-inside:avoid}";
      doc.head.replaceChildren(style);
      const table = doc.createElement("table");
      const heading = doc.createElement("h1");
      heading.textContent = nl ? "Actieve reserveringen · Amsterdamse tijd" : "Active bookings · Amsterdam time";
      const titles = nl ? ["Datum", "Tijd", "Locatie", "Nummer", "Gasten", "Status", "Kerst", "Notitie"]
        : ["Date", "Time", "Location", "Reference", "Guests", "Status", "Christmas", "Note"];
      const header = table.createTHead().insertRow();
      for (const title of titles) {
        const cell = doc.createElement("th");
        cell.scope = "col";
        cell.textContent = title;
        header.appendChild(cell);
      }
      const body = table.createTBody();
      for (const result of printableRows(rows, nl)) {
        const tr = body.insertRow();
        for (const value of result) tr.insertCell().textContent = value;
      }
      doc.body.replaceChildren(heading, table);
      target.print();
    } catch { setFailed(true); }
  }
  return <>
    <button type="button" className={styles.button} disabled={disabled} onClick={print}>
      {nl ? "Actieve selectie afdrukken" : "Print active matches"}
    </button>
    <iframe title={nl ? "Afdruk zonder contactgegevens" : "Print without contact details"} ref={frame} className={styles.frame} aria-hidden="true" tabIndex={-1} />
    {failed && <p role="alert">{nl ? "Afdrukken niet beschikbaar." : "Printing unavailable."}</p>}
  </>;
}
