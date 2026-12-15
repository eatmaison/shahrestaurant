"use client";

import { ShahArrow } from "../components/ShahArrow";
import { useState } from "react";
import { FestivePhoto, FestivePicture } from "../components/FestivePhoto";
import { DINNER_PHOTOS, PHOTO_ALT, photoJpeg } from "../lib/festive";
import { pick3, type SiteLocale } from "../lib/locale";
import styles from "./gallery.module.css";

/** Keep the example out of the initial gallery payload. The JPEG works without script. */
export function ThaliExample({ lang }: { lang: SiteLocale }) {
  const [shown, setShown] = useState(false);
  return (
    <div className={styles.example}>
      <a href={photoJpeg("thali")} aria-expanded={shown} aria-controls="thali-example"
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          setShown(value => !value);
        }}>
        {shown ? pick3(lang, "Voorbeeld verbergen", "Hide example", "Скрыть пример")
          : pick3(lang, "Bekijk een voorbeeld van een thali", "See an example thali", "Посмотреть пример тали")}
        <span aria-hidden="true">{shown ? "−" : "+"}</span>
      </a>
      <figure id="thali-example" hidden={!shown}>
        {shown && <>
          <FestivePhoto photo="thali" lang={lang} sizes="(max-width: 899px) min(90vw, 640px), min(34vw, 440px)" />
          <figcaption>{pick3(lang, "Dit is een voorbeeld. De kerstgerechten kunnen afwijken.",
            "An example of the presentation. Christmas dishes may vary.",
            "Пример подачи. Состав рождественского тали может отличаться.")}</figcaption>
        </>}
      </figure>
    </div>
  );
}

export function ChristmasGallery({ lang }: { lang: SiteLocale }) {
  const [current, setCurrent] = useState(0);
  const active = DINNER_PHOTOS[current];
  const heading = pick3(lang, "Kijk binnen bij Shah", "Look inside Shah", "Загляните в Shah");
  const count = DINNER_PHOTOS.length;
  const previous = pick3(lang, "Vorige foto", "Previous photo", "Предыдущее фото");
  const next = pick3(lang, "Volgende foto", "Next photo", "Следующее фото");
  const enlarge = pick3(lang, "Foto vergroten", "Enlarge photo", "Увеличить фото");
  return (
    <section className={styles.gallery} id="christmas-room" tabIndex={-1} aria-label={heading}>
      <div className={styles.heading}>
        <span className="shah-label">{heading}</span>
        <a href={photoJpeg(active)} className={styles.enlarge} aria-haspopup="dialog"
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const link = document.querySelector<HTMLAnchorElement>("#room-stage > a");
            link?.focus({ preventScroll: true });
            link?.click();
          }}>{enlarge} <span aria-hidden="true"><ShahArrow /></span></a>
      </div>
      <div className={styles.stage} id="room-stage">
        <FestivePhoto photo={active} lang={lang} collection={DINNER_PHOTOS} priority
          sizes="(max-width: 899px) min(91vw, 640px), min(45vw, 600px)" />
      </div>
      <div className={styles.caption}>
        {[-1, 1].map(offset => {
          const index = (current + offset + count) % count;
          return (
            <a key={offset} href={photoJpeg(DINNER_PHOTOS[index])} aria-label={offset < 0 ? previous : next}
              aria-controls="room-stage" onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                setCurrent(index);
              }}>{offset < 0 ? <ShahArrow direction="left" /> : <ShahArrow direction="right" />}</a>
          );
        })}
        <span aria-live="polite" aria-atomic="true"><b>{current + 1} / {count}</b> {PHOTO_ALT[active][lang]}</span>
      </div>
      <div className={styles.controls}>
        {DINNER_PHOTOS.map((photo, index) => (
          <a key={photo} href={photoJpeg(photo)} aria-current={current === index ? "true" : undefined}
            aria-controls="room-stage"
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              setCurrent(index);
            }}
            onKeyDown={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const step = event.key === "ArrowLeft" ? -1 : 1;
              const target = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : (index + step + count) % count;
              setCurrent(target);
              event.currentTarget.parentElement?.querySelectorAll("a")[target]?.focus();
            }}>
            <FestivePicture photo={photo} lang={lang} thumbnail
              sizes="(max-width: 520px) 44vw, (max-width: 899px) min(29vw, 205px), min(14vw, 190px)" />
          </a>
        ))}
      </div>
    </section>
  );
}
