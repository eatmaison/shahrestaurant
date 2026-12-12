"use client";

import { useRef, useState } from "react";
import { PHOTO_ALT, photoJpeg, photoSources, type FestivePhotoId } from "../lib/festive";
import { pick3, type SiteLocale } from "../lib/locale";
import { FaArrowLeft, FaArrowRight, FaXmark } from "./icons/fa6";
import styles from "./FestivePhoto.module.css";

type PictureProps = {
  photo: FestivePhotoId;
  lang: SiteLocale;
  sizes: string;
  priority?: boolean;
  thumbnail?: boolean;
};

/** A thumbnail has its own small source set. Only the selected photo needs a large file. */
export function FestivePicture({ photo, lang, sizes, priority, thumbnail }: PictureProps) {
  const dish = photo === "thali";
  return (
    <picture className={styles.picture} data-festive-photo={photo} data-thumbnail={thumbnail || undefined}>
      <source type="image/avif" sizes={sizes} srcSet={photoSources(photo, "avif", thumbnail)} />
      <source type="image/webp" sizes={sizes} srcSet={photoSources(photo, "webp", thumbnail)} />
      <img src={photoJpeg(photo, thumbnail)} sizes={sizes} srcSet={photoSources(photo, "jpg", thumbnail)}
        alt={PHOTO_ALT[photo][lang]} width={dish ? 1448 : 2172} height={dish ? 1086 : 724}
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : thumbnail ? "low" : "auto"} decoding="async" />
    </picture>
  );
}

type PhotoProps = Omit<PictureProps, "thumbnail"> & { collection?: readonly FestivePhotoId[] };

/** The anchor still opens a complete image without JavaScript. The viewer is empty until requested. */
export function FestivePhoto({ collection, ...props }: PhotoProps) {
  const { photo, lang } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<FestivePhotoId | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const slides = collection ?? [photo];
  const position = slides.indexOf(selected ?? photo);
  const previous = pick3(lang, "Vorige foto", "Previous photo", "Предыдущее фото");
  const next = pick3(lang, "Volgende foto", "Next photo", "Следующее фото");
  const enlarge = pick3(lang, "Foto vergroten", "Enlarge photo", "Увеличить фото");
  const close = pick3(lang, "Sluiten", "Close", "Закрыть");
  function move(step: number) {
    setSelected(slides[(position + step + slides.length) % slides.length]);
  }
  return (
    <>
      <a href={photoJpeg(photo)} className={styles.open} aria-haspopup="dialog" aria-label={`${enlarge} · ${PHOTO_ALT[photo][lang]}`}
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.current?.showModal) return;
          event.preventDefault();
          setSelected(photo);
          dialog.current.showModal();
        }}>
        <FestivePicture {...props} />
      </a>
      <dialog ref={dialog} className={styles.viewer} aria-label={pick3(lang, "Foto’s van Shah", "Shah photos", "Фотографии Shah")}
        onClose={() => setSelected(null)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (slides.length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}>
        {selected && <div className={styles.frame}>
          <button type="button" className={styles.close} aria-label={close} onClick={() => dialog.current?.close()}><FaXmark aria-hidden="true" /></button>
          <div onTouchStart={({ touches }) => {
            start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
          }} onTouchEnd={({ changedTouches }) => {
            if (!start.current || slides.length < 2 || changedTouches.length !== 1) return;
            const dx = changedTouches[0].clientX - start.current.x;
            const dy = changedTouches[0].clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 2)) move(dx < 0 ? 1 : -1);
          }}>
            <FestivePicture photo={selected} lang={lang} sizes={selected === "thali" ? "min(98vw, 105vh, 1448px)" : "min(98vw, 2172px)"} priority />
          </div>
          <div className={styles.footer}>
            {slides.length > 1 && <button type="button" aria-label={previous} onClick={() => move(-1)}><FaArrowLeft aria-hidden="true" /></button>}
            <div aria-live="polite" aria-atomic="true">
              {slides.length > 1 && <b>{position + 1} / {slides.length}</b>}
              {PHOTO_ALT[selected][lang]}
            </div>
            {slides.length > 1 && <button type="button" aria-label={next} onClick={() => move(1)}><FaArrowRight aria-hidden="true" /></button>}
          </div>
        </div>}
      </dialog>
    </>
  );
}
