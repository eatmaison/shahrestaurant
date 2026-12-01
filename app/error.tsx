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
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-600">SHAH RESTAURANT</p>
      <h1 className="mt-3 text-3xl font-black text-slate-900 dark:text-white">{pick3(lang, "Er ging iets mis", "Something went wrong", "Что-то пошло не так")}</h1>
      <p className="mt-3 text-slate-600 dark:text-slate-400">{pick3(lang, "Probeer het opnieuw. Uw bestelling en account zijn veilig.", "Please try again. Your order and account are safe.", "Попробуйте ещё раз. Ваш заказ и аккаунт в безопасности.")}</p>
      <button type="button" onClick={() => reset()} className="mt-7 rounded-full bg-emerald-600 px-6 py-3 font-bold text-white transition hover:bg-emerald-500">{pick3(lang, "Opnieuw proberen", "Try again", "Попробовать ещё раз")}</button>
      <Link href="/" className="mt-4 underline">{pick3(lang, "Terug naar home", "Back to home", "На главную")}</Link>
    </section>
  );
}
