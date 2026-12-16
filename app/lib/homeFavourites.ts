import type { Product } from "./types";

const SIGNATURE_IDS = ["tdc-butter-chicken", "tdc-tandoori-mixed-grill", "tdc-tandoori-lamb-chops", "tdc-biryani-lamb", "tdc-tandoori-chicken-tikka", "tdc-samosa-chaat"];

export function selectHomeFavourites(products: readonly Product[]): Product[] {
  const menu = products.filter(product => product.brand === "tandoor");
  const byId = new Map(menu.map(product => [product.id, product]));
  const curated = SIGNATURE_IDS.flatMap(id => {
    const dish = byId.get(id);
    return dish ? [dish] : [];
  });
  return [...curated, ...menu.filter(product => !SIGNATURE_IDS.includes(product.id))].slice(0, 4);
}

/** Explicit allow-list for the Server Component wire payload. */
export function projectHomeFavourites(products: readonly Product[]): Product[] {
  return selectHomeFavourites(products).map(({
    id, brand, category, name, description, descriptionNl, price, image,
    isPopular, isNew, ingredients, ingredientsNl, allergens, allergensNl,
  }) => ({
    id, brand, category, name, description, descriptionNl, price, image,
    isPopular, isNew, ingredients, ingredientsNl, allergens, allergensNl,
  }));
}
