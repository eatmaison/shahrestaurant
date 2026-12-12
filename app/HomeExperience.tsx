"use client";

import { RestaurantPhoto } from "./components/RestaurantPhoto";
import { categoryLabel } from "./lib/categoryLabels";
import { pick3, PUBLIC_PATHS } from "./lib/locale";
import { upcomingChristmasDates } from "./lib/christmas";
import { ChristmasDates } from "./components/ChristmasDates";
import Link from "./components/LocaleLink";
import { BrandLogo } from "./components/BrandLogo";
import { HeroFilm } from "./components/HeroFilm";
import { HeroPoster } from "./components/HeroPoster";
import { DrinkPartners } from "./components/DrinkPartners";
import dynamic from "next/dynamic";
import { ProductImage } from "./components/ProductImage";
import { CatalogFeedback } from "./components/CatalogFeedback";
import { useMemo, useRef, useState } from "react";
import { FaArrowDown, FaArrowLeft, FaArrowRight, FaCalendarCheck, FaChevronDown, FaClock, FaEnvelope, FaExpand, FaFireBurner, FaLocationDot, FaPhone, FaStar, FaUtensils, FaUsers } from "./components/icons/fa6";
import { useLang, useStore } from "./providers";
import { SITE_ID } from "./lib/data";
import type { Product } from "./lib/types";
import type { homeContent } from "./lib/homeContent";
type HomeCopy = (typeof homeContent)[keyof typeof homeContent];
type HomeQuestion = { question: string; answer: string; href?: string; action?: string };
import { MenuSchema } from "./components/MenuSchema";
import { ArrivalInfo } from "./components/ArrivalInfo";
import { useRestaurantClock } from "./lib/useRestaurantClock";
const HomeDialog = dynamic(() => import("./components/HomeDialog").then(module => module.HomeDialog), { ssr: false });
const RichDescription = dynamic(() => import("./components/RichDescription"), { ssr: false });
import { DiningTable } from "./components/DiningTable";
import { useHomeMotion, useHomeTilt, useRichMedia } from "./components/HomeDepth";
import { useHomeChoreography } from "./components/HomeChoreography";
import { usePinnedGallery } from "./components/usePinnedGallery";
import { useHorizontalScroll } from "./components/useHorizontalScroll";
import { homepageInterior } from "./lib/interiorPhotography";
import { FESTIVE_COPY, HOME_PHOTOS } from "./lib/festive";
import { FestivePhoto } from "./components/FestivePhoto";
import { DishIdeas, IdeasLimit, SaveDish, useDishIdeas } from "./components/DishIdeas";
import { MENU_SEARCH_MAX_LENGTH, matchesMenuSearch, normalizeMenuSearch } from "./lib/menuSearch";
import idea from "./components/DishIdeas.module.css";
import styles from "./home.module.css";

const SIGNATURE_IDS = ["tdc-butter-chicken", "tdc-tandoori-mixed-grill", "tdc-tandoori-lamb-chops", "tdc-biryani-lamb", "tdc-tandoori-chicken-tikka", "tdc-samosa-chaat"];
const DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=Klaprozenweg+36a+1032+KL+Amsterdam";

/** A pierced brass frame around Shah’s original vector mark. */
function WelcomeEmblem() {
  return (
    <div className={styles.rosette} aria-hidden="true" data-welcome-emblem>
      <svg viewBox="-180 -180 360 360" fill="none" stroke="currentColor" focusable="false">
        <circle r="174" strokeOpacity=".38" strokeWidth=".8" />
        <circle r="167" strokeDasharray=".6 6" strokeWidth="2" strokeLinecap="round" opacity=".65" />
        <g className={styles.filigree} strokeWidth=".9">
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 30})`}>
              <path d="M0 -160 C-8 -145 -38 -139 -26 -113 Q0 -130 26 -113 C38 -139 8 -145 0 -160 Z" strokeOpacity=".75" />
              <path d="M0 -148 C-7 -138 -17 -138 -13 -126 Q0 -133 13 -126 C17 -138 7 -138 0 -148 Z" strokeOpacity=".45" />
              <path d="M0 -146 Q1 -138 4 -136 Q1 -135 0 -130 Q-1 -135 -4 -136 Q-1 -138 0 -146" stroke="none" fill="currentColor" />
              <circle cx="34" cy="-127" r="1.6" fill="currentColor" />
            </g>
          ))}
        </g>
        <circle r="111" strokeOpacity=".7" />
        <circle r="106" strokeOpacity=".36" strokeWidth=".75" />
        <g className={styles.halo}>
          <circle r="174" strokeDasharray="56 217.32" strokeWidth="1.5" />
          {[0, 90, 180, 270].map(angle => (
            <path key={angle} transform={`rotate(${angle})`} d="M0 -180 L3.5 -174 0 -168 -3.5 -174 Z" fill="currentColor" />
          ))}
        </g>
      </svg>
      <span className={styles.emblemFace} />
    </div>
  );
}

function DishPhoto({ product, large = false }: { product: Product; large?: boolean }) {
  return <span className={large ? styles.productPhoto : styles.dishPhoto}>{product.image
    ? <ProductImage src={product.image} alt={large ? product.name : ""} sizes={large ? "(min-width: 700px) 540px, 90vw" : "(max-width: 700px) 64px, 80px"} />
    : <FaUtensils aria-hidden="true" />}</span>;
}

export default function HomeExperience({ copy, festive, initialTime }: { copy: HomeCopy; festive: boolean; initialTime: string }) {
  const { t, lang } = useLang();
  const { products, reviews, hydrated } = useStore();
  const nowLocal = useRestaurantClock();
  const evenings = festive ? upcomingChristmasDates(nowLocal || initialTime) : [];
  const christmas = FESTIVE_COPY[lang];
  const diningOpen = nowLocal ? new Date(nowLocal.slice(0, 10) + "T12:00:00Z").getUTCDay() !== 1 && nowLocal.slice(11) >= "15:00" && nowLocal.slice(11) < "22:00" : null;
  const eveningPhotoSizes = "(min-width: 1296px) 379px, (min-width: 1051px) calc(33.333vw - 53.333px), (min-width: 701px) calc(33.333vw - 42.667px), calc(100vw - 44px)";
  const rootRef = useRef<HTMLDivElement>(null);
  const heroScrollRef = useRef<HTMLDivElement>(null);
  const filtersRef = useHorizontalScroll<HTMLFieldSetElement>();
  const swipeStart = useRef<{ horizontal: number; vertical: number } | null>(null);
  const richMedia = useRichMedia();
  const preference = useHomeMotion();
  const motion = richMedia && preference.enabled;
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<"ok" | "select" | null>(null);
  const matchParts = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const questions = copy.questions.map((item, index) => ({ item: item as HomeQuestion, index })).filter(({ item }) => {
    const words = (item.question + " " + item.answer).toLowerCase();
    return matchParts.every(part => words.includes(part));
  });
  const [category, setCategory] = useState("");
  const [dishQuery, setDishQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const [showAll, setShowAll] = useState(false);
  const [activeSection, setActiveSection] = useState("menu");
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const { menu, featured, categories } = useMemo(() => {
    const menu = products.filter(product => product.brand === "tandoor");
    const curated = SIGNATURE_IDS.flatMap(id => menu.filter(product => product.id === id));
    return { menu, featured: [...curated, ...menu.filter(product => !SIGNATURE_IDS.includes(product.id))].slice(0, 6), categories: [...new Set(menu.map(product => product.category))] };
  }, [products]);
  const selectedCategory = categories.includes(category) ? category : "";
  const ideas = useDishIdeas(menu);
  const phrase = normalizeMenuSearch(dishQuery);
  const matchedDishes = useMemo(() => {
    const pool = selectedCategory ? menu.filter(product => product.category === selectedCategory) : phrase ? menu : featured;
    if (!phrase) return pool;
    return pool.filter(product => matchesMenuSearch(product, phrase) || normalizeMenuSearch(categoryLabel(product.category, lang)).includes(phrase));
  }, [menu, featured, selectedCategory, phrase, lang]);
  const visibleDishes = showAll ? matchedDishes : matchedDishes.slice(0, 6);
  const { siteReviews, userReviews, avgRating } = useMemo(() => {
    const siteReviews = reviews.filter(review => review.site === SITE_ID && Number.isFinite(review.rating) && review.rating >= 1 && review.rating <= 5 && Number.isFinite(new Date(review.createdAt).getTime()));
    return { siteReviews, userReviews: siteReviews.filter(review => review.text?.trim()).sort((a, b) => b.createdAt - a.createdAt).slice(0, 3), avgRating: siteReviews.length ? siteReviews.reduce((sum, review) => sum + review.rating, 0) / siteReviews.length : 0 };
  }, [reviews]);
  const currency = useMemo(() => new Intl.NumberFormat(pick3(lang, "nl-NL", "en-IE", "ru-RU"), { style: "currency", currency: "EUR" }), [lang]);
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(pick3(lang, "nl-NL", "en-GB", "ru-RU"), { month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }), [lang]);
  const sections = [{ id: "menu", label: copy.menu }, { id: "atmosphere", label: copy.atmosphere }, { id: "story", label: copy.story }, { id: "table", label: pick3(lang, "Uw tafel", "Your table", "Ваш столик") }, { id: "visit", label: copy.visit }, { id: "faq", label: copy.faq }];
  const { gallery, entrance, story, dining, occasions, takeaway } = homepageInterior;
  const photos = gallery.map(photo => ({ src: photo.src, ...photo[lang] }));
  const currentPhoto = photoIndex === null ? null : photos[photoIndex];
  const ingredients = selectedProduct && ((lang === "nl" && selectedProduct.ingredientsNl?.length ? selectedProduct.ingredientsNl : selectedProduct.ingredients) || []);
  const allergens = selectedProduct && ((lang === "nl" && selectedProduct.allergensNl?.length ? selectedProduct.allergensNl : selectedProduct.allergens) || []);

  useHomeTilt(rootRef, motion);
  useHomeChoreography(rootRef, heroScrollRef, motion, setActiveSection);
  usePinnedGallery(rootRef, motion);

  function resetMenu() {
    setCategory("");
    setDishQuery("");
    setShowAll(false);
    filtersRef.current?.focus();
  }

  function changePhoto(direction: number) {
    setPhotoIndex((index) => ((index ?? 0) + direction + photos.length) % photos.length);
  }

  const faqJsonLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: copy.questions.map(item => ({
      "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <div ref={rootRef} className={styles.home} data-cinematic-home="true" data-film-view="opening" data-motion={motion ? "on" : "off"} data-media={richMedia ? "autoplay" : "static"}>
      <noscript><style>{`[data-cinematic-home] [data-js-control]{display:none!important}body:has([data-cinematic-home][data-film-view]) [data-site-header]{position:relative!important;inset:auto!important;background:var(--shah-surface)!important;pointer-events:auto!important}body:has([data-cinematic-home][data-film-view]) [data-site-header-bar]{visibility:visible!important;opacity:1!important;transform:none!important}[data-cinematic-home] [data-film-track]{margin-top:0!important;height:calc(100svh - var(--site-header-height,102px))!important}[data-cinematic-home] [data-film-track]>section{height:100%!important;min-height:0!important}`}</style></noscript>
      <div ref={heroScrollRef} className={styles.heroScroll} data-film-track data-unavailable="true" data-film-state="waiting" data-film-progress="0" data-film-complete="false">
      <section className={styles.hero} aria-label={pick3(lang, "Film van Shah Restaurant", "Shah Restaurant film", "Фильм о Shah Restaurant")}>
        <div className={styles.heroMedia}>
          <HeroPoster lang={lang} alt={pick3(lang, "SHAH Restaurant - gevel en entree", "SHAH Restaurant - façade and entrance", "SHAH Restaurant: фасад и вход")} className={styles.heroImage} />
          <HeroFilm trackRef={heroScrollRef} lang={lang} />
        </div>
        <div className={styles.filmActions} data-film-actions>
          <a href="#intro" aria-label={copy.explore}><FaArrowDown aria-hidden="true" /></a>
          {evenings.length > 0 && <Link prefetch={false} href={PUBLIC_PATHS.christmas.nl}>{christmas.short}</Link>}
          <Link prefetch={false} href="/reservations">{copy.reserve}</Link>
        </div>
      </section>

      </div>

      <div className={styles.pageProgress} data-page-progress aria-hidden="true" />
      <section id="intro" tabIndex={-1} data-scene="opening" data-opening-chapter className={`${styles.section} ${styles.intro} ${styles.opening}`} aria-labelledby="home-title">
        <div className={styles.openingHeading}>
          <div className={styles.signature}>
            <WelcomeEmblem />
            <div className={styles.welcomeBrand} data-welcome-entry data-reveal="visible" data-reveal-kind="welcome">
              <BrandLogo variant="mark" className={styles.welcomeMark} alt="" eager />
              <div><p>Shah Restaurant</p><span>Amsterdam-Noord</span></div>
            </div>
          </div>
          <p className={styles.eyebrow} data-reveal="visible" data-reveal-kind="quiet">{copy.introduction}</p>
          <h1 id="home-title"><span className={styles.titleMask} data-reveal="visible" data-reveal-kind="title"><span>{pick3(lang, "Indiaas restaurant", "Indian restaurant", "Индийский ресторан")}</span></span>{" "}<span className={styles.titleMask} data-reveal="visible" data-reveal-kind="title" data-reveal-delay="110"><span>{pick3(lang, "in Amsterdam-Noord", "in Amsterdam-Noord", "в Амстердам-Норд")}</span></span></h1>
        </div>
        <div className={styles.openingContent}>
          <div data-reveal="visible" data-reveal-kind="left" data-reveal-delay="100"><p className={styles.eyebrow}>{t.home.aboutOverline}</p><h2>{copy.welcome}</h2><div className={styles.facts}><span><FaFireBurner aria-hidden="true" />{copy.food}</span><span><FaUsers aria-hidden="true" />{copy.family}</span></div></div>
          <div data-reveal="visible" data-reveal-kind="rise" data-reveal-delay="180"><p className={styles.lead}>{copy.welcomeText}</p><div className={styles.openingDetails}><a href={DIRECTIONS} target="_blank" rel="noopener noreferrer"><FaLocationDot aria-hidden="true" />Klaprozenweg 36a, Amsterdam-Noord</a><span><FaClock aria-hidden="true" />{t.hours.tueSun} · 15:00–22:00</span><span><FaUtensils aria-hidden="true" />{copy.priceNote}</span></div><div className={styles.actions}><Link href="/reservations" className={styles.primaryButton}><FaCalendarCheck aria-hidden="true" />{copy.reserve}</Link><a href="tel:+31203412995" className={styles.openingPhone}><FaPhone aria-hidden="true" />{copy.call}</a><a href="#table" className={styles.planLink}>{pick3(lang, "Bekijk uw tafel in 3D", "Explore a table in 3D", "Посмотреть столик в 3D")} <FaArrowDown aria-hidden="true" /></a></div></div>
        </div>
      </section>

      {festive && <section id="kerst" data-scene="christmas" className={`${styles.section} ${styles.christmas}`} aria-labelledby="christmas-title">
        <div className={styles.christmasHeading} data-reveal="visible">
          <div>
            <p className={styles.eyebrow}>{christmas.eyebrow}</p>
            <h2 id="christmas-title">{evenings.length ? christmas.title : christmas.eyebrow}</h2>
            <p className={styles.christmasIntro}>{christmas.text}</p>
          </div>
          {evenings.length ? (
            <div>
              <p className={styles.sectionDescription}>{christmas.offer(evenings.length === 2)}</p>
              <ChristmasDates lang={lang} dates={evenings} />
              <Link href={PUBLIC_PATHS.christmas.nl} className={styles.festiveDetails}>{christmas.details} <FaArrowRight aria-hidden="true" /></Link>
            </div>
          ) : <div className={styles.actions}><Link href="/reservations" className={styles.primaryButton}><FaCalendarCheck aria-hidden="true" />{copy.reserve}</Link></div>}
        </div>
        <div className={styles.christmasGrid}>
          {HOME_PHOTOS.map((photo, index) => (
            <figure key={photo} className={styles.christmasPhoto} data-tilt data-reveal="visible" data-reveal-delay={index * 90}>
              <FestivePhoto photo={photo} collection={HOME_PHOTOS} lang={lang}
                sizes={index === 0
                  ? "(max-width: 700px) calc(100vw - 44px), (max-width: 1000px) calc(100vw - 64px), min(100vw - 96px, 1200px)"
                  : "(max-width: 700px) calc(100vw - 44px), (max-width: 1000px) calc(50vw - 40px), min(50vw - 56px, 592px)"} />
            </figure>
          ))}
        </div>
      </section>}

      <nav className={styles.sectionNav} aria-label={copy.explore} data-chapters>
        <div className={styles.sectionNavInner}>
          <div className={styles.chapterTools}>
            <span className={styles.chapterLead}>{copy.explore}<FaArrowDown aria-hidden="true" /></span>
            {richMedia && (
              <button type="button" className={styles.motionToggle} onClick={preference.toggleMotion} aria-pressed={motion}>
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">
                  <path d={motion ? "M4 3h3v10H4zm5 0h3v10H9z" : "M4 2.5 13 8l-9 5.5Z"} />
                </svg>
                {pick3(lang, "Beweging", "Motion", "Анимация")}
              </button>
            )}
          </div>
          <div className={styles.chapterLinks}>
            {sections.map((section, index) => (
              <a key={section.id} href={`#${section.id}`} aria-current={activeSection === section.id ? "location" : undefined}>
                <span aria-hidden="true">0{index + 1}</span>{section.label}
              </a>
            ))}
          </div>
        </div>
      </nav>

      <section id="menu" tabIndex={-1} data-section data-scene="menu" className={`${styles.section} ${styles.menuSection}`} aria-labelledby="menu-title">
        <div className={styles.menuVisual} data-reveal="visible" data-reveal-kind="left">
          <div className={styles.menuPhoto} data-tilt><RestaurantPhoto data-parallax src="/brand/shah-dining-v1.webp" alt={copy.tableAlt} style={{ objectPosition: "60% center" }} fill sizes="(min-width: 1000px) 42vw, 100vw" /></div>
          <div className={styles.photoCaption}><span>Shah Restaurant</span><span>{copy.kitchen}</span></div>
          <p className={styles.menuAside}>{copy.kitchenNote}</p>
          <a href="#atmosphere" className={styles.menuInset} data-tilt><span className={styles.menuInsetPhoto}><RestaurantPhoto src="/brand/shah-table-v1.webp" alt={copy.dishAlt} fill sizes="(max-width: 700px) 110px, 140px" /></span><span>{copy.table}<FaArrowRight aria-hidden="true" /></span></a>
        </div>
        <div className={styles.menuContent} data-reveal="visible" data-reveal-kind="rise">
          <p className={styles.eyebrow}>01 / {copy.kitchen}</p><h2 id="menu-title">{copy.menuTitle}</h2><p className={styles.sectionDescription}>{copy.menuText}</p>
          <CatalogFeedback />
          {hydrated && menu.length > 0 && <>
            <div className={idea.search} role="search" aria-label={copy.searchMenu}>
              <input ref={searchInput} type="search" maxLength={MENU_SEARCH_MAX_LENGTH} value={dishQuery}
                aria-label={copy.searchMenu} placeholder={copy.searchPlaceholder} aria-controls="home-dishes"
                onChange={event => { setDishQuery(event.target.value); setShowAll(false); }} />
              {!!dishQuery && <button type="button" onClick={() => {
                setDishQuery(""); setShowAll(false); searchInput.current?.focus();
              }}>{pick3(lang, "Wis", "Clear", "Очистить")}</button>}
            </div>
            <DishIdeas ideas={ideas} lang={lang} currency={currency} />
            {ideas.full && <IdeasLimit lang={lang} />}
          </>}
          <fieldset ref={filtersRef} tabIndex={0} data-horizontal-category-scroll className={styles.filters} aria-description={pick3(lang, "Veeg of sleep horizontaal. Gebruik de pijltjestoetsen wanneer deze balk focus heeft.", "Swipe or drag horizontally. Use arrow keys when this bar has focus.", "Листайте или перетаскивайте по горизонтали. Когда панель в фокусе, используйте клавиши со стрелками.")}>
            <legend className="sr-only">{copy.category}</legend>
            {[{ value: "", label: phrase ? copy.allCategories : copy.signature }, ...categories.map((value) => ({ value, label: categoryLabel(value, lang) }))].map((option) => (
              <label key={option.value}><input type="radio" name="home-menu-category" value={option.value} checked={selectedCategory === option.value} onChange={() => { setCategory(option.value); setShowAll(false); }} /><span>{option.label}</span></label>
            ))}
          </fieldset>
          <div className={styles.menuMeta}><span>{copy.menuSelection}</span><span>{hydrated ? `${matchedDishes.length} ${copy.menuCount}` : copy.menuLoading}</span></div>
          <div id="home-dishes" className={styles.menuResults} aria-busy={!hydrated}>
            {!hydrated ? <div className={styles.menuSkeleton} role="status" aria-label={copy.menuLoading}>{[0, 1, 2, 3].map((index) => <span key={index} />)}</div> : visibleDishes.length ? <ul data-dish-list className={styles.dishes}>
              {visibleDishes.map((product) => <li className={idea.entry} key={product.id}><button type="button" className={styles.dish} onClick={() => setSelectedProduct(product)} aria-label={`${copy.details}: ${product.name}`}>
                <DishPhoto product={product} /><span className={styles.dishBody}><span className={styles.dishHeading}><span>{product.name}</span><span className={styles.price}>{currency.format(product.price)}</span></span>
                <span className={styles.dishDescription}>{(lang === "nl" && product.descriptionNl) || product.description}</span>{(product.isPopular || product.isNew) && <span className={styles.dishTags}>{product.isPopular && <span><FaStar aria-hidden="true" />{copy.popular}</span>}{product.isNew && <span>{copy.newDish}</span>}</span>}</span><FaArrowRight className={styles.dishArrow} aria-hidden="true" />
              </button><SaveDish lang={lang} product={product} ideas={ideas} /></li>)}
            </ul> : (selectedCategory || phrase) ? <div className={styles.emptyState}><FaUtensils aria-hidden="true" /><p>{copy.noMatches}</p><button type="button" className={styles.textLink} onClick={resetMenu}>{copy.resetMenu}<FaArrowRight aria-hidden="true" /></button></div> : <p className={styles.emptyState}>{copy.menuEmpty} <a href="tel:+31203412995">+31 20 341 2995</a></p>}
          </div>
          <p className="sr-only" role="status">{hydrated ? `${matchedDishes.length} ${copy.menuCount}` : copy.menuLoading}</p>
          {matchedDishes.length > 6 && <button type="button" className={styles.showMore} aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? copy.showLess : copy.showMore}<FaChevronDown aria-hidden="true" /></button>}
          <p className={styles.allergyNote}>{copy.allergy}</p>
          <Link href="/order" className={styles.textLink}>{copy.fullMenu}<FaArrowRight aria-hidden="true" /></Link>
        </div>
      </section>

      <section id="atmosphere" tabIndex={-1} data-section data-scene="gallery" data-pinned-gallery className={styles.gallerySection} aria-labelledby="gallery-title">
        <div className={styles.galleryStage} data-gallery-stage>
        <div className={styles.sectionHeading} data-reveal="visible"><div><p className={styles.eyebrow}>02 / {copy.atmosphere}</p><h2 id="gallery-title">{copy.galleryTitle}</h2></div><p>{copy.galleryText}</p></div>
        <div className={styles.galleryWindow}>
        <div className={styles.galleryGrid} data-gallery-grid>
          {photos.map((photo, index) => <figure key={photo.src} className={styles.galleryItem} data-gallery-card><button type="button" data-tilt onClick={() => setPhotoIndex(index)} aria-label={`${copy.enlarge}: ${photo.title}`} title={`${copy.enlarge}: ${photo.title}`}><RestaurantPhoto data-parallax src={photo.src} alt={photo.alt} fill sizes={index === 0 ? "(min-width: 800px) 50vw, 100vw" : "(min-width: 800px) 25vw, 50vw"} /><span className={styles.expandIcon}><FaExpand aria-hidden="true" /></span></button><figcaption><span>{photo.title}</span><span>0{index + 1}</span></figcaption></figure>)}
        </div>
        </div>
        <div className={styles.galleryFooter} data-gallery-footer><a href="#story" data-gallery-continue className={`${styles.textLink} ${styles.galleryContinue}`} aria-label={pick3(lang, "Verder naar ons verhaal", "Continue to our story", "Дальше, к нашей истории")}>{pick3(lang, "Verder", "Continue", "Дальше")}<FaArrowDown aria-hidden="true" /></a><span className={styles.galleryProgress} role="status" aria-label={pick3(lang, "Galerijfoto", "Gallery photo", "Фото галереи")}><span data-gallery-counter>01</span><span> / {String(photos.length).padStart(2, "0")}</span></span><Link href="/events/gallery" className={styles.textLink}>{copy.fullGallery}<FaArrowRight aria-hidden="true" /></Link></div>
        </div>
      </section>

      <section id="story" tabIndex={-1} data-section data-scene="story" className={styles.storySection} aria-labelledby="story-title">
        <div className={styles.storyInner}>
          <div className={styles.storyContent} data-reveal="visible" data-reveal-kind="left"><p className={styles.eyebrow}>03 / {copy.story}</p><h2 id="story-title">{t.home.storyTitle}</h2><p>{t.home.storyText}</p><blockquote>{t.home.storyQuote}</blockquote><Link href="/events/about" className={styles.textLink}>{copy.storyLink}<FaArrowRight aria-hidden="true" /></Link></div>
          <figure className={styles.storyPhoto} data-reveal="visible" data-reveal-kind="right"><div data-tilt><RestaurantPhoto data-parallax src={story.src} alt={story[lang].alt} fill sizes="(min-width: 900px) 45vw, 100vw" /></div><figcaption><span>{story[lang].title}</span><FaFireBurner aria-hidden="true" /></figcaption></figure>
        </div>
      </section>

      <DiningTable lang={lang} local={nowLocal || initialTime} />

      <section className={`${styles.section} ${styles.eveningSection}`} data-scene="evening" aria-labelledby="evening-title">
        <div className={styles.sectionHeading} data-reveal="visible"><div><p className={styles.eyebrow}>{copy.tableNote}</p><h2 id="evening-title">{copy.evening}</h2></div></div>
        <div className={styles.eveningGrid}>{[
          { href: "/reservations", title: copy.dine, text: copy.dineText, action: copy.reserve, image: { src: dining.src, alt: dining[lang].alt } },
          { href: "/order", title: copy.takeaway, text: copy.takeawayText, action: copy.order, image: { src: takeaway.src, alt: takeaway[lang].alt } },
          { href: "/events", title: copy.gather, text: copy.gatherText, action: copy.exploreEvents, image: { src: occasions.src, alt: occasions[lang].alt } },
        ].map(({ href, title, text, action, image }) => <article key={href} className={styles.eveningItem} data-evening-card data-reveal="visible"><Link href={href} className={styles.eveningPhoto} data-tilt aria-label={action}><RestaurantPhoto data-parallax src={image.src} alt={image.alt} fill sizes={eveningPhotoSizes} /></Link><h3>{title}</h3><p>{text}</p><Link href={href} className={styles.textLink}>{action}<FaArrowRight aria-hidden="true" /></Link></article>)}</div>
      </section>

      <section className={`${styles.section} ${styles.occasions}`} data-scene="occasions" aria-labelledby="occasions-title">
        <div data-reveal="visible"><p className={styles.eyebrow}>{copy.occasions}</p><h2 id="occasions-title">{copy.occasionsTitle}</h2><p className={styles.sectionDescription}>{copy.occasionsText}</p></div>
        <div className={styles.occasionLinks} data-reveal="visible">{[{ href: "/events/birthdays", label: copy.birthdays }, { href: "/events/celebrations", label: copy.celebrations }, { href: "/events/company-catering", label: copy.company }].map((occasion, index) => <Link key={occasion.href} href={occasion.href}><span className={styles.occasionNumber}>0{index + 1}</span><span>{occasion.label}</span><FaArrowRight aria-hidden="true" /></Link>)}</div>
      </section>

      {userReviews.length > 0 && <section data-scene="reviews" className={styles.reviewsSection} aria-labelledby="reviews-title"><div className={styles.sectionHeading}><div><p className={styles.eyebrow}>{t.home.testimonialsOverline}</p><h2 id="reviews-title">{copy.guestTitle}</h2></div><p className={styles.rating}><FaStar aria-hidden="true" /><strong>{avgRating.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} / 5</strong><span>{siteReviews.length} {copy.guestCount}</span></p></div><div className={styles.reviewsGrid}>{userReviews.map((review) => <figure data-review-card key={review.id}><div className={styles.stars} aria-label={`${review.rating} ${copy.outOf}`}>{[1, 2, 3, 4, 5].map((star) => <FaStar key={star} aria-hidden="true" style={{ opacity: star <= Math.round(review.rating) ? 1 : 0.2 }} />)}</div><blockquote>{review.text}</blockquote><figcaption><strong>{review.userName}</strong><time dateTime={new Date(review.createdAt).toISOString()}>{dateFormat.format(new Date(review.createdAt))}</time></figcaption></figure>)}</div></section>}

      <section id="visit" tabIndex={-1} data-section data-scene="visit" className={`${styles.section} ${styles.visit}`} aria-labelledby="visit-title">
        <div data-reveal="visible"><p className={styles.eyebrow}>05 / {copy.visit}</p><h2 id="visit-title">{copy.visitTitle}</h2><p className={styles.sectionDescription}>{copy.visitText}</p><address><FaLocationDot aria-hidden="true" /><span>Klaprozenweg 36a<br />1032 KL Amsterdam</span></address>
          <div className={styles.addressActions} data-js-control>
            <button type="button" onClick={async event => {
              const address = event.currentTarget.parentElement?.previousElementSibling;
              try { await navigator.clipboard.writeText("Klaprozenweg 36a, 1032 KL Amsterdam"); setCopied("ok"); }
              catch {
                if (address) { const range = document.createRange(); range.selectNodeContents(address); const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range); }
                setCopied("select");
              }
            }}>
              {pick3(lang, "Adres kopiëren", "Copy address", "Скопировать адрес")}
            </button>
            <span role="status">{copied === "ok" ? pick3(lang, "Gekopieerd", "Copied", "Скопировано") : copied === "select" ? pick3(lang, "Kopieer het geselecteerde adres", "Copy the selected address", "Скопируйте выделенный адрес") : ""}</span>
          </div>
          <a href={DIRECTIONS} target="_blank" rel="noopener noreferrer" className={styles.textLink}>{copy.directions}<FaArrowRight aria-hidden="true" /></a><a href={DIRECTIONS} target="_blank" rel="noopener noreferrer" className={styles.visitPhoto} data-tilt aria-label={copy.directions}><RestaurantPhoto data-parallax src="/brand/shah-bar-v1.webp" alt={copy.barAlt} style={{ objectPosition: "center 62%" }} fill sizes="(min-width: 701px) 40vw, 90vw" /></a></div>
        <div className={styles.visitDetails}><div className={styles.hoursHeading}><h3><FaClock aria-hidden="true" />{copy.hours}</h3>{diningOpen !== null && <span className={styles.openStatus} data-open={diningOpen}>{diningOpen ? (pick3(lang, "Open volgens openingstijden", "Open during scheduled hours", "Открыто по расписанию")) : (pick3(lang, "Gesloten volgens openingstijden", "Closed during scheduled hours", "Закрыто по расписанию"))}</span>}</div><dl className={styles.hours}><div><dt>{t.hours.tueSun}</dt><dd>15:00–22:00</dd></div><div><dt>{t.hours.monday}</dt><dd>{t.hours.closed}</dd></div></dl><ArrivalInfo /><h3>{copy.contact}</h3><a href="tel:+31203412995" className={styles.contactLink}><FaPhone aria-hidden="true" />+31 20 341 2995</a><a href="mailto:info@shahrestaurant.nl" className={styles.contactLink}><FaEnvelope aria-hidden="true" />info@shahrestaurant.nl</a><Link href="/reservations" className={styles.primaryButton}><FaCalendarCheck aria-hidden="true" />{copy.reserve}<FaArrowRight aria-hidden="true" /></Link></div>
      </section>

      <section id="faq" tabIndex={-1} data-section className={`${styles.section} ${styles.faq}`} data-scene="faq" aria-labelledby="faq-title"><div data-reveal="visible"><p className={styles.eyebrow}>06 / {copy.faq}</p><h2 id="faq-title">{copy.faqTitle}</h2><a className={styles.faqContact} href="mailto:info@shahrestaurant.nl"><FaEnvelope aria-hidden="true" />{copy.email}<FaArrowRight aria-hidden="true" /></a></div><div className={styles.faqList}>
          <div className={styles.findQuestion} data-js-control role="search" aria-label={copy.faqTitle}>
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-controls="shah-answers"
              aria-label={pick3(lang, "Zoek in vragen en antwoorden", "Search questions and answers", "Поиск по вопросам и ответам")}
              placeholder={pick3(lang, "Zoek een antwoord", "Find an answer", "Найти ответ")} />
            {query && <button type="button" onClick={event => {
              event.currentTarget.parentElement?.querySelector("input")?.focus();
              setQuery("");
            }}>{pick3(lang, "Wis", "Clear", "Очистить")}</button>}
            <span role="status">{questions.length} / {copy.questions.length}</span>
          </div>
          <div id="shah-answers">
          {!questions.length && <p className={styles.noMatches}>{pick3(lang, "Probeer een ander zoekwoord of bel ons.", "Try another search or call us.", "Измените запрос или позвоните нам.")} <a href="tel:+31203412995">+31 20 341 2995</a></p>}
          {questions.map(({ item, index }) => <details key={item.question} name="visit-questions"><summary><span className={styles.faqNumber}>{String(index + 1).padStart(2, "0")}</span><span>{item.question}</span><FaChevronDown aria-hidden="true" /></summary><p>{item.answer}{item.href && item.action && <span className={styles.faqActions}><Link href={item.href} className={styles.primaryButton}>{item.action}<FaArrowRight aria-hidden="true" /></Link></span>}</p></details>)}</div></div></section>

      <DrinkPartners site="shah" />

      <section className={styles.closing} data-scene="closing" aria-labelledby="closing-title"><RestaurantPhoto data-parallax src={entrance.src} alt="" fill sizes="100vw" className={styles.closingImage} /><div className={styles.closingShade} /><div className={styles.closingContent} data-reveal="visible"><BrandLogo variant="mark" tone="adaptive" className={styles.closingMark} alt="" /><p className={styles.heroEyebrow}>Shah Restaurant</p><h2 id="closing-title">{copy.closing}</h2><p>{copy.closingText}</p><div className={styles.actions}><Link href="/reservations" className={styles.primaryButton}><FaCalendarCheck aria-hidden="true" />{copy.reserve}</Link><a href="tel:+31203412995" className={styles.heroSecondary}><FaPhone aria-hidden="true" />{copy.call}</a></div></div></section>

      <div className={styles.mobileActions} data-mobile-actions><Link href="/order"><FaUtensils aria-hidden="true" />{copy.order}</Link><Link href="/reservations"><FaCalendarCheck aria-hidden="true" />{copy.reserve}</Link></div>

      {currentPhoto && <HomeDialog titleId="photo-title" closeLabel={copy.close} onClose={() => setPhotoIndex(null)} onKeyDown={(event) => { if (event.key === "Home" || event.key === "End") { event.preventDefault(); setPhotoIndex(event.key === "Home" ? 0 : photos.length - 1); } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); changePhoto(event.key === "ArrowRight" ? 1 : -1); } }}><div className={styles.lightboxPhoto} onTouchStart={(event) => { swipeStart.current = event.touches.length === 1 ? { horizontal: event.touches[0].clientX, vertical: event.touches[0].clientY } : null; }} onTouchCancel={() => { swipeStart.current = null; }} onTouchEnd={(event) => { const start = swipeStart.current; swipeStart.current = null; const end = event.changedTouches[0]; if (start && end && Math.abs(end.clientX - start.horizontal) > 60 && Math.abs(end.clientY - start.vertical) < 50) changePhoto(end.clientX < start.horizontal ? 1 : -1); }}><RestaurantPhoto key={currentPhoto.src} src={currentPhoto.src} alt={currentPhoto.alt} fill sizes="90vw" placeholderFit="contain" /></div><div className={styles.lightboxFooter}><button type="button" onClick={() => changePhoto(-1)} aria-label={copy.previous} title={copy.previous}><FaArrowLeft aria-hidden="true" /></button><div aria-live="polite"><h2 id="photo-title">{currentPhoto.title}</h2><p>{copy.photo} {(photoIndex ?? 0) + 1} / {photos.length}</p></div><button type="button" onClick={() => changePhoto(1)} aria-label={copy.next} title={copy.next}><FaArrowRight aria-hidden="true" /></button></div><nav className={styles.photoThumbnails} aria-label={copy.photoNavigation}>{photos.map((photo, index) => <button type="button" key={photo.src} aria-label={`${copy.viewPhoto}: ${photo.title}`} title={photo.title} aria-current={index === photoIndex ? "true" : undefined} onClick={() => setPhotoIndex(index)}><RestaurantPhoto src={photo.src} alt="" fill sizes="72px" /></button>)}</nav></HomeDialog>}

      {selectedProduct && <HomeDialog titleId="dish-title" closeLabel={copy.close} onClose={() => setSelectedProduct(null)}><div className={styles.productDetails}>{selectedProduct.image && <DishPhoto key={selectedProduct.id} product={selectedProduct} large />}<p className={styles.eyebrow}>{categoryLabel(selectedProduct.category, lang)}</p><h2 id="dish-title">{selectedProduct.name}</h2><p className={styles.productPrice}>{currency.format(selectedProduct.price)}</p><SaveDish lang={lang} product={selectedProduct} ideas={ideas} long /><RichDescription html={(lang === "nl" && selectedProduct.detailedDescription?.nl) || selectedProduct.detailedDescription?.en || (lang === "nl" && selectedProduct.descriptionNl) || selectedProduct.description || ""} />{!!ingredients?.length && <><h3>{copy.ingredients}</h3><ul className={styles.ingredientList}>{ingredients.map((ingredient, index) => <li key={`${ingredient}-${index}`}>{ingredient}</li>)}</ul></>}{!!allergens?.length && <><h3>{copy.allergens}</h3><p className={styles.allergenList}>{allergens.join(", ")}</p></>}<p className={styles.allergyNote}>{copy.allergy}</p><Link href={`/order?dish=${encodeURIComponent(selectedProduct.id)}`} className={styles.primaryButton}><FaUtensils aria-hidden="true" />{copy.order}<FaArrowRight aria-hidden="true" /></Link></div></HomeDialog>}
      <MenuSchema products={visibleDishes} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
