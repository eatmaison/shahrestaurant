"use client";

import { ShahArrow } from "./ShahArrow";
import { useState } from "react";
import { useLang } from "../providers";
import { localePath, pick3 } from "../lib/locale";
import { ADDRESS, contactCard, DIRECTIONS, PHONE } from "./guestNavigation";
import styles from "./ArrivalInfo.module.css";

const modes = ["transit", "driving", "bicycling", "walking"] as const;
type Mode = (typeof modes)[number];

// All map links start at the restaurant destination. No location lookup or external request on page load.
const icons = {
  transit: "M5 17V6Q5 3 8 3H16Q19 3 19 6V17H5ZM5 11H19M8 14H9M15 14H16M8 17V20M16 17V20",
  driving: "M3 17V12L6 6H18L21 12V17H3ZM4 11H20M6 14H8M16 14H18M6 17V20M18 17V20",
  bicycling: "M9 16A4 4 0 1 1 1 16A4 4 0 0 1 9 16M23 16A4 4 0 1 1 15 16A4 4 0 0 1 23 16M5 16L9 8L12 16L17 8H9M19 16L16 5H14M7 6H10",
  walking: "M15 4A1.5 1.5 0 1 1 12 4A1.5 1.5 0 0 1 15 4M6 13L8 9L13 8L16 12L19 13M13 8L11 14L15 17L16 22M11 14L9 18L5 21",
};

export function ArrivalInfo() {
  const { lang } = useLang();
  const [mode, setMode] = useState<Mode>("transit");
  const t = (nl: string, en: string, ru: string) => pick3(lang, nl, en, ru);
  const label = {
    transit: t("OV", "Transit", "Транспорт"), driving: t("Auto", "Car", "Авто"),
    bicycling: t("Fiets", "Bicycle", "Велосипед"), walking: t("Te voet", "Walk", "Пешком"),
  };
  const hints = {
    transit: t("Plan de reis naar halte Klaprozenweg en controleer de vertrektijden bij GVB.",
      "For the Klaprozenweg stop, check departures and route changes with GVB.",
      "Проверьте расписание и изменения маршрута до остановки Klaprozenweg на сайте GVB."),
    driving: t("Bekijk de parkeerkaart en volg de borden bij aankomst.",
      "Check the parking map and follow the signs on arrival.", "Сверьтесь с картой парковок и знаками на месте."),
    bicycling: t("De fietsroute eindigt bij het restaurant. Bel ons voor informatie over het stallen van uw fiets.",
      "The cycling route ends at Shah. Call us with any questions about parking your bike.",
      "Веломаршрут заканчивается у ресторана. О парковке велосипеда можно спросить по телефону."),
    walking: t("Gebruik de wandelroute naar huisnummer 36a. Bel ons als u de ingang niet kunt vinden.",
      "Follow the walking route to number 36a. Call us if you need help finding the entrance.",
      "Следуйте пешим маршрутом к дому 36a. Если не найдёте вход, позвоните нам."),
  };
  return <section className={styles.arrival} data-arrival aria-label={t("Route naar Shah", "Getting to Shah", "Как добраться до Shah")}>
    <h3>{t("Hoe kom ik bij Shah?", "How do I get to Shah?", "Как добраться до Shah?")}</h3>
    <p>{ADDRESS} · Amsterdam-Noord</p>
    <fieldset className={styles.modes}>
      <legend className="sr-only">{t("Vervoermiddel", "Travel mode", "Способ передвижения")}</legend>
      {modes.map(key => <label key={key}>
        <input type="radio" name="shah-route" value={key} checked={mode === key} onChange={() => setMode(key)} />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[key]} /></svg>
        <span>{label[key]}</span>
      </label>)}
    </fieldset>
    <div className={styles.route}>
      <p aria-live="polite">{hints[mode]}</p>
      <a href={DIRECTIONS + "&travelmode=" + mode} target="_blank" rel="noopener noreferrer">
        {label[mode]} · {t("Route in Google Maps", "Route in Google Maps", "Маршрут в Google Maps")} <span aria-hidden="true"><ShahArrow /></span>
      </a>
    </div>
    <noscript><style>{`[data-arrival] fieldset,[data-arrival] fieldset+div{display:none!important}`}</style>
      <a href={DIRECTIONS}>{t("Route bekijken", "Open directions", "Построить маршрут")}</a>
    </noscript>
    <details>
      <summary>{t("Bus, parkeren en toegankelijkheid", "Bus, parking and accessibility", "Автобус, парковка и доступность")}</summary>
      <p>{t("GVB-bus 38 stopt bij halte Klaprozenweg. Controleer voor vertrek uw route.",
        "GVB bus 38 serves the Klaprozenweg stop. Check your route before departure.",
        "Автобус GVB № 38 останавливается на остановке Klaprozenweg. Перед поездкой проверьте маршрут.")}</p>
      <a href="https://www.gvb.nl/reisinformatie/halte/NL%3AS%3A30001401" target="_blank" rel="noopener noreferrer">
        {t("Halte Klaprozenweg bij GVB", "Klaprozenweg stop on GVB", "Остановка Klaprozenweg на сайте GVB")} <ShahArrow /></a>
      <a href={lang === "nl" ? "https://9292.nl/" : "https://9292.nl/en"} target="_blank" rel="noopener noreferrer">
        {t("Reis plannen met 9292", "Plan your journey with 9292", "Планировщик маршрутов 9292")} <ShahArrow /></a>
      <p>{t("U kunt gratis parkeren aan de overkant bij KARWEI. Volg de borden en voorwaarden op het parkeerterrein.",
        "Free parking is available across the road by KARWEI. Follow the signs and conditions at the car park.",
        "Бесплатная парковка есть напротив, у магазина KARWEI. Соблюдайте указатели и правила парковки.")}</p>
      <a href="https://www.amsterdam.nl/parkeren/parkeertarieven-kaart/" target="_blank" rel="noopener noreferrer">
        {t("Parkeertarieven en zones", "City parking rates and zones", "Тарифы и зоны парковки")} <ShahArrow /></a>
      <p>{t("Vragen over toegankelijkheid? Bespreek uw wensen met ons vóór uw bezoek.",
        "Questions about access? Call us to discuss your needs before you visit.",
        "Вопросы о доступности? Позвоните нам до визита, чтобы обсудить детали.")}</p>
      <a href={PHONE}>+31 20 341 2995</a>
    </details>
    <a className={styles.contact} href={contactCard(localePath("/", lang))} download="Shah-Restaurant.vcf">
      {t("Shah opslaan in contacten", "Save Shah to contacts", "Сохранить контакт Shah")} <span>vCard <ShahArrow direction="down" /></span>
    </a>
  </section>;
}
