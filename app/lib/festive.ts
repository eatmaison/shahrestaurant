import { CHRISTMAS_PRICE_CENTS } from "./christmas";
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

const price = CHRISTMAS_PRICE_CENTS / 100;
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
    eyebrow: "Kerst bij Shah", title: "Kerstdiner in Amsterdam-Noord",
    text: "Lichtjes tussen de tafels, de geur van warme kruiden en alle ruimte om samen te zijn.",
    offer: (both: boolean) => `Op ${both ? "24 en " : ""}25 december 2026 serveren we de Thali Christmas Experience met bijna 20 Indiase gerechten voor €${price} per persoon.`,
    details: "Wat is inbegrepen?", short: "Kerstdiner", choose: "Reserveer uw kersttafel",
    dates: ["Kerstavond", "Eerste kerstdag"], month: "december",
  },
  en: {
    eyebrow: "Christmas at Shah", title: "Christmas dinner in Amsterdam-Noord",
    text: "Twinkling lights, the scent of warm spices and plenty of room to gather around the table.",
    offer: (both: boolean) => `On ${both ? "24 and " : ""}25 December 2026, our Thali Christmas Experience brings nearly 20 Indian dishes to your table for €${price} per person.`,
    details: "What’s included?", short: "Christmas dinner", choose: "Book your Christmas table",
    dates: ["Christmas Eve", "Christmas Day"], month: "December",
  },
  ru: {
    eyebrow: "Рождество в Shah", title: "Рождественский ужин в Амстердам-Норд",
    text: "Огоньки гирлянд, аромат пряностей и просторный зал, где можно собраться всей семьёй.",
    offer: (both: boolean) => `${both ? "24 и " : ""}25 декабря 2026 года мы подаём праздничный индийский тали. Почти 20 блюд за ${price} € с человека.`,
    details: "Что входит в стоимость?", short: "Рождество", choose: "Выберите дату ужина",
    dates: ["Сочельник", "Рождество"], month: "декабря",
  },
} as const;
