"use client";

import { useMemo, useRef, useState } from "react";
import { FaArrowRight, FaHeart, FaXmark } from "./icons/fa6";
import { localePath, type SiteLocale } from "../lib/locale";
import type { Product } from "../lib/types";
import { categoryLabel } from "../lib/categoryLabels";
import Link from "./LocaleLink";
import css from "./DishIdeas.module.css";

const MAX_PICKS = 8;
const words = {
  en: {
    title: "Ideas for dinner", add: "Save for dinner", remove: "Remove from list",
    intro: "Choose the heart beside a dish to keep it on this page.",
    note: "One of each at menu prices. This temporary list is separate from your basket.",
    limit: "Eight dishes saved. Remove one to add another.", clear: "Clear list", undo: "Undo",
    copy: "Copy list", copied: "List copied", manual: "Select and copy the list", share: "Share",
    total: "Menu estimate", dish: "Open dish",
  },
  nl: {
    title: "Ideeën voor het diner", add: "Bewaar voor het diner", remove: "Verwijder uit de lijst",
    intro: "Tik op het hartje bij een gerecht om het op deze pagina te bewaren.",
    note: "Eén van elk tegen de menuprijs. Deze tijdelijke lijst staat los van uw winkelmand.",
    limit: "Acht gerechten bewaard. Verwijder er één om een ander toe te voegen.", clear: "Lijst wissen", undo: "Herstellen",
    copy: "Lijst kopiëren", copied: "Lijst gekopieerd", manual: "Selecteer en kopieer de lijst", share: "Delen",
    total: "Geschatte prijs", dish: "Bekijk gerecht",
  },
  ru: {
    title: "Идеи для ужина", add: "Сохранить для ужина", remove: "Убрать из списка",
    intro: "Нажмите на сердечко, чтобы сохранить блюдо на этой странице.",
    note: "Расчёт по одной порции каждого блюда по цене меню. Временный список хранится отдельно от корзины.",
    limit: "В списке восемь блюд. Уберите одно, чтобы добавить другое.", clear: "Очистить", undo: "Вернуть",
    copy: "Скопировать", copied: "Список скопирован", manual: "Выделите и скопируйте список", share: "Поделиться",
    total: "Примерная сумма", dish: "Открыть блюдо",
  },
};

export function useDishIdeas(menu: Product[]) {
  // Save just the order of the IDs for this visit. Always read current catalogue names and prices.
  const [ids, setIds] = useState<string[]>([]);
  const [previous, setPrevious] = useState<string[]>([]);
  const items = useMemo(() => ids.flatMap(id => {
    const product = menu.find(item => item.id === id);
    return product ? [product] : [];
  }), [ids, menu]);
  function toggle(id: string) {
    const active = items.map(item => item.id);
    if (active.includes(id)) {
      setPrevious(active);
      setIds(active.filter(key => key !== id));
    } else if (active.length < MAX_PICKS) {
      setPrevious([]);
      setIds([...active, id]);
    }
  }
  return {
    items, toggle, full: items.length >= MAX_PICKS, canUndo: previous.length > 0,
    undo: () => { setIds(previous); setPrevious([]); },
    clear: () => { setPrevious(ids); setIds([]); },
  };
}

interface Props { lang: SiteLocale; ideas: ReturnType<typeof useDishIdeas> }

export function SaveDish({ product, lang, ideas, long = false }: Props & { product: Product; long?: boolean }) {
  const active = ideas.items.some(item => item.id === product.id);
  const t = words[lang];
  const disabled = !active && ideas.full;
  const action = disabled ? t.limit : (active ? t.remove : t.add);
  return <button data-save-dish={product.id} className={css.save} type="button" aria-pressed={active}
    aria-label={action + " · " + product.name} title={action} aria-disabled={disabled}
    onClick={() => { if (!disabled) ideas.toggle(product.id); }}>
    <FaHeart aria-hidden="true" />{long && <span>{action}</span>}
  </button>;
}

function ShareIdeas({ title, text, lang }: { title: string; text: string; lang: SiteLocale }) {
  const [state, setState] = useState<"copied" | "manual" | "ready">("ready");
  const t = words[lang];
  async function copy() {
    try { await navigator.clipboard.writeText(text); setState("copied"); }
    catch { setState("manual"); }
  }
  async function share() {
    setState("ready");
    try { await navigator.share({ title, text }); }
    catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setState("manual");
    }
  }
  return <>
    <div className={css.share}>
      <button type="button" onClick={copy}>{t.copy}</button>
      {typeof navigator !== "undefined" && typeof navigator.share === "function" &&
        <button type="button" onClick={share}>{t.share}</button>}
      <span role="status">{state === "copied" ? t.copied : state === "manual" ? t.manual : ""}</span>
    </div>
    {state === "manual" && <textarea readOnly aria-label={t.manual} rows={4} value={text}
      onFocus={event => event.currentTarget.select()} />}
  </>;
}

export function DishIdeas({ lang, ideas, currency }: Props & { currency: Intl.NumberFormat }) {
  const t = words[lang];
  const summary = useRef<HTMLElement>(null);
  const total = currency.format(ideas.items.reduce((cents, item) => cents + Math.round(item.price * 100), 0) / 100);
  const heading = "Shah Restaurant · " + t.title;
  const text = [
    heading,
    ...ideas.items.map(product => product.name.replace(/[\r\n]/g, " ") + " · " + currency.format(product.price)
      + "\nhttps://shahrestaurant.nl" + localePath("/order", lang) + "?dish=" + encodeURIComponent(product.id)),
    t.total + " · " + total, t.note.split(". ")[0] + ".",
  ].join("\n\n");
  return <details data-dish-ideas className={css.list}>
    <summary ref={summary}>
      <FaHeart aria-hidden="true" />
      <span>{t.title} <small aria-live="polite">{ideas.items.length} / {MAX_PICKS}</small></span>
      {ideas.items.length > 0 && <strong>{total}</strong>}
    </summary>
    {ideas.items.length > 0 ? <>
      <p>{t.note}</p>
      <ol>
        {ideas.items.map(product => <li key={product.id}>
          <Link prefetch={false} href={"/order?dish=" + encodeURIComponent(product.id)} aria-label={t.dish + " · " + product.name}>
            <small>{categoryLabel(product.category, lang)}</small>
            <span>{product.name} <FaArrowRight aria-hidden="true" /></span>
          </Link>
          <span>{currency.format(product.price)}</span>
          <button type="button" aria-label={t.remove + " · " + product.name}
            onClick={() => { ideas.toggle(product.id); summary.current?.focus({ preventScroll: true }); }}>
            <FaXmark aria-hidden="true" />
          </button>
        </li>)}
      </ol>
      <ShareIdeas key={text} title={heading} text={text} lang={lang} />
    </> : <p>{t.intro}</p>}
    <div className={css.edit}>
      {ideas.items.length > 0 && <button type="button" onClick={() => { ideas.clear(); summary.current?.focus(); }}>{t.clear}</button>}
      {ideas.canUndo && <button type="button" onClick={() => { ideas.undo(); summary.current?.focus(); }}>{t.undo}</button>}
    </div>
  </details>;
}

export function IdeasLimit({ lang }: { lang: SiteLocale }) {
  return <p role="status" className={css.limit}>{words[lang].limit}</p>;
}
