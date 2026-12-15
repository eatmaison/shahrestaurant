"use client";

import { ShahArrow } from "../components/ShahArrow";
import { useSyncExternalStore } from "react";
import Link from "../components/LocaleLink";
import { EventGalleryPhoto } from "../components/EventGalleryPhoto";
import { homepageInterior, interiorPhotography } from "../lib/interiorPhotography";
import { useLang } from "../providers";
import styles from "./events.module.css";

const frames = {
  hub: homepageInterior.gallery[0],
  about: homepageInterior.entrance,
  birthday: homepageInterior.dining,
  wedding: homepageInterior.occasions,
  catering: interiorPhotography[6],
  lunch: homepageInterior.takeaway,
};

type HeroProps = {
  scene: keyof typeof frames;
  eyebrow: string;
  title: string;
  intro: string;
  jump: string;
  detail?: string;
};

/** A real room photograph, with a direct route to the same frame in the gallery. */
export function EventHero({ scene, eyebrow, title, intro, jump, detail }: HeroProps) {
  const nl = useLang().lang === "nl";
  const image = frames[scene];
  const copy = image[nl ? "nl" : "en"];
  const gallery = "/events/gallery#" + image.src.split("/").pop()?.split(".")[0];
  const reserve = scene === "about";
  return (
    <header className={styles.hero}>
      <div>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h1 className="font-display">{title}</h1>
        <p>{intro}</p>
        {detail && <strong>{detail}</strong>}
        <div className={styles.actions}>
          <a className={styles.primary} href="#event-options">{jump} <span aria-hidden="true"><ShahArrow direction="down" /></span></a>
          {reserve
            ? <Link className={styles.textLink} href="/reserveren">{nl ? "Reserveer een tafel" : "Reserve a table"}</Link>
            : <Link className={styles.textLink} href="/events/gallery">{nl ? "Bekijk de zaal" : "View the room"}</Link>}
        </div>
      </div>
      <Link href={gallery} className={styles.frame} prefetch={false}>
        <EventGalleryPhoto src={image.src} alt={copy.alt} loading="eager" fetchPriority="high"
          sizes="(max-width: 879px) calc(100vw - 48px), (min-width: 1280px) 623px, 49vw"
          placeholderFit="contain" />
        <span><span>{copy.title}</span><span>{nl ? "Galerij" : "Gallery"} <span aria-hidden="true"><ShahArrow /></span></span></span>
      </Link>
    </header>
  );
}

// A controlled input must not accept text before React can handle the change.
const noUpdates = () => () => {};
function validGroup(value: string) {
  return /^\d+$/.test(value) && Number(value) >= 4 && Number(value) <= 100;
}

type GroupRange = { min?: number; max?: number };

/** A guest-count comparison only. Availability and prices remain with the team. */
export function matchGroups<T extends GroupRange>(items: T[], value: string) {
  const size = Number(value);
  if (!validGroup(value)) return items;
  return items.filter(({ min = 4, max = 100 }) => size >= min && size <= max);
}

export function GuestGuide({ value, onChange, count }: {
  value: string;
  onChange: (value: string) => void;
  count: number;
}) {
  const nl = useLang().lang === "nl";
  const ready = useSyncExternalStore(noUpdates, () => true, () => false);
  const valid = validGroup(value);
  const invalid = !!value && !valid;
  return (
    <div className={styles.guide}>
      <label htmlFor="event-guests">{nl ? "Aantal gasten" : "Guest count"}</label>
      <input disabled={!ready} id="event-guests" type="text" inputMode="numeric" pattern="[0-9]*" value={value}
        aria-describedby="event-match" aria-invalid={invalid} placeholder="4–100"
        onChange={event => onChange(event.currentTarget.value)} />
      <button type="button" onClick={() => onChange("")} disabled={!value}>
        {nl ? "Toon alles" : "Show all"}
      </button>
      <p role="status" id="event-match">
        {invalid
          ? (nl ? "Vul een heel aantal van 4 tot 100 in. Andere groepsgrootte?" : "Enter a whole number from 4 to 100. Another group size?")
          : valid
            ? (nl ? `Opties voor ${Number(value)} gasten · ${count}. Bespreek de beschikbaarheid met ons.`
              : `Options for ${Number(value)} guests · ${count}. Ask us about availability.`)
            : (nl ? "Vul uw groepsgrootte in om de opties te vergelijken." : "Enter your group size to compare options.")}
        {" "}{value && <a className={styles.textLink} href="#event-contact">{nl ? "Neem contact op" : "Contact us"}</a>}
      </p>
    </div>
  );
}
