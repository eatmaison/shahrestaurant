"use client";

import { useLang } from "../providers";
import { pick3 } from "../lib/locale";
import styles from "./ArrivalInfo.module.css";

export function ArrivalInfo() {
  const { lang } = useLang();
  return <div className={styles.arrival}>
    <h3>{pick3(lang, "Hoe kom ik bij Shah Restaurant?", "How do I get to Shah Restaurant?", "Как добраться до Shah Restaurant?")}</h3>
    <p>{pick3(lang,
      "Ons adres is Klaprozenweg 36a, 1032 KL Amsterdam, in Amsterdam-Noord. Plan uw reis naar dit adres met de actuele routeplanner.",
      "Find us at Klaprozenweg 36a, 1032 KL Amsterdam, in Amsterdam-Noord. Plan your journey to this address using a current route planner.",
      "Наш адрес: Klaprozenweg 36a, 1032 KL Amsterdam, район Амстердам-Норд. Постройте маршрут до этого адреса в актуальном планировщике.")}</p>
    <p>{pick3(lang,
      "GVB-bus 38 stopt bij halte Klaprozenweg. Controleer voor vertrek de actuele halte-informatie en uw route.",
      "GVB bus 38 serves the Klaprozenweg stop. Check the current stop information and your route before travelling.",
      "Автобус GVB № 38 останавливается на остановке Klaprozenweg. Перед поездкой проверьте актуальную информацию об остановке и маршруте.")}</p>
    <p>{pick3(lang,
      "U kunt gratis parkeren aan de overkant bij KARWEI. Volg de borden en voorwaarden op het parkeerterrein.",
      "Free parking is available across the road by KARWEI. Follow the signs and conditions at the car park.",
      "Бесплатная парковка есть напротив, у магазина KARWEI. Соблюдайте указатели и правила парковки.")}</p>
    <div>
      <a href="https://www.gvb.nl/reisinformatie/halte/NL%3AS%3A30001401" target="_blank" rel="noopener noreferrer">{pick3(lang, "Bekijk halte Klaprozenweg bij GVB", "Check Klaprozenweg stop with GVB", "Остановка Klaprozenweg на сайте GVB")}</a>
      <a href={lang === "nl" ? "https://9292.nl/" : "https://9292.nl/en"} target="_blank" rel="noopener noreferrer">{pick3(lang, "Plan uw reis met het openbaar vervoer", "Plan your public transport journey", "Маршрут на общественном транспорте")}</a>
      <a href="https://www.google.com/maps/dir/?api=1&destination=Klaprozenweg+36a+1032+KL+Amsterdam" target="_blank" rel="noopener noreferrer">{pick3(lang, "Route naar Klaprozenweg 36a", "Directions to Klaprozenweg 36a", "Маршрут до Klaprozenweg 36a")}</a>
      <a href="https://www.amsterdam.nl/parkeren/parkeertarieven-kaart/" target="_blank" rel="noopener noreferrer">{pick3(lang, "Controleer parkeerzones en betaaltijden op de gemeentelijke kaart", "Check parking zones and paid hours on the city map", "Зоны и часы платной парковки на карте города")}</a>
    </div>
    <p>{pick3(lang,
      "Vragen over het stallen van uw fiets of toegankelijkheid? Bel ons vóór uw bezoek op +31 20 341 2995 om de mogelijkheden te bespreken.",
      "Questions about bicycle parking or accessibility? Call +31 20 341 2995 before your visit to discuss the options.",
      "Вопросы о парковке велосипеда или доступности? Позвоните нам до визита по номеру +31 20 341 2995, и мы всё обсудим.")}</p>
  </div>;
}
