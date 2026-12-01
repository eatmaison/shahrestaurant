"use client";

import { useEffect } from "react";
import { pick3 } from "./lib/locale";
import Link from "next/link";
import { useLang } from "./providers";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { lang } = useLang();
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <section className="shah-state" aria-labelledby="error-title">
      <p className="shah-label">Shah Restaurant</p>
      <h1 id="error-title">{pick3(lang, "Er ging iets mis", "Something went wrong", "Что-то пошло не так")}</h1>
      <p>{pick3(lang, "Probeer het opnieuw. Uw bestelling en account zijn veilig.", "Please try again. Your order and account are safe.", "Попробуйте ещё раз. Ваш заказ и аккаунт в безопасности.")}</p>
      <div className="shah-state-actions">
        <button type="button" onClick={() => reset()} className="shah-state-primary">{pick3(lang, "Opnieuw proberen", "Try again", "Попробовать ещё раз")}</button>
        <Link href={pick3(lang, "/", "/en", "/ru")} className="shah-state-link">{pick3(lang, "Terug naar home", "Back to home", "На главную")}</Link>
        <a href="tel:+31203412995" className="shah-state-link">+31 20 341 2995</a>
      </div>
    </section>
  );
}
