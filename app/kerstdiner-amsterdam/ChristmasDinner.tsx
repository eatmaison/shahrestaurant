import Link from "next/link";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { ChristmasDates } from "../components/ChristmasDates";
import { CHRISTMAS_MAX_GUESTS, CHRISTMAS_DRINK, upcomingChristmasDates } from "../lib/christmas";
import { FESTIVE_COPY } from "../lib/festive";
import { localizedPath, PUBLIC_PATHS, type SiteLocale } from "../lib/locale";
import { amsterdamDateTime } from "../lib/restaurantClock";
import { ChristmasGallery } from "./ChristmasGallery";
import styles from "./dinner.module.css";

const visit = {
  nl: {
    dinner: "Aan tafel", online: `Betaal online en u krijgt een ${CHRISTMAS_DRINK} bij uw thali.`,
    later: "Liever in het restaurant betalen? De prijs van de thali blijft gelijk. Drankjes rekent u dan apart af.",
    guests: "Samen aan één tafel",
    room: "In onze ruime eetzaal met 100 zitplaatsen is er plek voor een diner met z’n tweeën en voor een avond met de hele familie.",
    groups: `U kunt online voor maximaal ${CHRISTMAS_MAX_GUESTS} gasten reserveren. Bel ons voor een groter gezelschap of om allergieën te bespreken.`,
    visit: "Zo komt u bij Shah", route: "Plan uw route", directions: "Bus 38 stopt bij Klaprozenweg. Tegenover het restaurant kunt u bij KARWEI gratis parkeren. Let op de voorwaarden ter plaatse.",
    other: "Liever een andere dag?", reserve: "Reserveer een tafel", menu: "Bekijk de menukaart",
    closed: "De reserveringen voor het kerstdiner van 2026 zijn gesloten. Bekijk onze feestelijke eetzaal en plan uw volgende diner in Amsterdam-Noord.",
  },
  en: {
    dinner: "At the table", online: `Pay online and enjoy a ${CHRISTMAS_DRINK} with your thali.`,
    later: "Prefer to pay at the restaurant? The thali costs the same. Drinks are charged separately.",
    guests: "Room for everyone",
    room: "Our spacious dining room seats 100, with tables for two and room to bring the whole family together.",
    groups: `Book online for up to ${CHRISTMAS_MAX_GUESTS} people. For larger groups or questions about allergies, please call us.`,
    visit: "Getting to Shah", route: "Get directions", directions: "Take bus 38 to Klaprozenweg. Free parking is available at KARWEI across the road. Please check the signs in the car park.",
    other: "Dining on another day?", reserve: "Book a table", menu: "Explore the menu",
    closed: "Christmas dinner bookings for 2026 have closed. Take a look around our festive dining room and plan your next dinner in Amsterdam-Noord.",
  },
  ru: {
    dinner: "За столом", online: `При оплате онлайн в стоимость тали входит коктейль ${CHRISTMAS_DRINK}.`,
    later: "Хотите заплатить в ресторане? Цена тали та же, а напитки оплачиваются отдельно.",
    guests: "За одним столом",
    room: "В нашем просторном зале на 100 мест можно поужинать вдвоём или собрать за столом всю семью.",
    groups: `Онлайн можно забронировать столик на компанию до ${CHRISTMAS_MAX_GUESTS} человек. Если вас больше или у кого-то есть аллергия, позвоните нам.`,
    visit: "Как добраться", route: "Проложить маршрут", directions: "Автобус 38 останавливается на остановке Klaprozenweg. Напротив ресторана есть бесплатная парковка у KARWEI. Обратите внимание на указанные там условия.",
    other: "Ужин в другой день?", reserve: "Забронировать столик", menu: "Посмотреть меню",
    closed: "Бронирование на рождественский ужин 2026 года завершено. Посмотрите, как мы украсили зал, и выберите другую дату для ужина.",
  },
};

export function ChristmasDinner({ lang }: { lang: SiteLocale }) {
  const copy = visit[lang];
  const festive = FESTIVE_COPY[lang];
  const dates = upcomingChristmasDates(amsterdamDateTime());
  const open = dates.length > 0;
  const reservations = localizedPath(PUBLIC_PATHS.reservations, lang);
  return (
    <>
      <Breadcrumbs locale={lang} page="christmas" />
      <article className={styles.dinner}>
        <header className={styles.hero}>
          <div>
            <p className="shah-label">{festive.eyebrow}{open && " · 2026"}</p>
            <h1>{festive.title}</h1>
            <p className={styles.lead}>{open ? festive.offer(dates.length === 2) : copy.closed}</p>
            {open ? <ChristmasDates lang={lang} dates={dates} /> : <Link className={styles.link} href={reservations}>{copy.reserve} →</Link>}
          </div>
          <ChristmasGallery lang={lang} />
        </header>
        <div className={styles.details}>
          {open && <section>
            <h2>{copy.dinner}</h2>
            <p>{copy.online}</p>
            <p>{copy.later}</p>
          </section>}
          <section>
            <h2>{copy.guests}</h2>
            <p>{copy.room}</p>
            {open && <p>{copy.groups}</p>}
            <a className={styles.link} href="tel:+31203412995">+31 20 341 2995</a>
          </section>
          <section>
            <h2>{copy.visit}</h2>
            <address>Klaprozenweg 36a<br />1032 KL Amsterdam</address>
            <p>{copy.directions}</p>
            <a className={styles.link} href="https://www.google.com/maps/dir/?api=1&destination=Klaprozenweg+36a+1032+KL+Amsterdam">{copy.route} ↗</a>
          </section>
        </div>
        <section className={styles.other}>
          <h2>{copy.other}</h2>
          <Link className={styles.link} href={localizedPath(PUBLIC_PATHS.menu, lang)}>{copy.menu}</Link>
          <Link className={styles.link} href={reservations}>{copy.reserve} →</Link>
        </section>
      </article>
    </>
  );
}
