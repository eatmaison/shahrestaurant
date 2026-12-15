"use client";

import { useState } from "react";
import { kitchens, kitchenReport, type Kitchen } from "./business";
import { prepareStatistics } from "./statistics";
import { useLang, useStore } from "../providers";
import { amsterdamDateKey, makeRangeCheck } from "../lib/adminMetrics";
import { formatEuro } from "../lib/money";
import type { Order } from "../lib/types";
import styles from "./restaurantOperations.module.css";

export function OperationsSummary() {
  const { lang } = useLang(), nl = lang === "nl";
  const { orders, dataUpdatedAt } = useStore();
  const today = makeRangeCheck({preset:"today"}, dataUpdatedAt);
  const {clean:unique} = prepareStatistics(orders.filter(order => order.shopLocation !== "utrecht"), dataUpdatedAt);
  const paid = unique.filter(o => today(o.createdAt) && o.paid);
  const pending = unique.filter(o => o.status !== "delivered" && (o.paid || o.accountType === "company" || o.paymentMethod === "pay_on_pickup"));
  const oldest = pending.reduce((first,o) => Number.isFinite(o.createdAt) ? Math.min(first,o.createdAt) : first,dataUpdatedAt);
  return <section className={styles.metrics} data-shift-totals>
    {[
      [nl ? "Nieuw" : "New",pending.filter(o=>o.status==="new").length,nl ? "Wacht op de keuken" : "Awaiting kitchen"],
      [nl ? "Lopend" : "Active",pending.length,pending.length ? (nl ? "Oudste " : "Oldest ") + Math.max(0, Math.floor((dataUpdatedAt-oldest)/60000)) + " min" : "—"],
      [nl ? "Betaalde orders" : "Paid orders",paid.length,amsterdamDateKey(dataUpdatedAt)],
      [nl ? "Weborders betaald" : "Paid web value",formatEuro(paid.reduce((sum,o)=>sum+Math.round(o.total*100),0)/100,lang),nl ? "Vandaag geplaatst" : "Placed today"],
    ].map(([label,value,note]) => <div key={label}><p>{label}</p><strong>{value}</strong><small>{note}</small></div>)}
  </section>;
}

const hour = new Intl.DateTimeFormat("en-GB", { hour:"2-digit", hourCycle:"h23", timeZone:"Europe/Amsterdam" });

export function PaidOrders({orders,matches}: {orders:readonly Order[]; matches:(time:number)=>boolean}) {
  const { lang } = useLang(), nl = lang === "nl";
  const [kitchen,setKitchen] = useState<Kitchen>("tandoor");
  const paid = orders.filter(order => order.shopLocation !== "utrecht" && order.paid && matches(order.createdAt));
  const hours = Array<number>(24).fill(0);
  const report = kitchenReport(paid);
  const group = report.sources[kitchen];
  const best = [...group.products.values()].sort((a,b)=>b.amount-a.amount || b.units-a.units).slice(0,5);
  for (const order of paid) hours[Number(hour.format(order.createdAt))]++;
  const peak = hours.indexOf(Math.max(...hours));
  const time = (h:number) => String(h%24).padStart(2,"0") + ":00";
  return <section className={styles.analytics} id="kitchen-report" data-branch-insights>
    <div>
      <h3>{nl?"Betaalde bestellingen":"Paid orders"}</h3>
      <dl>
        <div><dt>{nl?"Aantal":"Count"}</dt><dd>{paid.length}</dd></div>
        <div><dt>{nl?"Gemiddeld per bestelling":"Average per order"}</dt><dd>{paid.length ? formatEuro(Math.round(report.paid/paid.length)/100,lang) : "—"}</dd></div>
        <div><dt>{nl?"Gecombineerde orders":"Mixed orders"}</dt><dd>{report.mixed}</dd></div>
        <div><dt>{nl?"Drukste besteluur":"Peak order hour"}</dt><dd>{paid.length ? time(peak)+" – "+time(peak+1) : "—"}</dd></div>
      </dl>
      <p>{nl?"Op besteltijd in Amsterdam, na korting en inclusief bezorging.":"Amsterdam order time, after discounts and including delivery."}</p>
    </div>
    <div>
      <h3>{nl?"Artikelen per keuken":"Items by kitchen"}</h3>
      <div className={styles.segment} role="group" aria-label={nl?"Keuken":"Kitchen"}>
        {kitchens.map(id=><button type="button" key={id} aria-pressed={id===kitchen}
          onClick={()=>setKitchen(id)}>{id==="tandoor"?"Shah Restaurant":"Shah To Go"}</button>)}
      </div>
      <dl aria-live="polite">
        <div><dt>{nl?"Artikelwaarde":"Item value"}</dt><dd>{formatEuro(group.amount/100,lang)}</dd></div>
        <div><dt>{nl?"Bestellingen met deze keuken":"Orders including this kitchen"}</dt><dd>{group.orders}</dd></div>
        <div><dt>{nl?"Verkochte stuks":"Items sold"}</dt><dd>{group.units}</dd></div>
      </dl>
      {best.length>0 && <details>
        <summary>{nl?"Topartikelen op waarde":"Top items by value"}</summary>
        <dl>{best.map((item,index)=><div key={index}><dt>{item.units} × {item.name}</dt><dd>{formatEuro(item.amount/100,lang)}</dd></div>)}</dl>
      </details>}
      <p>{nl?"Alleen betaalde artikelen van de gekozen keuken, vóór korting en bezorging. Een gecombineerde order bevat artikelen uit beide keukens.":"Paid items in this kitchen, before discounts and delivery. A combined order includes items from both kitchens."}</p>
    </div>
  </section>;
}
