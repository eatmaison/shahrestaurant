import { pick3, type SiteLocale } from "../lib/locale";
import { toGoLocations } from "../lib/seo";
import { ShahPassage } from "./ShahPassage";
import { Skyline } from "./Skyline";
import styles from "./TakeawayFeature.module.css";

export function TakeawayFeature({ lang }: { lang: SiteLocale }) {
  return (
    <ShahPassage
      id="takeaway-title"
      name="Shah To Go"
      chapter={pick3(lang, "Indiaas eten om mee te nemen", "Indian food to go", "Индийская еда навынос")}
      description={pick3(lang,
        "In Amsterdam-Noord combineer je naan wraps en bowls van Shah To Go met gerechten van Shah Restaurant. Bij The Wall in Utrecht vind je de kaart van Shah To Go.",
        "In Amsterdam-Noord, add Shah To Go naan wraps and bowls to the same order as Shah Restaurant dishes. At The Wall in Utrecht, explore the dedicated Shah To Go menu.",
        "В Амстердаме роллы и боулы Shah To Go можно заказать вместе с блюдами Shah Restaurant. В Утрехте в центре The Wall действует меню Shah To Go.")}
      links={toGoLocations(lang)}
    >
      <div aria-hidden="true" className={styles.cities}>
        <Skyline location="amsterdam" />
        <span />
        <Skyline location="utrecht" />
      </div>
    </ShahPassage>
  );
}
