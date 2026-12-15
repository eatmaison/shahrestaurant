"use client";

import { ShahArrow } from "./ShahArrow";
import { useTransition } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useLang } from "../providers";
import { localePath, pick3 } from "../lib/locale";
import { DIRECTIONS, PHONE } from "./guestNavigation";
import styles from "./PageRecovery.module.css";

/** Keep essential navigation available even when a photo, API or booking page failed. */
export function PageRecovery({ retry }: { retry?: () => void }) {
  const { lang: preferred } = useLang();
  const path = usePathname() || "/";
  const lang = path.startsWith("/ru/") ? "ru" : path.startsWith("/en/") ? "en" : preferred;
  const t = (nl: string, en: string, ru: string) => pick3(lang, nl, en, ru);
  const [pending, start] = useTransition();
  const title = retry ? "error-title" : "not-found-title";
  return <section className={styles.panel} aria-labelledby={title} lang={lang}>
    <p className="shah-label">{!retry && "404 · "}Shah Restaurant</p>
    <h1 id={title}>{retry ? t("Laden lukt niet", "We couldn’t load this page", "Не удалось загрузить страницу")
      : t("Pagina niet gevonden", "Page not found", "Страница не найдена")}</h1>
    <p>{retry ? t("Net gereserveerd, besteld of betaald? Controleer uw bevestiging of bel ons voordat u het opnieuw doet.",
      "Just booked, ordered or paid? Check your confirmation or call us before submitting again.",
      "Уже забронировали столик, сделали заказ или оплатили? Проверьте подтверждение или позвоните нам перед повторной отправкой.")
      : t("De link is mogelijk verouderd. Kies hieronder waar u naartoe wilt.",
        "The link may be out of date. You can still book a table, see the menu or find us in Amsterdam-Noord.",
        "Возможно, ссылка устарела. Вы можете забронировать столик, посмотреть меню или построить маршрут до нас.")}</p>
    <div className={styles.actions}>
      {retry ? <button type="button" disabled={pending} onClick={() => start(retry)} aria-busy={pending}>
        {pending ? t("Laden…", "Loading…", "Загрузка…") : t("Opnieuw laden", "Reload page", "Загрузить снова")}
      </button> : <Link prefetch={false} href={localePath("/reservations", lang)}>{t("Tafel reserveren", "Book a table", "Забронировать столик")}</Link>}
      {retry ? <Link prefetch={false} href="/account">{t("Mijn account", "My account", "Мой профиль")}</Link>
        : <Link prefetch={false} href={localePath("/order", lang)}>{t("Bekijk het menu", "View the menu", "Смотреть меню")}</Link>}
      <Link prefetch={false} href={localePath("/", lang)}>{t("Naar home", "Home", "На главную")}</Link>
    </div>
    <div className={styles.contact}>
      <a href={PHONE}>{t("Bel Shah", "Call Shah", "Позвонить")} · +31 20 341 2995</a>
      <a href={DIRECTIONS} target="_blank" rel="noopener noreferrer">{t("Route", "Directions", "Маршрут")} · Klaprozenweg 36a <ShahArrow /></a>
    </div>
  </section>;
}
