import { categoryLabel } from "../lib/categoryLabels";
import { normalizeMenuSearch } from "../lib/menuSearch";
import type { BrandConfig, Lang, Product } from "../lib/types";

export type MenuView = "category" | "all" | "popular" | "new" | "offer";
export type MenuSort = "default" | "low" | "high" | "name";

export const menuCopy = {
  nl: {
    all: "Alle gerechten", popular: "Populair", new: "Nieuw", offer: "1 + 1 gratis",
    sort: "Sorteren", default: "Volgorde op de kaart", relevance: "Beste match", low: "Prijs laag naar hoog", high: "Prijs hoog naar laag", name: "Naam A–Z",
    clear: "Terug naar de categorie", find: "Zoeken", browse: "Ontdek de kaart", categories: "Categorieën",
    base: "Menukaartprijs", inCart: "In uw mandje", more: "Nog nodig voor bezorging",
    allergy: "Heeft u een allergie? Bel ons vóór het bestellen om ingrediënten en mogelijke kruisbesmetting te bespreken.",
    promo: "Voor elke bestelde portie krijgt u een tweede gratis.", included: "gratis",
  },
  en: {
    all: "All dishes", popular: "Popular", new: "New", offer: "2 for 1",
    sort: "Sort by", default: "Menu order", relevance: "Best match", low: "Price low to high", high: "Price high to low", name: "Name A–Z",
    clear: "Back to category", find: "Search", browse: "Explore the menu", categories: "Categories",
    base: "Menu price", inCart: "In your basket", more: "Still needed for delivery",
    allergy: "Have an allergy? Please call before ordering to discuss ingredients and possible cross-contact.",
    promo: "Get a second portion free for every portion ordered.", included: "free",
  },
  ru: {
    all: "Все блюда", popular: "Популярное", new: "Новинки", offer: "Два по цене одного",
    sort: "Сортировка", default: "Как в меню", relevance: "По совпадению", low: "Сначала дешевле", high: "Сначала дороже", name: "По названию",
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

// Menu descriptions are currently authored in Dutch and English. Include the
// existing translated category labels so search works in all three languages.
export function indexMenu(products: Product[], brands: BrandConfig[]) {
  const names = new Map(brands.map(brand => [brand.id, brand.name]));
  const labels = (key = "") => [key, categoryLabel(key, "nl"), categoryLabel(key, "ru")];
  return products.map(product => {
    const name = normalizeMenuSearch(product.name);
    const section = normalizeMenuSearch([...labels(product.category), ...labels(product.subcategory), names.get(product.brand)].join(" "));
    const details = normalizeMenuSearch([product.description, product.descriptionNl,
      ...(product.ingredients ?? []), ...(product.ingredientsNl ?? []), ...(product.allergens ?? []), ...(product.allergensNl ?? [])].join(" "));
    return { product, name, section, text: [name, section, details].join(" ") };
  });
}

// Preserve catalogue order within each relevance group. Never mutate the shared products.
export function searchMenu(index: ReturnType<typeof indexMenu>, query: string) {
  const normalized = normalizeMenuSearch(query);
  if (!normalized) return index.map(item => item.product);
  const words = normalized.split(" ");
  const groups: Product[][] = [[], [], [], [], []];
  for (const { product, name, section, text } of index) {
    if (!words.every(word => text.includes(word))) continue;
    const rank = name === normalized ? 0 : name.startsWith(normalized) ? 1 :
      words.every(word => name.includes(word)) ? 2 : section.includes(normalized) ? 3 : 4;
    groups[rank].push(product);
  }
  return groups.flat();
}

export function selectMenu(products: Product[], view: MenuView, sort: MenuSort, lang: Lang) {
  const rows = products.filter(product => {
    if (view === "popular") return product.isPopular;
    if (view === "new") return product.isNew;
    if (view === "offer") return product.bogoEnabled;
    return true;
  });
  if (sort === "name") {
    const collator = new Intl.Collator(lang, { sensitivity: "base", numeric: true });
    rows.sort((a, b) => collator.compare(a.name, b.name));
  }
  if (sort === "low") rows.sort((a, b) => a.price - b.price);
  if (sort === "high") rows.sort((a, b) => b.price - a.price);
  return rows;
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
