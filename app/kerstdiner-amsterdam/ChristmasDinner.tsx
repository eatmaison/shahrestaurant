import { ShahArrow } from "../components/ShahArrow";
import Link from "next/link";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { localizedPath, pick3, PUBLIC_PATHS, type SiteLocale } from "../lib/locale";
import { amsterdamDateTime } from "../lib/restaurantClock";
import { FACADE_PHOTO, facadeJpeg } from "../lib/festive";
import { ChristmasGallery, ThaliExample } from "./ChristmasGallery";
import { CopyText, DinnerPlanner } from "./DinnerPlanner";
import styles from "./dinner.module.css";

const address = "Klaprozenweg 36a, 1032 KL Amsterdam";
const directions = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(address);
const visit = {
  nl: {
    guests: "Samen aan één tafel",
    decorated: "Voor kerst is Shah binnen én buiten helemaal versierd: een verlichte kerstboom in de eetzaal, lichtjes aan het plafond en een feestelijke entree. Zo vindt u in Amsterdam-Noord een sfeervol Indiaas kerstrestaurant, met gratis parkeren aan de overkant.",
    room: "In onze ruime eetzaal met 100 zitplaatsen is er plek voor een diner met z’n tweeën en voor een avond met de hele familie.",
    call: "Bel Shah", visit: "Zo komt u bij Shah", route: "Plan uw route", copy: "Kopieer adres",
    transit: "Met het openbaar vervoer", bus: "Bus 38 stopt bij Klaprozenweg. Controleer voor vertrek de dienstregeling voor de feestdagen.",
    driving: "Met de auto", parking: "Tegenover het restaurant kunt u bij KARWEI gratis parkeren. Let op de voorwaarden ter plaatse.",
    other: "Liever een andere dag?", reserve: "Reserveer een tafel", menu: "Bekijk de menukaart", top: "Terug naar boven",
  },
  en: {
    guests: "Christmas dining in Amsterdam-Noord",
    decorated: "For Christmas, Shah is fully decorated inside and out: a lit Christmas tree in the dining room, lights overhead and a festive entrance. For Christmas dining in Amsterdam, it is a warm Indian Christmas restaurant in Amsterdam-Noord, with free parking across the road.",
    room: "Our spacious dining room seats 100, with tables for two and room to bring the whole family together.",
    call: "Call Shah", visit: "Getting to Shah", route: "Get directions", copy: "Copy address",
    transit: "By public transport", bus: "Take bus 38 to Klaprozenweg. Check the holiday timetable before setting out.",
    driving: "By car", parking: "Free parking is available at KARWEI across the road. Please check the signs in the car park.",
    other: "Dining on another day?", reserve: "Book a table", menu: "Explore the menu", top: "Back to top",
  },
  ru: {
    guests: "За одним столом",
    decorated: "К Рождеству Shah полностью украшен внутри и снаружи: нарядная ёлка в зале, гирлянды под потолком и праздничный вход. Уютный индийский рождественский ресторан в Амстердам-Норд с бесплатной парковкой напротив.",
    room: "В нашем просторном зале на 100 мест можно поужинать вдвоём или собрать за столом всю семью.",
    call: "Позвонить в Shah", visit: "Как добраться", route: "Проложить маршрут", copy: "Скопировать адрес",
    transit: "На общественном транспорте", bus: "Доезжайте на автобусе 38 до остановки Klaprozenweg. Перед поездкой проверьте праздничное расписание.",
    driving: "На машине", parking: "Напротив ресторана есть бесплатная парковка у KARWEI. Обратите внимание на указанные там условия.",
    other: "Ужин в другой день?", reserve: "Забронировать столик", menu: "Посмотреть меню", top: "Наверх",
  },
};

export function ChristmasDinner({ lang }: { lang: SiteLocale }) {
  const copy = visit[lang];
  return (
    <>
      <Breadcrumbs locale={lang} page="christmas" />
      <article className={styles.dinner} id="christmas" tabIndex={-1}>
        <DinnerPlanner lang={lang} initialTime={amsterdamDateTime()} address={address}
          example={<ThaliExample lang={lang} />}
          gallery={<div className={styles.room}>
            <ChristmasGallery lang={lang} />
            <h2>{copy.guests}</h2>
            <p>{copy.room}</p>
            <p>{copy.decorated}</p>
            <figure className={styles.facade}>
              <picture>
                <source type="image/avif" sizes="(max-width: 899px) 91vw, 45vw" srcSet={[480, 828, 1200, 1774].map(w => `${FACADE_PHOTO.dir}${w}.avif ${w}w`).join(", ")} />
                <source type="image/webp" sizes="(max-width: 899px) 91vw, 45vw" srcSet={[480, 828, 1200, 1774].map(w => `${FACADE_PHOTO.dir}${w}.webp ${w}w`).join(", ")} />
                <img src={facadeJpeg()} srcSet={[480, 828, 1200].map(w => `${facadeJpeg(w)} ${w}w`).join(", ")} sizes="(max-width: 899px) 91vw, 45vw"
                  alt={FACADE_PHOTO.alt[lang]} width={FACADE_PHOTO.width} height={FACADE_PHOTO.height} loading="lazy" decoding="async" />
              </picture>
            </figure>
            <Link className={styles.link} href={localizedPath(PUBLIC_PATHS.home, lang) + "#table"} prefetch={false}>
              {pick3(lang, "Bekijk een voorbeeldtafel in 3D", "Explore a sample table in 3D", "Посмотреть пример столика в 3D")} <ShahArrow direction="right" />
            </Link>
          </div>}
        />
        <section className={styles.details} id="christmas-visit" tabIndex={-1} aria-labelledby="visit-title">
          <div>
            <h2 id="visit-title">{copy.visit}</h2>
            <address>{address}</address>
            <div className={styles.actions}>
              <a className={styles.link} href={directions}>{copy.route} <ShahArrow /></a>
              <CopyText lang={lang} label={copy.copy} text={address} />
            </div>
            <a className={styles.link} href="tel:+31203412995">{copy.call} · +31 20 341 2995</a>
          </div>
          <div>
            <a className={styles.link} href={directions + "&travelmode=transit"}>{copy.transit} <ShahArrow /></a>
            <p>{copy.bus}</p>
          </div>
          <div>
            <a className={styles.link} href={directions + "&travelmode=driving"}>{copy.driving} <ShahArrow /></a>
            <p>{copy.parking}</p>
          </div>
        </section>
        <section className={styles.other}>
          <h2>{copy.other}</h2>
          <Link className={styles.link} href={localizedPath(PUBLIC_PATHS.menu, lang)}>{copy.menu}</Link>
          <Link className={styles.book} href={localizedPath(PUBLIC_PATHS.reservations, lang)}>{copy.reserve} <ShahArrow direction="right" /></Link>
          <a className={styles.link} href="#christmas">{copy.top} <ShahArrow direction="up" /></a>
        </section>
      </article>
    </>
  );
}
