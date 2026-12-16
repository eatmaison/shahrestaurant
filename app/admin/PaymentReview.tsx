import { formatOrderNumber } from "../lib/data";
import type { Order } from "../lib/types";
import { useLang, useStore } from "../providers";
import css from "./shift.module.css";

/** Show only ticket numbers. No order actions or financial identifiers on a terminal. */
export function PaymentReview({ orders }: { orders: readonly Order[] }) {
  const { lang } = useLang();
  const { paymentReview } = useStore();
  const numbers = Array.from(new Set([...(paymentReview ?? []), ...orders.map(o => o.orderNumber)]));
  if (!numbers.length) return null;
  return <details className={css.review} data-payment-review>
    <summary>{lang === "nl" ? "Controleer de betaling" : lang === "ru" ? "Проверьте оплату" : "Check payment"} · {numbers.length}</summary>
    <p>{lang === "nl" ? "De betaalstatus van de bestelling en de transactie verschillen. Controleer de betaling vóór bereiding. Deze bonnen staan buiten de wachtrij en worden niet automatisch geprint."
      : lang === "ru" ? "Статусы заказа и платежа расходятся. Проверьте оплату до приготовления. Эти заказы не входят в очередь и не печатаются автоматически."
      : "Order and transaction payment states disagree. Verify payment before preparation. These tickets are held outside the queue and automatic printing."}</p>
    <p>{numbers.map(number => formatOrderNumber(number)).join(" · ")}</p>
  </details>;
}
