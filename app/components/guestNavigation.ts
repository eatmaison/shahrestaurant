import { useSyncExternalStore, type MouseEvent } from "react";
import { amsterdamDateTime } from "../lib/restaurantClock";
import { upcomingChristmasDates } from "../lib/christmas";
import { getLocalizedRoute, localePath, pick3, switchLocalePath, type SiteLocale } from "../lib/locale";

export const DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=Klaprozenweg+36a+1032+KL+Amsterdam";
export const ADDRESS = "Klaprozenweg 36a, 1032 KL Amsterdam";
export const PHONE = "tel:+31203412995";

export function activeDestination(pathname: string, href: string, lang: SiteLocale) {
  const page = getLocalizedRoute(pathname);
  const target = getLocalizedRoute(href);
  if (target) return target.key === page?.key;
  const path = localePath(href, lang);
  return pathname === path || pathname.startsWith(path + "/");
}

/** Keep booking selections and menu queries only on equivalent translated pages. */
export function languageDestination(pathname: string, lang: SiteLocale, suffix = "") {
  const path = switchLocalePath(pathname, lang);
  const fallback = getLocalizedRoute(pathname)?.key !== getLocalizedRoute(path)?.key;
  return { href: path + (fallback ? "" : suffix), fallback };
}

export function visitInfo(now: string, lang: SiteLocale) {
  if (!now) return { dinner: "", hours: "", monday: false };
  const date = now.slice(0, 10);
  const monday = new Date(date + "T12:00Z").getUTCDay() === 1;
  const dates = upcomingChristmasDates(now);
  const dinner = dates[0]?.slice(0, 7) === date.slice(0, 7)
    ? pick3(lang, "Kerstdiner", "Christmas dinner", "Рождественский ужин")
    : "";
  const hours = monday
    ? pick3(lang, "Maandag gesloten · dinsdag vanaf 15.00", "Closed Mondays · Tuesday from 15:00", "В понедельник закрыто · во вторник с 15:00")
    : pick3(lang, "Vandaag in Amsterdam", "Today in Amsterdam", "Сегодня в Амстердаме") + " · 15:00\u00a0–\u00a022:00";
  return { dinner, hours, monday };
}

// One minute-aligned timer for both landmarks. The server and initial client render
// share the regular timetable and never promise live availability.
const subscribers = new Set<() => void>();
let timer: number | undefined;
function tick() {
  window.clearTimeout(timer);
  if (document.hidden) return;
  for (const notify of subscribers) notify();
  if (subscribers.size) timer = window.setTimeout(tick, 60050 - Date.now() % 60000);
}
function subscribe(notify: () => void) {
  subscribers.add(notify);
  if (subscribers.size === 1) {
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    tick();
  }
  return () => {
    subscribers.delete(notify);
    if (!subscribers.size) {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
    }
  };
}
export function useVisitInfo(lang: SiteLocale) {
  const now = useSyncExternalStore(subscribe, amsterdamDateTime, () => "");
  return visitInfo(now, lang);
}

export function focusBookingDate(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const field = document.getElementById("booking-date");
  if (!field) return;
  event.preventDefault();
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: "center" });
}

export function socialUrl(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    // Invalid optional links are omitted without affecting the rest of the footer.
  }
}

export function contactCard(home: string) {
  const card = [
    "BEGIN:VCARD", "VERSION:3.0", "N:Shah Restaurant;;;;", "FN:Shah Restaurant",
    "ORG:Shah Restaurant", "TEL;TYPE=WORK,VOICE:+31203412995", "EMAIL:info@shahrestaurant.nl",
    "ADR;TYPE=WORK:;;Klaprozenweg 36a;Amsterdam;;1032 KL;Netherlands",
    "URL:https://shahrestaurant.nl" + home, "END:VCARD", "",
  ].join("\r\n");
  return "data:text/vcard;charset=utf-8," + encodeURIComponent(card);
}
