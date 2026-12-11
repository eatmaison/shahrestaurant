"use client";

import Link from "../components/LocaleLink";
import { pick3 } from "../lib/locale";
import { RestaurantPhoto } from "../components/RestaurantPhoto";
import { ArrivalInfo } from "../components/ArrivalInfo";
import { LocationMap } from "../components/LocationMap";
import dynamic from "next/dynamic";
import { useRestaurantClock } from "../lib/useRestaurantClock";
import { downloadReservationCalendar } from "../lib/reservationCalendar";
const HomeDialog = dynamic(() => import("../components/HomeDialog").then(module => module.HomeDialog), { ssr: false });
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FaBellConcierge,
  FaCalendarCheck,
  FaChampagneGlasses,
  FaCircleCheck,
  FaCircleXmark,
  FaClock,
  FaEnvelope,
  FaGift,
  FaHourglassHalf,
  FaLocationDot,
  FaPhone,
  FaStar,
  FaUser,
  FaUserGroup,
  FaWandMagicSparkles,
  FaCheck,
} from "../components/icons/fa6";
import { useLang, useStore } from "../providers";
import type { Reservation, ReservationStatus } from "../lib/types";
import { isPersonalReservation } from "../lib/reservationOwnership";
import { OPEN_FROM_MIN, OPEN_UNTIL_MIN } from "../lib/openingHours";
import styles from "./reservations.module.css";
import { useCinematicPageReady } from "../lib/useCinematicPageReady";
import { CHRISTMAS_DATES, CHRISTMAS_DRINK, CHRISTMAS_LATER_OCCASION, CHRISTMAS_MAX_GUESTS, CHRISTMAS_OCCASION, CHRISTMAS_PHOTO, CHRISTMAS_PRICE_CENTS, CHRISTMAS_TITLE, christmasEuro, isChristmasDate } from "../lib/christmas";
import "../cinematic.css";

/** Selectable arrival times: every 30 min within opening hours (last seating 30 min before close). */
const TIME_SLOTS: string[] = (() => {
  const slots: string[] = [];
  for (let m = OPEN_FROM_MIN; m <= OPEN_UNTIL_MIN - 30; m += 30) {
    slots.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return slots;
})();

const OCCASIONS = ["", "birthday", "business", "romantic", "family", "other"] as const;

export default function ReservationsPage() {
  const cinematicRootRef = useRef<HTMLDivElement>(null);
  useCinematicPageReady(cinematicRootRef, "reservations");
  const { t, lang } = useLang();
  const { currentUser, reservations, reviews, createReservation, cancelReservation, addReservationReview, hydrated, catalogStatus, refresh } = useStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [occasion, setOccasion] = useState<string>("");
  const [note, setNote] = useState("");
  const [prefilled, setPrefilled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const reservationBusy = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Reservation | null>(null);
  const nowLocal = useRestaurantClock();
  const successRef = useRef<HTMLHeadingElement>(null);
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null);
  const cancelLock = useRef(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const reviewLock = useRef(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  // Christmas (24 + 25 December): a fixed prepaid menu. The table is booked only after online payment.
  const christmasSelected = isChristmasDate(date);
  const christmasUpcoming = !nowLocal || nowLocal.slice(0, 10) <= CHRISTMAS_DATES[CHRISTMAS_DATES.length - 1];
  const christmasLabel = pick3(lang, "Kerst", "Christmas", "Рождество");
  const christmasTotal = christmasSelected && Number.isInteger(guests) && guests > 0 ? guests * CHRISTMAS_PRICE_CENTS : 0;
  const [christmasSeats, setChristmasSeats] = useState<Record<string, number> | null>(null);
  /** "pay": pay online now, Thali + Christmas Cocktail, confirmed at once. "later": pay in the restaurant, Thali only. */
  const [christmasPlan, setChristmasPlan] = useState<"pay" | "later">("pay");
  const chooseChristmas = (day: string) => { setDate(day); setTime(""); setOccasion(""); };
  // Campaign links open this page with ?kerst=2026-12-24 (or 25): preselect that evening.
  useEffect(() => {
    const day = new URLSearchParams(window.location.search).get("kerst") ?? "";
    if (isChristmasDate(day)) queueMicrotask(() => setDate(day));
  }, []);
  useEffect(() => {
    if (!christmasUpcoming) return;
    let active = true;
    fetch("/api/christmas/checkout", { cache: "no-store" }).then(res => res.ok ? res.json() : null)
      .then((data: { available?: Record<string, number> } | null) => { if (active && data?.available) setChristmasSeats(data.available); })
      .catch(() => {});
    return () => { active = false; };
  }, [christmasUpcoming]);
  const christmasSoldOut = christmasSelected && christmasSeats !== null && (christmasSeats[date] ?? 0) <= 0;
  const isClosedDay = date !== "" && new Date(`${date}T00:00:00Z`).getUTCDay() === 1;
  const availableSlots = useMemo(() => {
    if (isClosedDay) return [];
    if (!nowLocal || date !== nowLocal.slice(0, 10)) return TIME_SLOTS;
    return TIME_SLOTS.filter(slot => slot > nowLocal.slice(11, 16));
  }, [date, isClosedDay, nowLocal]);

  // Per-reservation review state (only one open at a time).
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // Pre-fill contact details from the signed-in profile (once, after hydration).
  useEffect(() => {
    if (!hydrated || !currentUser || prefilled) return;
    queueMicrotask(() => {
      setPrefilled(true);
      setName((value) => value || currentUser.name);
      setEmail((value) => value || currentUser.email);
      setPhone((value) => value || currentUser.phone || "");
    });
  }, [hydrated, currentUser, prefilled]);

  useEffect(() => {
    if (done) successRef.current?.focus();
  }, [done]);
  useEffect(() => {
    if (time && !availableSlots.includes(time)) queueMicrotask(() => setTime(value => value === time ? "" : value));
  }, [availableSlots, time]);

  const occasionLabels: Record<string, string> = {
    "": t.reservations.occasionNone,
    birthday: t.reservations.occasionBirthday,
    business: t.reservations.occasionBusiness,
    romantic: t.reservations.occasionRomantic,
    family: t.reservations.occasionFamily,
    other: t.reservations.occasionOther,
    [CHRISTMAS_OCCASION]: christmasLabel,
    [CHRISTMAS_LATER_OCCASION]: `${christmasLabel} (${pick3(lang, "later betalen", "pay later", "оплата позже")})`,
  };

  const statusMeta: Record<ReservationStatus, { label: string; cls: string; Icon: typeof FaClock }> = {
    pending: { label: t.reservations.statusPending, cls: "border-amber-400/40 bg-amber-400/10 text-amber-600 dark:text-amber-300", Icon: FaHourglassHalf },
    confirmed: { label: t.reservations.statusConfirmed, cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", Icon: FaCircleCheck },
    arrived: { label: t.admin.resArrivedStatus, cls: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300", Icon: FaCircleCheck },
    no_show: { label: t.admin.resNoShowStatus, cls: "border-red-400/40 bg-red-400/10 text-red-600 dark:text-red-400", Icon: FaCircleXmark },
    declined: { label: t.reservations.statusDeclined, cls: "border-red-400/40 bg-red-400/10 text-red-600 dark:text-red-400", Icon: FaCircleXmark },
    cancelled: { label: t.reservations.statusCancelled, cls: "border-slate-400/40 bg-slate-400/10 text-slate-500 dark:text-slate-400", Icon: FaCircleXmark },
  };

  const myReservations = useMemo(
    () => reservations.filter(reservation => isPersonalReservation(reservation, currentUser)).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [reservations, currentUser]
  );

  // Map reservationId → existing review so we can show "Your review" instead of the form.
  const reviewsByReservationId = useMemo(() => {
    const m = new Map<string, (typeof reviews)[number]>();
    for (const r of reviews) if (r.reservationId) m.set(r.reservationId, r);
    return m;
  }, [reviews]);

  const infoCards = [
    { Icon: FaWandMagicSparkles, title: t.reservations.info1Title, text: t.reservations.info1Text },
    { Icon: FaChampagneGlasses, title: t.reservations.info2Title, text: t.reservations.info2Text },
    { Icon: FaBellConcierge, title: t.reservations.info3Title, text: t.reservations.info3Text },
  ];

  useEffect(() => {
    if (error) { errorRef.current?.focus({ preventScroll: true }); errorRef.current?.scrollIntoView({ block: "nearest" }); }
  }, [error]);

  const trapRef = useRef<HTMLInputElement>(null);
  const formStartedAt = useRef(0);
  useEffect(() => { formStartedAt.current = performance.now(); }, []);
  /** Christmas: reserve the places for 30 minutes and send the guest to Mollie. */
  const startChristmasCheckout = async () => {
    if (!Number.isInteger(guests) || guests < 1 || guests > CHRISTMAS_MAX_GUESTS) { setError(pick3(lang, `Online kun je voor 1 tot ${CHRISTMAS_MAX_GUESTS} gasten boeken. Bel ons voor een grotere groep.`, `Online booking is for 1 to ${CHRISTMAS_MAX_GUESTS} guests. Call us for a larger group.`, `Онлайн можно забронировать на 1–${CHRISTMAS_MAX_GUESTS} гостей. Для большей группы позвоните нам.`)); return; }
    reservationBusy.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/christmas/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        guestName: name.trim(), email: email.trim(), phone: phone.trim(), date, time, guests, note: note.trim() || undefined, lang,
        expectedPriceCents: CHRISTMAS_PRICE_CENTS, trap: trapRef.current?.value || undefined, elapsedMs: Math.round(performance.now() - formStartedAt.current),
      }) });
      const data = await res.json().catch(() => null) as { checkoutUrl?: string; error?: string } | null;
      if (res.ok && data?.checkoutUrl) { window.location.assign(data.checkoutUrl); return; }
      const messages: Record<string, string> = {
        soldOut: pick3(lang, "Er zijn niet genoeg plaatsen meer op deze avond. Kies de andere kerstavond of minder gasten, of bel ons.", "There are not enough places left that evening. Choose the other Christmas evening or fewer guests, or call us.", "На этот вечер недостаточно мест. Выберите другой вечер или меньше гостей, или позвоните нам."),
        invalidInput: pick3(lang, "Controleer je naam, e-mail en telefoonnummer.", "Please check your name, email and phone number.", "Проверьте имя, e-mail и телефон."),
        invalidSlot: t.reservations.errorInvalidSlot, pastDate: t.reservations.errorPastDate,
        paymentUnavailable: pick3(lang, "Online betalen lukt nu even niet. Probeer het later opnieuw of bel ons.", "Online payment is not available right now. Please try again later or call us.", "Онлайн-оплата сейчас недоступна. Попробуйте позже или позвоните нам."),
      };
      setError(messages[data?.error ?? ""] ?? t.reservations.errorGeneric);
    } catch { setError(t.reservations.errorGeneric); }
    finally { reservationBusy.current = false; setSubmitting(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reservationBusy.current) return;
    setError(null);
    if (!name.trim() || !phone.trim() || !email.trim() || !date || !time) { setError(t.reservations.errorFillFields); return; }
    if (isClosedDay || !availableSlots.includes(time)) { setError(t.reservations.errorInvalidSlot); return; }
    if (christmasSelected && christmasPlan === "pay") { await startChristmasCheckout(); return; }
    if (christmasSelected && (!Number.isInteger(guests) || guests < 1 || guests > CHRISTMAS_MAX_GUESTS)) { setError(pick3(lang, `Online kun je voor 1 tot ${CHRISTMAS_MAX_GUESTS} gasten boeken. Bel ons voor een grotere groep.`, `Online booking is for 1 to ${CHRISTMAS_MAX_GUESTS} guests. Call us for a larger group.`, `Онлайн можно забронировать на 1–${CHRISTMAS_MAX_GUESTS} гостей. Для большей группы позвоните нам.`)); return; }
    if (!Number.isInteger(guests) || guests < 1 || guests > 40) { setError(pick3(lang, "Kies 1 tot 40 gasten. Bel ons voor een grotere groep.", "Choose 1 to 40 guests. Call us for a larger group.", "Выберите от 1 до 40 гостей. Для большей группы позвоните нам.")); return; }
    reservationBusy.current = true;
    setSubmitting(true);
    try {
      const result = await createReservation({ guestName: name, email: email.trim(), phone, date, time, guests, occasion: christmasSelected ? CHRISTMAS_LATER_OCCASION : occasion || undefined, note: note.trim() || undefined, lang, trap: trapRef.current?.value || undefined, elapsedMs: Math.round(performance.now() - formStartedAt.current) });
      if (result.ok && result.reservation) { setDone(result.reservation); setNote(""); return; }
      const messages: Record<string, string> = { fillFields: t.reservations.errorFillFields, invalidSlot: t.reservations.errorInvalidSlot, pastDate: t.reservations.errorPastDate,
        soldOut: pick3(lang, "Er zijn niet genoeg plaatsen meer op deze avond. Kies de andere kerstavond of minder gasten, of bel ons.", "There are not enough places left that evening. Choose the other Christmas evening or fewer guests, or call us.", "На этот вечер недостаточно мест. Выберите другой вечер или меньше гостей, или позвоните нам."),
        prepaymentRequired: pick3(lang, "Kies hierboven hoe je wilt reserveren voor kerst.", "Choose above how you want to book for Christmas.", "Выберите выше способ бронирования на Рождество.") };
      setError(messages[result.error ?? ""] ?? t.reservations.errorGeneric);
    } catch { setError(t.reservations.errorGeneric); }
    finally { reservationBusy.current = false; setSubmitting(false); }
  };

  const dateLocale = pick3(lang, "nl-NL", "en-GB", "ru-RU");
  const fmtDate = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(dateLocale, { timeZone: "Europe/Amsterdam", weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const sendReview = async (reservationId: string) => {
    if (reviewLock.current) return;
    reviewLock.current = true; setReviewBusy(true); setActionError("");
    try {
      const result = await addReservationReview({ reservationId, rating: reviewRating, text: reviewText });
      if (!result.ok) { setActionError(t.reservations.errorGeneric); return; }
      setReviewingId(null); setReviewText(""); setReviewRating(5);
    } finally { reviewLock.current = false; setReviewBusy(false); }
  };
  const confirmCancellation = async () => {
    if (!cancelTarget || cancelLock.current) return;
    cancelLock.current = true; setCancelBusy(true); setActionError("");
    try { const result = await cancelReservation(cancelTarget.id); if (result.ok) setCancelTarget(null); else setActionError(t.reservations.errorGeneric); }
    finally { cancelLock.current = false; setCancelBusy(false); }
  };

  return (
    <div ref={cinematicRootRef} data-reservation-page className={`${styles.page} page-stage overflow-hidden`}>
      {/* Heading - candlelit evening hero, intentionally darker & moodier than the homepage */}
      <section className={`${styles.hero} reservation-hero-strip relative overflow-hidden`}>
        <div className="reservation-hero-copy relative">
          <span className="lux-overline">{t.reservations.overline}</span>
          <h1 className="font-display mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
            <span className="ember-text">{t.reservations.title}</span><span className="sr-only"> — {pick3(lang, "Amsterdam-Noord", "Amsterdam-Noord", "Амстердам-Норд")}</span>
          </h1>
          <p className="mt-4 text-base leading-8">{t.reservations.subtitle}</p>
          <p className="reservation-hero-hours"><FaClock aria-hidden="true" /> {t.reservations.hoursNote}</p>
        </div>
        {/* A real, framed photograph beside the text on wider screens; phones go straight to the form. */}
        <figure className="reservation-hero-photo shah-frame" aria-hidden="true">
          <RestaurantPhoto src="/brand/shah-dining-v1.webp" alt="" fill sizes="(max-width: 899px) 1px, 40vw" loading="eager" />
        </figure>
      </section>

      <section data-reservation-booking className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        {/* Booking form */}
        <div data-reservation-form-column className="min-w-0">
          <div data-reservation-form-panel className="premium-panel ember-border frame-ornate lux-sweep texture-linen rounded-[2rem] p-6 sm:p-8">
            {done ? (
              <div className="flex flex-col items-center py-8 text-center">
                <span className="animate-pop grid h-16 w-16 place-items-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-2xl text-emerald-600 dark:text-emerald-400">
                  <FaCalendarCheck />
                </span>
                <h2 ref={successRef} tabIndex={-1} className="font-display mt-5 text-2xl font-semibold text-slate-900 dark:text-white">
                  {t.reservations.successTitle}
                </h2>
                <p className="mt-3 max-w-md text-sm leading-7 text-slate-600 dark:text-slate-300">{t.reservations.successText}</p>
                {/* Reservation "ticket" with a torn scalloped edge */}
                <div className="ticket-edge mt-6 w-full max-w-sm rounded-t-2xl border border-emerald-500/25 bg-gradient-to-b from-emerald-500/10 to-slate-50/80 p-5 pb-8 text-left shadow-lg shadow-emerald-900/10 dark:to-white/5">
                  <div className="flex items-center justify-between">
                    <p className="lux-overline text-[0.6rem] text-emerald-600 dark:text-emerald-400">RSV-{done.reservationNumber}</p>
                    <span className="ornament-gem" aria-hidden />
                  </div>
                  {done.occasion === CHRISTMAS_OCCASION && <p className="mt-2 inline-block rounded-full bg-amber-500 px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-white">{christmasLabel}</p>}
                  <p className="font-display mt-2 text-lg font-bold text-slate-900 dark:text-white">{fmtDate(done.date)}</p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {done.time} · {done.guests} {t.reservations.guestsSuffix}
                  </p>
                  <div className="gold-rule mt-4" />
                  <p className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <FaLocationDot className="text-emerald-500" /> Klaprozenweg 36a, Amsterdam
                  </p>
                </div>
                {done.email && (
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    {t.reservations.successEmailNote} <span className="font-semibold">{done.email}</span>
                  </p>
                )}
                <button type="button" onClick={() => downloadReservationCalendar(done)} className="mt-5 min-h-11 rounded-full border px-5 py-3 text-sm font-semibold">{pick3(lang, "Toevoegen aan agenda", "Add to calendar", "Добавить в календарь")}</button>
                <button
                  onClick={() => setDone(null)}
                  className="btn-ember btn-shine mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white"
                >
                  {t.reservations.makeAnother}
                </button>
              </div>
            ) : (
              <form aria-describedby={error ? "reservation-error" : undefined} onSubmit={submit} className="form-lux" aria-busy={submitting}>
                {/* Spam trap: invisible to people and assistive technology; bots that fill every field are refused. */}
                <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}><label>Leave empty<input ref={trapRef} type="text" name="shah_hp_field" tabIndex={-1} autoComplete="off" defaultValue="" /></label></div>
                <div className="ornament">
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">{t.reservations.formTitle}</h2>
                </div>

                {christmasUpcoming && (
                  <div data-christmas className={`mt-6 overflow-hidden rounded-2xl border ${christmasSelected ? "border-amber-500 bg-amber-400/15" : "border-amber-400/50 bg-amber-400/5"}`}>
                    {/* Thali photo: set CHRISTMAS_PHOTO in app/lib/christmas.ts once the picture is ready. */}
                    {CHRISTMAS_PHOTO && <figure className="relative aspect-[16/9] w-full"><RestaurantPhoto src={CHRISTMAS_PHOTO} alt={CHRISTMAS_TITLE} fill sizes="(max-width: 1023px) 100vw, 50vw" /></figure>}
                    <div className="p-4 sm:p-5">
                      <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        <FaGift aria-hidden="true" /> {pick3(lang, "Kerst · 24 en 25 december", "Christmas · 24 and 25 December", "Рождество · 24 и 25 декабря")}
                      </p>
                      <p className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-white">{CHRISTMAS_TITLE}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{pick3(lang,
                        "Een indrukwekkende culinaire beleving met bijna 20 gerechten: een feestelijke Thali vol authentieke Indiase specialiteiten, in een warme kerstsfeer met familie en vrienden.",
                        "An impressive culinary journey with almost 20 dishes: a festive Thali full of authentic Indian specialities, in a warm Christmas atmosphere with family and friends.",
                        "Впечатляющее гастрономическое путешествие почти из 20 блюд: праздничный тали с аутентичными индийскими блюдами в тёплой рождественской атмосфере.")}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {CHRISTMAS_DATES.filter(day => !nowLocal || day >= nowLocal.slice(0, 10)).map(day => {
                          const left = christmasSeats?.[day];
                          const full = left !== undefined && left <= 0;
                          return <button key={day} type="button" disabled={full} onClick={() => chooseChristmas(day)} aria-pressed={date === day}
                            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${date === day ? "btn-ember text-white" : "border border-amber-500/60 text-amber-800 dark:text-amber-200"}`}>
                            <FaCalendarCheck aria-hidden="true" /> {new Date(`${day}T12:00:00Z`).toLocaleDateString(pick3(lang, "nl-NL", "en-GB", "ru-RU"), { timeZone: "Europe/Amsterdam", weekday: "short", day: "numeric", month: "long" })}
                            {full ? ` · ${pick3(lang, "vol", "full", "мест нет")}` : left !== undefined && left <= 10 ? ` · ${pick3(lang, `nog ${left} plaatsen`, `${left} places left`, `осталось ${left}`)}` : ""}
                          </button>;
                        })}
                      </div>
                      {christmasSelected && <fieldset className="mt-5 grid gap-x-3 gap-y-5 sm:grid-cols-2">
                        <legend className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{pick3(lang, "Hoe wil je reserveren?", "How would you like to book?", "Как вы хотите забронировать?")}</legend>
                        {([
                          { value: "pay", label: pick3(lang, "Nu online betalen", "Pay online now", "Оплатить онлайн"), menu: `${CHRISTMAS_TITLE} + ${CHRISTMAS_DRINK}`, included: true,
                            badge: pick3(lang, "Incl. cocktail", "Incl. cocktail", "С коктейлем"),
                            points: [pick3(lang, "Cocktail inbegrepen", "Cocktail included", "Коктейль включён"), pick3(lang, "Tafel direct bevestigd", "Table confirmed at once", "Столик сразу подтверждён")] },
                          { value: "later", label: pick3(lang, "Nu reserveren, later betalen", "Book now, pay later", "Бронь сейчас, оплата позже"), menu: CHRISTMAS_TITLE, included: false,
                            badge: "",
                            points: [pick3(lang, "Betalen in het restaurant", "Pay in the restaurant", "Оплата в ресторане"), pick3(lang, "Drankjes niet inbegrepen", "Drinks not included", "Напитки не включены")] },
                        ] as const).map(({ value, label, menu, badge, points, included }) => (
                          <label key={value} data-christmas-plan={value} className={`relative flex min-w-0 cursor-pointer gap-3 rounded-xl border p-4 text-sm transition ${christmasPlan === value ? "border-amber-500 bg-white shadow-md dark:bg-white/10" : "border-slate-200 bg-white/60 dark:border-white/10 dark:bg-white/5"}`}>
                            {/* The badge sits on the card's top edge, so it never pushes the title onto a second line. */}
                            {badge && <span data-christmas-badge className="absolute -top-2.5 right-3 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-500 px-2.5 py-1 text-[0.65rem] font-bold uppercase leading-none tracking-wide text-white shadow-sm"><span aria-hidden="true">🍸</span>{badge}</span>}
                            <input type="radio" name="christmas-plan" value={value} checked={christmasPlan === value} onChange={() => setChristmasPlan(value)} className="accent-amber-600" />
                            <span className="flex min-w-0 flex-1 flex-col">
                              <strong className="block text-balance text-[0.95rem] leading-snug text-slate-900 dark:text-white">{label}</strong>
                              <span className="mt-1 block leading-snug text-slate-700 dark:text-slate-200">{menu}</span>
                              {/* Price and points sit at the bottom, so both cards line up when a title or menu takes two lines. */}
                              <span className="mt-auto block whitespace-nowrap pt-3 text-base font-bold leading-none text-amber-700 dark:text-amber-300">{christmasEuro(CHRISTMAS_PRICE_CENTS)} <span className="text-xs font-semibold">{pick3(lang, "p.p.", "pp", "с человека")}</span></span>
                              <span className="mt-3 grid gap-1.5 border-t border-slate-200 pt-3 text-xs leading-snug text-slate-600 dark:border-white/10 dark:text-slate-300">
                                {points.map(point => <span key={point} className="flex items-start gap-2"><FaCheck aria-hidden="true" className={`mt-0.5 shrink-0 text-[0.7rem] ${included ? "text-amber-500" : "text-slate-400"}`} />{point}</span>)}
                              </span>
                            </span>
                          </label>
                        ))}
                      </fieldset>}
                    </div>
                  </div>
                )}

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {/* Date */}
                  <label className="block min-w-0">
                    <span className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <FaCalendarCheck className="text-emerald-500" /> {t.reservations.date} *
                      {/* Shown from tablet width up: on a phone it pushed the "Date *" label onto two lines. */}
                      {christmasSelected && <span className="hidden whitespace-nowrap rounded-full bg-amber-500 px-2 py-0.5 text-[0.65rem] tracking-wide text-white sm:inline-block">{christmasLabel}</span>}
                    </span>
                    <input
                      type="date"
                      required
                      min={nowLocal.slice(0, 10) || undefined}
                      value={date}
                      onChange={(e) => { setDate(e.target.value); setTime(""); if (isChristmasDate(e.target.value)) setOccasion(""); }}
                      className="block w-full min-w-0 max-w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition [-webkit-appearance:none] focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white dark:[color-scheme:dark]"
                    />
                  </label>

                  {/* Time */}
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <FaClock className="text-emerald-500" /> {t.reservations.time} *
                    </span>
                    <select
                      disabled={!date || availableSlots.length === 0}
                      aria-describedby="reservation-availability"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                    >
                      <option value="" disabled>
                        --:--
                      </option>
                      {availableSlots.map((s) => (
                        <option key={s} value={s} className="dark:bg-[#170d04]">
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <p id="reservation-availability" role="status" className="mt-3 text-sm text-slate-600 dark:text-slate-300">{isClosedDay ? (pick3(lang, "Op maandag zijn we gesloten. Kies dinsdag tot en met zondag.", "We are closed on Mondays. Choose Tuesday through Sunday.", "По понедельникам мы закрыты. Выберите день со вторника по воскресенье.")) : date && !availableSlots.length ? (pick3(lang, "Er zijn vandaag geen aankomsttijden meer. Kies een andere datum.", "There are no arrival times left today. Choose another date.", "На сегодня свободного времени не осталось. Выберите другую дату.")) : (pick3(lang, "Alle tijden zijn lokale tijden in Amsterdam.", "All times are local to Amsterdam.", "Всё время указано по Амстердаму."))}</p>
                {/* Guests */}
                <div className="mt-4">
                  <span className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <FaUserGroup className="text-emerald-500" /> {t.reservations.guests} *
                  </span>
                  <div data-reservation-guests className="flex flex-wrap items-center gap-2">
                    {[2, 3, 4, 5, 6, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGuests(n)}
                        aria-pressed={guests === n}
                        className={`h-11 w-11 rounded-full border text-sm font-bold transition duration-200 hover:-translate-y-0.5 ${
                          guests === n
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 shadow-md shadow-emerald-600/15 dark:text-emerald-300"
                            : "border-slate-200 bg-white text-slate-500 hover:border-emerald-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={christmasSelected ? CHRISTMAS_MAX_GUESTS : 40} required step={1} inputMode="numeric"
                      value={guests || ""}
                      onChange={e => setGuests(Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : 0)}
                      aria-label={t.reservations.guests}
                      className="h-10 w-20 rounded-full border border-slate-200 bg-white px-4 text-center text-sm font-bold text-slate-900 outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                    />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{t.reservations.largeGroupNote} <a href="tel:+31203412995" className="inline-flex min-h-11 items-center font-semibold underline">+31 20 341 2995</a></p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {/* Name */}
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <FaUser className="text-emerald-500" /> {t.reservations.name} *
                    </span>
                    <input maxLength={100}
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                    />
                  </label>

                  {/* Phone */}
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <FaPhone className="text-emerald-500" /> {t.reservations.phone} *
                    </span>
                    <input inputMode="tel" maxLength={30}
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="+31 6 …"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                    />
                  </label>
                </div>

                {/* Email */}
                <label className="mt-4 block">
                  <span className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <FaEnvelope className="text-emerald-500" /> {t.reservations.email} *
                  </span>
                  <input required maxLength={254} inputMode="email" autoCapitalize="none" spellCheck={false}
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                  />
                  <span className="mt-1 block text-xs text-slate-400 dark:text-slate-500">{t.reservations.emailHint}</span>
                </label>

                {/* Occasion (Christmas books the Christmas menu itself) */}
                {!christmasSelected && <div className="mt-4">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t.reservations.occasion}
                  </span>
                  <div data-reservation-occasions className="flex flex-wrap gap-2">
                    {OCCASIONS.map((o) => (
                      <button
                        key={o || "none"}
                        type="button"
                        onClick={() => setOccasion(o)}
                        aria-pressed={occasion === o}
                        className={`rounded-full border px-4 py-2 text-xs font-semibold transition duration-200 hover:-translate-y-0.5 ${
                          occasion === o
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 shadow-md shadow-emerald-600/10 dark:text-emerald-300"
                            : "border-slate-200 bg-white text-slate-500 hover:border-emerald-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
                        }`}
                      >
                        {occasionLabels[o]}
                      </button>
                    ))}
                  </div>
                </div>}

                {/* Note */}
                <label className="mt-4 block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t.reservations.note}
                  </span>
                  <textarea
                    rows={3}
                    maxLength={500}
                    placeholder={t.reservations.notePlaceholder}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                  />
                </label>

                <p className="mt-1 text-right text-xs text-slate-500" aria-live="off">{note.length}/500</p>
                {date && time && availableSlots.includes(time) && <output className="mt-4 block rounded-xl border border-emerald-500/20 p-4 text-sm" aria-live="polite">{fmtDate(date)} · {time} · {guests || "—"} {t.reservations.guestsSuffix}{christmasSelected && <><br /><strong>{christmasPlan === "pay" ? `${CHRISTMAS_TITLE} + ${CHRISTMAS_DRINK}` : CHRISTMAS_TITLE}: {guests || "—"} × {christmasEuro(CHRISTMAS_PRICE_CENTS)} = {christmasEuro(christmasTotal)}</strong><br /><span className="text-xs">{christmasPlan === "pay"
                  ? pick3(lang, "Je tafel is gereserveerd zodra de online betaling binnen is (iDEAL, kaart e.a. via Mollie).", "Your table is booked as soon as the online payment is in (iDEAL, card and more via Mollie).", "Столик бронируется после онлайн-оплаты (iDEAL, карта и др. через Mollie).")
                  : pick3(lang, "Je betaalt in het restaurant. Drankjes zijn niet inbegrepen.", "You pay in the restaurant. Drinks are not included.", "Оплата в ресторане. Напитки не включены.")}</span></>}</output>}
                {error && (
                  <p id="reservation-error" ref={errorRef} tabIndex={-1} role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  aria-busy={submitting}
                  disabled={submitting || isClosedDay || availableSlots.length === 0 || christmasSoldOut}
                  className="btn-ember btn-shine mt-6 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FaCalendarCheck />
                  {submitting ? t.reservations.submitting : christmasSelected && christmasPlan === "pay" ? `${pick3(lang, "Betaal", "Pay", "Оплатить")} ${christmasEuro(christmasTotal)} ${pick3(lang, "en bevestig", "and confirm", "и подтвердить")}` : t.reservations.submit}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right column: info + my reservations */}
        <div data-reservation-practical className="min-w-0 space-y-6">
          {/* Good to know */}
          <div className={`${styles.info} premium-panel ember-border relative overflow-hidden rounded-[2rem] p-7 sm:p-8`}>
            <div className="spice-dots pointer-events-none absolute inset-0 opacity-25" />
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 animate-float rounded-full bg-emerald-500/15 blur-3xl" />
            <span className="ember" style={{ left: "16%", animationDelay: "0.8s" }} aria-hidden />
            <span className="ember" style={{ left: "74%", animationDelay: "2.4s" }} aria-hidden />
            <span className="lux-overline relative text-emerald-300/90">{t.reservations.infoTitle}</span>
            <div data-reservation-info-cards className="relative mt-5 space-y-5">
              {infoCards.map(({ Icon, title, text }) => (
                <div key={title} className="flex gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
                    <Icon />
                  </span>
                  <div>
                    <p className="font-display text-sm font-bold">{title}</p>
                    <p className="mt-1 text-xs leading-6 text-stone-300">{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="relative mt-6 border-t border-white/10 pt-5 text-xs leading-6 text-stone-300">
              <p className="flex items-center gap-2">
                <FaLocationDot className="text-emerald-300" /> Klaprozenweg 36a, 1032 KL Amsterdam
              </p>
              <p className="mt-1.5 flex items-center gap-2">
                <FaPhone className="text-emerald-300" />
                <a href="tel:+31203412995" className="transition hover:text-emerald-300">+31 20 341 2995</a>
              </p>
            </div>
          </div>

          {/* My reservations */}
          <div data-personal-reservations aria-busy={!hydrated || catalogStatus === "loading"} className="premium-panel lux-sweep texture-linen rounded-[2rem] p-6 sm:p-7">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{t.reservations.myReservations}</h2>
            {actionError && !cancelTarget && <p role="alert" className="mt-3 text-sm text-red-600">{actionError}</p>}
            {!hydrated || catalogStatus === "loading" ? (
              <p role="status" className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">{pick3(lang, "Uw reserveringen laden…", "Loading your reservations…", "Загружаем ваши бронирования…")}</p>
            ) : catalogStatus === "error" ? (
              <div className="mt-3 text-sm leading-7"><p role="alert">{pick3(lang, "Uw reserveringen konden niet worden geladen.", "Your reservations could not be loaded.", "Не удалось загрузить ваши бронирования.")}</p><button type="button" onClick={() => void refresh()} className="min-h-12 font-semibold underline underline-offset-4">{pick3(lang, "Opnieuw proberen", "Try again", "Попробовать ещё раз")}</button></div>
            ) : !currentUser ? (
              <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
                {t.reservations.signInPrompt}{" "}
                <Link href="/account" className="font-semibold text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400">
                  {t.common.signIn} →
                </Link>
              </p>
            ) : myReservations.length === 0 ? (
              <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">{t.reservations.noReservations}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {myReservations.map((r) => {
                  const meta = statusMeta[r.status];
                  const isUpcoming = !!nowLocal && `${r.date}T${r.time}` > nowLocal && (r.status === "pending" || r.status === "confirmed");
                  // Reviewable when confirmed AND already took place (past date, or today after the seating time).
                  const slot = `${r.date}T${r.time}:00`;
                  const isReviewable = r.status === "confirmed" && !!nowLocal && slot < nowLocal;
                  const existingReview = reviewsByReservationId.get(r.id);
                  return (
                    <li key={r.id} className="magnetic-card rounded-2xl border border-emerald-500/15 bg-white/55 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">{fmtDate(r.date)}</p>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide ${meta.cls}`}>
                          <meta.Icon /> {meta.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        RSV-{r.reservationNumber} · {r.time} · {r.guests} {t.reservations.guestsSuffix}
                        {r.occasion ? ` · ${occasionLabels[r.occasion] ?? r.occasion}` : ""}
                      </p>
                      {isUpcoming && (
                        <button
                          type="button" onClick={() => { setCancelTarget(r); setActionError(""); }}
                          className="mt-2.5 text-xs font-semibold text-red-500 underline-offset-4 transition hover:underline"
                        >
                          {t.reservations.cancelBooking}
                        </button>
                      )}

                      {/* Existing review shown as read-only */}
                      {existingReview && (
                        <div className="mt-3 rounded-xl bg-emerald-500/5 p-3 dark:bg-emerald-400/10">
                          <div className="flex items-center gap-2">
                            <span className="flex text-amber-400">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <FaStar key={s} className={`text-xs ${s <= existingReview.rating ? "" : "opacity-25"}`} />
                              ))}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                              ✓ {t.reviews.verifiedVisit}
                            </span>
                          </div>
                          {existingReview.text && (
                            <p className="mt-1.5 text-xs leading-6 text-slate-600 dark:text-slate-300">{existingReview.text}</p>
                          )}
                        </div>
                      )}

                      {/* Review form for a completed, confirmed visit */}
                      {isReviewable && !existingReview && reviewingId !== r.id && (
                        <button
                          onClick={() => {
                            setReviewingId(r.id); setActionError("");
                            setReviewRating(5);
                            setReviewText("");
                          }}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-400/20 dark:text-amber-300"
                        >
                          <FaStar /> {t.reviews.leaveReview}
                        </button>
                      )}
                      {isReviewable && !existingReview && reviewingId === r.id && (
                        <div className="mt-3 space-y-2 rounded-xl border border-amber-300/40 bg-amber-400/5 p-3">
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.reviews.yourRating}</p>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setReviewRating(s)} aria-pressed={reviewRating === s}
                                className={`text-2xl transition hover:scale-110 ${
                                  s <= reviewRating ? "text-amber-400" : "text-slate-300 dark:text-slate-600"
                                }`}
                                aria-label={`${s}/5`}
                              >
                                <FaStar />
                              </button>
                            ))}
                          </div>
                          <textarea aria-label={pick3(lang, "Je ervaring", "Your experience", "Ваши впечатления")}
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                            placeholder={t.reviews.reservationPlaceholder}
                            rows={3}
                            maxLength={500}
                            className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void sendReview(r.id)} disabled={reviewBusy} aria-busy={reviewBusy}
                              className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                            >
                              {t.reviews.submit}
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewingId(null)}
                              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 transition hover:text-slate-700 dark:border-white/10 dark:text-slate-400"
                            >
                              {t.common.cancel}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Location - warm directions panel + framed map */}
      <section data-reservation-location className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="reservation-location relative overflow-hidden rounded-[2rem] text-white">
          <div className="reservation-location__glow reservation-location__glow--left" />
          <div className="reservation-location__glow reservation-location__glow--right" />
          <div className="spice-dots pointer-events-none absolute inset-0 opacity-20" />
          <span className="ember" style={{ left: "12%", animationDelay: "0.6s" }} aria-hidden />
          <span className="ember" style={{ left: "38%", animationDelay: "2.2s" }} aria-hidden />

          <div className="relative grid gap-8 p-5 sm:p-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-8 lg:p-10">
            <div className="reservation-location__info">
              <span className="lux-overline inline-flex items-center gap-3 text-[#f7c878]">
                <span className="h-px w-8 bg-[#d97e26]/70" /> <span className="ornament-gem" aria-hidden /> {t.reservations.location || "Our Location"}
              </span>
              <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                <span className="ember-text">Klaprozenweg 36a</span>
                <span className="mt-1 block text-lg font-medium text-stone-300 sm:text-xl">1032 KL Amsterdam</span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-stone-300">{t.reservations.locationSubtitle}</p>
              <details className="reservation-arrival-details"><summary>{pick3(lang, "Plan uw bezoek", "Plan your visit", "Спланируйте визит")}</summary><ArrivalInfo />

              <div className="reservation-location__route-grid mt-6">
                <span>{pick3(lang, "Auto", "Car", "Машина")}</span>
                <span>{pick3(lang, "Fiets", "Bike", "Велосипед")}</span>
                <span>{pick3(lang, "Openbaar vervoer", "Public transport", "Общественный транспорт")}</span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <a href="tel:+31203412995" className="reservation-contact-card group">
                  <span className="reservation-contact-card__icon"><FaPhone /></span>
                  <span>
                    <span className="block text-[0.68rem] font-bold uppercase tracking-[0.22em] text-stone-400">{pick3(lang, "Bel ons", "Call us", "Позвонить нам")}</span>
                    <span className="mt-1 block font-semibold tracking-wide transition group-hover:text-[#f7c878]">+31 20 341 2995</span>
                  </span>
                </a>
                <div className="reservation-contact-card">
                  <span className="reservation-contact-card__icon"><FaClock /></span>
                  <span>
                    <span className="block text-[0.68rem] font-bold uppercase tracking-[0.22em] text-stone-400">{t.hours.title}</span>
                    <span className="mt-1 block leading-6 text-stone-300">{t.reservations.hoursNote}</span>
                  </span>
                </div>
              </div>

              <div className="reservation-arrival-note mt-6">
                <span className="reservation-arrival-note__dot" aria-hidden />
                <span>{pick3(lang, "U vindt ons aan de Klaprozenweg 36a in Amsterdam-Noord.", "Find us at Klaprozenweg 36a in Amsterdam-Noord.", "Мы находимся по адресу Klaprozenweg 36a в Амстердам-Норд.")}</span>
              </div>
              </details>
            </div>

            <div className="reservation-map-shell">
              <div className="reservation-map-toolbar">
                <span className="inline-flex items-center gap-2"><FaLocationDot /> Klaprozenweg 36a</span>
                <a
                  href="https://www.google.com/maps/dir/?api=1&destination=Klaprozenweg+36a,+1032+KL+Amsterdam"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ember btn-shine inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white"
                >
                  {t.reservations.getDirections}
                </a>
              </div>
              <div className="reservation-map-frame">
                <LocationMap />
                <div className="reservation-map-pin-card" aria-hidden>
                  <span><FaLocationDot /></span>
                  <strong>Shah Restaurant</strong>
                  <small>Klaprozenweg 36a</small>
                </div>
              </div>
              <div className="reservation-map-caption">
                <span>{pick3(lang, "Amsterdam-Noord", "Amsterdam-Noord", "Амстердам-Норд")}</span>
                <span>15:00 - 22:00</span>
                <span>{t.hours.tueSun}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      {cancelTarget && <HomeDialog titleId="cancel-reservation-title" closeLabel={pick3(lang, "Sluiten", "Close", "Закрыть")} onClose={() => { if (!cancelLock.current) setCancelTarget(null); }}>
        <h2 id="cancel-reservation-title" className="text-2xl font-bold">{pick3(lang, "Reservering annuleren?", "Cancel reservation?", "Отменить бронирование?")}</h2>
        <p className="mt-4">RSV-{cancelTarget.reservationNumber} · {fmtDate(cancelTarget.date)} · {cancelTarget.time}</p>
        {actionError && <p role="alert" className="mt-4 text-red-600">{actionError}</p>}
        <div className="mt-6 flex flex-wrap gap-3"><button type="button" disabled={cancelBusy} onClick={() => setCancelTarget(null)} className="min-h-11 rounded-full border px-5 py-3">{pick3(lang, "Reservering behouden", "Keep reservation", "Оставить бронирование")}</button><button type="button" disabled={cancelBusy} aria-busy={cancelBusy} onClick={() => void confirmCancellation()} className="min-h-11 rounded-full bg-red-600 px-5 py-3 text-white">{cancelBusy ? "…" : t.reservations.cancelBooking}</button></div>
      </HomeDialog>}

    </div>
  );
}
