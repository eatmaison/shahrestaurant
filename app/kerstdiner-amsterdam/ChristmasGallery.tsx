import { FESTIVE_PHOTOS } from "../lib/festive";
import { pick3, type SiteLocale } from "../lib/locale";
import styles from "./gallery.module.css";

/** Native controls keep the photos usable with a keyboard and before hydration. */
export function ChristmasGallery({ lang }: { lang: SiteLocale }) {
  const [tree, hall, bar] = FESTIVE_PHOTOS;
  const labels = pick3(lang, ["Eetzaal", "Kerstboom", "Bar"], ["Dining room", "Tree", "Bar"], ["Зал", "Ёлка", "Бар"]);
  return (
    <fieldset className={styles.gallery}>
      <legend className="sr-only">{pick3(lang, "Kijk binnen bij Shah", "Look inside Shah", "Загляните в Shah")}</legend>
      <div className={styles.stage}>
        {[hall, tree, bar].map((photo, index) => {
          const sizes = "(max-width: 700px) 86vw, (max-width: 899px) 600px, (max-width: 1280px) 42vw, 550px";
          return <picture key={photo.name}>
            <source type="image/avif" srcSet={photo.tall("avif")} sizes={sizes} />
            <source type="image/webp" srcSet={photo.tall("webp")} sizes={sizes} />
            <img src={photo.fallback} alt={photo.alt[lang]} width={1086} height={724} fetchPriority={index === 0 ? "high" : "low"} decoding="async" />
          </picture>;
        })}
      </div>
      <div className={styles.controls}>
        {labels.map((label, index) => (
          <label key={label}>
            <input type="radio" name="room" value={index} defaultChecked={index === 0} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
