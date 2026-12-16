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
/** Approved December photos, encoded without cropping by scripts/prepare-festive-photos.cjs. */
export const PHOTO_ALT = {
  panorama: {
    nl: "De ruime eetzaal van Shah met blauwe banken, roze stoelen en een verlichte kerstboom",
    en: "Shah’s spacious dining room with blue sofas, pink chairs and a lit Christmas tree",
    ru: "Просторный зал Shah с синими диванами, розовыми креслами и нарядной ёлкой",
  },
  "window-sofa": {
    nl: "Lange bank en tafeltjes bij de ramen onder warme hanglampen",
    en: "A long banquette and tables by the windows under warm pendant lights",
    ru: "Длинный диван и столики у окон в тёплом свете подвесных ламп",
  },
  "dining-lights": {
    nl: "Een rij gedekte tafels onder gouden lampen naast de bar",
    en: "A row of tables beneath golden pendant lights beside the bar",
    ru: "Ряд накрытых столов под золотистыми светильниками у бара",
  },
  "blue-sofas": {
    nl: "Kerstboom met rode strikken en blauwe banken bij het raam van Shah",
    en: "A Christmas tree with red bows and blue booths by the window at Shah",
    ru: "Ёлка с красными бантами и синие диваны у окна в ресторане Shah",
  },
  "window-tables": {
    nl: "Tafels langs de hoge ramen met uitzicht op de bomen buiten",
    en: "Tables along the tall windows looking out onto the trees",
    ru: "Столики у высоких окон с видом на деревья",
  },
  "green-sofa": {
    nl: "Groene bank tussen de kerstboom en de verlichte bar",
    en: "Green banquette between the Christmas tree and the illuminated bar",
    ru: "Зелёный диван между ёлкой и освещённой барной стойкой",
  },
  fireplace: {
    nl: "De eetzaal met een haard aan de achterwand en lichtjes aan het plafond",
    en: "The dining room with a fireplace on the back wall and lights overhead",
    ru: "Обеденный зал с камином у дальней стены и гирляндами на потолке",
  },
  "sofas-bar": {
    nl: "Tafels met fluwelen banken en bloemen, met de bar op de achtergrond",
    en: "Tables with velvet seating and flowers, with the bar in the background",
    ru: "Столики с цветами и мягкими диванами на фоне бара",
  },
  "bar-entrance": {
    nl: "De glazen entree en de lange bar met daartussen een kerstboom",
    en: "A Christmas tree between the glazed entrance and the long bar",
    ru: "Ёлка между стеклянным входом и длинной барной стойкой",
  },
  "festive-entrance": {
    nl: "De feestelijk versierde ingang van Shah Restaurant met glazen deuren en kerstlichtjes",
    en: "The entrance to Shah Restaurant with glass doors and Christmas lights",
    ru: "Украшенный к Рождеству вход в ресторан Shah со стеклянными дверями и гирляндами",
  },
  thali: {
    nl: "Voorbeeld van een Indiase thali met rijst, brood en kleine schaaltjes op een rond blad",
    en: "An example of an Indian thali with rice, bread and small bowls on a round tray",
    ru: "Пример подачи индийского тали с рисом, лепёшкой и пиалами на круглом подносе",
  },
} as const;

export type FestivePhotoId = keyof typeof PHOTO_ALT;

/** Night photo of the decorated facade (2:1, whole frame). Shown on the Christmas page outside the 3:1 gallery. */
export const FACADE_PHOTO = {
  dir: "/brand/christmas-2026-v2/facade-", width: 1774, height: 887,
  alt: {
    nl: "De gevel van Shah Restaurant in Amsterdam-Noord ’s avonds, met kerstverlichting langs de hele pui en het bord Indian Restaurant",
    en: "Shah Restaurant’s facade in Amsterdam-Noord at night, with Christmas lights along the whole storefront and the Indian Restaurant sign",
    ru: "Фасад Shah Restaurant в Амстердам-Норд вечером, с рождественскими гирляндами вдоль витрин и вывеской Indian Restaurant",
  },
} as const;
export const facadeJpeg = (width = 1200) => `${FACADE_PHOTO.dir}${width}.jpg`;
export const HOME_PHOTOS = ["panorama", "window-sofa", "dining-lights"] as const satisfies readonly FestivePhotoId[];
export const DINNER_PHOTOS = ["blue-sofas", "window-tables", "green-sofa", "fireplace", "sofas-bar", "bar-entrance"] as const satisfies readonly FestivePhotoId[];
const PHOTO_DIR = "/brand/christmas-2026-v2/";
function isThumbnail(id: FestivePhotoId, thumbnail: boolean) {
  return thumbnail && DINNER_PHOTOS.some(name => name === id);
}

export function photoJpeg(id: FestivePhotoId, thumbnail = false) {
  const width = isThumbnail(id, thumbnail) ? 360 : id === "thali" ? 1080 : 1200;
  return `${PHOTO_DIR}${id}-${width}.jpg`;
}

export function photoSources(id: FestivePhotoId, type: "avif" | "webp" | "jpg", thumbnail = false) {
  const small = isThumbnail(id, thumbnail);
  const widths = type === "jpg"
    ? (small ? [360] : id === "thali" ? [420, 1080] : [480, 828, 1200])
    : (small ? [240, 360, 480] : id === "thali" ? [240, 420, 720, 1080, 1448] : [480, 828, 1200, 1620, 2172]);
  return widths.map(w => `${PHOTO_DIR}${id}-${w}.${type} ${w}w`).join(", ");
}

export const FESTIVE_COPY = {
  nl: {
    eyebrow: "Kerst bij Shah", title: "Kerstdiner in Amsterdam-Noord",
    text: "Lichtjes tussen de tafels, de geur van warme kruiden en alle ruimte om samen te zijn.",
    offer: (both: boolean) => `Op ${both ? "24 en " : ""}25 december 2026 serveren we de Thali Christmas Experience met bijna 20 Indiase gerechten voor €${price} per persoon.`,
    details: "Wat is inbegrepen?", short: "Kerstdiner", choose: "Reserveer uw kersttafel",
    dates: ["Kerstavond", "Eerste kerstdag"], month: "december",
  },
  en: {
    eyebrow: "Christmas at Shah", title: "Christmas restaurant in Amsterdam-Noord",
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
