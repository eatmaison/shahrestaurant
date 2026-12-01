const formatters = new Map<string, Intl.NumberFormat>();
const LOCALES: Record<string, string> = { nl: "nl-NL", en: "en-IE", ru: "ru-RU" };

/** Euro amounts in the reader's language: "€ 10,95" (NL), "€10.95" (EN), "10,95 €" (RU). */
export function formatEuro(value: number, lang: string): string {
  const locale = LOCALES[lang] ?? "en-IE";
  let format = formatters.get(locale);
  if (!format) { format = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }); formatters.set(locale, format); }
  return format.format(value);
}
