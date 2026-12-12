import Link from "next/link";
import { localizedPath, PUBLIC_PATHS, type PublicPageKey, type SiteLocale } from "../lib/locale";
import { pageLabel, SITE_URL } from "../lib/seo";

export function Breadcrumbs({ page, locale }: { page: Exclude<PublicPageKey, "home">; locale: SiteLocale }) {
  const path = localizedPath(PUBLIC_PATHS[page], locale);
  const home = localizedPath(PUBLIC_PATHS.home, locale);
  const label = pageLabel(page, locale);
  const schema = {
    "@context": "https://schema.org", "@type": "BreadcrumbList", "@id": `${SITE_URL}${path}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Shah Restaurant", item: `${SITE_URL}${home}` },
      { "@type": "ListItem", position: 2, name: label, item: `${SITE_URL}${path}` },
    ],
  };
  return <>
    <nav aria-label={locale === "nl" ? "Kruimelpad" : locale === "ru" ? "Навигационная цепочка" : "Breadcrumb"} className="mx-auto w-full max-w-7xl px-4 py-3 text-sm sm:px-6 lg:px-8">
      <ol role="list" className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <li>
          <Link href={home} className="inline-flex min-h-12 items-center rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">Shah Restaurant</Link>
        </li>
        <li className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="wrap-anywhere">{label}</span>
        </li>
      </ol>
    </nav>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </>;
}
