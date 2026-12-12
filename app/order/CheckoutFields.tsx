"use client";

import { useId, useState, type Dispatch, type SetStateAction } from "react";
import { pick3 } from "../lib/locale";
import { useLang } from "../providers";
import { postcodeFeedback, scheduleLabel, validConfirmationEmail, type CheckoutDraft, type ScheduleChoice } from "./checkoutReview";
import ui from "./Checkout.module.css";

type Props = {
  draft: CheckoutDraft;
  setDraft: Dispatch<SetStateAction<CheckoutDraft>>;
  signedIn: boolean;
  accountEmail?: string;
  pickup: boolean;
  choosePickup: () => void;
  company: boolean;
  scheduleType: ScheduleChoice;
  setScheduleType: (value: ScheduleChoice) => void;
  date: string;
  setDate: (value: string) => void;
  time: string;
  setTime: (value: string) => void;
  today: string;
  clearError: () => void;
};

export function CheckoutFields({
  draft, setDraft, signedIn, accountEmail, pickup, choosePickup, company, scheduleType,
  setScheduleType, date, setDate, time, setTime, today, clearError,
}: Props) {
  const { t, lang } = useLang();
  const id = useId();
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const touch = (field: string) => setVisited(prev => ({ ...prev, [field]: true }));
  const postcode = postcodeFeedback(draft.postcode);
  const email = accountEmail || draft.email;
  const labels = {
    name: t.order.name,
    email: pick3(lang, "E-mailadres voor de bevestiging", "Order confirmation email", "Эл. почта для подтверждения заказа"),
    phone: t.order.phone,
    postcode: t.order.postcode,
    address: t.order.address,
  };
  const hints = {
    name: "",
    phone: "",
    email: signedIn ? pick3(lang, "E-mailadres van je account", "Email linked to your account", "Адрес из вашего профиля") : "",
    postcode: postcode === "inside" ? t.order.inDeliveryArea : t.order.deliveryAreaNote,
    address: "",
  };

  function field(key: keyof typeof labels) {
    const value = key === "email" ? email : draft[key];
    const error = key === "postcode" && postcode === "outside" ? t.order.outsideArea
      : !visited[key] ? ""
      : !value.trim() ? pick3(lang, "Verplicht veld", "Required field", "Обязательное поле")
      : key === "postcode" && postcode === "incomplete" ? t.order.invalidPostcode
      : key === "email" && !validConfirmationEmail(value.trim()) ? pick3(lang, "Controleer je e-mailadres", "Check your email address", "Проверьте адрес эл. почты")
      : key === "phone" && value.length < 5 ? pick3(lang, "Minstens 5 tekens", "At least 5 characters", "Не менее 5 символов")
      : "";
    const fieldId = id + "-" + key;
    return (
      <div className={ui.field}>
        <label htmlFor={fieldId}>{labels[key]} <span aria-hidden="true">*</span></label>
        <input id={fieldId} name={key} required value={value}
          onBlur={() => touch(key)} onInvalid={() => touch(key)}
          onChange={event => {
            const updated = event.target.value;
            clearError();
            setDraft(prev => ({ ...prev, [key]: updated }));
          }}
          aria-invalid={!!error || undefined} aria-describedby={fieldId + "-hint"}
          readOnly={key === "email" && signedIn}
          type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
          inputMode={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
          autoComplete={{ name: "name", phone: "tel", email: "email", postcode: "postal-code", address: "street-address" }[key]}
          autoCapitalize={key === "postcode" ? "characters" : key === "email" ? "none" : undefined}
          spellCheck={key === "email" || key === "postcode" ? false : undefined}
          minLength={key === "phone" ? 5 : undefined}
          maxLength={{ name: 100, email: 254, phone: 30, address: 300, postcode: 10 }[key]}
          placeholder={key === "postcode" ? t.order.postcodeHint : undefined}
          enterKeyHint="next" onKeyDown={event => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            const target = event.currentTarget;
            const controls = target.closest("[data-checkout-fields]")?.querySelectorAll<HTMLElement>(
              "input:not([readonly]), textarea, button[aria-pressed='true']"
            );
            if (!controls || target.readOnly) return;
            event.preventDefault();
            const next = controls[Array.from(controls).indexOf(target) + 1];
            if (target.reportValidity()) next?.focus();
          }} />
        <p id={fieldId + "-hint"} role="status" className={error ? ui.problem : undefined}>{error || hints[key]}</p>
        {key === "postcode" && postcode === "outside" && (
          <button type="button" className={ui.link} onClick={choosePickup}>{t.order.optionPickup}</button>
        )}
      </div>
    );
  }

  return (
    <div className={ui.form} data-checkout-fields>
      <fieldset>
        <legend>{pick3(lang, "Contactgegevens", "Contact details", "Контактные данные")}</legend>
        <p>* {pick3(lang, "Verplicht", "Required", "Обязательно")}</p>
        {field("name")}{field("email")}{field("phone")}
      </fieldset>
      {!pickup && (
        <fieldset>
          <legend>{t.order.deliveryDetails}</legend>
          {field("postcode")}{field("address")}
        </fieldset>
      )}
      {company && (
        <fieldset>
          <legend>{t.schedule.title}</legend>
          <div className={ui.options}>
            {(["asap", "once", "workdays"] as const).map(option => (
              <button key={option} type="button" aria-pressed={scheduleType === option}
                onClick={() => { clearError(); setScheduleType(option); }}>{t.schedule[option]}</button>
            ))}
          </div>
          {scheduleType !== "asap" && (
            <>
              <p>{pick3(lang, "Amsterdamse tijd", "Amsterdam local time", "Местное время Амстердама")}</p>
              {scheduleType === "once" && (
                <div className={ui.field}>
                  <label htmlFor={id + "-date"}>{t.schedule.date} *</label>
                  <input id={id + "-date"} type="date" name="date" min={today} value={date} required
                    onChange={event => { clearError(); setDate(event.target.value); }} />
                </div>
              )}
              <div className={ui.field}>
                <label htmlFor={id + "-time"}>{t.schedule.time} *</label>
                <input id={id + "-time"} type="time" name="time" value={time} required
                  onChange={event => { clearError(); setTime(event.target.value); }} />
              </div>
              <p role="status">{scheduleType === "once" ? date && scheduleLabel(date, lang) : t.schedule.workdays}
                {time && " · " + time}</p>
              {scheduleType === "workdays" && <p>{pickup ? pick3(lang, "Elke maandag tot en met vrijdag op het gekozen tijdstip.", "Every Monday to Friday at the chosen time.", "С понедельника по пятницу в выбранное время.") : t.schedule.workdaysNote}</p>}
            </>
          )}
        </fieldset>
      )}
      <div className={ui.field}>
        <label htmlFor={id + "-note"}>{t.order.note} · {pick3(lang, "optioneel", "optional", "необязательно")}</label>
        <textarea id={id + "-note"} name="note" maxLength={500} rows={2} value={draft.note}
          aria-describedby={id + "-length"} placeholder={pickup ? pick3(lang, "Bijvoorbeeld zonder koriander", "For example, no coriander", "Например, без кинзы") : t.order.notePlaceholder}
          onChange={event => {
            const note = event.target.value;
            setDraft(prev => ({ ...prev, note }));
          }} />
        <p id={id + "-length"} className="text-right">{draft.note.length} / 500</p>
      </div>
    </div>
  );
}
