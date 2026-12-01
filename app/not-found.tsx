"use client";
import Link from "next/link";
import { pick3 } from "./lib/locale";
import { useLang } from "./providers";
export default function NotFound() {
  const { lang } = useLang();
  return <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
    <p className="text-sm font-bold tracking-widest text-emerald-600">SHAH RESTAURANT</p>
    <h1 className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">{pick3(lang, "Pagina niet gevonden", "Page not found", "Страница не найдена")}</h1>
    <p className="mt-3 text-slate-600 dark:text-slate-300">{pick3(lang, "Deze pagina bestaat niet meer. Bekijk ons menu of ga naar de startpagina.", "This page is no longer available. Explore our menu or return to the home page.", "Этой страницы больше нет. Посмотрите наше меню или вернитесь на главную.")}</p>
    <div className="mt-7 flex flex-wrap justify-center gap-4"><Link href={pick3(lang, "/", "/en", "/ru")} className="rounded-full border px-6 py-3 font-semibold">{pick3(lang, "Naar home", "Home", "На главную")}</Link><Link href={pick3(lang, "/menukaart", "/en/menu", "/ru/menu")} className="rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white">{pick3(lang, "Bekijk het menu", "View the menu", "Смотреть меню")}</Link></div>
  </section>;
}
