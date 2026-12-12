import type { MetadataRoute } from "next";
import { availableLocales, EVENT_PATHS, HREFLANG, PUBLIC_PATHS } from "./lib/locale";
import { SITE_URL } from "./lib/seo";
import { FESTIVE_PHOTOS } from "./lib/festive";
import { homepageInterior, interiorPhotography } from "./lib/interiorPhotography";

export default function sitemap(): MetadataRoute.Sitemap {
  // Date of the public-route/metadata revision; avoid a false change on each request.
  const lastModified = "2026-11-11";
  const ruAdded = "2026-12-01";
  const { gallery, ...homeSections } = homepageInterior;
  const homePhotos = [...gallery, ...Object.values(homeSections)];
  return Object.entries({ ...PUBLIC_PATHS, ...EVENT_PATHS }).flatMap(([key, paths]) =>
    availableLocales(paths).map(locale => ({
      url: `${SITE_URL}${paths[locale]!}`,
      lastModified: ["home", "christmas", "reservations", "events", "eventsBirthdays", "eventsCelebrations"].includes(key) ? "2026-12-12" : locale === "ru" ? ruAdded : key === "home" || key === "eventsGallery" ? "2026-11-14" : lastModified,
      ...(key === "christmas" ? {
        images: FESTIVE_PHOTOS.map(photo => `${SITE_URL}${photo.fallback}`),
      } : key === "home" || key === "eventsGallery" ? {
        images: (key === "home" ? homePhotos : interiorPhotography)
          .map(photo => `${SITE_URL}${photo.src}`),
      } : {}),
      changeFrequency: key === "privacy" || key === "terms" ? "yearly" as const : key.startsWith("events") ? "monthly" as const : "weekly" as const,
      priority: key === "home" ? 1 : key === "menu" || key === "reservations" || key === "christmas" ? 0.9 : key === "events" ? 0.8 : key.startsWith("events") ? 0.7 : 0.3,
      alternates: { languages: { ...Object.fromEntries(availableLocales(paths).map(code => [HREFLANG[code], `${SITE_URL}${paths[code]!}`])), "x-default": `${SITE_URL}${paths.nl}` } },
    })));
}
