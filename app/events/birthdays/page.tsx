"use client";

import { ShahArrow } from "../../components/ShahArrow";
import { useState } from "react";
import { EventHero, GuestGuide, matchGroups } from "../EventHero";
import { EventBreadcrumbs } from "../../components/EventBreadcrumbs";
import { FaCakeCandles, FaCheck, FaGift, FaGuitar, FaHeart, FaMusic, FaStar, FaUsers, FaUtensils } from "../../components/icons/fa6";
import { useLang } from "../../providers";
import { localePath } from "../../lib/locale";
import { SITE_URL } from "../../lib/seo";
import { EventsContactCta } from "../../components/EventsContactCta";

export default function BirthdaysPage() {
  const { lang } = useLang();
  const nl = lang === "nl";
  const [guests, setGuests] = useState("");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: nl ? "Verjaardagscatering en privéfeesten" : "Birthday & private party catering",
    provider: { "@id": `${SITE_URL}/#restaurant` },
    areaServed: { "@type": "City", name: "Amsterdam" },
    audience: { "@type": "PeopleAudience", audienceType: nl ? "Privégroepen van 4 tot 100 gasten" : "Private groups of 4 to 100 guests" },
    url: `${SITE_URL}${localePath("/events/birthdays", lang)}`,
    description: nl
      ? "Verjaardagen, jubilea en privéfeesten bij Shah Restaurant Amsterdam - gepersonaliseerd Indiaas menu, warme sfeer en toegewijde service."
      : "Birthdays, anniversaries and private parties at Shah Restaurant Amsterdam - personalised Indian menus, warm ambiance and dedicated service.",
  };

  const packages = [
    {
      Icon: FaCakeCandles,
      title: nl ? "Intieme verjaardag" : "Intimate birthday",
      min: 4, max: 20,
      price: nl ? "vanaf €42 p.p." : "from €42 p.p.",
      features: [
        nl ? "Driegangen Indiaas menu met keuze" : "Three-course Indian menu with choice",
        nl ? "Wijn- of lassi-arrangement optioneel" : "Optional wine or lassi pairing",
        nl ? "Persoonlijke welkomstkaart" : "Personal welcome card",
      ],
    },
    {
      Icon: FaGift,
      title: nl ? "Middelgroot feest" : "Mid-size party",
      min: 20, max: 60,
      price: nl ? "vanaf €62 p.p." : "from €62 p.p.",
      features: [
        nl ? "Half-privé sectie in de zaal" : "Semi-private section of the dining room",
        nl ? "Meergangen tandoori feestmenu" : "Multi-course tandoori feast menu",
        nl ? "Gepersonaliseerd menu met naam" : "Custom menu card with the guest's name",
      ],
    },
    {
      Icon: FaUsers,
      title: nl ? "Groot privéfeest" : "Large private event",
      min: 60, max: 100,
      price: nl ? "vanaf €72 p.p." : "from €72 p.p.",
      features: [
        nl ? "Volledige zaal exclusief voor u" : "Full venue buyout",
        nl ? "Uitgebreid Indiaas buffet of vijfgangenmenu" : "Extensive Indian buffet or five-course menu",
        nl ? "Toespraakregeling en podium" : "Speech coordination and stage setup",
      ],
    },
    {
      Icon: FaGuitar,
      title: nl ? "Full production feest" : "Full production party",
      price: nl ? "op maat" : "custom quote",
      features: [
        nl ? "Themasetting en decor" : "Themed styling and decor",
        nl ? "DJ met licht" : "DJ with lighting rig",
        nl ? "Cocktailbar en signature drink" : "Cocktail bar with signature drink",
        nl ? "Fotograaf" : "Photographer",
      ],
    },
  ];

  const whyChoose = [
    {
      Icon: FaUtensils,
      title: nl ? "Menu op maat" : "Bespoke menu",
      text: nl
        ? "We stemmen elk gerecht af op de gastenlijst - allergieën, diëten en favorieten worden persoonlijk uitgewerkt."
        : "We tailor every dish to your guest list - allergies, diets and favourite flavours worked into the menu personally.",
    },
    {
      Icon: FaMusic,
      title: nl ? "Sfeer die past" : "Atmosphere that fits",
      text: nl
        ? "Van rustige achtergrondmuziek tot een volledige band - de sfeer wordt afgestemd op de leeftijd, cultuur en stijl van uw groep."
        : "From soft background music to a full band - the atmosphere is calibrated to the age, culture and style of your group.",
    },
    {
      Icon: FaHeart,
      title: nl ? "Toegewijde host" : "Dedicated host",
      text: nl
        ? "Vanaf het moment dat u boekt tot de laatste gast vertrekt, is er één contactpersoon die u door alle details begeleidt."
        : "From the moment you book to the last guest leaving, one dedicated host guides you through every detail.",
    },
    {
      Icon: FaStar,
      title: nl ? "Details die worden onthouden" : "Details that get remembered",
      text: nl
        ? "Persoonlijke naamkaartjes, favoriete bloemen, een gesigneerd menu als aandenken - dat maakt het verschil."
        : "Personal place cards, favourite flowers, a signed menu as a keepsake - that is what makes the difference.",
    },
  ];

  const faq = [
    {
      q: nl ? "Kunt u dieetwensen en allergieën aan?" : "Can you accommodate dietary requirements and allergies?",
      a: nl
        ? "Bespreek allergieën en dieetwensen vooraf met ons team. We bekijken samen wat mogelijk is. Kruisbesmetting in de keuken kunnen we niet uitsluiten."
          : "Contact us before booking to discuss allergies, dietary needs and the options for your guests. We cannot rule out cross-contact in the kitchen.",
    },
    {
      q: nl ? "Mag ik een taart of decoratie meebrengen?" : "May I bring a cake or my own decoration?",
      a: nl
        ? "Uiteraard. Wij regelen taartkosten, bergingsruimte, kaarsen en het bezorgen aan tafel. Decoratie kan vooraf worden aangeleverd."
        : "Absolutely. We handle cakeage, storage, candles and table service. Decorations can be dropped off in advance.",
    },
    {
      q: nl ? "Is het restaurant afsluitbaar voor privégebruik?" : "Can the restaurant be booked exclusively?",
      a: nl
        ? "Ja, voor groepen van 60 tot 100 personen kunt u de hele zaal reserveren. Neem contact op voor beschikbaarheid en tarieven."
        : "Yes, you can book the entire dining room for 60 to 100 guests. Contact us for availability and pricing.",
    },
    {
      q: nl ? "Hoe ver van tevoren moet ik boeken?" : "How far in advance should I book?",
      a: nl
        ? "Voor privéfeesten adviseren wij minimaal 4 weken vooruit; voor drukke periodes (december, juni) 8–12 weken."
        : "For private parties we recommend at least 4 weeks ahead; for busy seasons (December, June) 8–12 weeks.",
    },
  ];

  const filtered = matchGroups(packages, guests);
  return (
    <div>
      <EventBreadcrumbs route="/events/birthdays" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <EventHero scene="birthday" eyebrow={nl ? "Verjaardagen & feesten" : "Birthdays & parties"}
        title={nl ? "Vier uw verjaardag bij Shah Restaurant" : "Celebrate your birthday at Shah Restaurant"}
        intro={nl
          ? "Een lange tafel voor uw familie of de hele zaal voor een privéfeest? Kies een Indiaas menu voor uw gezelschap in Amsterdam-Noord."
          : "One long table for your family or the whole dining room for a private party? Choose an Indian menu for your gathering in Amsterdam-Noord."}
        detail={nl ? "4 tot 100 gasten" : "4 to 100 guests"}
        jump={nl ? "Vergelijk pakketten" : "Compare packages"} />

      <section id="event-options" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="lux-overline text-emerald-600 dark:text-emerald-400">
            {nl ? "Pakketten" : "Packages"}
          </span>
          <h2 className="font-display mt-3 text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl">
            {nl ? "Kies wat past bij uw feest" : "Choose the format that fits your party"}
          </h2>
        </div>
        <GuestGuide value={guests} onChange={setGuests} count={filtered.length} />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {filtered.map(({ Icon, title, min, max, price, features }) => (
            <article
              key={title}
              className="animate-fade-up group flex flex-col rounded-3xl border border-emerald-500/15 bg-white p-7 transition hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-xl hover:shadow-emerald-900/10 dark:border-emerald-400/10 dark:bg-white/5"
            >
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-lg text-emerald-600 transition group-hover:scale-110 dark:text-emerald-400">
                  <Icon />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{title}{min && " · " + min + "–" + max}</h3>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{price}</p>
                </div>
              </div>
              <ul className="mt-5 space-y-2">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    <FaCheck className="mt-1 shrink-0 text-emerald-500" /> {f}
                  </li>
                ))}
              </ul>
              <a className="mt-auto inline-flex items-center gap-2 pt-3 font-semibold underline underline-offset-4"
                href={"mailto:info@shahrestaurant.nl?subject=" + encodeURIComponent(title)}
                aria-label={(nl ? "Vraag naar dit pakket · " : "Enquire about this package · ") + title}>
                {nl ? "Vraag naar dit pakket" : "Enquire about this package"} <span aria-hidden="true"><ShahArrow /></span>
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* Why us */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="lux-overline text-emerald-600 dark:text-emerald-400">
            {nl ? "Waarom Shah Restaurant" : "Why Shah Restaurant"}
          </span>
          <h2 className="font-display mt-3 text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl">
            {nl ? "Uw feest, tot in de kleinste details" : "Your celebration, down to the smallest detail"}
          </h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {whyChoose.map(({ Icon, title, text }) => (
            <article
              key={title}
              className="animate-fade-up rounded-3xl border border-emerald-500/15 bg-white p-6 dark:border-emerald-400/10 dark:bg-white/5"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Icon />
              </span>
              <h3 className="font-display mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="lux-overline text-emerald-600 dark:text-emerald-400">FAQ</span>
          <h2 className="font-display mt-3 text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl">
            {nl ? "Veelgestelde vragen" : "Frequently asked questions"}
          </h2>
        </div>
        <div className="mt-8 space-y-3">
          {faq.map(({ q, a }) => (
            <details
              key={q}
              className="group rounded-2xl border border-emerald-500/15 bg-white p-5 open:shadow-md dark:border-emerald-400/10 dark:bg-white/5"
            >
              <summary className="cursor-pointer list-none font-display text-base font-bold text-slate-900 dark:text-white">
                {q}
              </summary>
              <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <EventsContactCta topic={nl ? "Verjaardagen & feesten" : "Birthdays & parties"} />
    </div>
  );
}
