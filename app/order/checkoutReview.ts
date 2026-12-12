import { isPostcodeInDeliveryArea, isValidDutchPostcode } from "../lib/data";
import type { SiteLocale } from "../lib/locale";

export type CheckoutDraft = Record<"name" | "email" | "phone" | "address" | "postcode" | "note", string>;
export type ScheduleChoice = "asap" | "once" | "workdays";
export const pickupMap = "https://www.google.com/maps/search/?api=1&query=52.39763814%2C4.91025655";

export function postcodeFeedback(value: string) {
  if (!value.trim()) return "empty";
  if (!isValidDutchPostcode(value)) return "incomplete";
  return isPostcodeInDeliveryArea(value) ? "inside" : "outside";
}

export function validConfirmationEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const locales = { nl: "nl-NL", en: "en-GB", ru: "ru-RU" };

export function scheduleLabel(date: string, lang: SiteLocale) {
  // A civil date selected in Amsterdam should stay on that day in any browser zone.
  const instant = new Date(date + "T12:00:00Z");
  if (Number.isNaN(instant.getTime())) return date;
  return instant.toLocaleDateString(locales[lang], { dateStyle: "full", timeZone: "Europe/Amsterdam" });
}

export function receiptTime(createdAt: number, lang: SiteLocale) {
  const instant = new Date(createdAt);
  if (!createdAt || Number.isNaN(instant.getTime())) return "";
  return instant.toLocaleString(locales[lang], { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" });
}
