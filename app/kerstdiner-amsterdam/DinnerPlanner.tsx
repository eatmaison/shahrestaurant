"use client";

import { ShahArrow } from "../components/ShahArrow";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { ChristmasDates } from "../components/ChristmasDates";
import {
  CHRISTMAS_DRINK, CHRISTMAS_MAX_GUESTS, CHRISTMAS_PRICE_CENTS,
  CHRISTMAS_TITLE, upcomingChristmasDates,
} from "../lib/christmas";
import { FESTIVE_COPY } from "../lib/festive";
import { localizedPath, pick3, PUBLIC_PATHS, type SiteLocale } from "../lib/locale";
import { amsterdamDateTime } from "../lib/restaurantClock";
import styles from "./dinner.module.css";

const words = {
  nl: {
    closed: "De reserveringen voor het kerstdiner van 2026 zijn gesloten. Bekijk onze feestelijke eetzaal en plan uw volgende diner in Amsterdam-Noord.",
    reserve: "Reserveer een tafel", guests: "Aantal gasten", less: "Eén gast minder", more: "Eén gast meer",
    total: "Thali voor uw tafel", next: "Kies een datum om de beschikbare tijden te bekijken. Alle tijden zijn lokale tijden in Amsterdam.",
    jump: "Uw kerstdiner", compare: "Wat is inbegrepen?", visit: "Route", room: "De eetzaal", questions: "Praktische vragen",
    dish: "Bij een thali krijgt u verschillende kleine gerechten op één rond blad. Zo kunt u de smaken apart proeven en combineren.",
    online: "Online betalen", later: "Betalen in het restaurant",
    included: "Bij uw thali krijgt u een " + CHRISTMAS_DRINK + ".",
    excluded: "U betaalt de thali ter plaatse. Drankjes rekent u apart af.",
    pay: "U kiest hoe u betaalt bij het reserveren. De thali en de prijs zijn bij beide opties gelijk.",
    copy: "Kopieer dinerplan", choose: "Kies uw datum", edit: "Aantal aanpassen",
    groups: "Met een grotere groep?",
    limit: "U kunt online voor maximaal " + CHRISTMAS_MAX_GUESTS + " gasten reserveren. Bel of mail ons voor een groter gezelschap.",
    diet: "Een allergie of dieetwens?", ask: "Neem voor het reserveren contact op. Vertel ons om welke ingrediënten het gaat, zodat we met u kunnen bespreken wat mogelijk is.",
    arrival: "Hoe laat kunnen we komen?", hours: "Kies eerst de datum en daarna een beschikbare aankomsttijd. De laatste aankomsttijd is 21.30 uur, Amsterdamse tijd.",
    confirm: "Is mijn tafel al gereserveerd?", process: "Met deze berekening houdt u geen tafel vast. Vul op de volgende pagina uw gegevens in en rond daar uw reservering of online betaling af.",
    email: "Mail over uw groep", prompts: ["Gewenste datum", "Aankomsttijd", "Aantal gasten", "Vraag"],
    intro: "Idee voor ons kerstdiner", price: "Geschatte prijs voor de thali",
  },
  en: {
    closed: "Christmas dinner bookings for 2026 have closed. Take a look around our festive dining room and plan your next dinner in Amsterdam-Noord.",
    reserve: "Book a table", guests: "Guests", less: "One fewer guest", more: "One more guest",
    total: "Thali for your table", next: "Select a date to check available times. All times are local to Amsterdam.",
    jump: "Your Christmas dinner", compare: "What’s included?", visit: "Directions", room: "Dining room", questions: "Planning your visit",
    dish: "A thali brings several small dishes together on a round tray. Taste each one on its own, then try them together.",
    online: "Pay online", later: "Pay at the restaurant",
    included: "Enjoy a " + CHRISTMAS_DRINK + " with your thali.",
    excluded: "Pay for the thali at the restaurant. Drinks are charged separately.",
    pay: "Choose how to pay when booking. Both options have the same thali at the same price.",
    copy: "Copy dinner plan", choose: "Choose a date", edit: "Change party size",
    groups: "Bringing a larger group?",
    limit: "Book online for up to " + CHRISTMAS_MAX_GUESTS + " guests. Please call or email us for a larger group.",
    diet: "Allergies or dietary needs?", ask: "Contact us before booking. Tell us which ingredients are a concern so we can talk through your options.",
    arrival: "When can we arrive?", hours: "Choose the date first, then an available arrival time. The last arrival slot is 21:30, Amsterdam time.",
    confirm: "Does this hold a table?", process: "This estimate does not reserve a table. Enter your details on the next page and complete your booking or online payment there.",
    email: "Email about a group", prompts: ["Preferred date", "Arrival time", "Party size", "Question"],
    intro: "An idea for our Christmas dinner", price: "Estimated thali total",
  },
  ru: {
    closed: "Бронирование на рождественский ужин 2026 года завершено. Посмотрите, как мы украсили зал, и выберите другую дату для ужина.",
    reserve: "Забронировать столик", guests: "Число гостей", less: "Убрать одного гостя", more: "Добавить одного гостя",
    total: "Тали на всю компанию", next: "Выберите дату, чтобы проверить свободное время. Время указано по Амстердаму.",
    jump: "Рождественский ужин", compare: "Что входит в стоимость?", visit: "Как добраться", room: "Зал", questions: "Полезно знать",
    dish: "Тали подают на круглом подносе. Попробуйте каждое блюдо по отдельности, а затем сочетайте вкусы по своему желанию.",
    online: "Оплата онлайн", later: "Оплата в ресторане",
    included: "К тали прилагается коктейль " + CHRISTMAS_DRINK + ".",
    excluded: "Вы платите за тали в ресторане. Напитки оплачиваются отдельно.",
    pay: "Способ оплаты можно выбрать при бронировании. Состав и цена тали в обоих случаях одинаковы.",
    copy: "Скопировать план ужина", choose: "Выбрать дату", edit: "Изменить число гостей",
    groups: "У вас большая компания?",
    limit: "Онлайн можно забронировать столик на компанию до " + CHRISTMAS_MAX_GUESTS + " человек. Если вас больше, позвоните или напишите нам.",
    diet: "Есть аллергия или ограничения в питании?", ask: "Свяжитесь с нами до бронирования. Уточните, какие продукты вам нельзя, и мы обсудим возможные варианты.",
    arrival: "К какому времени можно прийти?", hours: "Выберите дату, а затем свободное время. Самое позднее время прибытия — 21:30 по Амстердаму.",
    confirm: "Столик уже забронирован?", process: "Расчёт стоимости не закрепляет за вами столик. На следующей странице укажите контактные данные и завершите бронирование или оплату.",
    email: "Написать о групповом ужине", prompts: ["Желаемая дата", "Время прибытия", "Число гостей", "Вопрос"],
    intro: "Идея для нашего рождественского ужина", price: "Примерная стоимость тали",
  },
};

// Keep already-open pages current at the same Amsterdam cutoff as the booking form.
function subscribe(refresh: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function tick() {
    clearTimeout(timer);
    refresh();
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  }
  tick();
  window.addEventListener("pageshow", tick);
  window.addEventListener("popstate", tick);
  document.addEventListener("visibilitychange", tick);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("pageshow", tick);
    window.removeEventListener("popstate", tick);
    document.removeEventListener("visibilitychange", tick);
  };
}

function browserSnapshot() {
  const values = new URLSearchParams(location.search).getAll("guests");
  const valid = values.length === 1 && /^[1-9]\d?$/.test(values[0]) && Number(values[0]) <= CHRISTMAS_MAX_GUESTS;
  return amsterdamDateTime() + "|" + (valid ? values[0] : "");
}

export function CopyText({ lang, text, label }: { lang: SiteLocale; text: string; label: string }) {
  const [result, setResult] = useState<{ value: string; copied: boolean }>();
  const current = result?.value === text ? result : null;
  const manual = pick3(lang, "Selecteer de tekst en kopieer deze.", "Select the text and copy it.", "Выделите и скопируйте текст.");
  return (
    <div className={styles.copy}>
      <button type="button" className={styles.link} onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setResult({ value: text, copied: true });
        } catch {
          setResult({ value: text, copied: false });
        }
      }}>{label}</button>
      <span role="status">{current && (current.copied ? pick3(lang, "Gekopieerd", "Copied", "Скопировано") : manual)}</span>
      {current && !current.copied && (
        <textarea readOnly aria-label={label} value={text} rows={text.includes("\n") ? 6 : 2}
          onFocus={event => event.currentTarget.select()} />
      )}
    </div>
  );
}

type Props = {
  lang: SiteLocale;
  initialTime: string;
  gallery: ReactNode;
  example: ReactNode;
  address: string;
};

export function DinnerPlanner({ lang, initialTime, gallery, example, address }: Props) {
  const copy = words[lang];
  const festive = FESTIVE_COPY[lang];
  const snapshot = useSyncExternalStore(subscribe, browserSnapshot, () => null);
  const [now, fromLink] = snapshot?.split("|") ?? [initialTime, ""];
  // A slow client clock must never reopen an evening already closed by the server.
  const currentTime = now < initialTime ? initialTime : now;
  const dates = upcomingChristmasDates(currentTime);
  const open = dates.length > 0;
  const [selected, setSelected] = useState<number>();
  const choice = selected ?? (Number(fromLink) || undefined);
  const guests = choice ?? 2;
  const reservations = localizedPath(PUBLIC_PATHS.reservations, lang);
  const amount = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const price = amount.format(CHRISTMAS_PRICE_CENTS / 100);
  const total = amount.format(guests * CHRISTMAS_PRICE_CENTS / 100);
  const plan = [
    copy.intro + " · Shah Restaurant", address, festive.offer(dates.length === 2),
    copy.guests + " · " + guests, copy.price + " · " + total,
    copy.online + " · " + copy.included, copy.later + " · " + copy.excluded,
    "https://shahrestaurant.nl" + localizedPath(PUBLIC_PATHS.christmas, lang) + "?guests=" + guests,
  ].join("\n");
  const enquiry = "mailto:info@shahrestaurant.nl?subject=" + encodeURIComponent(festive.eyebrow + " 2026 · " + copy.questions)
    + "&body=" + encodeURIComponent(copy.prompts.map(prompt => prompt + " — ").join("\r\n"));

  function choose(count: number) {
    if (!Number.isInteger(count) || count < 1 || count > CHRISTMAS_MAX_GUESTS) return;
    setSelected(count);
    const url = new URL(window.location.href);
    url.searchParams.set("guests", String(count));
    // Keep the estimate when returning from booking, without adding one history entry per click.
    try { window.history.replaceState(null, "", url); } catch { /* Local controls still work. */ }
  }

  return (
    <>
      <header className={styles.hero}>
        <div>
          <p className="shah-label">{festive.eyebrow}{open && " · 2026"}</p>
          <h1>{festive.title}</h1>
          <p className={styles.lead}>{open ? festive.offer(dates.length === 2) : copy.closed}</p>
          {open ? (
            <div className={styles.planner} id="christmas-dates" tabIndex={-1}>
              <div className={styles.estimate}>
                <div>
                  <label htmlFor="christmas-guests">{copy.guests}</label>
                  <div className={styles.counter}>
                    <button type="button" disabled={!snapshot || guests === 1} aria-label={copy.less} onClick={() => choose(guests - 1)}>−</button>
                    <select id="christmas-guests" value={guests} disabled={!snapshot}
                      onChange={event => choose(Number(event.target.value))}>
                      {Array.from({ length: CHRISTMAS_MAX_GUESTS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                    </select>
                    <button type="button" disabled={!snapshot || guests === CHRISTMAS_MAX_GUESTS} aria-label={copy.more} onClick={() => choose(guests + 1)}>+</button>
                  </div>
                </div>
                <output htmlFor="christmas-guests" aria-live="polite" aria-atomic="true">
                  {copy.total}
                  <span>{guests} × {price} = <strong>{total}</strong></span>
                </output>
              </div>
              <ChristmasDates lang={lang} dates={dates} guests={choice} today={currentTime.slice(0, 10)} />
              <p className={styles.note}>{copy.next}</p>
            </div>
          ) : <Link className={styles.link} href={reservations}>{copy.reserve} <ShahArrow direction="right" /></Link>}
          <nav className={styles.shortcuts} aria-label={copy.jump}>
            {open && <a className={styles.link} href="#christmas-thali">{copy.compare}</a>}
            <a className={styles.link} href="#christmas-room">{copy.room}</a>
            {open && <a className={styles.link} href="#christmas-questions">{copy.groups}</a>}
            <a className={styles.link} href="#christmas-visit">{copy.visit}</a>
          </nav>
        </div>
        {gallery}
      </header>
      {open && (
        <>
          <section className={styles.compare} id="christmas-thali" tabIndex={-1} aria-labelledby="thali-title">
            <div className={styles.dish}>
              <p className="shah-label">{CHRISTMAS_TITLE}</p>
              <h2 id="thali-title">{copy.compare}</h2>
              <p>{copy.dish}</p>
              {example}
            </div>
            <div>
              <p>{copy.pay}</p>
              <div className={styles.options}>
                {[[copy.online, copy.included], [copy.later, copy.excluded]].map(([label, explanation]) => (
                  <section key={label}>
                    <h3>{label}</h3>
                    <p>{explanation}</p>
                    <div><strong>{total}</strong> · {guests} × {price}</div>
                  </section>
                ))}
              </div>
              <div className={styles.actions}>
                <a className={styles.book} href="#christmas-dates">{copy.choose} <ShahArrow direction="up" /></a>
                <a className={styles.link} href="#christmas-guests">{copy.edit}</a>
                <CopyText lang={lang} label={copy.copy} text={plan} />
              </div>
            </div>
          </section>
          <section className={styles.questions} id="christmas-questions" tabIndex={-1} aria-labelledby="questions-title">
            <h2 id="questions-title">{copy.questions}</h2>
            <div>
              <details>
                <summary>{copy.groups}</summary>
                <p>{copy.limit}</p>
                <div className={styles.actions}>
                  <a className={styles.link} href="tel:+31203412995">+31 20 341 2995</a>
                  <a className={styles.link} href={enquiry}>{copy.email}</a>
                </div>
              </details>
              <details>
                <summary>{copy.diet}</summary>
                <p>{copy.ask}</p>
                <a className={styles.link} href="tel:+31203412995">+31 20 341 2995</a>
              </details>
              <details><summary>{copy.arrival}</summary><p>{copy.hours}</p></details>
              <details><summary>{copy.confirm}</summary><p>{copy.process}</p></details>
            </div>
          </section>
        </>
      )}
    </>
  );
}
