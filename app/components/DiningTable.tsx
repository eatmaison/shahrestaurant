"use client";

import { useRef, useState, type CSSProperties } from "react";
import { FaArrowRight, FaMinus, FaPlus } from "./icons/fa6";
import Link from "./LocaleLink";
import type { SiteLocale } from "../lib/locale";
import styles from "./DiningTable.module.css";

const words = {
  nl: {
    title: "Voor hoeveel personen?", label: "Uw tafel", guests: "Aantal gasten", decrease: "Eén gast minder", increase: "Eén gast meer",
    note: "Kies uw gezelschap. Op de volgende pagina kiest u de datum en het tijdstip.",
    rotate: "Draai de tafel", reset: "Terugzetten", book: "Kies een datum", other: "Meer dan acht gasten?",
    example: "Voorbeeld van een tafelopstelling. De indeling kan verschillen.",
  },
  en: {
    title: "How many for dinner?", label: "Your table", guests: "Guests", decrease: "Remove one guest", increase: "Add one guest",
    note: "Set your party size here, then choose a date and time on the next page.",
    rotate: "Rotate the table", reset: "Reset view", book: "Choose a date", other: "More than eight guests?",
    example: "Illustrative table setting. Your seating may differ.",
  },
  ru: {
    title: "Сколько вас будет?", label: "Ваш столик", guests: "Количество гостей", decrease: "На одного гостя меньше", increase: "На одного гостя больше",
    note: "Укажите число гостей, а на следующей странице выберите дату и время.",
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

export function DiningTable({ lang }: { lang: SiteLocale }) {
  const [guests, setGuests] = useState(4);
  const [angle, setAngle] = useState(0);
  const t = words[lang];
  return (
    <section id="table" tabIndex={-1} data-section data-scene="table" className={styles.room} aria-labelledby="table-title">
      <div className={styles.inside}>
        <div className={styles.copy} data-reveal="visible" data-reveal-kind="left">
          <p className="shah-label">04 / {t.label}</p>
          <h2 id="table-title">{t.title}</h2>
          <p>{t.note}</p>
          <div className={styles.controls}>
            <div role="group" data-js-control aria-label={t.guests} className={styles.stepper}>
              <button type="button" onClick={() => setGuests(n => Math.max(1, n - 1))} disabled={guests <= 1} aria-label={t.decrease}><FaMinus aria-hidden="true" /></button>
              <output aria-label={t.guests}>{guests}</output>
              <button type="button" onClick={() => setGuests(n => Math.min(8, n + 1))} disabled={guests >= 8} aria-label={t.increase}><FaPlus aria-hidden="true" /></button>
            </div>
            <Link href={"/reservations?guests=" + guests} prefetch={false} className={styles.book}>
              {t.book}<FaArrowRight aria-hidden="true" />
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
