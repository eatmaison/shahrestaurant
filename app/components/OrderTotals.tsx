"use client";

import { useLang } from "../providers";
import { pick3 } from "../lib/locale";
import type { Order } from "../lib/types";
import { formatEuro } from "../lib/money";

export function OrderTotals({ order }: { order: Order }) {
  const { lang } = useLang();
  return (
    <dl className="mt-3 space-y-1 rounded-xl border border-slate-200 p-3 text-sm dark:border-white/10">
      <div className="flex justify-between gap-4"><dt>{pick3(lang, "Subtotaal", "Subtotal", "Сумма")}</dt><dd>{formatEuro(order.subtotal, lang)}</dd></div>
      {order.discount > 0 && <div className="flex justify-between gap-4 text-emerald-700 dark:text-emerald-300"><dt>{order.accountType === "company" ? (pick3(lang, "Bedrijfskorting", "Business discount", "Скидка для компаний")) : (pick3(lang, "Korting", "Discount", "Скидка"))}</dt><dd>−{formatEuro(order.discount, lang)}</dd></div>}
      {order.pointsUsed > 0 && <div className="flex justify-between gap-4"><dt>{pick3(lang, "Ingewisselde punten", "Points redeemed", "Использовано баллов")}</dt><dd>−{formatEuro(order.pointsUsed, lang)}</dd></div>}
      <div className="flex justify-between gap-4"><dt>{order.fulfillment === "pickup" ? (pick3(lang, "Afhalen", "Pickup", "Самовывоз")) : (pick3(lang, "Bezorgkosten", "Delivery", "Доставка"))}</dt><dd>{formatEuro(order.delivery, lang)}</dd></div>
      <div className="flex justify-between gap-4 border-t border-slate-200 pt-2 font-bold dark:border-white/10"><dt>{pick3(lang, "Totaal", "Total", "Итого")}</dt><dd>{formatEuro(order.total, lang)}</dd></div>
    </dl>
  );
}
