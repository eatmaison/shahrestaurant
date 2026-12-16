"use client";

import type { Product } from "../lib/types";
import { HREFLANG, localePath, pick3 } from "../lib/locale";
import { categoryLabel } from "../lib/categoryLabels";
import { useLang } from "../providers";

const origin = "https://shahrestaurant.nl";

/** Only publish permanent public assets. Inline data and signed upload URLs stay out of JSON-LD. */
function publicDishPhoto(src: string | undefined) {
  if (!src || !(src.startsWith("/") || src.startsWith("https://")) || src.startsWith("//")) return;
  try {
    const url = new URL(src, origin);
    const local = url.origin === origin && /^\/(brand|photos)\//.test(url.pathname);
    const remote = url.protocol === "https:" && url.hostname.endsWith(".digitaloceanspaces.com") && !url.port;
    if (!(local || remote) || url.username || url.password || url.search || url.hash) return;
    if (/\.(avif|webp|jpe?g|png)$/i.test(url.pathname)) return url.href;
  } catch {
    // A malformed optional image should never remove the dish or interrupt rendering.
  }
}

/** Uses only the real dishes supplied to the visible menu; no seed prices. */
export function MenuSchema({ products }: { products: Product[] }) {
  const { lang } = useLang();
  const menu = origin + localePath("/order", lang);
  const sections = new Map<string, Product[]>();
  const seen = new Set<string>();
  for (const product of products) {
    if (product.brand !== "tandoor" || !Number.isFinite(product.price) || product.price < 0) continue;
    if (!product.id?.trim() || !product.name?.trim() || !product.category?.trim() || seen.has(product.id)) continue;
    seen.add(product.id);
    const dishes = sections.get(product.category);
    if (dishes) dishes.push(product);
    else sections.set(product.category, [product]);
  }
  if (!sections.size) return null;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Menu",
    "@id": `${menu}#menu`,
    name: pick3(lang, "Menukaart van Shah Restaurant", "Shah Restaurant menu", "Меню Shah Restaurant"),
    inLanguage: HREFLANG[lang],
    url: menu,
    hasMenuSection: Array.from(sections, ([category, dishes]) => ({
      "@type": "MenuSection",
      name: categoryLabel(category, lang),
      hasMenuItem: dishes.map(product => {
        const url = `${menu}?dish=${encodeURIComponent(product.id)}`;
        const description = (lang === "nl" && product.descriptionNl?.trim()) || product.description?.trim();
        return {
          "@type": "MenuItem", "@id": `${url}#dish`, url,
          name: product.name,
          description: description || undefined,
          image: publicDishPhoto(product.image),
          offers: {
            "@type": "Offer", price: product.price.toFixed(2), priceCurrency: "EUR",
            // Only dishes that are on the current menu reach this list.
            availability: "https://schema.org/InStock", url,
            seller: { "@id": `${origin}/#restaurant` },
          },
        };
      }),
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />;
}
