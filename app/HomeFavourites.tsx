"use client";

import dynamic from "next/dynamic";
import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "./components/LocaleLink";
import { CatalogFeedback } from "./components/CatalogFeedback";
import { MenuSchema } from "./components/MenuSchema";
import { ProductImage } from "./components/ProductImage";
import { FaArrowRight, FaStar, FaUtensils } from "./components/icons/fa6";
import { categoryLabel } from "./lib/categoryLabels";
import { selectHomeFavourites } from "./lib/homeFavourites";
import type { homeContent } from "./lib/homeContent";
import { pick3 } from "./lib/locale";
import type { Product } from "./lib/types";
import { useLang, useStore } from "./providers";
import styles from "./home.module.css";

const HomeDialog = dynamic(() => import("./components/HomeDialog").then(module => module.HomeDialog), { ssr: false });
const RichDescription = dynamic(() => import("./components/RichDescription"), { ssr: false });
type HomeCopy = (typeof homeContent)[keyof typeof homeContent];
const subscribeHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function HomeFavouritesLoading({ copy }: { copy: HomeCopy }) {
  return <div className={styles.menuSkeleton} role="status" aria-label={copy.menuLoading}>{[0, 1, 2, 3].map((index) => <span key={index} />)}</div>;
}

function DishPhoto({ product, large = false }: { product: Product; large?: boolean }) {
  return <span className={large ? styles.productPhoto : styles.dishPhoto}>{product.image
    ? <ProductImage src={product.image} alt={large ? product.name : ""} sizes={large ? "(min-width: 700px) 540px, 90vw" : "(max-width: 700px) 64px, 80px"} />
    : <FaUtensils aria-hidden="true" />}</span>;
}

export function HomeFavourites({ copy, initialFeatured }: { copy: HomeCopy; initialFeatured: Product[] | null }) {
  const { lang } = useLang();
  const { products, hydrated, catalogStatus } = useStore();
  // The provider can finish bootstrapping before React hydrates this streamed section.
  const mounted = useSyncExternalStore(subscribeHydration, clientSnapshot, serverSnapshot);
  const activeCatalog = mounted && (products.length > 0 || catalogStatus === "ready");
  const featuredDishes = useMemo(() => activeCatalog ? selectHomeFavourites(products) : initialFeatured ?? [], [activeCatalog, products, initialFeatured]);
  const waiting = (!mounted || !hydrated) && initialFeatured === null;
  const [selected, setSelectedProduct] = useState<Product | null>(null);
  const selectedProduct = selected ? products.find(product => product.id === selected.id && product.brand === "tandoor") ?? (activeCatalog ? null : selected) : null;
  const currency = useMemo(() => new Intl.NumberFormat(pick3(lang, "nl-NL", "en-IE", "ru-RU"), { style: "currency", currency: "EUR" }), [lang]);
  const ingredients = selectedProduct && ((lang === "nl" && selectedProduct.ingredientsNl?.length ? selectedProduct.ingredientsNl : selectedProduct.ingredients) || []);
  const allergens = selectedProduct && ((lang === "nl" && selectedProduct.allergensNl?.length ? selectedProduct.allergensNl : selectedProduct.allergens) || []);
  return <>
    <CatalogFeedback hasSnapshot={initialFeatured !== null} initialOnly={!mounted} />
    <div id="home-dishes" className={styles.menuResults} aria-busy={waiting}>
      {waiting ? <HomeFavouritesLoading copy={copy} /> : featuredDishes.length ? <ul data-dish-list className={styles.dishes}>
        {featuredDishes.map((product) => <li key={product.id}><button type="button" className={styles.dish} onClick={() => setSelectedProduct(product)} aria-label={`${copy.details}: ${product.name}`}>
          <DishPhoto product={product} /><span className={styles.dishBody}><span className={styles.dishHeading}><span>{product.name}</span><span className={styles.price}>{currency.format(product.price)}</span></span>
          <span className={styles.dishDescription}>{(lang === "nl" && product.descriptionNl) || product.description}</span>{(product.isPopular || product.isNew) && <span className={styles.dishTags}>{product.isPopular && <span><FaStar aria-hidden="true" />{copy.popular}</span>}{product.isNew && <span>{copy.newDish}</span>}</span>}</span><FaArrowRight className={styles.dishArrow} aria-hidden="true" />
        </button></li>)}
      </ul> : <p className={styles.emptyState}>{copy.menuEmpty} <a href="tel:+31203412995">+31 20 341 2995</a></p>}
    </div>
      {selectedProduct && <HomeDialog titleId="dish-title" closeLabel={copy.close} onClose={() => setSelectedProduct(null)}><div className={styles.productDetails}>{selectedProduct.image && <DishPhoto key={selectedProduct.id} product={selectedProduct} large />}<p className={styles.eyebrow}>{categoryLabel(selectedProduct.category, lang)}</p><h2 id="dish-title">{selectedProduct.name}</h2><p className={styles.productPrice}>{currency.format(selectedProduct.price)}</p><RichDescription html={(lang === "nl" && selectedProduct.detailedDescription?.nl) || selectedProduct.detailedDescription?.en || (lang === "nl" && selectedProduct.descriptionNl) || selectedProduct.description || ""} />{!!ingredients?.length && <><h3>{copy.ingredients}</h3><ul className={styles.ingredientList}>{ingredients.map((ingredient, index) => <li key={`${ingredient}-${index}`}>{ingredient}</li>)}</ul></>}{!!allergens?.length && <><h3>{copy.allergens}</h3><p className={styles.allergenList}>{allergens.join(", ")}</p></>}<p className={styles.allergyNote}>{copy.allergy}</p><Link href={`/order?dish=${encodeURIComponent(selectedProduct.id)}`} className={styles.primaryButton}><FaUtensils aria-hidden="true" />{copy.order}<FaArrowRight aria-hidden="true" /></Link></div></HomeDialog>}
      <MenuSchema products={featuredDishes} />
  </>;
}
