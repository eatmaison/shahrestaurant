import Link from "next/link";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { ShahArrow } from "../components/ShahArrow";
import { interiorPhotography } from "../lib/interiorPhotography";
import { localizedPath, PUBLIC_PATHS, type SiteLocale } from "../lib/locale";
import { SITE_URL } from "../lib/seo";
import styles from "./indian.module.css";

const address = "Klaprozenweg 36a, 1032 KL Amsterdam";
const directions = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(address);

type Copy = {
  eyebrow: string; title: string; lead: string; reserve: string; menu: string;
  kitchenEyebrow: string; kitchenTitle: string; kitchen: string[]; dishes: [string, string][];
  roomEyebrow: string; roomTitle: string; room: string[];
  routeEyebrow: string; routeTitle: string; route: [string, string][]; directions: string;
  faqEyebrow: string; faqTitle: string; faq: [string, string][];
  closing: string; closingText: string; events: string; photoAlt: string;
};

const copy: Record<SiteLocale, Copy> = {
  nl: {
    eyebrow: "Shah Restaurant · Amsterdam",
    title: "Indiaas restaurant in Amsterdam",
    lead: "Op zoek naar een Indiaas restaurant in Amsterdam voor een lange avond aan tafel? Bij Shah deelt u curry’s, biryani en gerechten uit de tandoor in een ruime, warme eetzaal met 100 zitplaatsen.",
    reserve: "Reserveer een tafel", menu: "Bekijk de menukaart",
    kitchenEyebrow: "De keuken", kitchenTitle: "Indiaas eten in Amsterdam, met aandacht bereid",
    kitchen: [
      "Onze keuken draait om de tandoor, de traditionele kleioven. Daar komen naan en gegrilde gerechten heet en geurig uit. Daarnaast vindt u romige en pittige curry’s en biryani op de kaart.",
      "Achter de keuken staat een familie met drie generaties ervaring. Onze vader werkte ruim 32 jaar in de Nederlandse horeca en daarvoor 8 jaar in de keukens van vijfsterrenhotels in India.",
    ],
    dishes: [
      ["Uit de tandoor", "Gegrilde gerechten en versgebakken naan uit de kleioven."],
      ["Curry’s", "Van mild en romig tot pittig, om samen te delen."],
      ["Biryani", "Geurige basmatirijst, laag voor laag bereid."],
      ["Vegetarisch", "Vraag ons team naar vegetarische gerechten en dieetwensen."],
    ],
    roomEyebrow: "De eetzaal", roomTitle: "Een restaurant in Amsterdam om de tijd te nemen",
    room: [
      "Shah is een restaurant in Amsterdam waar u niet gehaast wordt. Er zijn tafels voor twee, lange tafels voor vrienden en ruimte voor familie. Gasten besteden à la carte gemiddeld ongeveer €35 per persoon.",
      "Voor verjaardagen, feesten en zakelijke diners denken wij graag met u mee. Op onze eventpagina’s leest u wat er mogelijk is.",
    ],
    routeEyebrow: "Zo komt u bij ons", routeTitle: "Makkelijk bereikbaar vanuit heel Amsterdam",
    route: [
      ["Adres", "Klaprozenweg 36a, 1032 KL Amsterdam, in Amsterdam-Noord."],
      ["Openbaar vervoer", "Bus 38 stopt bij halte Klaprozenweg."],
      ["Met de auto", "Tegenover het restaurant kunt u bij KARWEI gratis parkeren. Let op de voorwaarden ter plaatse."],
      ["Openingstijden", "Dinsdag t/m zondag van 15:00 tot 22:00 uur. Maandag gesloten."],
    ],
    directions: "Plan uw route",
    faqEyebrow: "Veelgestelde vragen", faqTitle: "Indiaas restaurant Amsterdam: goed om te weten",
    faq: [
      ["Waar in Amsterdam ligt Shah Restaurant?", "Shah Restaurant ligt aan de Klaprozenweg 36a in Amsterdam-Noord. Bus 38 stopt bij halte Klaprozenweg en tegenover het restaurant kunt u gratis parkeren."],
      ["Wat voor Indiaas eten serveert Shah?", "Curry’s, biryani, gerechten uit de tandoor en versgebakken naan. De volledige menukaart met actuele prijzen staat online."],
      ["Moet ik reserveren?", "U kunt online reserveren of bellen naar +31 20 341 2995. Zonder reservering bent u ook welkom."],
      ["Kan ik met een groep komen?", "Ja. De eetzaal heeft 100 zitplaatsen. Neem voor een verjaardag, feest of zakelijk diner contact op met ons team."],
      ["Houden jullie rekening met allergieën en dieetwensen?", "Laat het ons team vóór het bestellen weten. Wij bespreken de ingrediënten en passende gerechten met u."],
      ["Wanneer is Shah open?", "Van dinsdag tot en met zondag, van 15:00 tot 22:00 uur. Op maandag zijn wij gesloten."],
    ],
    closing: "Tot ziens in Amsterdam.", closingText: "Goed eten. Goed gezelschap. Uw tafel bij Shah.", events: "Bekijk events en groepen",
    photoAlt: "Eetzaal van Shah, Indiaas restaurant in Amsterdam, met blauwgroene bank en gedekte tafels",
  },
  en: {
    eyebrow: "Shah Restaurant · Amsterdam",
    title: "Indian restaurant in Amsterdam",
    lead: "Looking for an Indian restaurant in Amsterdam for a long evening at the table? At Shah you share curries, biryani and dishes from the tandoor in a spacious, warm dining room with 100 seats.",
    reserve: "Reserve a table", menu: "View the menu",
    kitchenEyebrow: "The kitchen", kitchenTitle: "Indian food in Amsterdam, made with care",
    kitchen: [
      "Our kitchen is built around the tandoor, the traditional clay oven. Naan and grilled dishes come out of it hot and fragrant. You will also find creamy and spicy curries and biryani on the menu.",
      "Behind the kitchen is a family with three generations of experience. Our father has more than 32 years of hospitality experience in the Netherlands, after 8 years in the kitchens of five-star hotels in India.",
    ],
    dishes: [
      ["From the tandoor", "Grilled dishes and freshly baked naan from the clay oven."],
      ["Curries", "From mild and creamy to spicy, made for sharing."],
      ["Biryani", "Fragrant basmati rice, cooked in layers."],
      ["Vegetarian", "Ask our team about vegetarian dishes and dietary requirements."],
    ],
    roomEyebrow: "The dining room", roomTitle: "A restaurant in Amsterdam where you can take your time",
    room: [
      "Shah is a restaurant in Amsterdam where nobody rushes you. There are tables for two, long tables for friends and room for the whole family. À la carte, guests spend about €35 per person on average.",
      "For birthdays, celebrations and business dinners, our team is happy to plan with you. Our events pages explain what is possible.",
    ],
    routeEyebrow: "Getting here", routeTitle: "Easy to reach from all over Amsterdam",
    route: [
      ["Address", "Klaprozenweg 36a, 1032 KL Amsterdam, in Amsterdam-Noord."],
      ["Public transport", "Bus 38 stops at Klaprozenweg."],
      ["By car", "Free parking is available at KARWEI across the road. Please check the signs in the car park."],
      ["Opening hours", "Tuesday to Sunday, 15:00 to 22:00. Closed on Mondays."],
    ],
    directions: "Get directions",
    faqEyebrow: "Frequently asked questions", faqTitle: "Indian restaurant Amsterdam: good to know",
    faq: [
      ["Where in Amsterdam is Shah Restaurant?", "Shah Restaurant is at Klaprozenweg 36a in Amsterdam-Noord. Bus 38 stops at Klaprozenweg and there is free parking across the road."],
      ["What kind of Indian food does Shah serve?", "Curries, biryani, dishes from the tandoor and freshly baked naan. The full menu with current prices is online."],
      ["Do I need a reservation?", "You can reserve online or call +31 20 341 2995. Walk-ins are welcome too."],
      ["Can I come with a group?", "Yes. The dining room seats 100. For a birthday, celebration or business dinner, contact our team."],
      ["Can you help with allergies and dietary requirements?", "Please tell our team before ordering. We will discuss ingredients and suitable dishes with you."],
      ["When is Shah open?", "Tuesday to Sunday, from 15:00 to 22:00. We are closed on Mondays."],
    ],
    closing: "See you in Amsterdam.", closingText: "Good food. Good company. Your table at Shah.", events: "Explore events and groups",
    photoAlt: "Dining room at Shah, an Indian restaurant in Amsterdam, with a teal banquette and set tables",
  },
  ru: {
    eyebrow: "Shah Restaurant · Амстердам",
    title: "Индийский ресторан в Амстердаме",
    lead: "Ищете индийский ресторан в Амстердаме для долгого вечера за столом? В Shah подают карри, бирьяни и блюда из тандура в просторном тёплом зале на 100 мест.",
    reserve: "Забронировать столик", menu: "Посмотреть меню",
    kitchenEyebrow: "Кухня", kitchenTitle: "Индийская кухня в Амстердаме, приготовленная с вниманием",
    kitchen: [
      "В центре нашей кухни стоит тандур, традиционная глиняная печь. Из неё выходят горячий наан и блюда на гриле. В меню также есть нежные и острые карри и бирьяни.",
      "За кухней стоит семья с опытом трёх поколений. Наш отец более 32 лет работает в ресторанном деле в Нидерландах, а до этого 8 лет готовил на кухнях пятизвёздочных отелей Индии.",
    ],
    dishes: [
      ["Из тандура", "Блюда на гриле и свежий наан из глиняной печи."],
      ["Карри", "От мягких сливочных до острых, чтобы делиться за столом."],
      ["Бирьяни", "Ароматный рис басмати, приготовленный слоями."],
      ["Вегетарианские блюда", "Спросите нашу команду о вегетарианских блюдах и особых пожеланиях."],
    ],
    roomEyebrow: "Зал", roomTitle: "Ресторан в Амстердаме, где можно не спешить",
    room: [
      "Shah — ресторан в Амстердаме, где вас никто не торопит. Есть столики на двоих, длинные столы для друзей и место для всей семьи. Средний чек по меню около 35 € на человека.",
      "Дни рождения, праздники и деловые ужины мы с удовольствием спланируем вместе с вами. Подробности есть на страницах мероприятий.",
    ],
    routeEyebrow: "Как добраться", routeTitle: "Удобно добираться из любой части Амстердама",
    route: [
      ["Адрес", "Klaprozenweg 36a, 1032 KL Amsterdam, район Amsterdam-Noord."],
      ["Общественный транспорт", "Автобус 38, остановка Klaprozenweg."],
      ["На машине", "Напротив ресторана есть бесплатная парковка у KARWEI. Обратите внимание на указанные там условия."],
      ["Часы работы", "Со вторника по воскресенье, с 15:00 до 22:00. В понедельник закрыто."],
    ],
    directions: "Проложить маршрут",
    faqEyebrow: "Частые вопросы", faqTitle: "Индийский ресторан в Амстердаме: полезно знать",
    faq: [
      ["Где в Амстердаме находится Shah Restaurant?", "Shah Restaurant находится по адресу Klaprozenweg 36a в районе Amsterdam-Noord. Автобус 38 останавливается на Klaprozenweg, а напротив ресторана есть бесплатная парковка."],
      ["Какую индийскую еду подают в Shah?", "Карри, бирьяни, блюда из тандура и свежий наан. Полное меню с актуальными ценами есть на сайте."],
      ["Нужно ли бронировать столик?", "Можно забронировать онлайн или позвонить по номеру +31 20 341 2995. Без бронирования мы тоже будем рады вас видеть."],
      ["Можно ли прийти большой компанией?", "Да. В зале 100 мест. По поводу дня рождения, праздника или делового ужина свяжитесь с нашей командой."],
      ["Учитываете ли вы аллергии и особые пожелания?", "Сообщите нашей команде до заказа. Мы обсудим состав и подходящие блюда."],
      ["Когда Shah открыт?", "Со вторника по воскресенье, с 15:00 до 22:00. В понедельник мы закрыты."],
    ],
    closing: "До встречи в Амстердаме.", closingText: "Хорошая еда. Хорошая компания. Ваш столик в Shah.", events: "Мероприятия и группы",
    photoAlt: "Зал Shah, индийского ресторана в Амстердаме, с бирюзовым диваном и сервированными столами",
  },
};

export function IndianRestaurant({ lang }: { lang: SiteLocale }) {
  const t = copy[lang];
  const hero = interiorPhotography[0];
  const photos = interiorPhotography.slice(1, 4);
  const reservations = localizedPath(PUBLIC_PATHS.reservations, lang);
  const menu = localizedPath(PUBLIC_PATHS.menu, lang);
  const url = SITE_URL + localizedPath(PUBLIC_PATHS.indian, lang);
  const schema = {
    "@context": "https://schema.org", "@type": "FAQPage", "@id": url + "#faq",
    mainEntity: t.faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
  };
  return <>
    <Breadcrumbs locale={lang} page="indian" />
    <article className={styles.page}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className={styles.lead}>{t.lead}</p>
          <div className={styles.actions}>
            <Link className={styles.book} href={reservations}>{t.reserve} <ShahArrow direction="right" /></Link>
            <Link className={styles.link} href={menu}>{t.menu} <ShahArrow direction="right" /></Link>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <figure><img src={hero.src} alt={t.photoAlt} width={1440} height={960} fetchPriority="high" decoding="async" /></figure>
      </header>

      <section className={styles.split} aria-labelledby="kitchen-title">
        <div>
          <p className={styles.eyebrow}>{t.kitchenEyebrow}</p>
          <h2 id="kitchen-title">{t.kitchenTitle}</h2>
          {t.kitchen.map(text => <p key={text}>{text}</p>)}
          <Link className={styles.link} href={menu}>{t.menu} <ShahArrow direction="right" /></Link>
        </div>
        <dl className={styles.list}>
          {t.dishes.map(([name, text], index) => <div key={name}><dt><span>{String(index + 1).padStart(2, "0")}</span>{name}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>

      <section className={styles.room} aria-labelledby="room-title">
        <div className={styles.photos}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photos.map(photo => <figure key={photo.src}><img src={photo.src} alt={photo[lang].alt} loading="lazy" decoding="async" /><figcaption>{photo[lang].title}</figcaption></figure>)}
        </div>
        <div className={styles.roomText}>
          <p className={styles.eyebrow}>{t.roomEyebrow}</p>
          <h2 id="room-title">{t.roomTitle}</h2>
          {t.room.map(text => <p key={text}>{text}</p>)}
          <Link className={styles.link} href={lang === "nl" ? "/events" : "/en/events"} hrefLang={lang === "ru" ? "en" : undefined}>{t.events} <ShahArrow direction="right" /></Link>
        </div>
      </section>

      <section className={styles.split} aria-labelledby="route-title">
        <div>
          <p className={styles.eyebrow}>{t.routeEyebrow}</p>
          <h2 id="route-title">{t.routeTitle}</h2>
          <a className={styles.link} href={directions} target="_blank" rel="noopener noreferrer">{t.directions} <ShahArrow /></a>
        </div>
        <dl className={styles.list}>
          {t.route.map(([name, text], index) => <div key={name}><dt><span>{String(index + 1).padStart(2, "0")}</span>{name}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>

      <section className={styles.split} aria-labelledby="indian-faq-title">
        <div>
          <p className={styles.eyebrow}>{t.faqEyebrow}</p>
          <h2 id="indian-faq-title">{t.faqTitle}</h2>
        </div>
        <div className={styles.faq}>
          {t.faq.map(([question, answer], index) => <details key={question} name="indian-faq" open={index === 0}>
            <summary><span>{String(index + 1).padStart(2, "0")}</span>{question}<i aria-hidden="true" /></summary>
            <p>{answer}</p>
          </details>)}
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      </section>

      <section className={styles.closing}>
        <h2>{t.closing}</h2>
        <p>{t.closingText}</p>
        <div className={styles.actions}>
          <Link className={styles.book} href={reservations}>{t.reserve} <ShahArrow direction="right" /></Link>
          <a className={styles.link} href="tel:+31203412995">+31 20 341 2995</a>
        </div>
      </section>
    </article>
  </>;
}
