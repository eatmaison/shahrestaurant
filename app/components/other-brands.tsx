import { relatedSites, relatedSiteUrl, type SiteId } from "./related-sites";
import type { Lang } from "../lib/types";

export function OtherBrands({ current, language, onExpand }: {
  current: SiteId;
  language: Lang;
  onExpand?: (group: HTMLDetailsElement) => void;
}) {
  const nl = language === "nl";
  const ru = language === "ru";
  const heading = nl ? "Onze websites" : ru ? "Наши сайты" : "Our websites";
  const takeawayReady = process.env.NEXT_PUBLIC_SHAH_TO_GO_PENDING !== "1";
  const activeSite = current === "restaurant" ? (takeawayReady ? "takeaway" : "eat") : "restaurant";
  const activeDescription = current === "restaurant"
    ? (nl ? "Afhalen en bezorgen" : ru ? "Самовывоз и доставка" : "Pickup and delivery")
    : (nl ? "Indiaas dineren en reserveren" : ru ? "Индийская кухня и бронирование" : "Indian dining and reservations");
  const olderBrands: SiteId[] = ["tandoor", "eat", "maison"];
  const formerNames = olderBrands.filter(id => id !== current && id !== activeSite);

  return (
    <details onToggle={event => onExpand?.(event.currentTarget)}>
      <summary>{heading}</summary>
      <nav aria-label={heading}>
        <a href={relatedSiteUrl(activeSite, nl ? "nl" : "en")}>
          <span>{relatedSites[activeSite].name}<small>{activeDescription}</small></span>
        </a>
        {formerNames.map(id => (
          <a key={id} href={relatedSiteUrl(id)}>{relatedSites[id].name}</a>
        ))}
      </nav>
    </details>
  );
}
