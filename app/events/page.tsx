"use client";

import { ShahArrow } from "../components/ShahArrow";
import { EventBreadcrumbs } from "../components/EventBreadcrumbs";
import Link from "../components/LocaleLink";
import { EventsContactCta } from "../components/EventsContactCta";
import { EventHero } from "./EventHero";
import styles from "./events.module.css";
import { useLang } from "../providers";

export default function EventsHubPage() {
  const { lang } = useLang();
  const nl = lang === "nl";

  const overline = nl ? "Evenementen & Catering" : "Events & Catering";
  const title = nl ? "Momenten die het vieren waard zijn" : "Occasions worth celebrating";
  const subtitle = nl
    ? "Vier uw verjaardag, bruiloft of teamdiner in onze ruime eetzaal in Amsterdam-Noord. Liever op uw eigen locatie in Amsterdam? Wij verzorgen ook Indiase catering."
    : "Bring everyone together for a birthday, wedding or team dinner in our spacious dining room in Amsterdam-Noord. We also offer Indian catering at your own venue in Amsterdam.";
  const capacity = nl ? "Tot 100 gasten in het restaurant" : "Up to 100 guests in the restaurant";

  const cards = [
    {
      href: "/events/birthdays",
      title: nl ? "Verjaardagen & feesten" : "Birthdays & parties",
      text: nl
        ? "Vergelijk de menu’s voor 4 tot 100 gasten en lees wat u kunt afspreken over taart en decoratie."
        : "Compare menus for 4 to 100 guests and find out how to arrange a cake or decorations.",
    },
    {
      href: "/events/celebrations",
      title: nl ? "Vieringen & bruiloften" : "Celebrations & weddings",
      text: nl
        ? "Plan uw verlovingsdiner, receptie of jubileum bij ons of op uw eigen locatie."
        : "Plan an engagement dinner, wedding reception or anniversary here or at your venue.",
    },
    {
      href: "/events/company-catering",
      title: nl ? "Bedrijfscatering" : "Company catering",
      text: nl
        ? "Zakelijke diners, klantrecepties, productlanceringen en kwartaalvieringen op locatie of bij ons."
        : "Corporate dinners, client receptions, product launches and quarterly celebrations - on-site or at our venue.",
    },
    {
      href: "/events/company-lunches",
      title: nl ? "Bedrijfslunches" : "Company lunches",
      text: nl
        ? "Kies een bezorgde lunch voor uw team in Amsterdam, vanaf 10 personen."
        : "Choose a lunch delivery for your Amsterdam office, starting at 10 people.",
    },
    {
      href: "/events/about",
      title: nl ? "Over Shah Restaurant" : "About Shah Restaurant",
      text: nl
        ? "Maak kennis met de familie achter Shah en ontdek hoe wij met de tandoor koken."
        : "Meet the family behind Shah and see how the tandoor shapes our cooking.",
    },
    {
      href: "/events/gallery",
      title: nl ? "Galerij" : "Gallery",
      text: nl
        ? "Bekijk de zaal, tafels aan het raam en de bar van dichtbij."
        : "Explore the dining room, window tables and bar in full-size photographs.",
    },
  ];

  return (
    <div>
      <EventBreadcrumbs route="/events" />
      <EventHero scene="hub" eyebrow={overline} title={title} intro={subtitle} detail={capacity}
        jump={nl ? "Kies uw gelegenheid" : "Choose your occasion"} />
      <section id="event-options" tabIndex={-1} aria-labelledby="event-options-title" className={styles.directory}>
        <h2 className="font-display" id="event-options-title">{nl ? "Wat wilt u organiseren?" : "What are you planning?"}</h2>
        <div>
          {cards.map(({ href, title: label, text }, index) => (
            <Link key={href} href={href} prefetch={false}>
              <span aria-hidden="true">0{index + 1}</span>
              <div><h3 className="font-display">{label}</h3><p>{text}</p></div>
              <span aria-hidden="true"><ShahArrow /></span>
            </Link>
          ))}
        </div>
      </section>
      <EventsContactCta />
    </div>
  );
}
