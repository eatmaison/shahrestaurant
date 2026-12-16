import { headers } from "next/headers";
import { TakeawayFeature } from "./components/TakeawayFeature";
import HomeExperience from "./HomeExperience";
import { homeContent } from "./lib/homeContent";
import { isFestiveSeason } from "./lib/festive";
import { amsterdamDateTime } from "./lib/restaurantClock";

export default async function Home() {
  const requestHeaders = await headers();
  const headerLang = requestHeaders.get("x-shah-locale");
  const lang = headerLang === "en" || headerLang === "ru" ? headerLang : "nl";
  const now = amsterdamDateTime();
  return <HomeExperience copy={homeContent[lang]} festive={isFestiveSeason(now.slice(0, 10))} initialTime={now} takeawayFeature={<TakeawayFeature lang={lang} />} />;
}
