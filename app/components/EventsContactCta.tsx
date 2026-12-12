"use client";

import Link from "./LocaleLink";
import { FaArrowRight, FaEnvelope, FaLocationDot, FaPhone } from "./icons/fa6";
import { useLang } from "../providers";

/** Shared CTA block for all Events sub-pages - dark card with contact + reservation. */
export function EventsContactCta() {
  const { lang } = useLang();
  const nl = lang === "nl";
  return (
    <section id="event-contact" className="mx-auto max-w-5xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8">
      <div className="botanical-band relative overflow-hidden p-8 text-center sm:p-12">
        <div className="spice-dots pointer-events-none absolute inset-0 opacity-25" />
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">
          {nl ? "Klaar om te plannen?" : "Ready to plan your event?"}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-stone-200">
          {nl
            ? "Stuur ons uw datum, het aantal gasten en de gewenste locatie. Ons team stuurt u binnen één werkdag een voorstel op maat."
            : "Tell us your date, guest count and preferred venue. Our events team will reply within one working day with a tailored proposal."}
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href="mailto:info@shahrestaurant.nl"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:-translate-y-0.5 hover:bg-emerald-500"
          >
            <FaEnvelope /> {nl ? "Neem contact op" : "Contact our events team"} <FaArrowRight />
          </a>
          <Link
            href="/reserveren"
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-emerald-400 hover:text-emerald-300"
          >
            {nl ? "Reserveer een tafel" : "Reserve a table"}
          </Link>
        </div>
        <div className="mt-8 border-t border-white/10 pt-6 text-xs leading-6 text-stone-300">
          <p className="flex items-center justify-center gap-2">
            <FaLocationDot className="text-emerald-300" /> Klaprozenweg 36a, 1032 KL Amsterdam
          </p>
          <p className="mt-1.5 flex items-center justify-center gap-2">
            <FaPhone className="text-emerald-300" />
            <a href="tel:+31203412995" className="transition hover:text-emerald-300">
              +31 20 341 2995
            </a>
          </p>
          <p className="mt-1.5">
            <a href="mailto:info@shahrestaurant.nl" className="transition hover:text-emerald-300">
              info@shahrestaurant.nl
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
