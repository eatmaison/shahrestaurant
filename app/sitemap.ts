import type { MetadataRoute } from "next";
import { availableLocales, EVENT_PATHS, HREFLANG, PUBLIC_PATHS } from "./lib/locale";
import { SITE_URL } from "./lib/seo";
import { DINNER_PHOTOS, HOME_PHOTOS, isFestiveSeason, photoJpeg } from "./lib/festive";
import { upcomingChristmasDates } from "./lib/christmas";
import { amsterdamDateTime } from "./lib/restaurantClock";
import { homepageInterior, interiorPhotography } from "./lib/interiorPhotography";

// Keep seasonal image URLs in sync with the Amsterdam booking and decoration cutoffs.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  // Date of the public-route/metadata revision; avoid a false change on each request.
  const lastModified = "2026-11-11";
  const ruAdded = "2026-12-01";
  const { gallery, ...homeSections } = homepageInterior;
  const now = amsterdamDateTime();
  const festive = isFestiveSeason(now.slice(0, 10));
  const images: Partial<Record<keyof typeof PUBLIC_PATHS | keyof typeof EVENT_PATHS, string[]>> = {
    home: [
      ...(festive ? HOME_PHOTOS.map(id => photoJpeg(id)) : []),
      ...[...gallery, ...Object.values(homeSections)].map(photo => photo.src),
    ],
    reservations: [
      ...(festive ? [photoJpeg("festive-entrance")] : []),
      ...(upcomingChristmasDates(now).length ? [photoJpeg("thali")] : []),
    ],
    christmas: DINNER_PHOTOS.map(id => photoJpeg(id)),
    eventsGallery: interiorPhotography.map(photo => photo.src),
  };
  return Object.entries({ ...PUBLIC_PATHS, ...EVENT_PATHS }).flatMap(([key, paths]) => {
    const photos = images[key as keyof typeof images];
    return availableLocales(paths).map(locale => ({
      url: `${SITE_URL}${paths[locale]!}`,
      lastModified: ["home", "christmas", "reservations", "events", "eventsBirthdays", "eventsCelebrations"].includes(key) ? "2026-12-12" : locale === "ru" ? ruAdded : key === "home" || key === "eventsGallery" ? "2026-11-14" : lastModified,
      ...(photos?.length ? { images: photos.map(src => `${SITE_URL}${src}`) } : {}),
      changeFrequency: key === "privacy" || key === "terms" ? "yearly" as const : key.startsWith("events") ? "monthly" as const : "weekly" as const,
      priority: key === "home" ? 1 : key === "menu" || key === "reservations" || key === "christmas" ? 0.9 : key === "events" ? 0.8 : key.startsWith("events") ? 0.7 : 0.3,
      alternates: { languages: { ...Object.fromEntries(availableLocales(paths).map(code => [HREFLANG[code], `${SITE_URL}${paths[code]!}`])), "x-default": `${SITE_URL}${paths.nl}` } },
    }));
  });
}
