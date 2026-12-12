import { CHRISTMAS_DRINK, CHRISTMAS_PRICE_CENTS, CHRISTMAS_TITLE, christmasEuro } from "../lib/christmas";
import { pick3 } from "../lib/locale";
import { useLang } from "../providers";
import { guestCount } from "./bookingChoices";
import styles from "./reservations.module.css";

export function focusBookingField(id: string) {
  const field = document.getElementById(id);
  field?.focus({ preventScroll: true });
  field?.scrollIntoView({ block: "center" });
}

type ReviewProps = {
  date: string;
  formattedDate: string;
  time: string;
  guests: number;
  occasion: string;
  plan?: "pay" | "later";
  unavailable: boolean;
};

export function BookingReview({ date, formattedDate, time, guests, occasion, plan, unavailable }: ReviewProps) {
  const { t, lang } = useLang();
  const amount = guests * CHRISTMAS_PRICE_CENTS;
  const online = plan === "pay";
  const edit = pick3(lang, "Wijzig", "Edit", "Изменить");
  const changeDate = pick3(lang, "Kies een datum", "Choose a date", "Выберите дату");
  const changeTime = pick3(lang, "Kies een tijd", "Choose a time", "Выберите время");
  const changeGuests = pick3(lang, "Kies het aantal", "Choose party size", "Укажите число гостей");
  const paidAt = online
    ? pick3(lang, "Nu online te betalen", "Due online now", "К оплате онлайн")
    : pick3(lang, "In het restaurant te betalen", "Due at the restaurant", "К оплате в ресторане");

  return <section className={styles.review} aria-labelledby="review-title" data-booking-review>
    <h3 id="review-title" className={styles.stage}><span aria-hidden="true">03</span>{pick3(lang, "Uw reservering", "Your reservation", "Ваше бронирование")}</h3>
    <output aria-live="polite" aria-atomic="true">
      <span className={styles.reviewRow}>
        <span>{t.reservations.date}</span>
        {date ? <time dateTime={date}>{formattedDate}</time> : <strong>{changeDate}</strong>}
      </span>
      <span className={styles.reviewRow}>
        <span>{t.reservations.time}</span>
        {unavailable ? <strong>{pick3(lang, "Niet beschikbaar", "Unavailable", "Недоступно")}</strong>
          : time ? <time dateTime={time}>{time} · Amsterdam</time> : <strong>{changeTime}</strong>}
      </span>
      <span className={styles.reviewRow}>
        <span>{t.reservations.guests}</span>
        <strong>{guests ? guestCount(lang, guests) : changeGuests}</strong>
      </span>
      {occasion && <span className={styles.reviewDetail}>{occasion}</span>}
      {plan && !unavailable && guests > 0 && <span className={styles.bill}>
        <strong>{CHRISTMAS_TITLE}{online ? ` + ${CHRISTMAS_DRINK}` : ""}</strong>
        <span>{guests} × {christmasEuro(CHRISTMAS_PRICE_CENTS)}</span>
        <span className={styles.total}><span>{paidAt}</span><b>{christmasEuro(amount)}</b></span>
        <span>{online
          ? pick3(lang, "Uw tafel is bevestigd na betaling via Mollie.", "Your table is confirmed after payment via Mollie.", "Столик будет подтверждён после оплаты через Mollie.")
          : pick3(lang, "Drankjes zijn niet inbegrepen.", "Drinks are not included.", "Напитки не включены.")}</span>
      </span>}
    </output>
    <div className={styles.reviewEdits} role="group" aria-label={edit}>
      <button type="button" onClick={() => focusBookingField("booking-date")}>{date ? pick3(lang, "Datum wijzigen", "Edit date", "Изменить дату") : changeDate}</button>
      {date && !unavailable && <button type="button" onClick={() => focusBookingField("booking-time")}>
        {time ? pick3(lang, "Tijd wijzigen", "Edit time", "Изменить время") : changeTime}
      </button>}
      <button type="button" onClick={() => focusBookingField("booking-guests")}>{guests ? pick3(lang, "Aantal wijzigen", "Edit party size", "Изменить число гостей") : changeGuests}</button>
      {plan && !unavailable && <button type="button" onClick={() => focusBookingField(`plan-${plan}`)}>
        {pick3(lang, "Betaalwijze wijzigen", "Change payment option", "Изменить способ оплаты")}
      </button>}
    </div>
  </section>;
}
