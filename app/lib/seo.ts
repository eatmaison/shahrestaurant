import { CHRISTMAS_PRICE_CENTS, upcomingChristmasDates } from "./christmas";
import { DINNER_PHOTOS, facadeJpeg, PHOTO_ALT, photoJpeg } from "./festive";
import { amsterdamDateTime } from "./restaurantClock";
import type { Metadata } from "next";
import { homepageInterior } from "./interiorPhotography";
import { getEditedRestaurantPhoto } from "./editedRestaurantPhotos";
import { homeContent } from "./homeContent";
import { availableLocales, HREFLANG, localizedPath, PUBLIC_PATHS, type PublicPageKey, type SiteLocale } from "./locale";

export const SITE_URL = "https://shahrestaurant.nl";
export const SOCIAL_IMAGE = "/brand/shah-social-v1.png";

const pages: Record<PublicPageKey, Record<SiteLocale, { title: string; description: string; label: string }>> = {
  home: {
    nl: { title: "Indiaas restaurant in Amsterdam | Shah Restaurant", description: "Shah is een Indiaas restaurant in Amsterdam met curry’s, biryani en gerechten uit de tandoor. Klaprozenweg 36a in Amsterdam-Noord, gratis parkeren. Bekijk de menukaart of reserveer.", label: "Home" },
    en: { title: "Indian restaurant in Amsterdam | Shah Restaurant", description: "Shah is an Indian restaurant in Amsterdam serving curries, biryani and tandoor dishes. Klaprozenweg 36a in Amsterdam-Noord, free parking. View the menu or reserve a table.", label: "Home" },
    ru: { title: "Индийский ресторан в Амстердаме | Shah Restaurant", description: "Карри, бирьяни и блюда из тандура в индийском ресторане Shah в Амстердам-Норд, Klaprozenweg 36a. Посмотрите меню или забронируйте столик онлайн.", label: "Главная" },
  },
  christmas: {
    nl: { title: "Kerstdiner Amsterdam | Indiaas kerstrestaurant | Shah", description: "Kerstdiner in Amsterdam bij Shah Restaurant: bekijk de kerstfoto’s van onze versierde eetzaal in Amsterdam-Noord en plan een Indiaas diner met familie of vrienden.", label: "Kerstdiner" },
    en: { title: "Christmas Restaurant Amsterdam | Indian Christmas Dinner | Shah", description: "Christmas dining in Amsterdam at Shah Restaurant: see our decorated dining room in Amsterdam-Noord and plan an Indian Christmas dinner with friends or family.", label: "Christmas dinner" },
    ru: { title: "Рождественский ужин в Амстердам-Норд | Shah Restaurant", description: "Посмотрите, как выглядит зал Shah на Рождество, и запланируйте семейный ужин в индийском ресторане в Амстердам-Норд.", label: "Рождественский ужин" },
  },
  indian: {
    nl: { title: "Indiaas restaurant Amsterdam | Curry, tandoor & biryani | Shah", description: "Indiaas restaurant in Amsterdam: curry’s, biryani en tandoor in een ruime eetzaal met 100 zitplaatsen. Bus 38, gratis parkeren, open di t/m zo 15:00–22:00. Reserveer online.", label: "Indiaas restaurant Amsterdam" },
    en: { title: "Indian Restaurant Amsterdam | Curry, Tandoor & Biryani | Shah", description: "Indian restaurant in Amsterdam: curries, biryani and tandoor dishes in a spacious dining room with 100 seats. Bus 38, free parking, open Tue to Sun 15:00–22:00. Book online.", label: "Indian restaurant Amsterdam" },
    ru: { title: "Индийский ресторан в Амстердаме | Карри, тандур, бирьяни | Shah", description: "Индийский ресторан в Амстердаме: карри, бирьяни и блюда из тандура в просторном зале на 100 мест. Автобус 38, бесплатная парковка, вт–вс 15:00–22:00.", label: "Индийский ресторан в Амстердаме" },
  },
  menu: {
    nl: { title: "Indiase menukaart | Shah Restaurant | Amsterdam-Noord", description: "Bekijk de Indiase menukaart van Shah Restaurant in Amsterdam-Noord: curry, tandoori en naan met actuele prijzen. Kies uw gerechten en bestel online.", label: "Menukaart" },
    en: { title: "Indian food menu | Shah Restaurant | Amsterdam-Noord", description: "Explore the Indian menu at Shah Restaurant in Amsterdam-Noord: curry, tandoori and naan with current prices. Choose your dishes and order online.", label: "Menu" },
    ru: { title: "Меню индийской кухни | Shah Restaurant | Амстердам-Норд", description: "Меню Shah Restaurant в Амстердам-Норд: карри, тандури и наан с актуальными ценами. Выберите блюда и закажите онлайн на доставку или самовывоз.", label: "Меню" },
  },
  reservations: {
    nl: { title: "Tafel reserveren | Shah Restaurant | Amsterdam-Noord", description: "Reserveer uw tafel bij Shah Restaurant aan de Klaprozenweg 36a in Amsterdam-Noord. Dinsdag t/m zondag 15:00–22:00. Bekijk de tijden en boek online.", label: "Reserveren" },
    en: { title: "Table reservations | Shah Restaurant | Amsterdam-Noord", description: "Book a table at Shah Restaurant, Klaprozenweg 36a in Amsterdam-Noord. Open Tuesday to Sunday, 15:00–22:00. View available times and reserve online.", label: "Reservations" },
    ru: { title: "Забронировать столик | Shah Restaurant | Амстердам-Норд", description: "Забронируйте столик в Shah Restaurant, Klaprozenweg 36a, Амстердам-Норд. Мы открыты со вторника по воскресенье, 15:00–22:00. Бронирование онлайн.", label: "Бронирование" },
  },
  privacy: {
    nl: { title: "Ons privacybeleid | Shah Restaurant | Amsterdam-Noord", description: "Lees het privacybeleid van Shah Restaurant in Amsterdam-Noord: hoe wij persoonsgegevens bij bestellingen en reserveringen verwerken en beschermen.", label: "Privacybeleid" },
    en: { title: "Privacy policy | Shah Restaurant | Amsterdam-Noord", description: "Read the privacy policy of Shah Restaurant in Amsterdam-Noord and learn how personal data for orders and table reservations is handled and protected.", label: "Privacy policy" },
    ru: { title: "Политика конфиденциальности | Shah Restaurant", description: "Политика конфиденциальности Shah Restaurant в Амстердам-Норд.", label: "Политика конфиденциальности" },
  },
  terms: {
    nl: { title: "Algemene voorwaarden | Shah Restaurant | Amsterdam-Noord", description: "Lees de algemene voorwaarden van Shah Restaurant in Amsterdam-Noord voor bestellingen en tafelreserveringen. Bekijk de informatie voor uw bezoek.", label: "Voorwaarden" },
    en: { title: "Terms and conditions | Shah Restaurant | Amsterdam", description: "Read Shah Restaurant's terms and conditions for orders and table reservations in Amsterdam-Noord. Review the practical information before your visit.", label: "Terms and conditions" },
    ru: { title: "Условия | Shah Restaurant", description: "Общие условия Shah Restaurant в Амстердам-Норд.", label: "Условия" },
  },
};

/** Year-round previews use the same public JPEG and accessible copy as the page. */
function previewImage(key: PublicPageKey, locale: SiteLocale) {
  if (key === "christmas") {
    const id = DINNER_PHOTOS[0];
    return { url: photoJpeg(id), width: 1200, height: 400, type: "image/jpeg", alt: PHOTO_ALT[id][locale] };
  }
  if (key === "home" || key === "indian" || key === "reservations") {
    const room = key !== "reservations" ? homepageInterior.gallery[0] : homepageInterior.dining;
    return { url: room.src, width: 1440, height: 960, type: "image/jpeg", alt: room[locale].alt };
  }
  if (key === "menu") {
    const photo = getEditedRestaurantPhoto("/brand/shah-table-v1.webp")?.jpeg;
    if (photo) return { url: photo.src, width: photo.width, height: photo.height, type: "image/jpeg", alt: homeContent[locale].dishAlt };
  }
  return {
    url: SOCIAL_IMAGE, width: 1200, height: 630, type: "image/png",
    alt: {
      nl: "Het blauwgroene Shah-logo op een crèmekleurige achtergrond.",
      en: "The teal Shah logo on a cream background.",
      ru: "Бирюзовый логотип Shah на кремовом фоне.",
    }[locale],
  };
}

export function publicMetadata(key: PublicPageKey, locale: SiteLocale): Metadata {
  const page = pages[key][locale];
  const remaining = key === "christmas" ? upcomingChristmasDates(amsterdamDateTime()).length : 0;
  const season = remaining > 0;
  const both = remaining === 2;
  const price = CHRISTMAS_PRICE_CENTS / 100;
  const title = season ? {
    nl: `Kerstdiner Amsterdam ${both ? "24 & 25" : "25"} dec | Indiaas kerstrestaurant Shah`,
    en: `Christmas Restaurant Amsterdam | ${both ? "24 & 25" : "25"} Dec 2026 | Shah`,
    ru: `Рождественский ужин в Амстердам-Норд | ${both ? "24 и 25" : "25"} декабря 2026`,
  }[locale] : page.title;
  const description = season ? {
    nl: `Kerstdiner in Amsterdam op ${both ? "24 en " : ""}25 december: Shah is binnen en buiten in kerstsfeer versierd. Indiase kerstthali, bijna 20 gerechten, €${price} p.p. Reserveer online.`,
    en: `Christmas dining in Amsterdam on ${both ? "24 & " : ""}25 Dec: Shah is fully decorated inside and out. Indian Christmas thali, nearly 20 dishes, €${price} per person. Book online.`,
    ru: `${both ? "24 и " : ""}25 декабря в Shah Restaurant в Амстердам-Норд подаём праздничный индийский тали. Почти 20 блюд за ${price} € с человека. Забронируйте столик онлайн.`,
  }[locale] : page.description;
  const image = previewImage(key, locale);
  const path = localizedPath(PUBLIC_PATHS[key], locale);
  const locales = availableLocales(PUBLIC_PATHS[key]);
  const ogLocale: Record<SiteLocale, string> = { nl: "nl_NL", en: "en_GB", ru: "ru_RU" };
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    alternates: {
      canonical: path,
      languages: { ...Object.fromEntries(locales.map(code => [HREFLANG[code], localizedPath(PUBLIC_PATHS[key], code)])), "x-default": PUBLIC_PATHS[key].nl },
    },
    openGraph: {
      type: "website", siteName: "Shah Restaurant", title, description, url: path,
      locale: ogLocale[locale],
      alternateLocale: locales.filter(code => code !== locale).map(code => ogLocale[code]),
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  };
}

export function pageLabel(key: PublicPageKey, locale: SiteLocale): string { return pages[key][locale].label; }

/** Use the same explicit URLs in the visible links and the page graph.
 * A saved shop on shahtogo.nl must never override this choice. */
export function toGoLocations(locale: SiteLocale) {
  const base = "https://shahtogo.nl" + localizedPath(PUBLIC_PATHS.home, locale);
  return [
    { label: "Amsterdam-Noord", href: base + "?location=amsterdam" },
    { label: "Utrecht · The Wall", href: base + "?location=utrecht" },
  ];
}

/** Christmas evenings as schema.org Events, only while they can still be booked. */
function christmasEvents(locale: SiteLocale, restaurant: { "@id": string }) {
  const page = `${SITE_URL}${localizedPath(PUBLIC_PATHS.christmas, locale)}`;
  const booking = `${SITE_URL}${localizedPath(PUBLIC_PATHS.reservations, locale)}`;
  const images = [facadeJpeg(), ...DINNER_PHOTOS.map(id => photoJpeg(id))].map(src => `${SITE_URL}${src}`);
  const name = { nl: "Kerstdiner bij Shah: Thali Christmas Experience", en: "Christmas dinner at Shah: Thali Christmas Experience", ru: "Рождественский ужин в Shah: Thali Christmas Experience" }[locale];
  const description = {
    nl: "Indiaas kerstdiner in Amsterdam-Noord: een thali met bijna 20 gerechten in ons binnen en buiten versierde restaurant.",
    en: "Indian Christmas dinner in Amsterdam-Noord: a thali with nearly 20 dishes in our restaurant, decorated for Christmas inside and out.",
    ru: "Индийский рождественский ужин в Амстердам-Норд: тали почти из 20 блюд в ресторане, украшенном к Рождеству внутри и снаружи.",
  }[locale];
  return upcomingChristmasDates(amsterdamDateTime()).map(day => ({
    "@type": "Event", "@id": `${page}#event-${day}`, name, description, url: page, image: images, inLanguage: HREFLANG[locale],
    startDate: `${day}T15:00+01:00`, endDate: `${day}T22:00+01:00`,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Restaurant", ...restaurant, name: "Shah Restaurant",
      address: { "@type": "PostalAddress", streetAddress: "Klaprozenweg 36a", postalCode: "1032 KL", addressLocality: "Amsterdam", addressCountry: "NL" },
    },
    organizer: { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Shah Restaurant", url: `${SITE_URL}/` },
    // Google asks for a performer on every Event; for a dinner it is the restaurant's own kitchen team.
    performer: { "@type": "PerformingGroup", name: "Shah Restaurant", url: `${SITE_URL}/` },
    offers: {
      "@type": "Offer", url: `${booking}?kerst=${day}`, price: (CHRISTMAS_PRICE_CENTS / 100).toFixed(2), priceCurrency: "EUR",
      // Christmas bookings opened on 1 December of the same year.
      availability: "https://schema.org/InStock", validFrom: `${day.slice(0, 4)}-12-01T00:00+01:00`, validThrough: `${day}T21:30+01:00`,
    },
  }));
}

export function siteSchema(locale: SiteLocale, page?: PublicPageKey) {
  const homePath = localizedPath(PUBLIC_PATHS.home, locale);
  const menuPath = localizedPath(PUBLIC_PATHS.menu, locale);
  const home = `${SITE_URL}${homePath}`;
  const menu = `${SITE_URL}${menuPath}`;
  const booking = `${SITE_URL}${localizedPath(PUBLIC_PATHS.reservations, locale)}`;
  const restaurant = { "@id": `${SITE_URL}/#restaurant` };
  const brand = { "@id": SITE_URL + "/#brand" };
  const photos = (["home", "menu", "reservations"] as const).map(key => {
    const image = previewImage(key, locale);
    const url = `${SITE_URL}${image.url}`;
    return {
      "@type": "ImageObject", "@id": `${url}#image`, url, contentUrl: url,
      caption: image.alt, encodingFormat: image.type, width: image.width, height: image.height,
    };
  });
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Restaurant", ...restaurant, name: "Shah Restaurant", alternateName: "The Tandoor Company",
        description: {
          nl: "Indiaas restaurant in Amsterdam-Noord met curry’s, biryani en gerechten uit de tandoor. Ruime eetzaal met 100 zitplaatsen, gratis parkeren tegenover het restaurant.",
          en: "Indian restaurant in Amsterdam-Noord serving curries, biryani and tandoor dishes. Spacious dining room for 100 guests with free parking across the road.",
          ru: "Индийский ресторан в Амстердам-Норд: карри, бирьяни и блюда из тандура. Просторный зал на 100 мест, бесплатная парковка напротив.",
        }[locale],
        url: `${SITE_URL}/`, image: photos, brand,
        maximumAttendeeCapacity: 100,
        potentialAction: {
          "@type": "ReserveAction",
          target: booking,
          result: { "@type": "FoodEstablishmentReservation" },
        },
        logo: `${SITE_URL}/brand/shah-landscape-teal-v1.svg`,
        telephone: "+31 20 341 2995", email: "info@shahrestaurant.nl",
        address: { "@type": "PostalAddress", streetAddress: "Klaprozenweg 36a", postalCode: "1032 KL", addressLocality: "Amsterdam", addressCountry: "NL" },
        // BAG address point, verified through PDOK Locatieserver on 11 November 2026.
        geo: { "@type": "GeoCoordinates", latitude: 52.39763814, longitude: 4.91025655 },
        servesCuisine: ["Indian", "Tandoori", "Curry", "Biryani"], acceptsReservations: booking,
        priceRange: { nl: "Circa €35 per persoon", en: "About €35 per person", ru: "Около 35 € на человека" }[locale],
        menu, hasMenu: { "@type": "Menu", "@id": `${menu}#menu`, url: menu },
        hasMap: "https://www.google.com/maps/search/?api=1&query=52.39763814%2C4.91025655",
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification", dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "15:00", closes: "22:00",
        },
      },
      { "@type": "Brand", ...brand, name: "Shah", url: SITE_URL + "/" },
      ...(page === "christmas" ? christmasEvents(locale, restaurant) : []),
      ...(page === "home" ? [{
        "@type": "WebPage", "@id": home + "#page", url: home, inLanguage: HREFLANG[locale],
        name: pages.home[locale].title, description: pages.home[locale].description,
        isPartOf: { "@id": home + "#website" }, about: restaurant, mainEntity: restaurant,
        relatedLink: toGoLocations(locale).map(link => link.href),
        mentions: { "@id": "https://shahtogo.nl/#organization" },
      }] : []),
      { "@type": "Organization", "@id": `${SITE_URL}/#organization`, brand, name: "Shah Restaurant", url: `${SITE_URL}/`, logo: `${SITE_URL}/brand/shah-landscape-teal-v1.svg` },
      { "@type": "WebSite", "@id": `${home}#website`, name: "Shah Restaurant", url: home, inLanguage: HREFLANG[locale], about: restaurant, publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}${menuPath}?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}
