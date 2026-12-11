import { CHRISTMAS_DATES } from "./christmas";
import { amsterdamDateTime } from "./restaurantClock";

/**
 * Christmas mood on the public site (falling snow + the "Kerst bij Shah" home section).
 * It switches itself on and off by the Amsterdam calendar: first and last day, inclusive.
 * Nothing has to be removed after the season.
 */
export const FESTIVE_SEASON = { from: "2026-12-01", until: "2027-01-01" } as const;

export function isFestiveSeason(today = amsterdamDateTime().slice(0, 10)): boolean {
  return today >= FESTIVE_SEASON.from && today <= FESTIVE_SEASON.until;
}

/** The next Christmas evening that can still be booked, or null once both have passed. */
export function nextChristmasEvening(today = amsterdamDateTime().slice(0, 10)): string | null {
  return CHRISTMAS_DATES.find(day => day >= today) ?? null;
}

const PHOTO_DIR = "/brand/christmas-2026-v1/";
/** Restaurant in Christmas decoration, December 2026. Wide 3:1 originals plus a 3:2 phone crop around the tree. */
export const FESTIVE_PHOTOS = [
  { name: "bar-tree", alt: { nl: "Kerstboom en lichtslingers naast de bar van Shah Restaurant", en: "Christmas tree and string lights beside the bar at Shah Restaurant", ru: "Рождественская ёлка и гирлянды у бара Shah Restaurant" } },
  { name: "hall", alt: { nl: "Kerstboom tussen de tafels in de eetzaal van Shah Restaurant", en: "Christmas tree among the tables in the dining room at Shah Restaurant", ru: "Рождественская ёлка между столиками в зале Shah Restaurant" } },
  { name: "bar", alt: { nl: "De bar van Shah Restaurant met kerstverlichting", en: "The bar at Shah Restaurant with Christmas lights", ru: "Бар Shah Restaurant в рождественских огнях" } },
].map(photo => ({
  ...photo,
  fallback: `${PHOTO_DIR}${photo.name}-wide-1280.jpg`,
  wide: (format: "avif" | "webp") => [800, 1280, 2172].map(width => `${PHOTO_DIR}${photo.name}-wide-${width}.${format} ${width}w`).join(", "),
  tall: (format: "avif" | "webp") => [540, 1086].map(width => `${PHOTO_DIR}${photo.name}-tall-${width}.${format} ${width}w`).join(", "),
}));

export const FESTIVE_COPY = {
  nl: {
    eyebrow: "Kerst bij Shah", title: "Zo voelt kerst bij Shah.",
    text: "Kaarsjes op tafel, warme kruiden in de lucht en de mensen van wie je houdt om je heen.",
    offer: "Op 24 en 25 december serveren we de Thali Christmas Experience: een feestelijke Thali met bijna 20 gerechten.",
    cta: "Reserveer je kersttafel",
  },
  en: {
    eyebrow: "Christmas at Shah", title: "This is Christmas at Shah.",
    text: "Candlelight on the table, warm spices in the air and your loved ones around you.",
    offer: "On 24 and 25 December we serve the Thali Christmas Experience: a festive Thali with almost 20 dishes.",
    cta: "Book your Christmas table",
  },
  ru: {
    eyebrow: "Рождество в Shah", title: "Таким бывает Рождество в Shah.",
    text: "Свечи на столе, аромат тёплых специй и рядом те, кого вы любите.",
    offer: "24 и 25 декабря мы подаём Thali Christmas Experience: праздничный тали почти из 20 блюд.",
    cta: "Забронировать рождественский стол",
  },
} as const;
