"use client";
import { useLang, useStore } from "../providers";
import { pick3 } from "../lib/locale";

export function CatalogFeedback({ hasSnapshot = false, initialOnly = false }: { hasSnapshot?: boolean; initialOnly?: boolean }) {
  const { lang } = useLang();
  const { catalogStatus: liveStatus, products, refresh } = useStore();
  const catalogStatus = initialOnly ? "loading" : liveStatus;
  if (catalogStatus === "ready" || (hasSnapshot && catalogStatus === "loading")) return <div data-catalog-feedback="ready" aria-hidden="true" className="my-3 min-h-12" />;
  return <div data-catalog-feedback={catalogStatus} role="status" className="my-3 flex min-h-12 flex-wrap items-center gap-3 rounded-xl border border-emerald-500/20 px-4 py-3 text-sm">
    <p>{catalogStatus === "loading" ? (pick3(lang, "Menukaart laden…", "Loading the menu…", "Загружаем меню…")) : (products.length || hasSnapshot) ? (pick3(lang, "De menukaart kon niet worden ververst.", "The menu could not be refreshed.", "Не удалось обновить меню.")) : (pick3(lang, "De menukaart kon niet worden geladen. Probeer opnieuw of bel ons.", "The menu could not be loaded. Try again or call us.", "Не удалось загрузить меню. Попробуйте ещё раз или позвоните нам."))}</p>
    {catalogStatus === "error" && <><button type="button" onClick={() => void refresh()} className="min-h-11 rounded-full border px-4 font-semibold">{pick3(lang, "Opnieuw proberen", "Try again", "Попробовать ещё раз")}</button><a href="tel:+31203412995" className="underline">+31 20 341 2995</a></>}
  </div>;
}
