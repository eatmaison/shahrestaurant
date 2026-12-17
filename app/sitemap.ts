import type { MetadataRoute } from "next";
import { availableLocales, EVENT_PATHS, HREFLANG, PUBLIC_PATHS } from "./lib/locale";
import { SITE_URL } from "./lib/seo";
import { DINNER_PHOTOS, facadeJpeg, HOME_PHOTOS, isFestiveSeason, photoJpeg } from "./lib/festive";
import { upcomingChristmasDates } from "./lib/christmas";
import { amsterdamDateTime } from "./lib/restaurantClock";
import { homepageInterior, interiorPhotography } from "./lib/interiorPhotography";
import { getEditedRestaurantPhoto } from "./lib/editedRestaurantPhotos";
import { getEventGalleryJpegFallback } from "./lib/eventGalleryJpegFallbacks";

// Keep seasonal image URLs in sync with the Amsterdam booking and decoration cutoffs.
export const dynamic = "force-dynamic";

// Match the <img> fallback used by RestaurantPhoto and EventGalleryPhoto.
// The original filenames can be lookup keys for edits rather than public assets.
function publicPhotos(...aliases: string[]) {
  return aliases.flatMap(alias => {
    const photo = getEditedRestaurantPhoto(alias)?.jpeg ?? getEventGalleryJpegFallback(alias);
    return photo ? [photo.src] : [];
  });
}

export default function sitemap(): MetadataRoute.Sitemap {
  // Date of the public-route/metadata revision; avoid a false change on each request.
  const diningAndEventsRevision = "2026-12-12";
  const legalRevision = "2026-11-11";
  const { gallery, ...homeSections } = homepageInterior;
  const now = amsterdamDateTime();
  const festive = isFestiveSeason(now.slice(0, 10));
  const images: Partial<Record<keyof typeof PUBLIC_PATHS | keyof typeof EVENT_PATHS, string[]>> = {
    home: [
      ...(festive ? HOME_PHOTOS.map(id => photoJpeg(id)) : []),
      ...[...gallery, ...Object.values(homeSections)].map(photo => photo.src),
      ...publicPhotos("/brand/shah-dining-v1.webp", "/brand/shah-table-v1.webp", "/brand/shah-bar-v1.webp"),
    ],
    menu: publicPhotos("/brand/shah-table-v1.webp"),
    reservations: [
      ...(festive ? [photoJpeg("festive-entrance")] : []),
      ...(upcomingChristmasDates(now).length ? [photoJpeg("thali")] : []),
    ],
    indian: interiorPhotography.slice(0, 4).map(photo => photo.src),
    christmas: [facadeJpeg(), ...DINNER_PHOTOS.map(id => photoJpeg(id))],
    eventsGallery: [
      ...interiorPhotography.map(photo => photo.src),
      ...publicPhotos(...["0402", "0210", "0211", "0216", "0321", "0090", "0336", "0343", "0412"]
        .map(code => `/photos/687A${code}.jpeg`)),
    ],
  };
  return Object.entries({ ...PUBLIC_PATHS, ...EVENT_PATHS }).flatMap(([key, paths]) => {
    const locales = availableLocales(paths);
    const photos = [...new Set(images[key as keyof typeof images])].map(src => `${SITE_URL}${src}`);
    const languages = {
      ...Object.fromEntries(locales.map(code => [HREFLANG[code], `${SITE_URL}${paths[code]!}`])),
      "x-default": `${SITE_URL}${paths.nl}`,
    };
    return locales.map(locale => ({
      url: `${SITE_URL}${paths[locale]!}`,
      lastModified: key === "home" || key === "indian" ? "2026-12-18" : key === "christmas" ? "2026-12-16" : key === "privacy" || key === "terms" ? legalRevision : diningAndEventsRevision,
      ...(photos.length ? { images: photos } : {}),
      changeFrequency: key === "privacy" || key === "terms" ? "yearly" as const : key.startsWith("events") ? "monthly" as const : "weekly" as const,
      priority: key === "home" ? 1 : key === "menu" || key === "reservations" || key === "christmas" || key === "indian" ? 0.9 : key === "events" ? 0.8 : key.startsWith("events") ? 0.7 : 0.3,
      alternates: { languages },
    }));
  });
}
