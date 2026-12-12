"use client";

import { useState } from "react";
import { FestivePhoto, FestivePicture } from "../components/FestivePhoto";
import { DINNER_PHOTOS, PHOTO_ALT, photoJpeg } from "../lib/festive";
import { pick3, type SiteLocale } from "../lib/locale";
import styles from "./gallery.module.css";

export function ChristmasGallery({ lang }: { lang: SiteLocale }) {
  const [current, setCurrent] = useState(0);
  const active = DINNER_PHOTOS[current];
  const heading = pick3(lang, "Kijk binnen bij Shah", "Look inside Shah", "Загляните в Shah");
  return (
    <section className={styles.gallery} aria-label={heading}>
      <div className={styles.heading}>
        <span className="shah-label">{heading}</span>
        <span aria-live="polite" aria-atomic="true">{current + 1} / {DINNER_PHOTOS.length}
          <span className="sr-only"> · {PHOTO_ALT[active][lang]}</span>
        </span>
      </div>
      <div className={styles.stage}>
        <FestivePhoto photo={active} lang={lang} collection={DINNER_PHOTOS} priority
          sizes="(max-width: 899px) min(91vw, 640px), min(45vw, 600px)" />
      </div>
      <div className={styles.controls}>
        {DINNER_PHOTOS.map((photo, index) => (
          <a key={photo} href={photoJpeg(photo)} aria-current={current === index ? "true" : undefined}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              setCurrent(index);
            }}
            onKeyDown={event => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const count = DINNER_PHOTOS.length;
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
