"use client";

import { useEffect, useState } from "react";
import Link from "../../components/LocaleLink";
import { FaCalendarCheck, FaCircleXmark, FaHourglassHalf } from "../../components/icons/fa6";
import { useLang } from "../../providers";
import { pick3 } from "../../lib/locale";
import { CHRISTMAS_TITLE, christmasEuro, isChristmasDate } from "../../lib/christmas";
import type { ChristmasBookingView } from "../../lib/christmasStore";

/** Mollie sends the guest back here with #token=…; the table is confirmed only when the payment is paid. */
export default function ChristmasReturn() {
  const { lang } = useLang();
  const [booking, setBooking] = useState<ChristmasBookingView | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    if (!token) { queueMicrotask(() => setState("missing")); return; }
    let active = true; let timer: ReturnType<typeof setTimeout> | undefined; let checks = 0;
    const check = async () => {
      try {
        const res = await fetch("/api/christmas/booking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }), cache: "no-store" });
        if (!active) return;
        if (res.status === 404) { setState("missing"); return; }
        if (!res.ok) throw new Error("unavailable");
        const data = await res.json() as { booking: ChristmasBookingView };
        setBooking(data.booking); setState("ready");
        if (data.booking.status === "pending" && checks++ < 8) timer = setTimeout(() => void check(), 2000);
      } catch { if (active) setState("error"); }
    };
    void check();
    return () => { active = false; clearTimeout(timer); };
  }, [attempt]);

  const fmtDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(pick3(lang, "nl-NL", "en-GB", "ru-RU"), { timeZone: "Europe/Amsterdam", weekday: "long", day: "numeric", month: "long" });
  const paid = booking?.status === "confirmed";
  const failed = booking?.status === "failed";
  const waiting = state === "loading" || (state === "ready" && booking?.status === "pending");
  const unavailable = state === "missing" || state === "error";
  const retryHref = booking && isChristmasDate(booking.date) ? `/reservations?kerst=${booking.date}` : "/reservations";
  const Icon = paid ? FaCalendarCheck : failed || unavailable ? FaCircleXmark : FaHourglassHalf;

  return <section className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center" aria-busy={waiting}>
    <div role="status" aria-live="polite">
      <span aria-hidden="true" className={`mx-auto grid h-16 w-16 place-items-center rounded-full text-2xl ${paid ? "bg-emerald-500/15 text-emerald-600" : failed || unavailable ? "bg-red-500/10 text-red-500" : "bg-amber-500/10 text-amber-600"}`}><Icon /></span>
      <h1 className="font-display mt-6 text-2xl font-semibold text-slate-900 dark:text-white">
        {paid ? pick3(lang, "Je kersttafel is bevestigd!", "Your Christmas table is confirmed!", "Ваш рождественский столик подтверждён!")
          : failed ? pick3(lang, "De betaling is niet gelukt", "The payment did not go through", "Оплата не прошла")
          : unavailable ? pick3(lang, "Status tijdelijk niet beschikbaar", "Status temporarily unavailable", "Статус временно недоступен")
          : pick3(lang, "We wachten op je betaling…", "Waiting for your payment…", "Ожидаем оплату…")}
      </h1>
      <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
        {paid ? pick3(lang, `Bedankt! De bevestiging is verstuurd naar ${booking!.email}.`, `Thank you! The confirmation has been sent to ${booking!.email}.`, `Спасибо! Подтверждение отправлено на ${booking!.email}.`)
          : unavailable ? pick3(lang, "We kunnen de betaling niet controleren. Kijk in uw e-mail of bel ons voordat u opnieuw reserveert.", "We couldn’t verify your payment. Check your email or call us before booking again.", "Не удалось проверить оплату. Проверьте почту или позвоните нам, прежде чем бронировать снова.")
          : failed ? pick3(lang, "Er is geen tafel gereserveerd en er is niets afgeschreven. Probeer het opnieuw.", "No table has been booked and nothing was charged. Please try again.", "Столик не забронирован, деньги не списаны. Попробуйте ещё раз.")
          : pick3(lang, "Zodra Mollie de betaling bevestigt, staat je tafel vast. Dit duurt meestal een paar seconden.", "Your table is booked as soon as Mollie confirms the payment. This usually takes a few seconds.", "Столик будет забронирован, как только Mollie подтвердит оплату.")}
      </p>
    </div>
    {booking && <div className="mt-6 w-full max-w-sm rounded-2xl border border-amber-500/30 bg-amber-400/5 p-5 text-left text-sm">
      {booking.reservationNumber && <p className="lux-overline text-[0.6rem] text-emerald-600">{booking.reservationNumber}</p>}
      <p className="font-display mt-1 text-lg font-bold text-slate-900 dark:text-white">{CHRISTMAS_TITLE} + Christmas Cocktail</p>
      <p className="mt-1 text-slate-600 dark:text-slate-300">{fmtDate(booking.date)} · {booking.time} · {booking.guests} {pick3(lang, "gasten", "guests", "гостей")}</p>
      <p className="mt-1 font-semibold text-slate-900 dark:text-white">{christmasEuro(booking.totalCents)} {paid ? pick3(lang, "betaald", "paid", "оплачено") : ""}</p>
    </div>}
    <div className="mt-7 flex flex-wrap justify-center gap-3">
      {(state === "error" || (state === "ready" && booking?.status === "pending")) && <button type="button" onClick={() => { setState("loading"); setAttempt(value => value + 1); }} className="min-h-11 rounded-full border px-6 py-3 font-semibold">{pick3(lang, "Status opnieuw controleren", "Check status again", "Проверить ещё раз")}</button>}
      {failed && <Link href={retryHref} className="btn-ember min-h-11 rounded-full px-6 py-3 font-bold text-white">{pick3(lang, "Opnieuw proberen", "Try again", "Попробовать снова")}</Link>}
      <Link href="/" className="min-h-11 rounded-full border px-6 py-3 font-semibold">{pick3(lang, "Naar de homepage", "Back to the homepage", "На главную")}</Link>
    </div>
    <a href="tel:+31203412995" className="mt-6 text-sm underline">+31 20 341 2995</a>
  </section>;
}
