"use client";

import { ShahArrow } from "./ShahArrow";
import Link from "./LocaleLink";
import { localePath, pick3 } from "../lib/locale";
import { BrandLogo } from "./BrandLogo";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FaArrowUp, FaClock, FaEnvelope, FaLocationDot, FaPhone } from "./icons/fa6";
import { useLang, useStore } from "../providers";
import { SOCIAL_PLATFORMS } from "./socialIcons";
import styles from "./footer.module.css";
import { OtherBrands } from "./other-brands";
import { activeDestination, ADDRESS, DIRECTIONS, PHONE, useVisitInfo, contactCard, socialUrl } from "./guestNavigation";

// An expanded group at the very end of the document can otherwise open below the viewport.
function showDetails(group: HTMLDetailsElement) {
  if (group.open && group.getBoundingClientRect().bottom > window.innerHeight) {
    group.scrollIntoView({ behavior: "instant", block: "nearest" });
  }
}

export function Footer() {
  const { t, lang } = useLang();
  const { socialLinks } = useStore();
  const pathname = usePathname();
  const visit = useVisitInfo(lang);
  const [showTop, setShowTop] = useState(false);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const addressRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateVisibility = () => {
      const offset = window.scrollY;
      // Keep short pages usable too, without showing a dead control at the top.
      const atEnd = offset + window.innerHeight >= document.documentElement.scrollHeight - 1;
      setShowTop(offset > 0 && (offset > Math.min(600, window.innerHeight / 2) || atEnd));
    };
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);
    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (copy === "manual") addressRef.current?.select();
    if (copy !== "copied") return;
    const timer = window.setTimeout(() => setCopy("idle"), 3000);
    return () => window.clearTimeout(timer);
  }, [copy]);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(ADDRESS);
      setCopy("copied");
    } catch {
      setCopy("manual");
      addressRef.current?.select();
    }
  }

  const activeSocials = SOCIAL_PLATFORMS.flatMap(platform => {
    const entry = socialLinks.find(item => item.platform === platform.id && item.enabled);
    const url = socialUrl(entry?.url);
    return url ? [{ ...platform, url }] : [];
  });
  const active = (href: string) => activeDestination(pathname, href, lang) ? "page" : undefined;
  const topLabel = pick3(lang, "Terug naar boven", "Back to top", "Наверх");
  const newTab = pick3(lang, "nieuw tabblad", "new tab", "в новой вкладке");
  const saveText = pick3(lang, "Contact opslaan", "Save contact", "Сохранить контакт");
  const copyText = pick3(lang, "Adres kopiëren", "Copy address", "Скопировать адрес");

  return (
    <footer data-site-footer className={`${styles.footer} relative overflow-hidden`}>
      <div className="gold-rule absolute inset-x-0 top-0" />
      <div className={`${styles.inner} relative mx-auto max-w-7xl`}>
        <div className={styles.content}>
          <div className={styles.brand}>
            <Link href="/" aria-label="Shah Restaurant">
              <BrandLogo tone="adaptive" className="shah-footer-brand" alt="" />
            </Link>
          </div>

          <section aria-labelledby="guest-contact" className={styles.contact}>
            <h2 id="guest-contact">{t.footer.contact}</h2>
            <address className={styles.contactLines}>
              <a href={PHONE}><FaPhone aria-hidden="true" />+31 20 341 2995</a>
              <a href="mailto:info@shahrestaurant.nl"><FaEnvelope aria-hidden="true" />info@shahrestaurant.nl</a>
              <a className={styles.tool} href={contactCard(localePath("/", lang))} download="Shah-Restaurant.vcf"
                aria-label={saveText} title={saveText}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8.5" cy="7" r="3.5" /><path d="M2 20v-1a6.5 6.5 0 0 1 11-4.7M18 10v10m-3.5-3.5L18 20l3.5-3.5" />
                </svg>
              </a>
            </address>
          </section>

          <section className={styles.visit} aria-labelledby="guest-address">
            <h2 id="guest-address">{t.footer.address}</h2>
            <address>
              <a href={DIRECTIONS} target="_blank" rel="noopener noreferrer">
                <FaLocationDot aria-hidden="true" />
                <span>Klaprozenweg 36a <span className={styles.external} aria-hidden="true"><ShahArrow /></span><br />1032 KL Amsterdam
                  <span className="sr-only"> · Google Maps, {newTab}</span>
                </span>
              </a>
              <button type="button" className={styles.tool} onClick={copyAddress} title={copyText} aria-label={copyText}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {copy === "copied" ? <path d="m4 12 5 5L20 6" /> : <>
                    <rect x="8" y="8" width="13" height="13" rx="2.5" /><path d="M15.5 5.2A2.2 2.2 0 0 0 13.3 3H5.5A2.5 2.5 0 0 0 3 5.5v7.8a2.2 2.2 0 0 0 2.2 2.2" />
                  </>}
                </svg>
              </button>
              <span role="status" className={copy === "manual" ? styles.manual : "sr-only"}>
                {copy === "copied" ? pick3(lang, "Adres gekopieerd", "Address copied", "Адрес скопирован") :
                  copy === "manual" ? pick3(lang, "Kopieer de tekst hieronder.", "Copy the text below.", "Скопируйте текст ниже.") : ""}
              </span>
              {copy === "manual" && <input ref={addressRef} aria-label={t.footer.address} value={ADDRESS} readOnly onFocus={event => event.currentTarget.select()} />}
            </address>
          </section>

          <section className={styles.schedule} aria-labelledby="guest-hours">
            <h2 id="guest-hours">{t.hours.title}</h2>
            <div className={styles.timetable}>
              <FaClock aria-hidden="true" />
              <dl className={styles.hours}>
                <div data-today={!!visit.hours && !visit.monday}>
                  <dt>{t.hours.tueSun}</dt>
                  <dd><time dateTime="15:00">15:00</time> – <time dateTime="22:00">22:00</time></dd>
                </div>
                <div data-today={visit.monday}><dt>{t.hours.monday}</dt><dd>{t.hours.closed}</dd></div>
              </dl>
            </div>
          </section>
        </div>

        <div className={styles.lower}>
          <div className={styles.signature}>
            <span>© {new Date().getFullYear()} Shah Restaurant<span className={styles.district}> · Amsterdam-Noord</span></span>
            {activeSocials.length > 0 && <div className={styles.socials}>
              {activeSocials.map(s => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer"
                aria-label={s.label + " · " + newTab} title={s.label}>
                <s.icon aria-hidden="true" />
              </a>)}
            </div>}
          </div>
          <OtherBrands current="restaurant" language={lang} onExpand={showDetails} />
          <details onToggle={event => showDetails(event.currentTarget)}>
            <summary id="guest-legal">{t.footer.legal}</summary>
            <nav aria-labelledby="guest-legal">
              <Link href="/privacy" prefetch={false} aria-current={active("/privacy")} hrefLang={lang === "ru" ? "en" : undefined}>
                {t.footer.privacy}
              </Link>
              <button type="button" onClick={() => window.dispatchEvent(new Event("shah:privacy-preferences"))}>
                {pick3(lang, "Cookievoorkeuren", "Cookie preferences", "Настройки cookie")}
              </button>
              <Link href="/terms" prefetch={false} aria-current={active("/terms")} hrefLang={lang === "ru" ? "en" : undefined}>
                {t.footer.terms}
              </Link>
            </nav>
          </details>
        </div>
      </div>
      <button type="button" onClick={() => {
        const destination = document.querySelector<HTMLElement>("[data-site-header] [data-home-link]");
        const target = destination?.getClientRects().length ? destination : document.getElementById("main-content");
        target?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }} aria-label={topLabel} title={topLabel} tabIndex={showTop ? 0 : -1} aria-hidden={!showTop}
        data-back-top className={styles.backTop}>
        <FaArrowUp aria-hidden="true" />
      </button>
    </footer>
  );
}
