import type { Lang } from "./types";

/** Display names for the menu's category keys (stored in English in the CMS).
    The key itself never changes, so filters, URLs and admin data stay as they are. */
const LABELS: Record<string, { nl: string; ru: string }> = {
  "Tandoori Starters": { nl: "Tandoori voorgerechten", ru: "Закуски из тандура" },
  "Soups": { nl: "Soepen", ru: "Супы" },
  "Vegetarian Starters": { nl: "Vegetarische voorgerechten", ru: "Вегетарианские закуски" },
  "Tandoori Mains": { nl: "Tandoori hoofdgerechten", ru: "Основные блюда из тандура" },
  "Curries": { nl: "Curry's", ru: "Карри" },
  "Vegetarian Mains": { nl: "Vegetarische hoofdgerechten", ru: "Вегетарианские основные блюда" },
  "Biryani": { nl: "Biryani", ru: "Бирьяни" },
  "Sides": { nl: "Bijgerechten", ru: "Гарниры" },
  "Bread": { nl: "Brood", ru: "Хлеб" },
  "Desserts": { nl: "Desserts", ru: "Десерты" },
  "Drinks": { nl: "Dranken", ru: "Напитки" },
};

export function categoryLabel(name: string, lang: Lang): string {
  if (lang === "en") return name;
  return LABELS[name]?.[lang] ?? name;
}
