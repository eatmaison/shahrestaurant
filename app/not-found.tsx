"use client";
import Link from "next/link";
import { pick3 } from "./lib/locale";
import { useLang } from "./providers";

/** Editorial 404: left-aligned type, hairline, one primary action (the menu) and a phone line. */
export default function NotFound() {
  const { lang } = useLang();
  return <section className="shah-state" aria-labelledby="not-found-title">
    <p className="shah-label">404 · Shah Restaurant</p>
    <h1 id="not-found-title">{pick3(lang, "Pagina niet gevonden", "Page not found", "Страница не найдена")}</h1>
    <p>{pick3(lang, "Deze pagina bestaat niet meer. Bekijk ons menu of ga naar de startpagina.", "This page is no longer available. Explore our menu or return to the home page.", "Этой страницы больше нет. Посмотрите наше меню или вернитесь на главную.")}</p>
    <div className="shah-state-actions">
      <Link href={pick3(lang, "/menukaart", "/en/menu", "/ru/menu")} className="shah-state-primary">{pick3(lang, "Bekijk het menu", "View the menu", "Смотреть меню")}</Link>
      <Link href={pick3(lang, "/", "/en", "/ru")} className="shah-state-link">{pick3(lang, "Naar home", "Home", "На главную")}</Link>
      <a href="tel:+31203412995" className="shah-state-link">+31 20 341 2995</a>
    </div>
  </section>;
}
