"use client";

import { type ReactNode, useMemo, useState } from "react";
import { FaBagShopping, FaChevronDown, FaMagnifyingGlass, FaTruck } from "react-icons/fa6";
import { useLang, useStore } from "../providers";
import { amsterdamDateKey, makeRangeCheck, rangeFilterError, type RangeFilter } from "../lib/adminMetrics";
import { formatOrderNumber } from "../lib/data";
import { formatEuro } from "../lib/money";
import type { Order } from "../lib/types";
import { PaymentReview } from "./PaymentReview";
import { AdminExport } from "./AdminExport";
import { inQueue, kitchenName, shiftSnapshot, type Desk, type Queue, type Ticket } from "./shift";
import css from "./shift.module.css";

const emptyRange: RangeFilter = { preset:"all" };
const size = 6;
const quick = ["new", "preparing", "delivery", "planned", "due"] as const;
const dictionary = {
  nl: {
    title:"Besteloverzicht", today:"Vandaag geplaatst en betaald", source:"Besteld via", all:"Alle", toGo:"Shah To Go", restaurant:"Shah Restaurant",
    new:"Nieuw", preparing:"In de keuken", delivery:"Klaar of onderweg", planned:"Gepland", due:"Nog te betalen", delivered:"Afgerond", paid:"Vandaag betaald",
    pickup:"Afhalen", courier:"Bezorgen", ready:"Afhaalklaar", out:"Onderweg", company:"Zakelijk", personal:"Particulier", method:"Ontvangst",
    order:"Bestelling", search:"Zoek op nummer, naam, postcode of gerecht", channel:"Beide websites", filters:"Filters", clear:"Wis selectie", next:"Eerstvolgende",
    kitchen:"Keuken", workdays:"Werkdagen", missing:"Controleer de geplande tijd", hidden:"Controleer ontbrekende of ongeldige gegevens", allDates:"Alle datums",
    invoice:"Factuur open", counter:"Betalen bij afhalen", noMatch:"Geen bestellingen in deze selectie.", empty:"Geen bestellingen voor deze vestiging.",
    brief:"De eerste vier groepen volgen de keuken. De bedragen zijn webbestellingen, exclusief kassa. Open posten kunnen ook in de keuken staan.",
    note:"Opmerking", account:"Klanttype", more:"Meer bestellingen", fewer:"Minder tonen", history:"Alle bestellingen", status:"Status", dates:"Besteldatum",
    export:"Selectie als CSV", selection:"Geselecteerde bestellingen", visible:"getoond", invalid:"Kies een geldige periode tot en met vandaag.",
  },
  en: {
    title:"Order desk", today:"Placed and paid today", source:"Ordered via", all:"All", toGo:"Shah To Go", restaurant:"Shah Restaurant",
    new:"New", preparing:"In the kitchen", delivery:"Ready or en route", planned:"Scheduled", due:"Payment due", delivered:"Completed", paid:"Paid today",
    pickup:"Pickup", courier:"Delivery", ready:"Ready for pickup", out:"En route", company:"Company", personal:"Personal", method:"Fulfilment",
    order:"Order", search:"Search by number, name, postcode or dish", channel:"Both websites", filters:"Filters", clear:"Clear selection", next:"Next up",
    kitchen:"Kitchen", workdays:"Weekdays", missing:"Check scheduled time", hidden:"Check missing or invalid records", allDates:"All dates",
    invoice:"Invoice due", counter:"Pay on pickup", noMatch:"No orders match this selection.", empty:"No orders at this location.",
    brief:"The first four groups track kitchen progress. Web totals exclude till sales. Unpaid orders can also be in the kitchen.",
    note:"Note", account:"Customer type", more:"More orders", fewer:"Show fewer", history:"All orders", status:"Status", dates:"Order date",
    export:"Selection as CSV", selection:"Selected orders", visible:"shown", invalid:"Choose a valid period ending no later than today.",
  },
  ru: {
    title:"Заказы", today:"Заказы за сегодня с оплатой", source:"Сайт заказа", all:"Все", toGo:"Shah To Go", restaurant:"Shah Restaurant",
    new:"Новые", preparing:"На кухне", delivery:"Готовы или в пути", planned:"Ко времени", due:"К оплате", delivered:"Завершены", paid:"Оплаченные за сегодня",
    pickup:"Самовывоз", courier:"Доставка", ready:"Можно забрать", out:"В пути", company:"Компания", personal:"Частное лицо", method:"Получение",
    order:"Заказ", search:"Номер, имя, индекс или блюдо", channel:"Оба сайта", filters:"Фильтры", clear:"Сбросить", next:"Ближайший заказ",
    kitchen:"Кухня", workdays:"По будням", missing:"Проверьте время заказа", hidden:"Проверьте неполные данные", allDates:"Все даты",
    invoice:"Счёт к оплате", counter:"Оплата на месте", noMatch:"Нет заказов по этим условиям.", empty:"В этой точке нет заказов.",
    brief:"Первые четыре группы показывают работу кухни. В суммах сайта нет кассовых продаж. Заказы к оплате могут быть и на кухне.",
    note:"Примечание", account:"Клиент", more:"Ещё заказы", fewer:"Свернуть", history:"Все заказы", status:"Статус", dates:"Дата заказа",
    export:"Выборка в CSV", selection:"Выбранные заказы", visible:"показано", invalid:"Проверьте период. Конечная дата не может быть позже сегодняшней.",
  }
};

type Words = typeof dictionary.en;

function slotText(ticket: Ticket, words: Words, format: Intl.DateTimeFormat): string {
  if (ticket.schedule === "workdays") return words.workdays + " · " + ticket.order.schedule?.time;
  if (ticket.schedule === "invalid") return words.missing;
  return format.format(ticket.schedule ?? ticket.order.createdAt);
}

function includesText(o: Order, query: string) {
  return !query || [formatOrderNumber(o.orderNumber), String(o.orderNumber), o.customerName, o.postcode]
    .some(field => field?.toLowerCase().includes(query)) || o.items.some(i => i.name?.toLowerCase().includes(query));
}

type Props = { desk: Desk; location: string; now: number; renderDetails: (order: Order) => ReactNode };

export function OrderDesk({ desk, location, now, renderDetails }: Props) {
  const { lang, t } = useLang();
  const { orders, currentUser } = useStore();
  const c = dictionary[lang];
  const [queue, setQueue] = useState<Queue>("all");
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<RangeFilter>(emptyRange);
  const [channel, setChannel] = useState("");
  const [method, setMethod] = useState("");
  const [account, setAccount] = useState("");
  const [filters, setFilters] = useState(false);
  const [limit, setLimit] = useState(size);
  const [open, setOpen] = useState<string | null>(null);
  const { sorted, counts, paidCents, dueCents, invalid, held } = useMemo(() => shiftSnapshot(orders, desk, now), [orders, desk, now]);
  const format = useMemo(() => new Intl.DateTimeFormat(lang === "nl" ? "nl-NL" : lang === "ru" ? "ru-RU" : "en-GB",
    { timeZone:"Europe/Amsterdam", day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit", hourCycle:"h23" }), [lang]);
  const error = rangeFilterError(range, now);
  const applied = [method, channel, account, range.preset !== "all"].filter(Boolean).length;
  const filtered = useMemo(() => {
    const matches = makeRangeCheck(range, now);
    const query = search.trim().toLowerCase();
    return sorted.filter(ticket => inQueue(ticket, queue) && matches(ticket.order.createdAt) &&
      (!method || method === ticket.order.fulfillment) && (!channel || channel === ticket.channel) &&
      (!account || (account === "company") === (ticket.order.accountType === "company")) && includesText(ticket.order,query));
  }, [sorted, queue, range, now, search, method, channel, account]);
  const admin = currentUser?.role === "admin";
  const exportRows = useMemo(() => admin ? [
    ["Location", "Site", "Kitchen", "Order", "Customer", "Placed (UTC)", "Schedule (Amsterdam)", "Fulfilment", "Status", "Total EUR", "Paid"],
    ...filtered.map(({order:o, channel}) => [location, c[channel], kitchenName(o), o.orderNumber, o.customerName, new Date(o.createdAt).toISOString(),
      o.schedule ? (o.schedule.date ?? o.schedule.type) + " " + o.schedule.time : "", o.fulfillment, o.status, o.total.toFixed(2), o.paid ? "yes" : "no"])
  ] : [], [admin, filtered, location, c]);

  function resetResults() { setLimit(size); setOpen(null); }
  function selectQueue(value: Queue) {
    // Top figures always refer to the branch, independent of narrower searches.
    setQueue(value); setSearch(""); setMethod(""); setAccount(""); setChannel(""); setRange(emptyRange);
    resetResults();
  }
  const next = sorted.find(ticket => ticket.stage === "planned");
  const hasSelection = queue !== "all" || search !== "" || applied > 0;
  const presets = [["all", c.allDates], ["today",t.admin.filterToday], ["7d",t.admin.filterWeek], ["30d",t.admin.filterMonth], ["date",c.dates]] as const;
  const quickPick = (value: Queue) => selectQueue(queue === value ? "all" : value);
  return <section className={css.desk} data-order-desk={desk} aria-labelledby="workspace-orders">
    <div className={css.top} data-shift-totals>
      <header className={css.overview}>
        <div>
          <p className={css.eyebrow}>{location} <span>·</span> {new Date(now).toLocaleDateString(lang,{timeZone:"Europe/Amsterdam",day:"numeric",month:"short",year:"numeric"})}</p>
          <h2 id="workspace-orders" tabIndex={-1}>{c.title}</h2>
        </div>
        <button type="button" className={css.paid} aria-pressed={queue === "paid"} onClick={() => quickPick("paid")}>
          <span>{c.today} <b>{counts.paid}</b></span><strong>{formatEuro(paidCents / 100, lang)}</strong>
        </button>
      </header>
      <div className={css.quick} role="group" aria-label={c.status}>
        {quick.map(key => <button key={key} type="button" data-queue={key} aria-pressed={queue === key}
          onClick={() => quickPick(key)} aria-controls="shift-list">
          <span>{c[key]}</span><strong>{counts[key]}</strong>
          {key === "due" && <small>{formatEuro(dueCents / 100,lang)}</small>}
          {key === "planned" && next && <small>{slotText(next,c,format)}</small>}
        </button>)}
      </div>
    </div>
    <PaymentReview orders={held} />
    <div className={css.controls}>
      <div className={css.tools}>
        <div className={css.tabs} role="group" aria-label={c.history}>
          {(["all","delivered"] as const).map(key => <button key={key} type="button" aria-pressed={queue === key}
            onClick={() => selectQueue(key)}>{c[key]} <b>{counts[key]}</b></button>)}
        </div>
        <label className={css.search}><FaMagnifyingGlass aria-hidden />
          <input type="search" value={search} onChange={event => { setSearch(event.target.value); resetResults(); }}
            aria-label={c.search} placeholder={lang === "nl" ? "Nummer, naam of gerecht" : lang === "ru" ? "Номер, имя или блюдо" : "Number, name or dish"} aria-controls="shift-list" />
        </label>
        <button className={css.filter} type="button" onClick={() => setFilters(!filters)} aria-expanded={filters} aria-controls="shift-filters">
          {c.filters}{applied ? " · " + applied : ""}<FaChevronDown aria-hidden />
        </button>
      </div>
      <div id="shift-filters" hidden={!filters} className={css.filters}>
        {desk === "restaurant" && <label>{c.source}<select value={channel} onChange={e => { setChannel(e.target.value); resetResults(); }}>
          <option value="">{c.channel}</option><option value="restaurant">{c.restaurant}</option><option value="toGo">{c.toGo}</option>
        </select></label>}
        <label>{c.method}<select value={method} onChange={e => { setMethod(e.target.value); resetResults(); }}>
          <option value="">{c.all}</option><option value="pickup">{c.pickup}</option><option value="delivery">{c.courier}</option>
        </select></label>
        <label>{c.account}<select value={account} onChange={e => { setAccount(e.target.value); resetResults(); }}>
          <option value="">{c.all}</option><option value="personal">{c.personal}</option><option value="company">{c.company}</option>
        </select></label>
        <label>{c.dates}<select value={range.preset} onChange={e => { setRange({preset:e.target.value as RangeFilter["preset"]}); resetResults(); }}>
          {presets.map(([value,label]) => <option value={value} key={value}>{label}</option>)}
        </select></label>
        {range.preset === "date" && (["startDate","endDate"] as const).map(key =>
          <label key={key}>{key === "startDate" ? t.admin.filterStartDate : t.admin.filterEndDate}
            <input type="date" value={range[key] ?? ""} max={amsterdamDateKey(now)} min={key === "endDate" ? range.startDate : undefined}
              onChange={e => { setRange({ ...range,[key]:e.target.value }); resetResults(); }} aria-invalid={!!error}/>
          </label>)}
      </div>
      {error && <p role="status">{c.invalid}</p>}
      {!!invalid && <p role="status">{c.hidden} · {invalid}</p>}
      <div className={css.results}>
        <p role="status">{queue === "all" ? c.history : c[queue]} · {Math.min(limit,filtered.length)} / {filtered.length} {c.visible}</p>
        {hasSelection && <button type="button" onClick={() => selectQueue("all")}>{c.clear} <span aria-hidden>×</span></button>}
      </div>
      <div id="shift-list" className={css.list}>
        {!filtered.length && <p className={css.empty}>{sorted.length ? c.noMatch : c.empty}</p>}
        {filtered.slice(0,limit).map(ticket => {
          const {order:o,stage,channel} = ticket;
          const pickup = o.fulfillment === "pickup";
          const expanded = open === o.id;
          const ticketId = "shift-" + o.id;
          return <article key={o.id} className={css.ticket} data-stage={stage} data-source={channel} data-open={expanded}>
            <button type="button" className={css.summary} aria-expanded={expanded} aria-controls={ticketId}
              onClick={() => setOpen(expanded ? null : o.id)}>
              <span className={css.number}><strong>{formatOrderNumber(o.orderNumber)}</strong><small>{c[channel]}</small></span>
              <span className={css.identity}><strong>{o.customerName || t.admin.guestCustomer}</strong>
                <small>{kitchenName(o)} · {o.items.reduce((n,i) => n+i.qty,0)}×{o.note && <b> · {c.note}</b>}</small>
              </span>
              <span className={css.time}><strong>{pickup ? <FaBagShopping aria-hidden/> : <FaTruck aria-hidden/>}
                {pickup ? c.pickup : c.courier}</strong>
                <small data-scheduled={!!o.schedule}>{o.schedule && stage !== "planned" ? c.planned + " · " : ""}{slotText(ticket,c,format)}</small>
              </span>
              <span className={css.stage}>{stage === "delivery" ? pickup ? c.ready : c.out : c[stage]}</span>
              <span className={css.total}><strong>{formatEuro(o.total, lang)}</strong>
                <small data-due={!o.paid}>{o.paid ? t.fulfillment.paid : o.accountType === "company" ? c.invoice : c.counter}</small>
              </span>
              <FaChevronDown className={css.chevron} aria-hidden />
            </button>
            <div className={css.details} id={ticketId} hidden={!expanded}>
              {expanded && renderDetails(o)}
            </div>
          </article>;
        })}
      </div>
      <div className={css.footer}>
        <p>{c.brief}</p>
        {filtered.length > limit && <button type="button" onClick={() => setLimit(limit + size)}>{c.more} +{Math.min(size,filtered.length-limit)}</button>}
        {limit > size && <button type="button" onClick={() => { resetResults(); document.getElementById("workspace-orders")?.focus(); }}>{c.fewer}</button>}
        {admin && <AdminExport filename={"orders-" + desk + ".csv"} rows={exportRows} personal title={c.export} description={location + " · " + c.selection} />}
      </div>
    </div>
  </section>;
}
