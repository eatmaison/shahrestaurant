"use client";

import Link from "./LocaleLink";
import { localePath, pick3, PUBLIC_PATHS } from "../lib/locale";
import { BrandLogo } from "./BrandLogo";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FaArrowUp, FaCalendarCheck, FaClock, FaEnvelope, FaLocationDot, FaPhone } from "./icons/fa6";
import { useLang, useStore } from "../providers";
import { SOCIAL_PLATFORMS } from "./socialIcons";
import styles from "./footer.module.css";
import { OtherBrands } from "./other-brands";
import { activeDestination, ADDRESS, DIRECTIONS, PHONE, useVisitInfo, contactCard, socialUrl, focusBookingDate } from "./guestNavigation";

export function Footer() {
  const { t, lang } = useLang();
  const { socialLinks } = useStore();
  const pathname = usePathname();
  const visit = useVisitInfo(lang);
  const [showTop, setShowTop] = useState(false);
  const [topDocked, setTopDocked] = useState(false);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const footerRef = useRef<HTMLElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const measure = () => {
      const bounds = footer.getBoundingClientRect();
      setTopDocked(bounds.top < window.innerHeight && bounds.bottom > 0);
    };
    measure();
    if (typeof window.IntersectionObserver === "function") {
      const observer = new IntersectionObserver(([entry]) => setTopDocked(entry.isIntersecting));
      observer.observe(footer);
      return () => observer.disconnect();
    }
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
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
  const booking = active("/reservations");
  const topLabel = pick3(lang, "Terug naar boven", "Back to top", "Наверх");
  const newTab = pick3(lang, "nieuw tabblad", "new tab", "в новой вкладке");
  const copyText = pick3(lang, "Adres kopiëren", "Copy address", "Скопировать адрес");
  const nav = [
    { href: "/order", label: pick3(lang, "Menukaart", "Menu", "Меню") },
    ...(visit.dinner ? [{ href: PUBLIC_PATHS.christmas.nl, label: visit.dinner }] : []),
    { href: "/events", label: t.nav.events },
    { href: "/events/gallery", label: t.nav.eventsGallery },
    { href: "/#faq", label: pick3(lang, "Veelgestelde vragen", "FAQs", "Частые вопросы") },
  ];

  return (
    <footer ref={footerRef} data-site-footer className={`${styles.footer} relative overflow-hidden`}>
      <div className="gold-rule absolute inset-x-0 top-0" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className={styles.explore} aria-label={pick3(lang, "Plan uw bezoek", "Plan your visit", "Планирование визита")}>
          <Link className={styles.book} href="/reservations" aria-current={booking} onClick={event => {
            if (booking) focusBookingDate(event);
          }}><FaCalendarCheck aria-hidden="true" />{t.nav.reservations}</Link>
          {nav.map(({ href, label }) => <Link key={href} href={href} prefetch={false}
            aria-current={href.includes("#") ? undefined : active(href)}
            hrefLang={lang === "ru" && href.startsWith("/events") ? "en" : undefined}>
            {label}{lang === "ru" && href.startsWith("/events") && <small lang="en">EN</small>}
          </Link>)}
        </nav>

        <div className={styles.content}>
          <div className={styles.brand}>
            <p className={styles.brandEyebrow}>{pick3(lang, "Indiase keuken", "Indian dining", "Индийская кухня")} · Amsterdam-Noord</p>
            <div className={styles.brandRow}>
              <Link href="/" aria-label="Shah Restaurant" className="inline-block"><BrandLogo tone="adaptive" className="shah-footer-brand" alt="" /></Link>
              <button type="button" onClick={() => {
                const destination = document.querySelector<HTMLElement>("[data-site-header] [data-home-link]");
                const target = destination?.getClientRects().length ? destination : document.getElementById("main-content");
                target?.focus({ preventScroll: true });
                window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
              }} aria-label={topLabel} title={topLabel}
                tabIndex={showTop || topDocked ? 0 : -1} aria-hidden={!showTop && !topDocked}
                data-back-top data-footer-docked={topDocked} className={styles.backTop}>
                <FaArrowUp aria-hidden="true" />
              </button>
            </div>
            <p className={styles.tagline}>{t.footer.tagline}</p>
            {activeSocials.length > 0 && <div className={styles.socials}>
              {activeSocials.map(s => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer"
                aria-label={s.label + " · " + newTab} title={s.label}>
                <s.icon aria-hidden="true" />
              </a>)}
            </div>}
          </div>

          <section aria-labelledby="guest-contact" className={styles.contact}>
            <h2 id="guest-contact">{t.footer.contact}</h2>
            <address>
              <a href={PHONE}><FaPhone aria-hidden="true" />+31 20 341 2995</a>
              <a href="mailto:info@shahrestaurant.nl"><FaEnvelope aria-hidden="true" />info@shahrestaurant.nl</a>
              <a className={styles.textAction} href={contactCard(localePath("/", lang))} download="Shah-Restaurant.vcf">
                {pick3(lang, "Contact opslaan", "Save contact", "Сохранить контакт")} <span aria-hidden="true">↓</span>
              </a>
            </address>
          </section>

          <section className={styles.visit} aria-labelledby="guest-address">
            <h2 id="guest-address">{t.footer.address}</h2>
            <address>
              <a href={DIRECTIONS} target="_blank" rel="noopener noreferrer">
                <FaLocationDot aria-hidden="true" />
                <span>Klaprozenweg 36a<br />1032 KL Amsterdam <span aria-hidden="true">↗</span>
                  <span className="sr-only"> · Google Maps, {newTab}</span>
                </span>
              </a>
              <button type="button" className={styles.textAction} onClick={copyAddress}>{copyText}</button>
              <span role="status">{copy === "copied" ? pick3(lang, "Adres gekopieerd", "Address copied", "Адрес скопирован") :
                copy === "manual" ? pick3(lang, "Kopieer de tekst hieronder.", "Copy the text below.", "Скопируйте текст ниже.") : ""}</span>
              {copy === "manual" && <input ref={addressRef} aria-label={t.footer.address} value={ADDRESS} readOnly onFocus={event => event.currentTarget.select()} />}
            </address>
            <h2 className={styles.schedule}><FaClock aria-hidden="true" />{t.hours.title}</h2>
            <dl className={styles.hours}>
              <div data-today={!!visit.hours && !visit.monday}>
                <dt>{t.hours.tueSun}</dt>
                <dd><time dateTime="15:00">15:00</time> – <time dateTime="22:00">22:00</time></dd>
              </div>
              <div data-today={visit.monday}><dt>{t.hours.monday}</dt><dd>{t.hours.closed}</dd></div>
            </dl>
          </section>

          <OtherBrands current="restaurant" language={lang} />

          <nav aria-labelledby="guest-legal" className={styles.legalLinks}>
            <h2 id="guest-legal">{t.footer.legal}</h2>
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
        </div>
        <div className={styles.rights}>© {new Date().getFullYear()} Shah Restaurant · Amsterdam-Noord. {t.footer.rights}</div>
      </div>
    </footer>
  );
}
