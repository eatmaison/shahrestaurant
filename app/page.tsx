import { Suspense } from "react";
import { headers } from "next/headers";
import { TakeawayFeature } from "./components/TakeawayFeature";
import HomeExperience from "./HomeExperience";
import { HomeFavourites, HomeFavouritesLoading } from "./HomeFavourites";
import { loadPublicCatalog } from "./lib/publicCatalog.server";
import { projectHomeFavourites } from "./lib/homeFavourites";
import { homeContent } from "./lib/homeContent";
import { isFestiveSeason } from "./lib/festive";
import { amsterdamDateTime } from "./lib/restaurantClock";

async function InitialFavourites({ copy }: { copy: (typeof homeContent)[keyof typeof homeContent] }) {
  const catalog = await loadPublicCatalog();
  return <HomeFavourites copy={copy} initialFeatured={catalog ? projectHomeFavourites(catalog.products) : null} />;
}

export default async function Home() {
  const requestHeaders = await headers();
  const headerLang = requestHeaders.get("x-shah-locale");
  const lang = headerLang === "en" || headerLang === "ru" ? headerLang : "nl";
  const now = amsterdamDateTime();
  const copy = homeContent[lang];
  return <HomeExperience copy={copy} favourites={<Suspense key="home-favourites" fallback={<HomeFavouritesLoading copy={copy} />}><InitialFavourites copy={copy} /></Suspense>} festive={isFestiveSeason(now.slice(0, 10))} initialTime={now} takeawayFeature={<TakeawayFeature key="home-takeaway" lang={lang} />} />;
}
