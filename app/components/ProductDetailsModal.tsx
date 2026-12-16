"use client";

import DOMPurify from "dompurify";
import { pick3 } from "../lib/locale";
import { OrderSheet } from "../order/OrderSheet";
import { ProductImage } from "./ProductImage";
import { categoryLabel } from "../lib/categoryLabels";
import { menuCopy } from "../order/menuDiscovery";
import design from "../order/menuDiscovery.module.css";
import { useLang } from "../providers";
import type { Product } from "../lib/types";
import { FaX } from "./icons/fa6";
import { russianRestaurantCopy } from "../lib/restaurantRussian";
import { formatEuro } from "../lib/money";

interface ProductDetailsModalProps {
  product: Product | null;
  brandName?: string;
  onClose: () => void;
}

export default function ProductDetailsModal({
  product,
  brandName,
  onClose,
}: ProductDetailsModalProps) {
  const { t, lang } = useLang();
  const copy = menuCopy[lang];

  if (!product) return null;

  // Prefer the visitor's language, fall back to English, then to the card description.
  const localized = lang === "ru" ? russianRestaurantCopy(product) : undefined;
  const displayName = localized?.name ?? product.name;
  const cardDesc = (lang === "nl" && product.descriptionNl) || product.description || "";
  const detailedDesc =
    product.detailedDescription?.[lang === "nl" ? "nl" : "en"] || product.detailedDescription?.en ||
    (lang === "ru" ? product.detailedDescription?.nl : undefined);
  const detailLanguage = lang === "nl" && product.detailedDescription?.nl ? "nl" :
    product.detailedDescription?.en ? "en" : product.detailedDescription?.nl === detailedDesc && detailedDesc ? "nl" :
    lang === "nl" && product.descriptionNl ? "nl" : "en";
  const ingredients =
    (lang === "nl" && product.ingredientsNl?.length ? product.ingredientsNl : product.ingredients) || [];
  const allergens =
    (lang === "nl" && product.allergensNl?.length ? product.allergensNl : product.allergens) || [];

  return (
    <OrderSheet wide titleId="product-details-title" onClose={onClose}>
      <div
        className={`${design.detailBody} w-full max-w-2xl p-6 sm:p-8`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="mb-1 text-sm">{brandName && <>{brandName} · </>}{categoryLabel(product.category, lang)}</p>
            <h2 id="product-details-title" className="text-3xl font-black text-slate-900 dark:text-white">
              {displayName}
            </h2>
            <p className="mt-2 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
              {copy.base} · {formatEuro(product.price, lang)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-h-11 min-w-11 rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-red-500 hover:text-white dark:bg-slate-800 dark:text-slate-300"
            type="button" aria-label={pick3(lang, "Sluiten", "Close", "Закрыть")}
          >
            <FaX size={20} />
          </button>
        </div>

        {product.image && (
          <div className={design.detailPhoto}>
            <ProductImage src={product.image} alt={displayName} sizes="(max-width: 700px) 85vw, 610px" loading="eager" />
          </div>
        )}
        {product.bogoEnabled && <p className="mb-4 font-semibold">{copy.promo}</p>}

        {/* Detailed Description */}
        {localized?.descriptionRu && <p lang="ru" data-ru-dish-description className="mb-4">{localized.descriptionRu}</p>}
        {(detailedDesc || !localized?.descriptionRu) && <div lang={detailLanguage} className="mb-6 prose prose-sm dark:prose-invert max-w-none">
          <div
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(detailedDesc || cardDesc, { ALLOWED_TAGS: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "h2", "h3", "a", "code", "pre"], ALLOWED_ATTR: ["href", "title"], ALLOW_DATA_ATTR: false }) }}
            className="text-base leading-relaxed text-slate-700 dark:text-slate-300 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_strong]:font-bold [&_em]:italic [&_ul]:list-disc [&_ul]:ml-5 [&_ol]:list-decimal [&_ol]:ml-5 [&_li]:mb-1 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-4 [&_blockquote]:italic"
          />
        </div>}

        {/* Ingredients */}
        {ingredients.length > 0 && (
          <div className="mb-6 rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
            <h3 className="mb-3 font-bold text-slate-900 dark:text-white">
              {t.order.ingredients}
            </h3>
            <div className="flex flex-wrap gap-2">
              {ingredients.map((ingredient, idx) => (
                <span
                  key={idx}
                  className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                >
                  {ingredient}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Allergens */}
        {allergens.length > 0 && (
          <div className="mb-6 rounded-lg bg-amber-50 p-4 dark:bg-amber-900/20">
            <h3 className="mb-2 font-bold text-amber-900 dark:text-amber-200">
              ⚠️ {t.order.allergens}
            </h3>
            <p className="text-sm text-amber-800 dark:text-amber-300">
              {t.order.contains} {allergens.join(", ")}
            </p>
          </div>
        )}

        <div className={design.allergy}>
          <p>{copy.allergy}</p>
          <a href="tel:+31203412995">+31 20 341 2995</a>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-emerald-600 py-3 font-bold text-white transition hover:bg-emerald-700 active:scale-95 dark:bg-emerald-500 dark:hover:bg-emerald-600"
        >
          {pick3(lang, "Terug naar de menukaart", "Back to the menu", "Вернуться в меню")}
        </button>
      </div>
    </OrderSheet>
  );
}
