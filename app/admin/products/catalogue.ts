export type CatalogueAudit = "all" | "photo" | "dutch" | "promotion";
export type CatalogueSort = "menu" | "az" | "za" | "price-up" | "price-down";
type CatalogueRow = { name: string; image?: string; descriptionNl?: string; bogoEnabled?: boolean; price: number; pricePending?: boolean };

export function catalogueTerms(value: string) {
  return value.normalize("NFKD").replace(/\p{Mark}+/gu,"").toLowerCase()
    .replace(/(\d),(?=\d)/g,"$1.").replace(/[^\p{Letter}\p{Number}.]+/gu," ").trim().split(/\s+/).filter(Boolean);
}
export function matchesCatalogueTerms(query: string[], fields: Array<string | undefined>) {
  if (!query.length) return true;
  const terms = catalogueTerms(fields.join(" "));
  return query.every(word => terms.some(term => term.includes(word)));
}
export function catalogueAudit(product: CatalogueRow, audit: CatalogueAudit) {
  if (audit === "photo") return !product.image?.trim();
  if (audit === "dutch") return !product.descriptionNl?.trim();
  if (audit === "promotion") return Boolean(product.bogoEnabled);
  return true;
}
export function sortCatalogue<T extends { product: CatalogueRow }>(rows: T[], sort: CatalogueSort, locale: string) {
  if (sort === "menu") return rows;
  const compare = new Intl.Collator(locale,{ sensitivity:"base", numeric:true }).compare;
  return [...rows].sort((a,b) => {
    const x=a.product,y=b.product;
    if (sort === "az" || sort === "za") return compare(x.name,y.name) * (sort === "az" ? 1 : -1);
    const missingX = Boolean(x.pricePending || !Number.isFinite(x.price));
    const missingY = Boolean(y.pricePending || !Number.isFinite(y.price));
    if (missingX !== missingY) return Number(missingX)-Number(missingY);
    return (!missingX ? (x.price-y.price) * (sort === "price-up" ? 1 : -1) : 0) || compare(x.name,y.name);
  });
}
