"use client";

import Link from "./LocaleLink";
import { FaArrowRight, FaEnvelope, FaLocationDot, FaPhone } from "./icons/fa6";
import { useLang } from "../providers";
import styles from "../events/events.module.css";

const email = "info@shahrestaurant.nl";

type ContactProps = { topic?: string; office?: boolean };

/** No data is sent until the visitor sends their own email. */
export function EventsContactCta({ topic, office = false }: ContactProps) {
  const nl = useLang().lang === "nl";
  const heading = topic ?? (nl ? "Groepsdiner of catering" : "Group dinner or catering");
  const details = office
    ? (nl ? ["Eerste bezorgdatum", "Aantal personen", "Kantooradres", "Frequentie"] : ["First delivery date", "Team size", "Office address", "Frequency"])
    : (nl ? ["Gewenste datum", "Aantal gasten", "Locatie", "Wensen"] : ["Preferred date", "Number of guests", "Venue", "Requests"]);
  const body = [nl ? "Beste team van Shah," : "Hello Shah team,", "", ...details.map(item => item + " — "), ""].join("\r\n");
  const href = "mailto:" + email + "?subject=" + encodeURIComponent(heading + " · Shah Restaurant") + "&body=" + encodeURIComponent(body);
  return (
    <section id="event-contact" tabIndex={-1} aria-labelledby="event-contact-title" className={styles.contact}>
      <div>
        <span className={styles.eyebrow}>{heading}</span>
        <h2 className="font-display" id="event-contact-title">
          {office ? (nl ? "Lunch op kantoor aanvragen" : "Enquire about office lunch")
            : (nl ? "Bespreek uw plannen" : "Plan your occasion")}
        </h2>
        <p>{office
          ? (nl ? "Geef uw teamgrootte, kantooradres en gewenste bezorgdagen door." : "Share your team size, office address and preferred delivery days.")
          : (nl ? "Vertel ons wanneer u wilt komen, met hoeveel gasten en waar u wilt vieren." : "Tell us your date, guest count and preferred venue.")}</p>
        <div className={styles.actions}>
          <a href={href} className={styles.primary}>
            <FaEnvelope /> {nl ? "Stel een e-mail op" : "Start an email"}
          </a>
          <Link href="/reserveren" className={styles.textLink}>
            {nl ? "Reserveer een tafel" : "Reserve a table"} <FaArrowRight />
          </Link>
        </div>
      </div>
      <address>
        <a href="tel:+31203412995"><FaPhone /> +31 20 341 2995</a>
        <a href={"mailto:" + email}><FaEnvelope /> {email}</a>
        <a href="https://www.google.com/maps/dir/?api=1&destination=Klaprozenweg%2036a%2C%201032%20KL%20Amsterdam%2C%20Netherlands">
          <FaLocationDot />
          <span>Klaprozenweg 36a, 1032 KL Amsterdam<br /><u>{nl ? "Plan uw route" : "Get directions"}</u></span>
        </a>
      </address>
    </section>
  );
}
