"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { FaArrowRight, FaMinus, FaPlus } from "./icons/fa6";
import Link from "./LocaleLink";
import { pick3, type SiteLocale } from "../lib/locale";
import { dinnerWeek, guestCount } from "../reservations/bookingChoices";
import styles from "./DiningTable.module.css";

const words = {
  nl: {
    title: "Voor hoeveel personen?", label: "Uw tafel", guests: "Aantal gasten", decrease: "Eén gast minder", increase: "Eén gast meer",
    note: "Kies het aantal gasten en eventueel een dag.",
    rotate: "Draai de tafel", reset: "Terugzetten", book: "Kies een datum", other: "Meer dan acht gasten?",
    example: "Voorbeeld van een tafelopstelling. De indeling kan verschillen.",
  },
  en: {
    title: "How many for dinner?", label: "Your table", guests: "Guests", decrease: "Remove one guest", increase: "Add one guest",
    note: "Choose your party size and a date if you have one in mind.",
    rotate: "Rotate the table", reset: "Reset view", book: "Choose a date", other: "More than eight guests?",
    example: "Illustrative table setting. Your seating may differ.",
  },
  ru: {
    title: "Сколько вас будет?", label: "Ваш столик", guests: "Количество гостей", decrease: "На одного гостя меньше", increase: "На одного гостя больше",
    note: "Укажите число гостей и, если хотите, дату визита.",
    rotate: "Повернуть стол", reset: "Сбросить вид", book: "Выбрать дату", other: "Больше восьми гостей?",
    example: "Пример сервировки. Расстановка столов может отличаться.",
  },
};

// CSS perspective projects an actual ring of place settings around a faceted lantern.
// It's illustrative only. Seating assignments and availability remain with the restaurant.
function TableModel({ guests, angle, rotate }: { guests: number; angle: number; rotate: (next: number) => void }) {
  const grip = useRef<{ id: number; x: number; angle: number; width: number } | null>(null);
  return (
    <div aria-hidden="true" className={styles.stage} style={{ "--turn": angle + "deg" } as CSSProperties}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        grip.current = { id: event.pointerId, x: event.clientX, angle, width: event.currentTarget.clientWidth };
      }}
      onPointerMove={event => {
        const start = grip.current;
        if (!start || start.id !== event.pointerId) return;
        const turn = start.angle + (event.clientX - start.x) * 270 / Math.max(1, start.width);
        rotate(Math.min(180, Math.max(-180, Math.round(turn / 5) * 5)));
      }}
      onLostPointerCapture={event => { if (grip.current?.id === event.pointerId) grip.current = null; }}
    >
      <div className={styles.table}>
        <div className={styles.foot} />
        <div className={styles.top} />
        {Array.from({ length: guests }, (_, position) => (
          <div className={styles.seat} key={position} data-place-setting
            style={{ transform: "rotateZ(" + (position * 360 / guests) + "deg)" }}>
            <div className={styles.plate}>
              <span className={styles.napkin} />
              <span className={styles.fork} />
              <span className={styles.knife} />
            </div>
          </div>
        ))}
        <div className={styles.light} />
        <div className={styles.base} />
        {Array.from({ length: 10 }, (_, face) => (
          <div key={face} className={styles.facet}
            style={{ transform: "rotateZ(" + (face * 36) + "deg) translateY(36.5%) rotateX(-90deg)" }} />
        ))}
        <div className={styles.lid} />
      </div>
    </div>
  );
}

export function DiningTable({ lang, local }: { lang: SiteLocale; local: string }) {
  const [guests, setGuests] = useState(4);
  const [picked, setPicked] = useState("");
  const week = useMemo(() => dinnerWeek(local), [local]);
  const chosen = week.find(day => day.date === picked && day.times.length);
  const target = "/reservations?guests=" + guests + (chosen ? "&" + (chosen.festive ? "kerst=" : "visit=") + chosen.date : "");
  const format = useMemo(() => new Intl.DateTimeFormat(pick3(lang, "nl-NL", "en-GB", "ru-RU"), {
    weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Amsterdam",
  }), [lang]);
  const [angle, setAngle] = useState(0);
  const t = words[lang];
  return (
    <section id="table" tabIndex={-1} data-section data-scene="table" className={styles.room} aria-labelledby="table-title">
      <div className={styles.inside}>
        <div className={styles.copy} data-reveal="visible" data-reveal-kind="left">
          <p className="shah-label">04 / {t.label}</p>
          <h2 id="table-title">{t.title}</h2>
          <p>{t.note}</p>
          <div className={styles.calendar} data-js-control>
            <label htmlFor="dining-week">{pick3(lang, "Komende 7 dagen", "Next 7 days", "Ближайшие 7 дней")}</label>
            <select id="dining-week" value={chosen?.date ?? ""} onChange={event => setPicked(event.target.value)} aria-describedby="scheduled-arrival">
              <option value="">{pick3(lang, "Alle datums bekijken", "Explore all dates", "Все даты")}</option>
              {week.map(({ date, closed, festive, times }) => {
                const state = closed ? pick3(lang, "Gesloten", "Closed", "Закрыто") : !times.length ? pick3(lang, "Voorbij", "Ended", "Завершено")
                  : festive ? pick3(lang, "Kerstdiner", "Christmas dinner", "Рождественский ужин") : "";
                return <option key={date} value={date} disabled={!times.length}>
                  {format.format(new Date(date + "T12:00Z"))}{state ? " · " + state : ""}
                </option>;
              })}
            </select>
          </div>
          <div id="scheduled-arrival" className={styles.schedule} role="status" data-js-control>
            {chosen ? <>
              <b>{guestCount(lang, guests)} · {chosen.times[0]}{chosen.times.length > 1 ? "–" + chosen.times.at(-1) : ""}</b>
              <span>{pick3(lang, "Aankomsttijden in Amsterdam. Controleer de beschikbaarheid bij het reserveren.",
                "Scheduled arrivals in Amsterdam time. Check availability when booking.",
                "Время прибытия по Амстердаму. Проверьте наличие мест при бронировании.")}</span>
            </> : picked && pick3(lang, "Deze datum is verlopen. Kies een andere dag.", "This date has passed. Choose another day.", "Эта дата прошла. Выберите другой день.")}
          </div>
          <div className={styles.controls}>
            <div role="group" data-js-control aria-label={t.guests} className={styles.stepper}>
              <button type="button" onClick={() => setGuests(n => Math.max(1, n - 1))} disabled={guests <= 1} aria-label={t.decrease}><FaMinus aria-hidden="true" /></button>
              <output aria-label={t.guests}>{guests}</output>
              <button type="button" onClick={() => setGuests(n => Math.min(8, n + 1))} disabled={guests >= 8} aria-label={t.increase}><FaPlus aria-hidden="true" /></button>
            </div>
            <Link href={target} prefetch={false} className={styles.book}>
              {chosen ? pick3(lang, "Kies een tijd", "Choose a time", "Выбрать время") : t.book}<FaArrowRight aria-hidden="true" />
            </Link>
          </div>
          <Link className={styles.group} href="/reservations">{t.other}</Link>
        </div>
        <div className={styles.model}>
          <TableModel guests={guests} angle={angle} rotate={setAngle} />
          <div className={styles.rotate} data-js-control>
            <label htmlFor="table-angle">{t.rotate}</label>
            <input id="table-angle" type="range" min={-180} max={180} step={5} value={angle}
              aria-valuetext={angle + "°"} onChange={event => setAngle(Number(event.target.value))} />
            <button type="button" disabled={angle === 0} onClick={() => setAngle(0)}>{t.reset}</button>
          </div>
          <p className={styles.caption}>{t.example}</p>
        </div>
      </div>
    </section>
  );
}
