"use client";

import { useEffect, useRef, useState } from "react";
import { EventBreadcrumbs } from "../../components/EventBreadcrumbs";
import { EventGalleryPhoto, galleryImageUrl } from "../../components/EventGalleryPhoto";
import { getEventGalleryPhoto } from "../../lib/eventGalleryPhotos";
import { getEditedRestaurantPhoto } from "../../lib/editedRestaurantPhotos";
import { getInteriorPhoto } from "../../lib/interiorPhotoAssets";
import { interiorPhotography } from "../../lib/interiorPhotography";
import { FaArrowLeft, FaArrowRight, FaExpand, FaXmark } from "../../components/icons/fa6";
import { useLang } from "../../providers";
import { contentLang, localePath } from "../../lib/locale";
import { EventsContactCta } from "../../components/EventsContactCta";
import Link from "../../components/LocaleLink";
import type { GalleryImage } from "../../lib/types";
import styles from "../events.module.css";

type Category = "dishes" | "interior" | "bar" | "ambiance";
type GalleryItem = { src: string; alt: string; category: Category; caption?: string; portrait?: boolean };

function asset(src: string) {
  return getInteriorPhoto(src) ?? getEditedRestaurantPhoto(src) ?? getEventGalleryPhoto(src);
}

// Keep only URLs accepted by the image delivery path. Inline previews stay out of structured data.
function safeUpload(image: GalleryImage) {
  if (typeof image?.url !== "string" || !image.url) return false;
  if (/^data:image\/(?:png|webp|jpeg|avif|gif);base64,/i.test(image.url)) return true;
  try {
    const url = new URL(image.url, "https://shahrestaurant.nl");
    if (image.url.startsWith("/") && !image.url.startsWith("//")) return url.origin === "https://shahrestaurant.nl";
    return url.protocol === "https:" && url.hostname.endsWith(".digitaloceanspaces.com");
  } catch {
    return false;
  }
}

export default function GalleryPage() {
  const { lang } = useLang();
  const nl = lang === "nl";
  const [uploaded, setUploaded] = useState<GalleryImage[]>([]);
  const [filter, setFilter] = useState<Category | "all">("all");
  const [active, setActive] = useState<string | null>(null);
  const viewer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/gallery", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (data?.ok && Array.isArray(data.images) && !controller.signal.aborted) {
          setUploaded(data.images.filter(safeUpload));
        }
      })
      .catch(() => { /* The full local gallery remains available offline. */ });
    return () => controller.abort();
  }, []);

  const labels = {
    all: nl ? "Alles" : "All",
    interior: nl ? "Interieur" : "Interior",
    dishes: nl ? "Gerechten" : "Dishes",
    bar: nl ? "Bar & drankjes" : "Bar & drinks",
    ambiance: nl ? "Sfeer" : "Atmosphere",
  };
  const photos: GalleryItem[] = [
    ...interiorPhotography.map(photo => ({
      src: photo.src,
      alt: photo[contentLang(lang)].alt,
      caption: photo[contentLang(lang)].title,
      category: photo.category,
    })),
    { src: "/photos/687A0402.jpeg", alt: nl ? "Naan, curry en rijst naast een hoog glas met een oranje drankje" : "Naan, curry and rice beside a tall orange drink", category: "dishes" },
    { src: "/photos/687A0210.jpeg", alt: nl ? "Gedekte tafels langs een bruine bank bij het raam" : "Tables set along a brown banquette by the window", category: "interior" },
    { src: "/photos/687A0211.jpeg", alt: nl ? "Roze stoelen rond tafels bij de hoge ramen" : "Pink chairs around tables by the tall windows", category: "interior" },
    { src: "/photos/687A0216.jpeg", alt: nl ? "Een rij tafels met marmerpatroon onder gouden hanglampen" : "A row of marble-patterned tables under gold pendant lights", category: "interior" },
    { src: "/photos/687A0321.jpeg", alt: nl ? "Vanuit de eetzaal kijk je langs de hanglampen naar de verlichte bar" : "A view past pendant lights from the dining room to the illuminated bar", category: "interior" },
    { src: "/photos/687A0090.jpeg", alt: nl ? "Een wijnfles lijkt boven de bar te zweven" : "A wine bottle appears to float above the bar", category: "bar" },
    { src: "/photos/687A0336.jpeg", alt: nl ? "Roze bloesems op de voorgrond en rode stoelen bij de ramen" : "Pink blossoms in front of red chairs by the windows", category: "interior" },
    { src: "/photos/687A0343.jpeg", alt: nl ? "Glazen en flessen op verlichte planken boven de tapkranen" : "Glasses and bottles on lit shelves above the beer taps", category: "bar" },
    { src: "/photos/687A0412.jpeg", alt: nl ? "Een gast schept rijst op naast een kom curry en een mandje naan" : "A diner serving rice beside a bowl of curry and a basket of naan", category: "dishes" },
    ...uploaded.map((image): GalleryItem => {
      const category = (["dishes", "interior", "bar"] as const).find(key => key === image.category) ?? "ambiance";
      const alt = nl ? image.altNl || image.alt : image.alt || image.altNl;
      return {
        src: image.url,
        alt: (typeof alt === "string" && alt.trim()) || labels[category] + " · Shah Restaurant",
        caption: typeof image.category === "string" && !Object.hasOwn(labels, image.category) ? image.category : undefined,
        category,
        portrait: image.portrait,
      };
    }),
  ];
  const bySource = new Map<string, GalleryItem>();
  for (const photo of photos) if (!bySource.has(photo.src)) bySource.set(photo.src, photo);
  const items = Array.from(bySource.values());
  const shown = filter === "all" ? items : items.filter(item => item.category === filter);
  const current = shown.findIndex(item => item.src === active);
  const selected = shown[current];
  const move = (offset: number) => setActive(shown[(current + offset + shown.length) % shown.length].src);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: nl ? "Galerij van Shah Restaurant in Amsterdam-Noord" : "Shah Restaurant gallery in Amsterdam-Noord",
    inLanguage: nl ? "nl-NL" : "en",
    url: `https://shahrestaurant.nl${localePath("/events/gallery", lang)}`,
    about: { "@id": "https://shahrestaurant.nl/#restaurant" },
    image: items.filter(item => !/^data:/i.test(item.src)).map(item => {
      const photo = asset(item.src);
      return {
        "@type": "ImageObject",
        contentUrl: new URL(galleryImageUrl(item.src), "https://shahrestaurant.nl").href,
        caption: item.caption || item.alt,
        description: item.alt,
        width: photo?.width,
        height: photo?.height,
      };
    }),
  };

  return (
    <div>
      <EventBreadcrumbs route="/events/gallery" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className={styles.galleryHeader}>
        <div>
          <span className={styles.eyebrow}>{nl ? "Galerij" : "Gallery"} · Amsterdam-Noord</span>
          <h1 className="font-display">{nl ? "Sfeer, gerechten en momenten" : "Ambiance, dishes and moments"}</h1>
          <p>{nl
            ? "Kijk binnen bij Shah Restaurant aan de Klaprozenweg. Bekijk de tafels bij het raam, de bar en onze Indiase gerechten."
            : "Step inside Shah Restaurant on Klaprozenweg. Explore the window tables, the bar and our Indian dishes."}</p>
        </div>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/reserveren">{nl ? "Reserveer een tafel" : "Reserve a table"}</Link>
          <Link className={styles.textLink} href="/menukaart">{nl ? "Menukaart" : "Menu"} <FaArrowRight /></Link>
        </div>
      </header>

      <section className={styles.album} aria-label={nl ? "Foto’s van Shah" : "Shah photographs"}>
        <div className={styles.filters} role="group" aria-label={nl ? "Filter foto’s" : "Filter photos"}>
          {(Object.keys(labels) as (keyof typeof labels)[]).map(key => (
            <button type="button" key={key} aria-pressed={key === filter} aria-controls="gallery-photos"
              onClick={() => setFilter(key)}>{labels[key]}</button>
          ))}
          <span role="status">{shown.length} {nl ? (shown.length === 1 ? "foto" : "foto’s") : (shown.length === 1 ? "photo" : "photos")}</span>
        </div>
        <div id="gallery-photos" className={styles.photos}>
          {shown.map((item, index) => {
            const photo = asset(item.src);
            const aspectRatio = photo ? photo.width / photo.height : item.portrait ? 3 / 4 : 4 / 3;
            const href = galleryImageUrl(item.src);
            return (
              <figure key={item.src} id={photo ? item.src.split("/").pop()?.split(".")[0] : undefined}
                style={{ flexGrow: aspectRatio, flexBasis: (aspectRatio * 17) + "rem" }}>
                <a href={href} aria-haspopup="dialog" style={{ aspectRatio }}
                  aria-label={(nl ? "Vergroot foto · " : "Enlarge photo · ") + item.alt}
                  onClick={event => {
                    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !viewer.current?.showModal) return;
                    event.preventDefault();
                    setActive(item.src);
                    viewer.current.showModal();
                  }}>
                  <EventGalleryPhoto src={item.src} alt={item.alt} fill placeholderFit="contain"
                    sizes="(max-width: 639px) 94vw, (max-width: 1000px) 52vw, 460px"
                    loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : undefined} />
                  <span className={styles.expand} aria-hidden="true"><FaExpand /></span>
                </a>
                <figcaption>{item.caption || item.alt}</figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <dialog className={styles.viewer} ref={viewer} aria-label={nl ? "Foto bekijken" : "Photo viewer"}
        onClose={() => setActive(null)}
        onClick={event => { if (event.target === event.currentTarget) viewer.current?.close(); }}
        onKeyDown={event => {
          if (event.altKey || event.ctrlKey || event.metaKey || !selected) return;
          switch (event.key) {
            case "ArrowLeft": move(-1); break;
            case "ArrowRight": move(1); break;
            case "Home": setActive(shown[0].src); break;
            case "End": setActive(shown[shown.length - 1].src); break;
            default: return;
          }
          event.preventDefault();
        }}>
        <div className={styles.toolbar}>
          <button type="button" onClick={() => viewer.current?.close()} aria-label={nl ? "Sluiten" : "Close"}>
            <FaXmark />
          </button>
          <span>{current + 1} / {shown.length}</span>
          <button type="button" onClick={() => move(-1)} aria-label={nl ? "Vorige foto" : "Previous photo"}><FaArrowLeft /></button>
          <button type="button" onClick={() => move(1)} aria-label={nl ? "Volgende foto" : "Next photo"}><FaArrowRight /></button>
        </div>
        {selected && (
          <div className={styles.fullFrame}>
            <EventGalleryPhoto key={selected.src} src={selected.src} alt={selected.alt}
              fill placeholderFit="contain" loading="eager" sizes="(min-width: 1472px) 1440px, 96vw" />
          </div>
        )}
        <p role="status" aria-atomic="true">{selected && <>{current + 1} / {shown.length} · {selected.alt}</>}</p>
      </dialog>
      <EventsContactCta />
    </div>
  );
}
