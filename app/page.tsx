import { headers } from "next/headers";
import HomeExperience from "./HomeExperience";
import { homeContent } from "./lib/homeContent";
import { isFestiveSeason, nextChristmasEvening } from "./lib/festive";

export default async function Home() {
  const requestHeaders = await headers();
  const headerLang = requestHeaders.get("x-shah-locale");
  const lang = headerLang === "en" || headerLang === "ru" ? headerLang : "nl";
  return <HomeExperience copy={homeContent[lang]} festive={isFestiveSeason()} christmasEvening={nextChristmasEvening()} />;
}
