import { CLOSED_DAY, OPEN_FROM_MIN, OPEN_UNTIL_MIN } from "../lib/openingHours";
import { CHRISTMAS_MAX_GUESTS, isChristmasDate } from "../lib/christmas";
import { pick3, type SiteLocale } from "../lib/locale";

const slots: string[] = [];
for (let minute = OPEN_FROM_MIN; minute <= OPEN_UNTIL_MIN - 30; minute += 30) {
  slots.push(`${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`);
}

export const isClosed = (day: string) => !!day && new Date(`${day}T12:00:00Z`).getUTCDay() === CLOSED_DAY;

/** The clock is an Amsterdam wall time. Compare timestamps without a browser timezone conversion. */
export function arrivalTimes(day: string, localTime: string, full = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || full || isClosed(day)) return [];
  return slots.filter(slot => `${day}T${slot}` > localTime);
}

/** Shortcuts for regular service only. Christmas has its own menu and date controls. */
export function regularDates(localTime: string, after = "") {
  if (!localTime) return [];
  const cursor = new Date(`${localTime.slice(0, 10)}T12:00:00Z`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(after) && after >= localTime.slice(0, 10)) {
    cursor.setTime(new Date(`${after}T12:00:00Z`).getTime());
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const result: string[] = [];
  for (let offset = 0; offset < 7 && result.length < 3; offset++) {
    if (!Number.isFinite(cursor.getTime()) || cursor.getUTCFullYear() > 9999) break;
    const day = cursor.toISOString().slice(0, 10);
    if (!isChristmasDate(day) && arrivalTimes(day, localTime).length) result.push(day);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return result;
}

/** Give short and long windows a useful spread and keep the full select for every half hour. */
export function quickTimes(times: string[]) {
  if (times.length <= 4) return times;
  const choices = new Set([times[0], ...times.filter(slot => ["18:00", "19:00", "20:00"].includes(slot))]);
  for (const slot of times.slice().reverse()) {
    if (choices.size >= 4) break;
    choices.add(slot);
  }
  return [...choices].sort();
}

const russianGuests = new Intl.PluralRules("ru");
export function guestCount(lang: SiteLocale, count: number) {
  const ru = russianGuests.select(count);
  const noun = pick3(lang, count === 1 ? "gast" : "gasten", count === 1 ? "guest" : "guests",
    ru === "one" ? "гость" : ru === "few" ? "гостя" : "гостей");
  return `${count} ${noun}`;
}


/** Dates on the home planner describe the published schedule, never inventory. */
export function dinnerWeek(local: string) {
  const start = new Date(local.slice(0, 10) + "T12:00:00Z");
  if (!Number.isFinite(start.getTime())) return [];
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(start.getTime() + index * 86400000);
    const date = current.toISOString().slice(0, 10);
    const times = arrivalTimes(date, local);
    return { date, times, closed: isClosed(date), festive: isChristmasDate(date) };
  });
}

/** Accept only current planner links. Old links must never be reassigned to another day. */
export function initialVisit(params: URLSearchParams, local: string) {
  const values = params.getAll("visit");
  if (params.has("kerst") || values.length !== 1) return null;
  const day = dinnerWeek(local).find(item => item.date === values[0]);
  return day && day.times.length && !day.festive ? day.date : null;
}

/** Only a single matching dinner date supports the larger online Christmas party. */
export function initialPartySize(params: URLSearchParams) {
  const values = params.getAll("guests");
  const dates = params.getAll("kerst");
  if (values.length !== 1 || !/^[1-9]\d?$/.test(values[0])) return null;
  const max = dates.length === 1 && isChristmasDate(dates[0]) ? CHRISTMAS_MAX_GUESTS : 8;
  return Number(values[0]) <= max ? Number(values[0]) : null;
}

export function contactIssues(lang: SiteLocale, name: string, phone: string, email: string, online: boolean) {
  const cleanPhone = phone.trim();
  const validPhone = online ? /^\+?[0-9 ()-]{7,30}$/.test(cleanPhone) : cleanPhone.length >= 5;
  return {
    name: name.trim() ? "" : pick3(lang, "Vul uw naam in.", "Enter your name.", "Укажите имя."),
    phone: validPhone ? "" : online
      ? pick3(lang, "Vul uw telefoonnummer in, bijvoorbeeld +31 6 12345678.",
        "Enter a phone number such as +31 6 12345678.", "Укажите телефон, например +31 6 12345678.")
      : pick3(lang, "Vul uw volledige telefoonnummer in.", "Enter your full phone number.", "Укажите полный номер телефона."),
    email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) ? "" : pick3(lang,
      "Controleer het e-mailadres, bijvoorbeeld naam@voorbeeld.nl.", "Check the email address, for example name@example.com.",
      "Проверьте адрес электронной почты, например name@example.com."),
  };
}
