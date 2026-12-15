"use client";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { FaArrowRight, FaBoxesStacked, FaCashRegister, FaCalendarDays } from "react-icons/fa6";
import { useLang, useStore } from "../providers";
import { amsterdamDateKey, makeRangeCheck } from "../lib/adminMetrics";
import { formatEuro } from "../lib/money";
import { stockKeg, stockRemaining } from "../lib/stock";
import { kitchens, kitchenReport, restaurantVisits, tillReport, type Period } from "./business";
import { stockReport } from "./businessStock";
import { prepareStatistics } from "./statistics";
import css from "./business.module.css";

const integer = z.number().int();
const count = integer.nonnegative();
const tillSchema = z.object({
  through:z.iso.date(),
  daily:z.array(z.object({day:z.iso.date(), cents:integer, receipts:count, adjustments:integer}))
    .refine(rows=>new Set(rows.map(r=>r.day)).size===rows.length),
});
const stockSchema = z.object({
  items:z.array(z.object({
    id:z.string(), name:z.string(), category:z.string(), cases:count, caseSize:count.nullable(),
    loose:count, totalUnits:count, revision:count, archived:z.boolean(), toOrder:z.boolean().optional(),
    keg:stockKeg.nullish(),
  })),
});

type Source<T> = { data:T; error?:never } | { error:"denied"|"offline"; data?:never };
function useSnapshot<T>(path:string, schema:z.ZodType<T>, snapshot:number, attempt:number) {
  const [state,set] = useState<Source<T>>();
  useEffect(()=>{
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),12000);
    let active = true;
    async function read() {
      try {
        const response = await fetch(path,{signal:controller.signal,cache:"no-store"});
        if (!active) return;
        if (response.status===403 || response.status===401) {set({error:"denied"}); return;}
        if (!response.ok) throw Error();
        const data = schema.parse(await response.json());
        if (active) set({data});
      } catch {
        if (active) set({error:"offline"});
      } finally {clearTimeout(timer);}
    }
    void read();
    return ()=>{active=false; clearTimeout(timer); controller.abort();};
  },[path,schema,snapshot,attempt]);
  return state;
}

export function BusinessOverview() {
  const { orders, reservations, dataUpdatedAt } = useStore();
  const { lang } = useLang(), nl = lang==="nl";
  useEffect(()=>{
    const id = window.location.hash.slice(1);
    if (["business-title","web-sales","till-status","stock-status"].includes(id)) {
      document.getElementById(id)?.scrollIntoView({block:"start"});
    }
  },[]);
  const [days,choose] = useState<Period>(7);
  const [attempt,retry] = useState(0);
  const till = useSnapshot("/api/admin/stock/taurus/sales?days=30",tillSchema,dataUpdatedAt,attempt);
  const stock = useSnapshot("/api/admin/stock",stockSchema,dataUpdatedAt,attempt);
  const money = (cents:number)=>formatEuro(cents/100,lang);
  const number = new Intl.NumberFormat(nl?"nl-NL":"en-GB",{maximumFractionDigits:3});
  const online = useMemo(()=>{
    const inside = makeRangeCheck({preset:days===1?"today":days===7?"7d":"30d"},dataUpdatedAt);
    const {clean} = prepareStatistics(orders,dataUpdatedAt);
    return kitchenReport(clean.filter(o=>inside(o.createdAt)));
  },[orders,dataUpdatedAt,days]);
  const visits = restaurantVisits(reservations,amsterdamDateKey(dataUpdatedAt));
  const pos = till?.data && tillReport(till.data,dataUpdatedAt,days);
  const goods = stock?.data && stockReport(stock.data.items);
  const date = (key:string)=>new Intl.DateTimeFormat(nl?"nl-NL":"en-GB",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(key+"T12:00Z"));
  const fallback = (state?:Source<unknown>)=> <div role="status" className={css.placeholder}>
    {!state ? (nl?"Laden…":"Loading…") : state.error==="denied" ? (nl?"Geen toegang tot deze gegevens.":"No access to these records.") :
      <>{nl?"Gegevens niet beschikbaar.":"Data unavailable."}<button type="button" onClick={()=>retry(i=>i+1)}>{nl?"Opnieuw proberen":"Try again"}</button></>}
  </div>;

  return <section className={css.overview} aria-labelledby="business-title" data-business>
    <div className={css.heading}>
      <div>
        <h2 id="business-title" tabIndex={-1}>{nl?"Bedrijfsoverzicht":"Business overview"}</h2>
        <p>{nl?"Amsterdam-Noord · tot en met ":"Amsterdam-Noord · through "}{date(amsterdamDateKey(dataUpdatedAt))}</p>
      </div>
      <div className={css.choices} role="group" aria-label={nl?"Verkoopperiode":"Sales period"}>
        {([1,7,30] as const).map(n=><button type="button" key={n} data-days={n} aria-pressed={days===n} onClick={()=>choose(n)}>
          {n===1?(nl?"Vandaag":"Today"):n+(nl?" dagen":" days")}</button>)}
      </div>
    </div>
    <div className={css.links}>
      <a href="#web-sales">{nl?"Keukens":"Kitchens"}</a>
      <a href="#till-status">{nl?"Kassa":"Till"}</a>
      <a href="#stock-status">{nl?"Voorraad":"Stock"}</a>
      <a href="#admin-page-content">{nl?"Bestellingen":"Orders"} ↓</a>
    </div>
    <div className={css.grid}>
      <article className={css.web} id="web-sales">
        <div className={css.top}><h3>{nl?"Betaalde weborders":"Paid web orders"}</h3>
          <a href="/admin/stats#kitchen-report">{nl?"Analyse":"Analysis"}<FaArrowRight aria-hidden /></a>
        </div>
        <div className={css.main}><strong data-paid>{money(online.paid)}</strong>
          <p>{online.count} {nl?"bestellingen":"orders"} · {online.mixed} {nl?"gecombineerd":"combined"}</p>
        </div>
        <div className={css.pair}>
          {kitchens.map(id=>{
            const restaurant = id==="tandoor", group = online.sources[id];
            const top = [...group.products.values()].sort((a,b)=>b.units-a.units || b.amount-a.amount)[0];
            return <div key={id} data-kitchen-report={id}>
              <h4><span className={restaurant?css.gold:css.teal} aria-hidden />{restaurant?"Shah Restaurant":"Shah To Go"}</h4>
              <strong>{money(group.amount)}</strong>
              <p>{group.units} {nl?"stuks":"items"} · {group.orders} orders</p>
              {top && <small>{top.units} × {top.name}</small>}
            </div>;
          })}
        </div>
        <p className={css.note}>{nl?"Per keuken zie je de artikelwaarde vóór korting en bezorging. Een combinatie telt bovenaan één keer.":"Kitchen figures show item value before discounts and delivery. A combined order counts once in the total."}</p>
        {online.other!==0 && <p>{nl?"Overige artikelen ":"Other items "}{money(online.other)}</p>}
      </article>
      <article id="till-status">
        <div className={css.top}><h3><FaCashRegister aria-hidden />{nl?"Kassa":"Till"} · Taurus</h3>
          <a href="/admin/stats#taurus-sales">{nl?"Details":"Details"}<FaArrowRight aria-hidden /></a>
        </div>
        {!pos ? fallback(till) : <>
          <div className={css.main}><strong data-till-total>{pos.selected.length ? money(pos.amount) : "—"}</strong>
            <p>{pos.selected.length ? (nl?"Dagen met bonnen":"Days with receipts")+" · "+pos.selected.length+"/"+days : (nl?"Geen import voor deze periode":"No import for this period")}</p>
          </div>
          <dl>
            <div><dt>{nl?"Kassabonnen":"Receipts"}</dt><dd>{pos.selected.length?number.format(pos.receipts):"—"}</dd></div>
            <div><dt>{nl?"Gemiddelde bon":"Average receipt"}</dt><dd>{pos.average===null?"—":money(pos.average)}</dd></div>
            <div><dt>{nl?"Correcties inbegrepen":"Included adjustments"}</dt><dd>{pos.selected.length?money(pos.adjustments):"—"}</dd></div>
            <div><dt>{nl?"Laatste verkoopdag":"Latest sales day"}</dt><dd>{pos.last?date(pos.last):(nl?"Geen in 30 dagen":"None in 30 days")}</dd></div>
          </dl>
          <p className={css.note}>{nl?"Geïmporteerde kassabonnen blijven apart van online orders om dubbeltelling te voorkomen.":"Imported receipts are kept separate from online orders to avoid counting sales twice."}</p>
        </>}
      </article>
      <article id="stock-status" className={css.inventory}>
        <div className={css.top}><h3><FaBoxesStacked aria-hidden />{nl?"Drankvoorraad":"Drinks stock"}</h3>
          <a href="/admin/stock">{nl?"Beheren":"Manage"}<FaArrowRight aria-hidden /></a>
        </div>
        {!goods ? fallback(stock) : <>
          <p>{nl?"Huidige stand":"Current stock"} · {goods.total} {nl?"artikelen":"products"} · {number.format(goods.units)} {nl?"stuks":"units"}{goods.litres>0?" · "+number.format(goods.litres)+" L":""}</p>
          <dl className={css.stock}>
            {[[nl?"Leeg":"Empty",goods.empty],[nl?"Laag":"Low",goods.low],[nl?"Bestellijst":"Order list",goods.flagged]].map(([label,n])=>
              <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}
          </dl>
          {goods.needs.length>0?<ul>{goods.needs.slice(0,4).map(item=><li key={item.id}>
            <span>{item.name}</span><b>{number.format(stockRemaining(item)/(item.keg?1000:1))} {item.keg?"L":nl?"st.":"pcs"}{item.toOrder?(nl?" · Op lijst":" · Listed"):""}</b>
          </li>)}</ul> : <p>{goods.total?(nl?"Geen lage voorraad of open bestellijst.":"No low counts or items to order."):(nl?"Nog geen tellingen.":"No stock counts yet.")}</p>}
          {goods.needs.length>4 && <a href="/admin/stock">{nl?"Alle aandachtspunten":"All stock alerts"} ({goods.needs.length})<FaArrowRight aria-hidden /></a>}
        </>}
      </article>
      <article>
        <div className={css.top}><h3><FaCalendarDays aria-hidden />{nl?"Vandaag bij Shah":"Today at Shah"}</h3></div>
        <p>Shah Restaurant · {date(amsterdamDateKey(dataUpdatedAt))}</p>
        <div className={css.main}><strong>{visits.guests}</strong><p>{nl?"bevestigde en aanwezige gasten":"confirmed and seated guests"}</p></div>
        <dl>
          <div><dt>{nl?"Bevestigd of aanwezig":"Confirmed or seated"}</dt><dd>{visits.bookings}</dd></div>
          <div><dt>{nl?"Wacht op bevestiging":"Awaiting confirmation"}</dt><dd>{visits.pending}</dd></div>
        </dl>
      </article>
    </div>
  </section>;
}
