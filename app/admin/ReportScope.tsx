import { useMemo } from "react";
import type { Order } from "../lib/types";
import { money } from "./adminFormat";
import { reportTotals, type ReportGroup } from "./reportScopeData";
import type { Desk } from "./shift";
import css from "./reportScope.module.css";

type Props = {
  orders: readonly Order[];
  desk: Desk;
  matches: (at: number) => boolean;
  lang: "nl" | "en";
  group: ReportGroup;
  onSelect: (group: ReportGroup) => void;
};

export function ReportScope({ orders, desk, matches, lang, group, onSelect }: Props) {
  const nl = lang === "nl";
  const rows = useMemo(() => reportTotals(orders, desk, matches), [orders, desk, matches]);
  const labels = {
    all: nl ? "Alle bestellingen" : "All orders", restaurant: "Shah Restaurant", toGo: "Shah To Go",
    pickup: nl ? "Afhalen" : "Pickup", delivery: nl ? "Bezorging" : "Delivery", other: nl ? "Onbekend" : "Unknown",
  };
  return <section className={css.scope} aria-labelledby="report-scope-title">
    <div>
      <h2 id="report-scope-title">{desk === "restaurant"
        ? (nl ? "Per bestelwebsite" : "By ordering website")
        : (nl ? "Afhalen en bezorgen" : "Pickup and delivery")}</h2>
      <p>{desk === "restaurant"
        ? (nl ? "Kies een website voor alle online cijfers hieronder. Eén bestelling met twee keukens telt één keer. De kassa staat apart."
          : "Choose a website for the online figures below. A two-kitchen order counts once. Till figures are separate.")
        : (nl ? "Kies een bestelwijze om de analyses voor deze vestiging te filteren."
          : "Select a fulfilment method to filter this location’s reports.")}</p>
    </div>
    <div role="group" aria-labelledby="report-scope-title" className={css.selection}>
      {rows.filter(row => row.key !== "other" || row.count || group === row.key).map(row => {
        const share = rows[0].cents ? row.cents / rows[0].cents : 0;
        return <button key={row.key} data-report-group={row.key} type="button" aria-pressed={group === row.key}
          onClick={() => onSelect(row.key)}>
          <span className={css.heading}>{labels[row.key]}</span>
          <strong>{money(row.cents/100, lang)}</strong>
          <span>{row.paid} {nl ? "betaald" : "paid"}</span>
          <span aria-hidden="true" className={css.line}><span style={{ transform: "scaleX(" + share + ")" }} /></span>
          <span>{row.outstanding ? row.outstanding + (nl ? " zakelijk open" : " company unpaid") + " · " + money(row.openCents/100, lang)
            : (nl ? "Geen openstaande facturen" : "No open invoices")}</span>
        </button>;
      })}
    </div>
  </section>;
}
