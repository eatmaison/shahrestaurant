export type SiteLocale = "nl" | "en" | "ru";
/** Locales that have their own copy of a page. Russian covers the core dining pages; other pages fall back to English. */
type LocalePaths = { nl: string; en: string; ru?: string };
export const SITE_LOCALES: readonly SiteLocale[] = ["nl", "en", "ru"];
export const HREFLANG: Record<SiteLocale, string> = { nl: "nl-NL", en: "en", ru: "ru" };

/** Content that exists only in Dutch and English (admin, events, legal) uses English for Russian readers. */
export function contentLang(lang: SiteLocale): "nl" | "en" { return lang === "nl" ? "nl" : "en"; }
export type PublicPageKey = "home" | "menu" | "christmas" | "indian" | "reservations" | "privacy" | "terms";
export type EventPageKey = "events" | "eventsAbout" | "eventsGallery" | "eventsBirthdays" | "eventsCelebrations" | "eventsCompanyCatering" | "eventsCompanyLunches";

export const PUBLIC_PATHS: Record<PublicPageKey, LocalePaths> = {
  home: { nl: "/", en: "/en", ru: "/ru" },
  menu: { nl: "/menukaart", en: "/en/menu", ru: "/ru/menu" },
  christmas: { nl: "/kerstdiner-amsterdam", en: "/en/christmas-dinner-amsterdam", ru: "/ru/christmas-dinner-amsterdam" },
  indian: { nl: "/indiaas-restaurant-amsterdam", en: "/en/indian-restaurant-amsterdam", ru: "/ru/indian-restaurant-amsterdam" },
  reservations: { nl: "/reserveren", en: "/en/reservations", ru: "/ru/reservations" },
  privacy: { nl: "/privacy", en: "/en/privacy" },
  terms: { nl: "/voorwaarden", en: "/en/terms" },
};

export const EVENT_PATHS: Record<EventPageKey, LocalePaths> = {
  events: { nl: "/events", en: "/en/events" },
  eventsAbout: { nl: "/events/about", en: "/en/events/about" },
  eventsGallery: { nl: "/events/gallery", en: "/en/events/gallery" },
  eventsBirthdays: { nl: "/events/birthdays", en: "/en/events/birthdays" },
  eventsCelebrations: { nl: "/events/celebrations", en: "/en/events/celebrations" },
  eventsCompanyCatering: { nl: "/events/company-catering", en: "/en/events/company-catering" },
  eventsCompanyLunches: { nl: "/events/company-lunches", en: "/en/events/company-lunches" },
};

const legacyPaths: Record<string, PublicPageKey> = {
  "/order": "menu",
  "/reservations": "reservations",
  "/terms": "terms",
};

export function isPublicEventRoute(path: string): boolean {
  return getEventRoute(path) !== null;
}

/** Every public URL chooses its language; preferences only apply to utility routes. */
export function resolveSiteLocale(path: string, preference: SiteLocale): SiteLocale {
  return getLocalizedRoute(path)?.locale ?? preference;
}

export function getEventRoute(path: string): { key: EventPageKey; locale: SiteLocale; canonical: string } | null {
  if (!path.startsWith("/")) return null;
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/$/, "") || "/";
  for (const key of Object.keys(EVENT_PATHS) as EventPageKey[]) {
    for (const locale of SITE_LOCALES) {
      if (EVENT_PATHS[key][locale] === pathname) return { key, locale, canonical: pathname };
    }
  }
  return null;
}

/** Combined routing lookup; core-only layout/chapter checks keep using getPublicRoute. */
export function getLocalizedRoute(path: string) {
  return getPublicRoute(path) ?? getEventRoute(path);
}

export function getPublicRoute(path: string): { key: PublicPageKey; locale: SiteLocale; canonical: string } | null {
  if (!path.startsWith("/")) return null;
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/$/, "") || "/";
  for (const key of Object.keys(PUBLIC_PATHS) as PublicPageKey[]) {
    for (const locale of SITE_LOCALES) {
      if (PUBLIC_PATHS[key][locale] === pathname) return { key, locale, canonical: pathname };
    }
  }
  const key = legacyPaths[pathname];
  return key ? { key, locale: "nl", canonical: PUBLIC_PATHS[key].nl } : null;
}

/** Localize public destinations without changing transactional or private URLs. */
export function localePath(path: string, lang: SiteLocale): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const boundary = path.search(/[?#]/);
  const pathname = boundary < 0 ? path : path.slice(0, boundary);
  const suffix = boundary < 0 ? "" : path.slice(boundary);
  const route = getPublicRoute(pathname);
  if (route) return `${localizedPath(PUBLIC_PATHS[route.key], lang)}${suffix}`;
  const event = getEventRoute(pathname);
  return event ? `${localizedPath(EVENT_PATHS[event.key], lang)}${suffix}` : path;
}

/** The page's own path in a language, or its English copy when that language has none. */
export function localizedPath(paths: LocalePaths, lang: SiteLocale): string {
  return paths[lang] ?? paths.en;
}

/** Locales that really have this page, for hreflang and the language switcher. */
export function availableLocales(paths: LocalePaths): SiteLocale[] {
  return SITE_LOCALES.filter(locale => paths[locale] !== undefined);
}

/** Inline three-language text: Dutch, English, Russian. */
export function pick3<T>(lang: SiteLocale, nl: T, en: T, ru: T): T {
  return lang === "nl" ? nl : lang === "ru" ? ru : en;
}

/** Where the language switcher goes: the same page in that language, or that language's home page. */
export function switchLocalePath(path: string, lang: SiteLocale): string {
  const pathname = path.split(/[?#]/, 1)[0];
  const route = getPublicRoute(pathname);
  const paths = route ? PUBLIC_PATHS[route.key] : (() => { const event = getEventRoute(pathname); return event ? EVENT_PATHS[event.key] : null; })();
  if (!paths) return localePath(path, lang);
  return paths[lang] ?? localizedPath(PUBLIC_PATHS.home, lang);
}
