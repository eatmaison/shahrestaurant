"use client";

import { useLang } from "../providers";
import { contentLang } from "../lib/locale";
import { useRef } from "react";
import { useCinematicPageReady } from "../lib/useCinematicPageReady";
import "../cinematic.css";

/**
 * Terms & Conditions (Algemene Voorwaarden). Bilingual EN/NL, self-contained
 * content - kept out of the main translations dictionary because of its size.
 */

interface Section {
  title: string;
  body: string[];
}

const CONTENT: Record<"en" | "nl", { title: string; updated: string; intro: string; sections: Section[] }> = {
  en: {
    title: "Terms & Conditions",
    updated: "Last updated: 10 September 2026",
    intro:
      "These terms and conditions apply to all orders, reservations and event ticket bookings placed through shahrestaurant.nl, operated by Shah Restaurant, Klaprozenweg 36a, 1032 KL Amsterdam, the Netherlands. By placing an order, reservation or ticket booking you agree to these terms.",
    sections: [
      {
        title: "1. Orders & delivery",
        body: [
          "Orders can be placed through our website for delivery within our Amsterdam delivery area or for pickup.",
          "A minimum order value applies; the current minimum is shown during checkout. Delivery is free above the threshold shown at checkout; otherwise a delivery fee applies.",
          "Delivery times are estimates. We always do our best, but delays can occur during busy periods.",
          "Please check your delivery address and phone number carefully - we may need to contact you about your order.",
        ],
      },
      {
        title: "2. Prices & payment",
        body: [
          "All prices are in euros and include VAT (BTW).",
          "Personal orders are paid online at the time of ordering via our payment provider Mollie (iDEAL, card and other methods).",
          "Business (company) accounts may order on invoice, subject to a signed agreement. Invoices must be paid within the term stated on the invoice.",
          "We reserve the right to change prices at any time; the price shown at the time of ordering applies.",
        ],
      },
      {
        title: "3. Right of withdrawal",
        body: [
          "Under EU consumer law (Directive 2011/83/EU), the right of withdrawal does not apply to freshly prepared food and other perishable goods. Once an order has been prepared, it cannot be cancelled or returned.",
          "If your order is wrong or unsatisfactory, contact us at info@shahrestaurant.nl or +31 20 341 2995 and we will find a fair solution.",
        ],
      },
      {
        title: "4. Loyalty points & VIP",
        body: [
          "Loyalty points are earned on paid orders and can be redeemed on future orders (1 point = €1). Points have no cash value and cannot be transferred or paid out.",
          "VIP membership grants a discount on food items as shown on the website. VIP status obtained via an uploaded physical card photo is subject to our approval.",
          "We reserve the right to adjust or discontinue the loyalty and VIP programmes; earned points remain valid for a reasonable period after any change.",
        ],
      },
      {
        title: "5. Accounts",
        body: [
          "You are responsible for keeping your account credentials confidential.",
          "We may suspend accounts that abuse the service, place fraudulent orders or violate these terms.",
        ],
      },
      {
        title: "6. Allergies & food information",
        body: [
          "If you have allergies or dietary requirements, mention them in the order note or contact us before ordering. Our kitchen handles common allergens and cross-contamination cannot be fully excluded.",
        ],
      },
      {
        title: "7. Liability",
        body: [
          "Our liability is limited to the value of the order concerned, except in cases of intent or gross negligence, and without limiting your statutory consumer rights.",
        ],
      },
      {
        title: "8. Applicable law",
        body: [
          "Dutch law applies to these terms. Disputes will be submitted to the competent court in Amsterdam, without prejudice to your rights as a consumer.",
          "EU consumers may also use the European Online Dispute Resolution platform: ec.europa.eu/consumers/odr.",
        ],
      },
      {
        title: "9. Party and event tickets",
        body: [
          "Your booking is confirmed only after successful payment and ticket confirmation. Starting checkout does not hold places. If the final places sell before your payment completes, no ticket is issued and we initiate a full refund to the original payment method. Bank processing times may vary.",
          "The event, date, times, quantity, included items and total shown at checkout apply to your purchase. Times are Amsterdam local time; overnight events finish the next day. Bring your confirmation; group bookings are listed under the purchaser's name.",
          "Contact info@shahrestaurant.nl or +31 20 341 2995 about cancellations, changes or refunds. Your statutory consumer rights are unaffected.",
        ],
      },
    ],
  },
  nl: {
    title: "Algemene Voorwaarden",
    updated: "Laatst bijgewerkt: 10 september 2026",
    intro:
      "Deze algemene voorwaarden zijn van toepassing op alle bestellingen en reserveringen via shahrestaurant.nl, geëxploiteerd door Shah Restaurant, Klaprozenweg 36a, 1032 KL Amsterdam, Nederland. Door een bestelling of reservering te plaatsen gaat u akkoord met deze voorwaarden.",
    sections: [
      {
        title: "1. Bestellingen & bezorging",
        body: [
          "Bestellingen kunnen via onze website worden geplaatst voor bezorging binnen ons bezorggebied in Amsterdam of voor afhalen.",
          "Er geldt een minimale bestelwaarde; het actuele minimum wordt getoond tijdens het afrekenen. Boven de getoonde drempel is bezorging gratis; anders geldt een bezorgtarief.",
          "Bezorgtijden zijn indicatief. Wij doen altijd ons best, maar tijdens drukte kan vertraging optreden.",
          "Controleer uw bezorgadres en telefoonnummer zorgvuldig - wij moeten u mogelijk kunnen bereiken over uw bestelling.",
        ],
      },
      {
        title: "2. Prijzen & betaling",
        body: [
          "Alle prijzen zijn in euro's en inclusief BTW.",
          "Particuliere bestellingen worden bij het bestellen online betaald via onze betaalprovider Mollie (iDEAL, kaart en andere methoden).",
          "Zakelijke accounts kunnen op factuur bestellen, mits een ondertekende overeenkomst. Facturen dienen binnen de op de factuur vermelde termijn te worden voldaan.",
          "Wij behouden ons het recht voor prijzen te wijzigen; de prijs op het moment van bestellen is van toepassing.",
        ],
      },
      {
        title: "3. Herroepingsrecht",
        body: [
          "Op grond van het Europese consumentenrecht (Richtlijn 2011/83/EU) geldt het herroepingsrecht niet voor vers bereide maaltijden en andere bederfelijke goederen. Zodra een bestelling is bereid, kan deze niet worden geannuleerd of geretourneerd.",
          "Is uw bestelling onjuist of niet naar wens? Neem contact op via info@shahrestaurant.nl of +31 20 341 2995 en wij zoeken een passende oplossing.",
        ],
      },
      {
        title: "4. Spaarpunten & VIP",
        body: [
          "Spaarpunten worden verdiend op betaalde bestellingen en kunnen worden ingewisseld bij volgende bestellingen (1 punt = €1). Punten hebben geen contante waarde en zijn niet overdraagbaar of uitbetaalbaar.",
          "VIP-lidmaatschap geeft korting op etenswaren zoals vermeld op de website. VIP-status via een geüploade foto van een fysieke kaart is onder voorbehoud van onze goedkeuring.",
          "Wij behouden ons het recht voor het spaar- en VIP-programma aan te passen of te beëindigen; verdiende punten blijven na een wijziging gedurende een redelijke periode geldig.",
        ],
      },
      {
        title: "5. Accounts",
        body: [
          "U bent verantwoordelijk voor het vertrouwelijk houden van uw inloggegevens.",
          "Wij kunnen accounts opschorten die misbruik maken van de dienst, frauduleuze bestellingen plaatsen of deze voorwaarden schenden.",
        ],
      },
      {
        title: "6. Allergieën & voedselinformatie",
        body: [
          "Heeft u allergieën of dieetwensen, vermeld dit dan in de bestelnotitie of neem vóór het bestellen contact met ons op. In onze keuken worden gangbare allergenen verwerkt en kruisbesmetting kan niet volledig worden uitgesloten.",
        ],
      },
      {
        title: "7. Aansprakelijkheid",
        body: [
          "Onze aansprakelijkheid is beperkt tot de waarde van de betreffende bestelling, behoudens opzet of grove nalatigheid, en onverminderd uw wettelijke rechten als consument.",
        ],
      },
      {
        title: "8. Toepasselijk recht",
        body: [
          "Op deze voorwaarden is Nederlands recht van toepassing. Geschillen worden voorgelegd aan de bevoegde rechter te Amsterdam, onverminderd uw rechten als consument.",
          "EU-consumenten kunnen ook gebruikmaken van het Europese platform voor onlinegeschillenbeslechting: ec.europa.eu/consumers/odr.",
        ],
      },
      {
        title: "9. Party- en evenementtickets",
        body: [
          "Uw boeking is pas bevestigd na succesvolle betaling en ticketbevestiging. Het starten van de betaling reserveert geen plaatsen. Als de laatste plaatsen verkocht zijn voordat uw betaling is afgerond, worden geen tickets uitgegeven en starten wij een volledige terugbetaling via de oorspronkelijke betaalmethode. De verwerkingstijd van banken kan verschillen.",
          "Het evenement, de datum, tijden, het aantal tickets, inbegrepen onderdelen en totaalbedrag bij het afrekenen gelden voor uw aankoop. Tijden zijn lokale Amsterdamse tijden; nachtevenementen eindigen de volgende dag. Neem uw bevestiging mee; groepsboekingen staan op naam van de koper.",
          "Neem voor annuleringen, wijzigingen of terugbetalingen contact op via info@shahrestaurant.nl of +31 20 341 2995. Uw wettelijke consumentenrechten blijven gelden.",
        ],
      },
    ],
  },
};

export default function TermsPage() {
  const cinematicRootRef = useRef<HTMLDivElement>(null);
  useCinematicPageReady(cinematicRootRef, "terms");
  const { lang } = useLang();
  const c = CONTENT[contentLang(lang)];

  return (
    <div ref={cinematicRootRef} className="relative mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(217,126,38,0.10),transparent_70%)]" />
      <span className="lux-overline relative inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
        <span className="ornament-gem" aria-hidden /> Shah Restaurant
      </span>
      <h1 className="font-display relative mt-3 text-3xl font-semibold text-slate-900 dark:text-white">{c.title}</h1>
      <p className="relative mt-2 text-sm text-slate-600 dark:text-slate-300">{c.updated}</p>
      <p className="relative mt-6 text-sm leading-7 text-slate-600 dark:text-slate-300">{c.intro}</p>
      {c.sections.map((s) => (
        <section key={s.title} className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{s.title}</h2>
          <ul className="mt-3 space-y-2">
            {s.body.map((p, i) => (
              <li key={i} className="text-sm leading-7 text-slate-600 dark:text-slate-300">
                {p}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
