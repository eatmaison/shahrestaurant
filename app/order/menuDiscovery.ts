import { categoryLabel } from "../lib/categoryLabels";
import { russianRestaurantCopy } from "../lib/restaurantRussian";
import { normalizeMenuSearch } from "../lib/menuSearch";
import type { BrandConfig, Lang, Product } from "../lib/types";

export type MenuView = "category" | "new" | "offer";

export const menuCopy = {
  nl: {
    new: "Nieuw", offer: "1 + 1 gratis",
    clear: "Terug naar de categorie", find: "Zoeken", browse: "Ontdek de kaart", categories: "Categorieën",
    base: "Menukaartprijs", inCart: "In uw mandje", more: "Nog nodig voor bezorging",
    allergy: "Heeft u een allergie? Bel ons vóór het bestellen om ingrediënten en mogelijke kruisbesmetting te bespreken.",
    promo: "Voor elke bestelde portie krijgt u een tweede gratis.", included: "gratis",
  },
  en: {
    new: "New", offer: "2 for 1",
    clear: "Back to category", find: "Search", browse: "Explore the menu", categories: "Categories",
    base: "Menu price", inCart: "In your basket", more: "Still needed for delivery",
    allergy: "Have an allergy? Please call before ordering to discuss ingredients and possible cross-contact.",
    promo: "Get a second portion free for every portion ordered.", included: "free",
  },
  ru: {
    new: "Новинки", offer: "Два по цене одного",
    clear: "Вернуться к разделу", find: "Поиск", browse: "Посмотреть меню", categories: "Разделы",
    base: "Цена в меню", inCart: "В корзине", more: "До минимума для доставки",
    allergy: "Есть аллергия? Перед заказом позвоните нам, чтобы уточнить состав и риск перекрёстного контакта.",
    promo: "К каждой заказанной порции вы получаете вторую бесплатно.", included: "в подарок",
  },
} as const;

export function dishCount(count: number, lang: Lang) {
  if (lang === "ru") {
    const form = new Intl.PluralRules("ru").select(count);
    return count + " " + (form === "one" ? "блюдо" : form === "few" ? "блюда" : "блюд");
  }
  return count + " " + (lang === "nl" ? count === 1 ? "gerecht" : "gerechten" : count === 1 ? "dish" : "dishes");
}

// Keep the canonical product and source text; add RU aliases to the Russian menu index.
export function indexMenu(products: Product[], brands: BrandConfig[], lang?: Lang) {
  const names = new Map(brands.map(brand => [brand.id, brand.name]));
  const labels = (key = "") => [key, categoryLabel(key, "nl"), categoryLabel(key, "ru")];
  return products.map(product => {
    const localized = lang === "ru" ? russianRestaurantCopy(product) : undefined;
    const originalName = normalizeMenuSearch(product.name);
    const name = normalizeMenuSearch(localized?.name ?? product.name);
    const section = normalizeMenuSearch([...labels(product.category), ...labels(product.subcategory), names.get(product.brand)].join(" "));
    const details = normalizeMenuSearch([product.description, product.descriptionNl, localized?.descriptionRu,
      ...(product.ingredients ?? []), ...(product.ingredientsNl ?? []), ...(product.allergens ?? []), ...(product.allergensNl ?? [])].join(" "));
    return { product, name, originalName, section, text: [name, originalName, section, details].join(" ") };
  });
}

// Preserve catalogue order within each relevance group. Never mutate the shared products.
export function searchMenu(index: ReturnType<typeof indexMenu>, query: string) {
  const normalized = normalizeMenuSearch(query);
  if (!normalized) return index.map(item => item.product);
  const words = normalized.split(" ");
  const groups: Product[][] = [[], [], [], [], []];
  for (const { product, name, originalName, section, text } of index) {
    if (!words.every(word => text.includes(word))) continue;
    const rank = (name === normalized || originalName === normalized) ? 0 : (name.startsWith(normalized) || originalName.startsWith(normalized)) ? 1 :
      (words.every(word => name.includes(word)) || words.every(word => originalName.includes(word))) ? 2 : section.includes(normalized) ? 3 : 4;
    groups[rank].push(product);
  }
  return groups.flat();
}

export function selectMenu(products: Product[], view: MenuView) {
  if (view === "new") return products.filter(product => product.isNew);
  if (view === "offer") return products.filter(product => product.bogoEnabled);
  return products;
}

export function menuSearchPath(current: URL, query: string) {
  const next = new URL(current);
  if (query.trim()) next.searchParams.set("q", query.trim());
  else {
    next.searchParams.delete("q");
    // Prevent an old deep link taking over again after clearing the search.
    next.searchParams.delete("dish");
  }
  return next.pathname + next.search + next.hash;
}
