"use client";
import { ShahArrow } from "./ShahArrow";

import Link from "./LocaleLink";
import { getLocalizedRoute, getPublicRoute, HREFLANG, localePath, pick3, PUBLIC_PATHS } from "../lib/locale";
import { SideDrawer } from "./SideDrawer";
import { BrandLogo } from "./BrandLogo";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  FaCalendarCheck, FaChevronDown, FaClock, FaLocationDot,
  FaMoon, FaPhone, FaSun,
} from "./icons/fa6";
import { useLang, useStore, useTheme } from "../providers";
import { activeDestination, DIRECTIONS, focusBookingDate, languageDestination, PHONE, useVisitInfo } from "./guestNavigation";
import styles from "./header.module.css";

export function BagIcon() {
  return <svg aria-hidden="true" width="20" height="22" viewBox="0 0 24 26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
    <path d="M4 8h16l1.5 15H2.5L4 8Z" /><path d="M8 11V6a4 4 0 0 1 8 0v5" />
  </svg>;
}

const LANGUAGES = [
  { code: "nl", name: "Nederlands" },
  { code: "en", name: "English" },
  { code: "ru", name: "Русский" },
] as const;

function plainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function dismiss(details: HTMLDetailsElement, restore = false) {
  details.open = false;
  if (restore) details.querySelector("summary")?.focus({ preventScroll: true });
}

// Keep native disclosure and Tab behavior. Arrow keys are an optional shortcut.
function disclosureKeys(event: KeyboardEvent<HTMLDetailsElement>) {
  const panel = event.currentTarget;
  if (event.key === "Escape" && panel.open) {
    event.preventDefault();
    event.stopPropagation();
    dismiss(panel, true);
    return;
  }
  if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
  if (!keys.includes(event.key) || (!panel.open && !event.key.startsWith("Arrow"))) return;
  const items = Array.from(panel.querySelectorAll<HTMLElement>("a,button"));
  if (!items.length) return;
  event.preventDefault();
  panel.open = true;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const last = items.length - 1;
  const next = event.key === "Home" ? 0 : event.key === "End" ? last
    : event.key === "ArrowUp" ? (index <= 0 ? last : index - 1) : (index + 1) % items.length;
  items[next].focus();
}

/** Real hrefs before hydration. Re-read the URL when the guest opens the menu
 * because dish filters and booking choices can change without navigation. */
function LanguageToggle({ inline = false }: { inline?: boolean }) {
  const { lang, setLang } = useLang();
  const pathname = usePathname();
  const [suffix, setSuffix] = useState("");
  const label = pick3(lang, "Taal kiezen", "Choose language", "Выбрать язык");
  const syncLocation = () => setSuffix(window.location.search + window.location.hash);
  useEffect(() => {
    if (!inline) return;
    const sync = () => setSuffix(window.location.search + window.location.hash);
    queueMicrotask(sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [inline, pathname]);
  const languages = <ul role="list" aria-label={label}>
    {LANGUAGES.map(language => {
      const current = language.code === lang;
      const { href, fallback } = languageDestination(pathname, language.code, suffix);
      const text = <><span aria-hidden="true">{language.code.toUpperCase()}</span>{language.name}
        {fallback && language.code === "ru" && <small>Главная</small>}</>;
      return <li key={language.code}>
        {getLocalizedRoute(pathname)
          ? <a data-language-link href={href} hrefLang={HREFLANG[language.code]} lang={language.code}
            aria-current={current ? "true" : undefined} onClick={event => {
              if (!plainClick(event)) return;
              const panel = event.currentTarget.closest("details");
              if (panel) dismiss(panel, true);
              if (fallback) return;
              event.preventDefault();
              if (!current) setLang(language.code);
            }}>{text}</a>
          : <button type="button" lang={language.code} aria-pressed={current} onClick={event => {
              const panel = event.currentTarget.closest("details");
              if (panel) dismiss(panel, true);
              setLang(language.code);
            }}>{text}</button>}
      </li>;
    })}
  </ul>;
  if (inline) return <div className={styles.inlineLanguages}>{languages}</div>;
  return <details className={styles.languageMenu} data-language-toggle-menu onKeyDown={disclosureKeys}
    onToggle={event => { if (event.currentTarget.open) syncLocation(); }}>
    <summary data-language-toggle lang={lang} aria-label={lang.toUpperCase() + " · " + label}
      title={label}>{lang.toUpperCase()}</summary>
    {languages}
  </details>;
}

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { lang, t } = useLang();
  const { cart, currentUser } = useStore();
  const pathname = usePathname();
  const page = getPublicRoute(pathname)?.key;
  const isHome = page === "home";
  const [open, setOpen] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const visit = useVisitInfo(lang);
  const headerRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const eventsRef = useRef<HTMLButtonElement>(null);
  const onEvents = !!getLocalizedRoute(pathname)?.key.startsWith("events");
  const admin = currentUser?.role === "admin";
  const closeMenu = () => { setOpen(false); setEventsOpen(false); };

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const measure = () => {
      const height = headerRef.current?.getBoundingClientRect().height ?? bar.getBoundingClientRect().height;
      document.documentElement.style.setProperty("--site-header-height", `${height}px`);
    };
    measure();
    if (typeof window.ResizeObserver !== "function") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const dismissOthers = (target: EventTarget | null) => {
      for (const panel of header.querySelectorAll<HTMLDetailsElement>("details[open]")) {
        if (!(target instanceof Node) || !panel.contains(target)) dismiss(panel);
      }
    };
    const keyboardFocus = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Tab") menuToggleRef.current?.removeAttribute("data-pointer-focus");
    };
    const closeNavigation = () => { closeMenu(); dismissOthers(null); };
    const outside = (event: Event) => {
      dismissOthers(event.target);
      if (event.target instanceof Node && !header.contains(event.target)) closeMenu();
    };
    const breakpoint = window.matchMedia("(min-width: 1280px)");
    const layoutChange = () => {
      const hadFocus = header.contains(document.activeElement);
      closeNavigation();
      if (hadFocus) header.querySelector<HTMLAnchorElement>("[data-home-link]")?.focus({ preventScroll: true });
    };
    breakpoint.addEventListener("change", layoutChange);
    document.addEventListener("keydown", keyboardFocus);
    document.addEventListener("focusin", outside);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("popstate", closeNavigation);
    window.addEventListener("shah:film-opening", closeNavigation);
    return () => {
      breakpoint.removeEventListener("change", layoutChange);
      document.removeEventListener("keydown", keyboardFocus);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("popstate", closeNavigation);
      window.removeEventListener("shah:film-opening", closeNavigation);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    headerRef.current?.querySelector<HTMLElement>("#mobile-navigation a")?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const menuLabel = pick3(lang, "Menukaart", "Menu", "Меню");
  const reserve = pick3(lang, "Reserveer", "Reserve", "Забронировать");
  const visitLabel = pick3(lang, "Uw bezoek", "Visit", "Как добраться");
  const cartLabel = cartCount ? `${t.common.yourOrder} · ${cartCount}` :
    pick3(lang, "Winkelmand leeg · bekijk de menukaart", "Empty cart · browse menu", "Корзина пуста · смотреть меню");
  const eventsChildren = [
    { href: "/events", label: t.nav.eventsOverview },
    { href: "/events/about", label: t.nav.eventsAbout },
    { href: "/events/gallery", label: t.nav.eventsGallery },
    { href: "/events/birthdays", label: t.nav.eventsBirthdays },
    { href: "/events/celebrations", label: t.nav.eventsCelebrations },
    { href: "/events/company-catering", label: t.nav.eventsCompanyCatering },
    { href: "/events/company-lunches", label: t.nav.eventsCompanyLunches },
  ];
  const privateLinks = [
    { href: "/account", label: t.nav.account },
    ...(admin ? [{ href: "/parties", label: "Party / Events" }, { href: "/admin", label: t.nav.admin }] : []),
  ];
  const destination = ({ href, label }: { href: string; label: string }, prefetch = true) => (
    <Link key={href} href={href} prefetch={prefetch ? undefined : false}
      aria-current={!href.includes("#") && activeDestination(pathname, href, lang) ? "page" : undefined}
      hrefLang={lang === "ru" && href.startsWith("/events") ? "en" : undefined}
      onClick={event => {
        if (!plainClick(event)) return;
        closeMenu();
        const panel = event.currentTarget.closest("details");
        if (panel) dismiss(panel);
      }}>{label}</Link>
  );

  const bookClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!plainClick(event)) return;
    closeMenu();
    if (page !== "reservations") return;
    focusBookingDate(event);
  };
  const topLinks = <>
    {destination({ href: "/", label: t.nav.home })}
    {destination({ href: "/order", label: menuLabel })}
  </>;
  const eventLinks = eventsChildren.map(link => destination(link, false));
  const utilityLinks = privateLinks.map(link => destination(link, false));
  const seasonalLink = visit.dinner && destination({ href: PUBLIC_PATHS.christmas.nl, label: visit.dinner });
  const actions = <>
    <a href={PHONE} onClick={closeMenu}><FaPhone aria-hidden="true" />{pick3(lang, "Bel Shah", "Call Shah", "Позвонить")}</a>
    <a href={DIRECTIONS} onClick={closeMenu} target="_blank" rel="noopener noreferrer" aria-label={pick3(lang, "Route · Google Maps in nieuw tabblad", "Directions · Google Maps in new tab", "Маршрут · Google Карты в новой вкладке")}><FaLocationDot aria-hidden="true" />
      {pick3(lang, "Route", "Directions", "Маршрут")}<span aria-hidden="true"><ShahArrow /></span></a>
  </>;

  return (
    <header ref={headerRef} data-site-header data-scrolled={scrolled} data-admin-links={admin}
      className={`${styles.header} sticky top-0 z-50`}
      onKeyDown={event => {
        if (event.key !== "Escape" || !open) return;
        event.preventDefault();
        if (eventsOpen && (event.target === eventsRef.current || (event.target as Element).closest("#mobile-events"))) {
          setEventsOpen(false);
          eventsRef.current?.focus();
        } else {
          closeMenu();
          menuToggleRef.current?.focus({ preventScroll: true });
        }
      }}>
      <a href={isHome ? "#intro" : "#main-content"} data-film-skip={isHome ? "true" : undefined} onClick={() => {
        closeMenu();
        if (isHome) {
          window.dispatchEvent(new Event("shah:film-skip"));
          document.getElementById("intro")?.focus({ preventScroll: true });
        }
      }} className={styles.skipLink}>{pick3(lang, isHome ? "Film overslaan en naar inhoud" : "Ga naar inhoud", isHome ? "Skip film to content" : "Skip to content", isHome ? "Пропустить фильм и перейти к содержанию" : "Перейти к содержанию")}</a>
      <div ref={barRef} data-site-header-bar className={`${styles.bar} mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8`}>
        <button type="button" ref={menuToggleRef} data-open-navigation aria-haspopup="dialog"
          onClick={event => {
            if (open) closeMenu();
            else {
              const trigger = event.currentTarget;
              trigger.toggleAttribute("data-pointer-focus", event.detail > 0);
              trigger.focus({ preventScroll: true });
              setEventsOpen(onEvents);
              setOpen(true);
            }
          }}
          className={styles.menuToggle}
          aria-label={open ? pick3(lang, "Menu sluiten", "Close menu", "Закрыть меню") : pick3(lang, "Menu openen", "Open menu", "Открыть меню")}
          aria-expanded={open} aria-controls={open ? "mobile-navigation" : undefined}>
          <svg aria-hidden="true" width="23" height="22" viewBox="0 0 24 22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            <path d="M2 4h20M2 11h20M2 18h14" />
          </svg>
        </button>
        <Link data-home-link href="/" aria-label="Shah Restaurant · Amsterdam" className={styles.brand} onClick={closeMenu}>
          <BrandLogo className={styles.brandArtwork} alt="" eager={!isHome || scrolled} />
          <BrandLogo variant="mark" className={styles.brandMark} alt="" eager={!isHome || scrolled} />
          <span className={styles.brandCaption}>Restaurant · Amsterdam</span>
          <span className={styles.mobileWordmark}>Shah<small>Restaurant</small></span>
        </Link>
        <nav aria-label={pick3(lang, "Hoofdnavigatie", "Primary navigation", "Основная навигация")} className={styles.desktopNav}>
          {topLinks}
          {seasonalLink}
          <details className={styles.dropdown} onKeyDown={disclosureKeys}>
            <summary data-active={onEvents}>{t.nav.events}<FaChevronDown aria-hidden="true" /></summary>
            <div className={styles.eventLinks}>
              {lang === "ru" && <span className={styles.languageNote}>На английском языке</span>}
              {eventLinks}
            </div>
          </details>
          {!admin && destination({ href: "/#visit", label: visitLabel })}
          {utilityLinks}
        </nav>

        <div className={styles.headerActions}>
          <div className={styles.languageControl} onFocus={() => { if (open) closeMenu(); }}><LanguageToggle /></div>
          <button type="button" className={styles.themeControl} onClick={toggleTheme}
            aria-label={theme === "light" ? t.common.darkMode : t.common.lightMode}
            title={theme === "light" ? t.common.darkMode : t.common.lightMode} suppressHydrationWarning>
            <span className="grid place-items-center" suppressHydrationWarning>
              {theme === "light" ? <FaMoon aria-hidden="true" /> : <FaSun aria-hidden="true" />}
            </span>
          </button>
          <Link href={cartCount > 0 ? "/order?cart=1" : "/order"} prefetch={false}
            onClick={event => {
              if (!plainClick(event)) return;
              closeMenu();
              if (cartCount > 0 && pathname === localePath("/order", lang)) {
                event.preventDefault();
                window.dispatchEvent(new Event("open-cart-modal"));
              }
            }} aria-label={cartLabel} title={cartLabel} data-header-cart>
            <BagIcon />
            {cartCount > 0 && <span className={styles.cartBadge} aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</span>}
          </Link>
          <Link href="/reservations" onClick={bookClick} className={`${styles.reserve} btn-shine`}
            aria-label={reserve} aria-current={page === "reservations" ? "page" : undefined}>
            <FaCalendarCheck aria-hidden="true" /><span>{reserve}</span>
          </Link>
        </div>
      </div>
      {open && (
        <SideDrawer kind="navigation" lang={lang} title={pick3(lang,"Navigatie","Navigation","Навигация")} close={closeMenu}>
        <div data-site-mobile-panel className={styles.mobilePanel}>
          <nav id="mobile-navigation" aria-label={pick3(lang, "Mobiele navigatie", "Mobile navigation", "Мобильная навигация")}>
            <div className={styles.quickLinks}>
              <Link href="/reservations" onClick={bookClick} aria-current={page === "reservations" ? "page" : undefined}>
                <FaCalendarCheck aria-hidden="true" />{t.nav.reservations}
              </Link>
              {actions}
            </div>
            <p className={styles.schedule}><FaClock aria-hidden="true" />{visit.hours || `${t.hours.tueSun} · 15:00 – 22:00`}</p>
            <div className={styles.mobileLinks}>
              {topLinks}
              {seasonalLink}
              <button type="button" ref={eventsRef} data-active={onEvents} onClick={() => setEventsOpen(value => !value)}
                aria-expanded={eventsOpen} aria-controls={eventsOpen ? "mobile-events" : undefined}>
                {t.nav.events}<FaChevronDown aria-hidden="true" />
              </button>
              {eventsOpen && <div id="mobile-events" className={styles.mobileEvents}>
                {lang === "ru" && <span className={styles.languageNote}>На английском языке</span>}
                {eventLinks}
              </div>}
              {destination({ href: "/#visit", label: visitLabel })}
              {utilityLinks}
            </div>
            <div className={styles.drawerPreferences}>
              <LanguageToggle inline />
              <button type="button" className={styles.drawerTheme} onClick={toggleTheme}
                aria-label={theme === "light" ? t.common.darkMode : t.common.lightMode}
                aria-pressed={theme === "light"} suppressHydrationWarning>
                {theme === "light" ? <FaMoon aria-hidden="true" /> : <FaSun aria-hidden="true" />}
                {theme === "light" ? t.common.darkMode : t.common.lightMode}
              </button>
            </div>
          </nav>
        </div>
        </SideDrawer>
      )}
    </header>
  );
}
