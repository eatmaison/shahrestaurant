"use client";
import { ShahArrow } from "../components/ShahArrow";
import { readSessionValue, removeSessionValue } from "../lib/clientStorage";
import { categoryLabel } from "../lib/categoryLabels";
import { pick3 } from "../lib/locale";
import { formatEuro } from "../lib/money";

import Image from "next/image";
import Link from "../components/LocaleLink";
import { MenuSchema } from "../components/MenuSchema";
import { CatalogFeedback } from "../components/CatalogFeedback";
import { firstMenuQueryValue, MENU_SEARCH_MAX_LENGTH, menuSearchInput, normalizeMenuSearch, type MenuSearchParams } from "../lib/menuSearch";
import { localePath } from "../lib/locale";
import { useRestaurantClock } from "../lib/useRestaurantClock";
import { OrderConfirmation } from "../components/OrderConfirmation";
import type { Order } from "../lib/types";
import { use, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  FaArrowRight,
  FaBagShopping,
  FaCalendarDays,
  FaCartShopping,
  FaChevronLeft,
  FaChevronRight,
  FaCircleCheck,
  FaClock,
  FaLock,
  FaMagnifyingGlass,
  FaMinus,
  FaPlus,
  FaStar,
  FaStore,
  FaTrash,
  FaTruck,
  FaXmark,
} from "../components/icons/fa6";
import { MdMenuBook } from "../components/icons/md";
import { useLang, useStore } from "../providers";
import dynamic from "next/dynamic";
import { ORDER_DISH_IMAGE_SIZES, ProductImage } from "../components/ProductImage";
import { SideDrawer } from "../components/SideDrawer";
import { BagIcon } from "../components/header";
const ProductDetailsModal = dynamic(() => import("../components/ProductDetailsModal"), { ssr: false });
import {
  categoryIconFor,
  COMPANY_DISCOUNT_PCT,
  COMPANY_MIN_ORDER,
  DELIVERY_FEE,
  FREE_DELIVERY_FROM,
  isDrinkCategory,
  isMenuEligibleCategory,
  MENU_UPGRADE_PRICE,
  MIN_ORDER,
  POINTS_EARN_EVERY,
  VIP_DISCOUNT_PCT,
} from "../lib/data";
import { cartKeyForProduct, grillSideLabel, GRILL_SIDE_OPTIONS, isGrillSideRequired, parseCartKey } from "../lib/cart";
import type { Brand, Category, GrillSideChoice, MenuUpgrades, Product } from "../lib/types";
import { cartMenuPriceTotals, normalizeMenuUpgrades, softDrinksForMenu } from "../lib/menuUpgrades";
import styles from "./order.module.css";
import design from "./menuDiscovery.module.css";
import ui from "./Checkout.module.css";
import { CheckoutFields } from "./CheckoutFields";
import { pickupMap, postcodeFeedback, validConfirmationEmail } from "./checkoutReview";
import { dishCount, indexMenu, menuCopy, menuSearchPath, searchMenu, selectMenu, type MenuSort, type MenuView } from "./menuDiscovery";
import { OrderSheet } from "./OrderSheet";
import { useCinematicPageReady } from "../lib/useCinematicPageReady";
import { catalogForDisplay, initialCatalogSelection } from "../lib/catalogDisplay";
import type { PublicCatalogSnapshot } from "../lib/publicCatalogTypes";
import "../cinematic.css";

type CartLine = { key: string; product: Product; qty: number; sideChoice?: GrillSideChoice };

function CartLinePhoto({ product }: { product: Product }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const src = product.image;
  let optimized = !!src && src.startsWith("/") && !src.startsWith("//");
  try {
    const url = new URL(src ?? "");
    optimized ||= url.protocol === "https:" && url.hostname.endsWith(".digitaloceanspaces.com");
  } catch { /* Unsupported image sources use the solid cart background. */ }

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || visible || !optimized) return;
    const hasVisibleBox = () => {
      const rect = frame.getBoundingClientRect();
      const style = getComputedStyle(frame);
      return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
    };
    if (typeof IntersectionObserver === "undefined") {
      const reveal = () => { if (hasVisibleBox()) setVisible(true); };
      const initialFrame = requestAnimationFrame(reveal);
      window.addEventListener("resize", reveal);
      return () => {
        cancelAnimationFrame(initialFrame);
        window.removeEventListener("resize", reveal);
      };
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0) || !hasVisibleBox()) return;
      setVisible(true);
      observer.disconnect();
    }, { rootMargin: "200px" });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [optimized, visible]);

  if (!src || !optimized) return null;
  return (
    <div ref={frameRef} className={styles.cartLinePhoto} aria-hidden="true">
      {visible && <ProductImage src={src} alt="" sizes="(min-width: 1024px) 240px, (min-width: 480px) 384px, calc(100vw - 42px)" loading="lazy" fetchPriority="low" />}
    </div>
  );
}

function requestedSelection(snapshot: PublicCatalogSnapshot | null, requestedBrand?: string, category?: string, subcategory?: string) {
  const initial = initialCatalogSelection(snapshot);
  const brand = snapshot?.brands.find(item => item.id === requestedBrand) ?? snapshot?.brands.find(item => item.id === initial.brand);
  const group = brand?.categories.find(item => item.name === category) ?? brand?.categories.find(item =>
    snapshot?.products.some(product => product.brand === brand.id && inCategory(product, item.name)));
  const sub = group?.subcategories?.find(item => item.name === subcategory);
  return { brand: brand?.id ?? initial.brand, category: group?.name ?? initial.category, subcategory: sub?.name ?? "all" };
}

function inCategory(product: Product, category: Category) {
  return category === "Drinks" ? isDrinkCategory(product.category) : product.category === category;
}

function subLabel(name: string, lang: "nl" | "en" | "ru") {
  if (name === "Side Dish") return pick3(lang, "Curry’s en rijst", "Curries and rice", "Карри и рис");
  if (name === "Side") return pick3(lang, "Sauzen en extra’s", "Sauces and extras", "Соусы и добавки");
  return categoryLabel(name, lang);
}

function useMenuDiscovery(menuProducts: Product[], brands: PublicCatalogSnapshot["brands"], activeBrand: Brand, deferredSearch: string) {
  const searching = Boolean(normalizeMenuSearch(deferredSearch));
  const index = useMemo(() => searching ? indexMenu(menuProducts, brands) : [], [searching, menuProducts, brands]);
  const matches = useMemo(() => searching ? searchMenu(index, deferredSearch) : menuProducts, [searching, index, deferredSearch, menuProducts]);
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of menuProducts) {
      if (product.brand !== activeBrand) continue;
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
      if (product.category !== "Drinks" && isDrinkCategory(product.category)) counts.set("Drinks", (counts.get("Drinks") ?? 0) + 1);
    }
    return counts;
  }, [menuProducts, activeBrand]);
  return { searching, matches, categoryCounts };
}

export default function OrderExperience({ searchParams, initialCatalog = null, initialDesktop }: { searchParams: Promise<MenuSearchParams>; initialCatalog?: PublicCatalogSnapshot | null; initialDesktop?: boolean }) {
  const query = use(searchParams);
  const cinematicRootRef = useRef<HTMLDivElement>(null);
  useCinematicPageReady(cinematicRootRef, "menu");
  const { t, lang } = useLang();
  const { products, brands: liveBrands, cart, menuUpgrades, setMenuUpgrades, addToCart, removeFromCart, currentUser, placeOrder, restaurantStatus, hydrated, catalogStatus } = useStore();
  const [hasSeenReady, setHasSeenReady] = useState(catalogStatus === "ready");
  useEffect(() => {
    if (catalogStatus === "ready") queueMicrotask(() => setHasSeenReady(true));
  }, [catalogStatus]);
  const catalog = catalogForDisplay(initialCatalog, products, liveBrands, catalogStatus, hasSeenReady);
  const brands = catalog.brands;
  const menuReady = hydrated || catalog.usingInitial;
  const requestedBrand = firstMenuQueryValue(query.brand);
  const requestedCategory = firstMenuQueryValue(query.category);
  const requestedSubcategory = firstMenuQueryValue(query.subcategory);
  const [initialSelection] = useState(() => requestedSelection(initialCatalog, requestedBrand, requestedCategory, requestedSubcategory));
  const [search, setSearch] = useState(() => menuSearchInput(query.q));
  const searchRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<MenuView>("category");
  const [sort, setSort] = useState<MenuSort>("default");
  const copy = menuCopy[lang];
  const focusSearch = () => {
    searchRef.current?.focus({ preventScroll: true });
    searchRef.current?.scrollIntoView({ block: "center", behavior: "instant" });
  };
  const publishQuery = (value: string) => {
    const current = new URL(window.location.href);
    const path = menuSearchPath(current, value);
    if (path !== current.pathname + current.search + current.hash) window.history.pushState(null, "", path);
  };
  const clearSearch = () => {
    setSearch("");
    setView("category");
    publishQuery("");
  };
  const resetSearch = () => {
    clearSearch();
    focusSearch();
  };
  const revealResults = () => {
    requestAnimationFrame(() => {
      const root = cinematicRootRef.current;
      if (!root) return;
      const target = Array.from(root.querySelectorAll<HTMLElement>("[data-menu-results]")).find(el => el.offsetWidth);
      if (!target) return;
      const offset = (parseFloat(getComputedStyle(root).getPropertyValue("--site-header-height")) || 76)
        + (root.querySelector<HTMLElement>("[data-menu-tabs]")?.offsetHeight ?? 0) + 10;
      const top = target.getBoundingClientRect().top;
      if (top < offset || top > window.innerHeight * .65) window.scrollBy({ top: top - offset, behavior: "instant" });
    });
  };
  const addressableQuery = useSearchParams().get("q");

  // Native history changes keep the checkout draft mounted, including Back/Forward.
  useEffect(() => {
    queueMicrotask(() => {
      setSearch(menuSearchInput(addressableQuery ?? undefined));
      if (addressableQuery) setView("category");
    });
  }, [addressableQuery]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    const current = new URL(window.location.href);
    for (const name of ["dish", "cart"]) {
      const input = event.currentTarget.elements.namedItem(name);
      if (input instanceof HTMLInputElement) {
        input.disabled = !current.searchParams.has(name);
        input.value = current.searchParams.get(name) ?? "";
      }
    }
    const submitted = menuSearchInput(searchRef.current?.value ?? search);
    event.preventDefault();
    publishQuery(submitted);
    setSearch(submitted.trim());
    setView("category");
    searchRef.current?.blur();
    revealResults();
  };

  // Keep both SSR lists for native/no-JS access; hydrate only the visible cards thereafter.
  // The server's device hint renders one layout; null (no hint) keeps both for no-JS access.
  const [desktopViewport, setDesktopViewport] = useState<boolean | null>(initialDesktop ?? null);
  useEffect(() => {
    const viewport = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktopViewport(viewport.matches);
    queueMicrotask(update);
    viewport.addEventListener("change", update);
    return () => viewport.removeEventListener("change", update);
  }, []);

  const [categoryPicker, setCategoryPicker] = useState<{ brand: Brand; expanded: Category | null } | null>(null);
  const categoryBar = useRef<HTMLDivElement>(null);
  const [activeBrand, setActiveBrand] = useState<Brand>(initialSelection.brand);
  const [activeCategory, setActiveCategory] = useState<Category>(initialSelection.category);
  const [activeSubcategory, setActiveSubcategory] = useState<Category | "all">(initialSelection.subcategory);
  const categorySelectionTouched = useRef(false);
  const liveDefaultApplied = useRef(false);
  useEffect(() => {
    if (catalogStatus !== "ready" || liveDefaultApplied.current) return;
    liveDefaultApplied.current = true;
    if (categorySelectionTouched.current) return;
    // The live catalogue can arrive after an older server snapshot or a fallback.
    const next = requestedSelection({ products, brands: liveBrands }, requestedBrand, requestedCategory, requestedSubcategory);
    queueMicrotask(() => {
      setActiveBrand(next.brand); setActiveCategory(next.category); setActiveSubcategory(next.subcategory);
    });
  }, [catalogStatus, products, liveBrands, requestedBrand, requestedCategory, requestedSubcategory]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [form, setForm] = useState({
    name: currentUser?.name ?? "",
    email: currentUser?.email ?? "",
    phone: currentUser?.phone ?? "",
    address: "",
    postcode: "",
    note: "",
  });
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [showCartModal, setShowCartModal] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [pointsToUse, setPointsToUse] = useState(0);
  // How the customer wants to receive the order: delivered, or picked up in person.
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("delivery");
  const [scheduleType, setScheduleType] = useState<"asap" | "once" | "workdays">("asap");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const localNow = useRestaurantClock();
  const today = localNow.slice(0, 10);
  const deferredSearch = useDeferredValue(search);
  const linkedDishHandled = useRef(false);

  const nextOpen = restaurantStatus.nextOpening;

  // "We will start preparing your order today / on Tuesday from 15:00."
  const preOrderNote = useMemo(() => {
    if (!nextOpen) return null;
    if (nextOpen.daysAhead === 0) return t.hours.preOrderToday;
    const dayNames =
      pick3(lang,
        ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"],
        ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        ["в воскресенье", "в понедельник", "во вторник", "в среду", "в четверг", "в пятницу", "в субботу"]);
    const dayName = dayNames[nextOpen.weekday] ?? "";
    return t.hours.preOrderDay.replace("{day}", dayName);
  }, [nextOpen, t, lang]);

  // Auto-fill the delivery form from the customer's saved profile (name, phone,
  // last address & postcode). Only fills empty fields, so the customer can still
  // edit or clear them to deliver somewhere else.
  useEffect(() => {
    if (!currentUser) return;
    queueMicrotask(() => {
      setForm((f) => ({
        ...f,
        name: f.name || currentUser.name || "",
        email: currentUser.email || f.email,
        phone: f.phone || currentUser.phone || "",
        address: f.address || currentUser.address || "",
        postcode: f.postcode || currentUser.postcode || "",
      }));
    });
  }, [currentUser]);

  useEffect(() => {
    if (!hydrated || !products.length || linkedDishHandled.current) return;
    linkedDishHandled.current = true;
    const url = new URL(window.location.href);
    // A submitted/addressable search is explicit, even when it requests an empty query.
    if (url.searchParams.has("q")) return;
    const product = products.find(product => product.id === url.searchParams.get("dish"));
    if (!product) return;
    queueMicrotask(() => setSearch(product.name));
    url.searchParams.delete("dish"); window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [products, hydrated]);

  const menuProducts = catalog.products;
  const subcategoriesOf = useCallback((brandId: string, categoryName: string) =>
    brands.find((b) => b.id === brandId)?.categories.find((c) => c.name === categoryName)?.subcategories ?? [], [brands]);

  const categoryMatchesProduct = useCallback((product: Product, category: Category) => {
    if (category === "Drinks") {
      if (!isDrinkCategory(product.category)) return false;
    } else if (product.category !== category) {
      return false;
    }
    if (subcategoriesOf(activeBrand, category).length === 0) return true;
    return activeSubcategory === "all" || product.subcategory === activeSubcategory;
  }, [activeBrand, activeSubcategory, subcategoriesOf]);

  const { searching, matches, categoryCounts } = useMenuDiscovery(menuProducts, brands, activeBrand, deferredSearch);
  const acrossMenu = searching || view !== "category";
  const section = acrossMenu ? matches : menuProducts.filter(product => product.brand === activeBrand && categoryMatchesProduct(product, activeCategory));
  const visible = selectMenu(section, view, sort, lang);
  const filters = (["all", "popular", "new", "offer"] as const).filter(key => key === "all" ||
    key === view || menuProducts.some(p => key === "popular" ? p.isPopular : key === "new" ? p.isNew : p.bogoEnabled));
  const heading = searching ? pick3(lang, "Zoekresultaten", "Search results", "Результаты поиска") :
    view !== "category" ? copy[view] : categoryLabel(activeSubcategory === "all" ? activeCategory : activeSubcategory, lang);

  /** The active restaurant's admin-managed config (safe fallback while loading). */
  const activeBrandCfg = brands.find((b) => b.id === activeBrand) ?? brands[0];

  /** House brand (this website's restaurant) always listed first in the switcher. */
  const sortedBrands = [...brands].sort((a, b) => (a.id === "tandoor" ? -1 : b.id === "tandoor" ? 1 : 0));

  // Keep the selected restaurant/category valid when the admin edits menus.
  useEffect(() => {
    if (brands.length === 0) return;
    const brand = brands.find((b) => b.id === activeBrand);
    const firstCategoryWithProducts = (targetBrand: Brand) => {
      const config = brands.find((b) => b.id === targetBrand);
      return config?.categories.find((category) => menuProducts.some((product) => product.brand === targetBrand && categoryMatchesProduct(product, category.name)))?.name;
    };
    if (!brand) {
      queueMicrotask(() => {
        setActiveBrand(brands[0].id);
        setActiveCategory(firstCategoryWithProducts(brands[0].id) ?? brands[0].categories[0]?.name ?? "");
        setActiveSubcategory("all");
      });
    } else if (!brand.categories.some((c) => c.name === activeCategory)) {
      queueMicrotask(() => {
        setActiveCategory(firstCategoryWithProducts(activeBrand) ?? brand.categories[0]?.name ?? "");
        setActiveSubcategory("all");
      });
    } else if (subcategoriesOf(activeBrand, activeCategory).length === 0 && activeSubcategory !== "all") {
      queueMicrotask(() => setActiveSubcategory("all"));
    } else if (activeSubcategory !== "all" && !subcategoriesOf(activeBrand, activeCategory).some((s) => s.name === activeSubcategory)) {
      queueMicrotask(() => setActiveSubcategory("all"));
    } else if (menuProducts.length > 0 && !menuProducts.some((product) => product.brand === activeBrand && categoryMatchesProduct(product, activeCategory))) {
      const nextCategory = firstCategoryWithProducts(activeBrand);
      if (nextCategory && nextCategory !== activeCategory) queueMicrotask(() => {
        setActiveCategory(nextCategory);
        setActiveSubcategory("all");
      });
    }
  }, [brands, menuProducts, activeBrand, activeCategory, activeSubcategory, categoryMatchesProduct, subcategoriesOf]);

  // Keep the selected item visible in the desktop directory, without scrolling the page.
  useEffect(() => {
    if (desktopViewport === false) return;
    const current = cinematicRootRef.current?.querySelector<HTMLElement>(
      activeSubcategory === "all" ? '[data-category-list] [data-category][aria-pressed="true"]'
        : '[data-category-list] [data-subcategory][aria-pressed="true"]'
    );
    const list = current?.closest<HTMLElement>("[data-category-list]");
    if (current && list && list.scrollHeight > list.clientHeight) {
      const offset = current.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (offset < 0) list.scrollTop += offset - 8;
      else if (offset + current.offsetHeight > list.clientHeight) list.scrollTop += offset + current.offsetHeight - list.clientHeight + 8;
    }
  }, [activeCategory, activeBrand, activeSubcategory, desktopViewport, menuReady]);

  // Expanding a group is local to the drawer. Only the final choice changes the menu.
  useEffect(() => {
    if (!categoryPicker?.expanded) return;
    const parent = cinematicRootRef.current?.querySelector<HTMLElement>('[data-jump][aria-expanded="true"]');
    const scroller = parent?.closest<HTMLElement>("[data-drawer-scroll]");
    if (!parent || !scroller) return;
    const panel = parent.nextElementSibling;
    const bounds = scroller.getBoundingClientRect();
    if (panel && panel.getBoundingClientRect().bottom > bounds.bottom - 8) {
      scroller.scrollTop += parent.getBoundingClientRect().top - bounds.top - 8;
      const selection = panel.querySelector('[aria-pressed="true"]');
      if (selection) scroller.scrollTop += Math.max(0, selection.getBoundingClientRect().bottom - bounds.bottom + 8);
    }
  }, [categoryPicker]);

  function recordSelection(brand: Brand, category?: Category, subcategory = "all") {
    const url = new URL(window.location.href);
    for (const key of ["q", "dish", "brand", "category", "subcategory"]) url.searchParams.delete(key);
    if (brand !== "tandoor") url.searchParams.set("brand", brand);
    if (category) url.searchParams.set("category", category);
    if (category && subcategory !== "all") url.searchParams.set("subcategory", subcategory);
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }

  const selectBrand = (brand: Brand) => {
    categorySelectionTouched.current = true;
    setSearch("");
    recordSelection(brand, brand === activeBrand ? activeCategory : undefined, activeSubcategory);
    setView("category");
    revealResults();
    if (brand === activeBrand) return;
    setActiveBrand(brand);
    setActiveCategory(brands.find((b) => b.id === brand)?.categories[0]?.name ?? "");
    setActiveSubcategory("all");
  };

  const selectCategory = (category: Category, subcategory = "all", brand = activeBrand) => {
    categorySelectionTouched.current = true;
    setCategoryPicker(null);
    setSearch("");
    recordSelection(brand, category, subcategory);
    setActiveBrand(brand);
    setActiveCategory(category);
    setActiveSubcategory(subcategory);
    setView("category");
    revealResults();
  };

  const cartLines = useMemo(
    () => {
      const availableProducts = products;
      const productById = new Map(availableProducts.map((product) => [product.id, product]));
      return Object.entries(cart).flatMap(([key, qty]): CartLine[] => {
        const { productId, sideChoice } = parseCartKey(key);
        const product = productById.get(productId);
        if (!product || qty <= 0) return [];
        if (isGrillSideRequired(product) && !sideChoice) return [];
        return [{ key, product, qty, sideChoice: isGrillSideRequired(product) ? sideChoice : undefined }];
      });
    },
    [products, cart]
  );

  const selectedMenuUpgrades = useMemo(() => {
    const normalized = normalizeMenuUpgrades(menuUpgrades, cart);
    const selected: MenuUpgrades = {};
    for (const line of cartLines) {
      if (isMenuEligibleCategory(line.product.category) && normalized[line.product.id]?.length) {
        selected[line.product.id] = normalized[line.product.id];
      }
    }
    return selected;
  }, [cartLines, menuUpgrades, cart]);
  const hasInvalidMenuUpgrades = Object.entries(selectedMenuUpgrades).some(([productId, choices]) => {
    const product = products.find((item) => item.id === productId);
    return !product || choices.some((choice) => !softDrinksForMenu(product, products).some((drink) => drink.id === choice));
  });
  const { subtotal, foodSubtotal } = cartMenuPriceTotals(cartLines, selectedMenuUpgrades);
  const sideName = (side: GrillSideChoice) => lang === "ru" ? side === "rice" ? "Рис" : "Картофель фри" : grillSideLabel(side, lang);
  const isCompany = currentUser?.accountType === "company";
  const isVip = !isCompany && !!currentUser?.isVip;
  const discountPct = isCompany ? COMPANY_DISCOUNT_PCT : isVip ? VIP_DISCOUNT_PCT : 0;
  const discountLabel = isCompany ? t.company.priceLabel : t.order.vipPriceLabel;
  const minOrder = isCompany ? COMPANY_MIN_ORDER : MIN_ORDER;
  const minOrderNote = isCompany ? t.order.minOrderCompanyNote : t.order.minOrderNote;
  const discount = +(foodSubtotal * (discountPct / 100)).toFixed(2);
  const payableBeforePoints = +(subtotal - discount).toFixed(2);
  const maxPoints = Math.min(currentUser?.points ?? 0, Math.floor(payableBeforePoints));
  const pointsUsed = Math.min(pointsToUse, maxPoints);
  const isPickup = fulfillment === "pickup";
  // Pickup is always free; companies get free delivery; regular clients only above €30.
  const freeDelivery = isPickup ? true : isCompany ? true : payableBeforePoints >= FREE_DELIVERY_FROM;
  const delivery = cartLines.length > 0 ? (freeDelivery ? 0 : DELIVERY_FEE) : 0;
  const total = cartLines.length > 0 ? +(payableBeforePoints - pointsUsed + delivery).toFixed(2) : 0;
  const itemCount = cartLines.reduce((sum, l) => sum + l.qty * (l.product.bogoEnabled ? 2 : 1), 0);
  const unit = lang === "ru"
    ? (itemCount % 10 === 1 && itemCount % 100 !== 11 ? "товар" : [2,3,4].includes(itemCount % 10) && ![12,13,14].includes(itemCount % 100) ? "товара" : "товаров")
    : itemCount === 1 ? pick3(lang, "product", "item", "товар") : t.common.items;
  const belowMinOrder = cartLines.length > 0 && !isPickup && subtotal < minOrder;
  const deliveryGap = belowMinOrder ? copy.more + " · " + formatEuro(minOrder - subtotal, lang) : "";
  // Loyalty points this order will earn (1 point per €10 actually paid, matching the server).
  const pointsToEarn = Math.floor(Math.max(0, payableBeforePoints - pointsUsed) / POINTS_EARN_EVERY);

  useEffect(() => {
    const cartUrl = new URL(window.location.href);
    const requestedCart = cartUrl.searchParams.get("cart") === "1";
    const openCartModal = () => {
      if (cartLines.length === 0) return;
      removeSessionValue("openCartModal");
      if (requestedCart) { cartUrl.searchParams.delete("cart"); window.history.replaceState(null, "", cartUrl.toString()); }
      setShowCartModal(true);
    };

    window.addEventListener("open-cart-modal", openCartModal);
    if (readSessionValue("openCartModal") === "1" || requestedCart) openCartModal();
    return () => window.removeEventListener("open-cart-modal", openCartModal);
  }, [cartLines.length]);

  // A desktop cart can also launch a sheet. Never validate the inert copy behind it.
  const activeCheckout = () => document.querySelector<HTMLElement>("dialog[open] [data-cart-checkout]")
    ?? document.querySelector<HTMLElement>("[data-menu-checkout-detail] [data-cart-checkout]");
  const focusCheckout = (selector: string) => {
    const field = activeCheckout()?.querySelector<HTMLElement>(selector);
    if (!field) return;
    field.focus({ preventScroll: true });
    field.scrollIntoView({ block: "center", behavior: "instant" });
  };
  const focusDrink = () => {
    const root = document.querySelector("dialog[open]") ?? document.querySelector("[data-menu-desktop]");
    const drink = root?.querySelector<HTMLSelectElement>('[data-menu-upgrade-drink][aria-invalid="true"]');
    drink?.focus();
    drink?.scrollIntoView({ block: "center", behavior: "instant" });
  };

  const handleProceedToCheckout = () => {
    if (hasInvalidMenuUpgrades) {
      setMessage({ type: "error", text: pick3(lang, "Kies voor elk volledig menu een beschikbare gratis frisdrank.", "Choose an available free soft drink for each full menu.", "Выберите бесплатный безалкогольный напиток для каждого полного комплекта.") });
      focusDrink();
      return;
    }
    if (cartLines.length === 0) {
      setMessage({ type: "error", text: t.order.selectItem });
      return;
    }
    if (belowMinOrder) {
      setMessage({ type: "error", text: minOrderNote });
      return;
    }
    setMessage(null);
    setShowCartModal(false);
    setShowCheckoutModal(true);
  };

  const handleCheckout = async () => {
    if (submitLock.current) return;
    if (hasInvalidMenuUpgrades) {
      setMessage({ type: "error", text: pick3(lang, "Kies voor elk volledig menu een beschikbare gratis frisdrank.", "Choose an available free soft drink for each full menu.", "Выберите бесплатный безалкогольный напиток для каждого полного комплекта.") });
      if (showCheckoutModal) {
        setShowCheckoutModal(false);
        setShowCartModal(true);
        requestAnimationFrame(focusDrink);
      } else focusDrink();
      return;
    }
    setMessage(null);
    const container = activeCheckout();
    if (!container) return;
    const fields = container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-checkout-fields] input, [data-checkout-fields] textarea");
    for (const field of fields) {
      if (field.getClientRects().length && !field.disabled && !field.validity.valid) {
        field.scrollIntoView({ block: "center", behavior: "instant" });
        field.reportValidity();
        return;
      }
    }
    if (belowMinOrder) {
      setMessage({ type: "error", text: minOrderNote });
      focusCheckout('[aria-pressed="true"]');
      return;
    }
    if (!validConfirmationEmail(currentUser?.email || form.email.trim())) {
      focusCheckout('[name="email"]');
      setMessage({ type: "error", text: pick3(lang, "Vul een geldig e-mailadres in voor de bestelbevestiging.", "Enter a valid email address for your order confirmation.", "Введите правильный адрес эл. почты для подтверждения заказа.") });
      return;
    }
    // Pickup needs contact details. Only delivery needs a postcode and address.
    for (const key of ["name", "phone", "postcode", "address"] as const) {
      if (isPickup && (key === "postcode" || key === "address")) continue;
      if (!form[key].trim()) {
        focusCheckout(`[name="${key}"]`);
        setMessage({ type: "error", text: t.auth.fillFields });
        return;
      }
    }
    const area = postcodeFeedback(form.postcode);
    if (!isPickup && area !== "inside") {
      focusCheckout('[name="postcode"]');
      setMessage({ type: "error", text: area === "outside" ? t.order.outsideArea : t.order.invalidPostcode });
      return;
    }
    if (isCompany && scheduleType === "once" && (!scheduleDate || !scheduleTime)) {
      setMessage({ type: "error", text: t.schedule.pickDateTime });
      return;
    }
    if (isCompany && scheduleType === "workdays" && !scheduleTime) {
      setMessage({ type: "error", text: t.schedule.pickDateTime });
      return;
    }
    submitLock.current = true;
    setSubmitting(true);
    try {
    const res = await placeOrder({
      customerName: form.name,
      email: currentUser?.email || form.email.trim(),
      address: isPickup ? "" : form.address,
      postcode: isPickup ? "" : form.postcode,
      phone: form.phone,
      note: form.note,
      pointsToUse: pointsUsed,
      menuUpgrades: selectedMenuUpgrades,
      fulfillment,
      schedule:
        isCompany && scheduleType !== "asap"
          ? {
              type: scheduleType,
              date: scheduleType === "once" ? scheduleDate : undefined,
              time: scheduleTime,
            }
          : undefined,
    });
    if (res.ok && res.checkoutUrl) {
      // Personal customers are redirected to the secure Mollie payment page.
      setMessage({ type: "success", text: t.pay.redirecting });
      window.location.href = res.checkoutUrl;
      return;
    }
    if (res.ok && res.order) {
      setConfirmedOrder(res.order);
      setShowCartModal(false);
      // The receipt owns the success state. A subsequent basket must start clean.
      setMessage(null);
      setForm((f) => ({ ...f, address: "", postcode: "", note: "" }));
      setPointsToUse(0);
      setScheduleType("asap");
      setScheduleDate("");
      setScheduleTime("");
      setMenuUpgrades({});
      setShowCheckoutModal(false);
    } else if (res.error === "minOrder") {
      setMessage({ type: "error", text: minOrderNote });
    } else if (res.error === "outsideArea") {
      setMessage({ type: "error", text: t.order.outsideArea });
    } else if (res.error === "closed") {
      setMessage({ type: "error", text: t.hours.scheduleClosedNote });
    } else if (res.error === "empty") {
      setMessage({ type: "error", text: t.order.selectItem });
    } else {
      setMessage({ type: "error", text: pick3(lang,
        "We konden de bevestiging nog niet ophalen. Controleer Mijn bestellingen of probeer opnieuw; dezelfde aanvraag wordt niet dubbel verwerkt.",
        "We could not retrieve the confirmation yet. Check My orders or retry; the same request will not be processed twice.",
        "Пока не удалось получить подтверждение. Проверьте раздел «Мои заказы» или повторите попытку: тот же запрос не будет обработан дважды.") });
    }
    } catch {
      setMessage({ type: "error", text: pick3(lang, "Controleer Mijn bestellingen en probeer opnieuw.", "Check My orders and try again.", "Проверьте раздел «Мои заказы» и попробуйте ещё раз.") });
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const clearError = () => { if (message?.type === "error") setMessage(null); };
  const changeMethod = (method: typeof fulfillment) => {
    clearError();
    setFulfillment(method);
  };
  const backToCart = () => {
    setShowCheckoutModal(false);
    setShowCartModal(true);
    clearError();
  };
  const checkoutTitle = pick3(lang, "Bestelling afronden", "Checkout", "Оформление заказа");
  const deliveryPrice = isCompany || payableBeforePoints >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const method = (
    <fieldset className={ui.method} disabled={submitting}>
      <legend>{t.order.fulfillmentTitle}</legend>
      <div className={ui.options}>
        <button type="button" onClick={() => changeMethod("delivery")} aria-pressed={!isPickup}>
          <FaTruck aria-hidden="true" /> {t.order.optionDelivery}
          <strong>{formatEuro(deliveryPrice, lang)}</strong>
        </button>
        <button type="button" onClick={() => changeMethod("pickup")} aria-pressed={isPickup}>
          <FaBagShopping aria-hidden="true" /> {t.order.optionPickup}
          <strong>{formatEuro(0, lang)}</strong>
        </button>
      </div>
      {isPickup ? (
        <p>{t.order.pickupInfo}{" "}
          <a className={ui.link} href={pickupMap} target="_blank" rel="noopener noreferrer">
            {pick3(lang, "Bekijk op de kaart", "View on map", "Показать на карте")} <ShahArrow />
          </a>
        </p>
      ) : belowMinOrder ? (
        <p role="status">{minOrderNote} <strong className={design.deliveryGap}>{deliveryGap}</strong></p>
      ) : !isCompany && cartLines.length > 0 && (
        freeDelivery ? <p role="status"><FaCircleCheck aria-hidden="true" /> {t.order.freeDeliveryUnlocked}</p> :
          <div className={ui.shipping}>
            <p>{pick3(lang, "Nog nodig voor gratis bezorging", "More for free delivery", "До бесплатной доставки")} · <strong>{formatEuro(FREE_DELIVERY_FROM - payableBeforePoints, lang)}</strong></p>
            <progress aria-label={pick3(lang, "Gratis bezorging", "Free delivery", "Бесплатная доставка")}
              value={payableBeforePoints} max={FREE_DELIVERY_FROM} />
            <small>{formatEuro(payableBeforePoints, lang)} / {formatEuro(FREE_DELIVERY_FROM, lang)}</small>
          </div>
      )}
    </fieldset>
  );

  const loyalty = currentUser && maxPoints > 0 && (
    <fieldset className={ui.redeem} disabled={submitting}>
      <legend>{t.order.usePoints}</legend>
      <p>{currentUser.points} {t.order.pointsAvailable} · {t.order.pointsHint}</p>
      <input type="range" min={0} max={maxPoints} value={pointsUsed}
        aria-label={t.order.usePoints} aria-valuetext={pointsUsed + " · " + formatEuro(pointsUsed, lang)}
        onChange={event => setPointsToUse(Number(event.target.value))} />
      <div className={ui.row}>
        <button className={ui.link} type="button" disabled={!pointsUsed} onClick={() => setPointsToUse(0)}>
          {pick3(lang, "Wissen", "Reset", "Сбросить")}
        </button>
        <strong>−{formatEuro(pointsUsed, lang)}</strong>
        <button className={ui.link} type="button" disabled={pointsUsed === maxPoints} onClick={() => setPointsToUse(maxPoints)}>
          {pick3(lang, "Maximaal", "Use max", "Максимум")} · {maxPoints}
        </button>
      </div>
    </fieldset>
  );
  const totals = cartLines.length > 0 && (
    <div className={ui.receipt} data-cart-totals>
      <dl>
        <div><dt>{t.common.subtotal}</dt><dd>{formatEuro(subtotal, lang)}</dd></div>
        {discount > 0 && <div><dt>{discountLabel} {t.common.discount} ({discountPct}%)</dt><dd>−{formatEuro(discount, lang)}</dd></div>}
        {pointsUsed > 0 && <div><dt>{t.order.usePoints}</dt><dd>−{formatEuro(pointsUsed, lang)}</dd></div>}
        <div><dt>{isPickup ? t.order.methodPickup : t.common.delivery}</dt><dd>{formatEuro(delivery, lang)}</dd></div>
        <div><dt>{t.common.total}</dt><dd aria-live="polite" aria-atomic="true">{formatEuro(total, lang)}</dd></div>
      </dl>
      {discountPct > 0 && <p>{t.order.foodOnlyNote}</p>}
      {currentUser && pointsToEarn > 0 && <p><FaStar aria-hidden="true" /> {t.order.willEarnPoints.replace("{points}", String(pointsToEarn))}</p>}
    </div>
  );
  const review = (
    <details className={ui.review} data-checkout-review>
      <summary>{t.common.yourOrder} · {itemCount} {unit}</summary>
      <ul>
        {cartLines.map(({ key, product, qty, sideChoice }) => (
          <li key={key}>
            <strong>{qty * (product.bogoEnabled ? 2 : 1)} × {product.name}</strong>
            <span>{formatEuro(product.price * qty, lang)}</span>
            {sideChoice && <small>{sideName(sideChoice)}</small>}
            {product.bogoEnabled && <small>{qty} {copy.included}</small>}
          </li>
        ))}
        {Object.entries(selectedMenuUpgrades).map(([id, drinks]) => (
          <li key={id}>
            <strong>{drinks.length} × {t.order.menuUpgradeTitle} · {products.find(product => product.id === id)?.name}</strong>
            <span>{formatEuro(drinks.length * MENU_UPGRADE_PRICE, lang)}</span>
            <small>{drinks.map(drink => products.find(product => product.id === drink)?.name).join(", ")}</small>
          </li>
        ))}
      </ul>
    </details>
  );
  const feedback = message && (message.text !== minOrderNote || belowMinOrder) && (
    <p role={message.type === "error" ? "alert" : "status"} className={message.type === "error" ? ui.problem : undefined}>
      {message.text}
    </p>
  );
  const guestHint = !currentUser && (
    <p>{pick3(lang, "Bestellen kan zonder account.", "You can order as a guest.", "Можно заказать без регистрации.")}{" "}
      <Link href="/account" className={ui.link}>{t.common.signIn}</Link> · {t.order.signInForDiscount}
    </p>
  );
  const checkout = (
    <>
      {method}
      <fieldset disabled={submitting}>
        <CheckoutFields draft={form} setDraft={setForm} accountEmail={currentUser?.email} signedIn={!!currentUser}
          pickup={isPickup} choosePickup={() => {
            changeMethod("pickup");
            requestAnimationFrame(() => focusCheckout('[aria-pressed="true"]'));
          }}
          company={isCompany} scheduleType={scheduleType} setScheduleType={setScheduleType}
          date={scheduleDate} setDate={setScheduleDate} time={scheduleTime} setTime={setScheduleTime}
          today={today} clearError={clearError} />
      </fieldset>
      {loyalty}
      {preOrderNote && scheduleType === "asap" && <p><FaClock aria-hidden="true" /> {preOrderNote}</p>}
      {cartLines.length > 0 && review}
      {totals}
      {feedback}
      <p className={ui.payment}>
        <FaLock aria-hidden="true" /> {isCompany
          ? pick3(lang, "Op factuur · binnen 7 dagen", "By invoice · due within 7 days", "По счёту в течение 7 дней")
          : total > 0 ? t.order.securePayment : pick3(lang, "Geen bedrag meer te betalen", "No balance due", "К оплате ничего не осталось")}
      </p>
      <button type="button" onClick={handleCheckout} disabled={submitting || cartLines.length === 0}
        aria-busy={submitting} data-checkout-submit className={`btn-ember btn-shine ${ui.primary}`}>
        {submitting ? pick3(lang, "Bestelling versturen…", "Placing order…", "Оформляем заказ…") : t.common.placeOrder}
        <span>{formatEuro(total, lang)}</span>
      </button>
    </>
  );

  const categoriesTitle = pick3(lang, "Categorieën", "Categories", "Категории");
  const categoryTitle = acrossMenu ? heading : categoryLabel(activeCategory, lang);
  const drawerBrand = brands.find(b => b.id === categoryPicker?.brand) ?? activeBrandCfg;
  const numberOfDishes = (category: string, brand = activeBrand, subcategory = "all") =>
    brand === activeBrand && subcategory === "all" ? (categoryCounts.get(category) ?? 0) :
    menuProducts.filter(product => product.brand === brand && inCategory(product, category)
      && (subcategory === "all" || product.subcategory === subcategory)).length;
  function showCategories(button: HTMLButtonElement, current = false) {
    button.focus({ preventScroll: true });
    const nested = current && !acrossMenu && subcategoriesOf(activeBrand, activeCategory).length > 0;
    setCategoryPicker({ brand: activeBrand, expanded: nested ? activeCategory : null });
  }
  const kitchenTabs = (drawer = false) => sortedBrands.length > 1 && <div className={styles.kitchenTabs}
    role="group" aria-label={pick3(lang, "Keuken", "Kitchen", "Кухня")}>
    {sortedBrands.map(brand => <button key={brand.id} type="button" aria-pressed={brand.id === (drawer ? drawerBrand?.id : activeBrand)}
      data-brand={drawer ? undefined : brand.id} data-drawer-brand={drawer ? brand.id : undefined}
      onClick={() => drawer ? setCategoryPicker({ brand: brand.id, expanded: null }) : selectBrand(brand.id)}>
      <span className={styles.kitchenSeal} data-emblem={brand.id} aria-hidden="true">
        <Image unoptimized src={brand.id === "eattogo" ? "/brand/shah-mark-teal-v1.svg" : "/brand/shah-mark-gold-v1.svg"}
          width={25} height={30} alt="" />
      </span>
      <span>{brand.name}</span>
    </button>)}
  </div>;

  const ProductsGrid = () => (
    <div key={`${activeBrand}-${activeCategory}`} data-menu-products data-photo-grid={visible.length > 0 && visible.every(p => !!p.image) || undefined} aria-busy={!menuReady || deferredSearch !== search} className={`${styles.products} grid grid-cols-2 gap-4 lg:grid-cols-2`}>
      {!menuReady && menuProducts.length === 0 && (
        [0, 1, 2, 3].map((index) => (
          <div key={index} className="premium-panel ember-border lux-sweep rounded-2xl p-3">
            <div className="skeleton aspect-[4/3] rounded-xl" />
            <div className="mt-3 space-y-2">
              <span className="skeleton block h-4 w-3/4 rounded-full" />
              <span className="skeleton block h-3 w-full rounded-full" />
              <span className="skeleton block h-9 w-full rounded-full" />
            </div>
          </div>
        ))
      )}
      {menuReady && visible.length === 0 && (
        <div className="premium-panel ember-border lux-sweep col-span-full rounded-3xl p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-2xl text-emerald-600 dark:text-emerald-400">
            <FaStore />
          </span>
          <p className="font-display mt-4 text-lg font-bold text-slate-900 dark:text-white">{pick3(lang, "Geen gerechten gevonden", "No dishes found", "Блюда не найдены")}</p>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {searching ? pick3(lang, "Probeer een gerecht, ingrediënt of categorie.", "Try a dish, ingredient or category.", "Попробуйте название блюда, ингредиент или раздел.") :
              pick3(lang, "Kies een andere categorie.", "Choose another category.", "Выберите другой раздел.")}
          </p>
          {acrossMenu && <button type="button" className={styles.resetSearch} onClick={resetSearch}><FaXmark aria-hidden="true" />{copy.clear}</button>}
        </div>
      )}
      {visible.map((p, imageIndex) => {
        const needsSideChoice = isGrillSideRequired(p);
        const qty = needsSideChoice
          ? GRILL_SIDE_OPTIONS.reduce((sum, option) => sum + (cart[cartKeyForProduct(p.id, option.id)] || 0), 0)
          : cart[p.id] || 0;
        const description = (lang === "nl" && p.descriptionNl) || p.description;
        return (
          <article key={p.id} data-menu-dish={p.id} data-kitchen={p.brand}
            data-no-photo={!p.image || undefined} data-in-basket={qty > 0 || undefined} data-selected={qty > 0 || undefined}
            data-side-options={needsSideChoice || undefined}>
            {p.image && <div className="dish-img">
              <ProductImage key={p.image} src={p.image} alt={p.name} sizes={ORDER_DISH_IMAGE_SIZES}
                loading={imageIndex < 2 ? "eager" : "lazy"} fetchPriority={imageIndex === 0 ? "high" : "auto"} />
            </div>}
            <div data-dish-body>
              {acrossMenu && sortedBrands.length > 1 && <p className={styles.productBrand}>{brands.find(brand => brand.id === p.brand)?.name ?? p.brand}</p>}
              <div data-dish-heading>
                <h3>{p.name}</h3>
                {p.detailedDescription && <button aria-haspopup="dialog" type="button" data-details onClick={() => setSelectedProduct(p)}
                  aria-label={t.order.readMore + " · " + p.name} title={t.order.readMore}>
                  <MdMenuBook aria-hidden />
                </button>}
              </div>
              {(p.isPopular || p.isNew || (p.bogoEnabled)) && <div data-dish-badges>
                {p.isPopular && <span>{pick3(lang, "Populair", "Popular", "Популярное")}</span>}
                {p.isNew && <span>{pick3(lang, "Nieuw", "New", "Новинка")}</span>}
                {p.bogoEnabled && <span title={copy.promo}>{copy.offer}</span>}
              </div>}
              {description && <p data-dish-description>{description}</p>}
              <div data-dish-order>
                <div data-dish-price>
                  {discountPct > 0 && !isDrinkCategory(p.category) ? (
                    <span className="flex shrink-0 flex-col items-end">
                      <span className="text-xs text-slate-400 line-through dark:text-slate-500">{formatEuro(p.price, lang)}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${
                          isCompany
                            ? "bg-sky-400/20 text-sky-700 dark:text-sky-300"
                            : "bg-amber-400/20 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {discountLabel} {formatEuro((p.price * (1 - discountPct / 100)), lang)}
                      </span>
                    </span>
                  ) : (
                    <span>{formatEuro(p.price, lang)}</span>
                  )}
                </div>
                <fieldset aria-label={p.name} disabled={catalog.usingInitial || catalogStatus !== "ready"}>
                  {needsSideChoice ? (
                    <div className="space-y-1.5 rounded-2xl bg-slate-50 p-2 dark:bg-white/5">
                      <p className="text-[11px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {pick3(lang, "Kies bijgerecht", "Choose side", "Выберите гарнир")}
                      </p>
                      {GRILL_SIDE_OPTIONS.map((option) => {
                        const optionQty = cart[cartKeyForProduct(p.id, option.id)] || 0;
                        return optionQty === 0 ? (
                          <button
                            key={option.id}
                            onClick={() => addToCart(p.id, option.id)}
                            className="flex w-full items-center justify-between rounded-full bg-white px-3 py-2 text-xs font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-emerald-50 hover:text-emerald-700 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-emerald-500/15"
                          >
                            <span>{sideName(option.id)}</span>
                            <FaPlus className="text-[0.65rem]" />
                          </button>
                        ) : (
                          <div key={option.id} className="flex items-center justify-between rounded-full bg-emerald-500/10 p-1">
                            <span className="ml-2 min-w-0 truncate text-xs font-bold text-emerald-800 dark:text-emerald-200">
                              {sideName(option.id)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <button
                                onClick={() => removeFromCart(p.id, option.id)}
                                className="grid h-11 w-11 place-items-center rounded-full bg-white text-slate-700 transition hover:text-red-600 dark:bg-white/10 dark:text-slate-200"
                                type="button" aria-label={`${t.common.remove}: ${p.name}`}
                              >
                                {optionQty <= 1 ? <FaTrash className="text-[0.6rem]" /> : <FaMinus className="text-[0.6rem]" />}
                              </button>
                              <span className="w-4 text-center text-xs font-bold text-emerald-700 dark:text-emerald-300">{optionQty}</span>
                              <button
                                onClick={() => addToCart(p.id, option.id)}
                                className="grid h-11 w-11 place-items-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-500"
                                type="button" aria-label={`${t.common.add}: ${p.name}`} disabled={qty >= 99}
                              >
                                <FaPlus className="text-[0.6rem]" />
                              </button>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : qty === 0 ? (
                    <button type="button" data-action="add" onClick={() => addToCart(p.id)}
                      aria-label={t.common.add + " · " + p.name} title={t.common.add + " · " + p.name}>
                      <FaPlus aria-hidden />
                    </button>
                  ) : (
                    <div data-quantity-stepper>
                      <button
                        onClick={() => removeFromCart(p.id)}
                        className="grid h-8 w-8 place-items-center rounded-full bg-white text-slate-700 transition hover:text-red-600 dark:bg-white/10 dark:text-slate-200"
                        type="button" aria-label={`${t.common.remove}: ${p.name}`}
                      >
                        <FaMinus className="text-xs" />
                      </button>
                      <span>{qty}</span>
                      <button
                        onClick={() => addToCart(p.id)}
                        className="grid h-8 w-8 place-items-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-500"
                        type="button" aria-label={`${t.common.add}: ${p.name}`} disabled={qty >= 99}
                      >
                        <FaPlus className="text-xs" />
                      </button>
                    </div>
                  )}
                </fieldset>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderMenuUpgradeControls = (product: Product, qty: number) => {
    if (!isMenuEligibleCategory(product.category)) return null;
    const drinks = softDrinksForMenu(product, products);
    const choices = selectedMenuUpgrades[product.id] ?? [];
    const updateChoices = (update: (current: string[]) => string[]) => {
      clearError();
      setMenuUpgrades((current) => {
        const next = { ...current };
        const updated = update(normalizeMenuUpgrades(current, cart)[product.id] ?? []);
        if (updated.length) next[product.id] = updated;
        else delete next[product.id];
        return next;
      });
    };
    return (
      <div className={styles.menuUpgrade} data-menu-upgrade>
        <p className={styles.menuUpgradeTitle}>{t.order.menuUpgradeTitle}</p>
        <p className={styles.menuUpgradeHint}>{t.order.menuUpgradeHint}</p>
        <label className={styles.menuUpgradeCount}>
          <span>{pick3(lang, "Volledige menu's", "Full menus", "Полные комплекты")}</span>
          <select
            aria-label={`${pick3(lang, "Aantal volledige menu's", "Number of full menus", "Количество полных комплектов")}: ${product.name}`}
            value={choices.length}
            disabled={drinks.length === 0 && choices.length === 0}
            onChange={(event) => {
              const count = Number(event.target.value);
              updateChoices((current) => Array.from({ length: count }, (_, index) => current[index] ?? drinks[0]?.id ?? ""));
            }}
            className={styles.menuUpgradeSelect}
            data-menu-upgrade-count
          >
            {Array.from({ length: qty + 1 }, (_, count) => <option key={count} value={count} disabled={drinks.length === 0 && count > choices.length}>{count} / {qty}</option>)}
          </select>
        </label>
        <p className={styles.menuUpgradeHint} aria-live="polite">
          {pick3(lang,
            `${choices.length} volledige menu's · ${qty - choices.length} zonder menu`,
            `${choices.length} full ${choices.length === 1 ? "menu" : "menus"} · ${qty - choices.length} without menu`,
            `Полных комплектов: ${choices.length} · без комплекта: ${qty - choices.length}`)}
        </p>
        {drinks.length === 0 && <p className={styles.menuUpgradeHint}>{t.order.menuUpgradeNoDrinks}</p>}
        {choices.map((drinkId, index) => {
          const valid = drinks.some((drink) => drink.id === drinkId);
          return (
            <div key={index} className={styles.menuUpgradeChoice}>
              <label className={styles.menuUpgradeLabel}>
                {t.order.menuUpgradeDrink} · Menu {index + 1}
                <select
                  aria-label={`${t.order.menuUpgradeDrink} ${index + 1}: ${product.name}`}
                  aria-invalid={!valid || undefined}
                  required
                  value={valid ? drinkId : ""}
                  onChange={(event) => updateChoices((current) => current.map((choice, choiceIndex) => choiceIndex === index ? event.target.value : choice))}
                  className={styles.menuUpgradeSelect}
                  data-menu-upgrade-drink={index}
                >
                  {!valid && <option value="" disabled>{pick3(lang, "Kies een beschikbare frisdrank", "Choose an available soft drink", "Выберите безалкогольный напиток")}</option>}
                  {drinks.map((drink) => <option key={drink.id} value={drink.id}>{drink.name}</option>)}
                </select>
              </label>
              <button
                type="button"
                onClick={() => updateChoices((current) => current.filter((_, choiceIndex) => choiceIndex !== index))}
                className={`${styles.cartQuantityButton} ${styles.menuUpgradeRemove}`}
                aria-label={`${pick3(lang, "Verwijder volledig menu", "Remove full menu", "Убрать полный комплект")} ${index + 1}: ${product.name}`}
              >
                <span aria-hidden="true" className={`${styles.cartQuantityDisc} ${styles.menuUpgradeRemoveDisc}`}><FaXmark /></span>
              </button>
              {!valid && <p className={styles.menuUpgradeError}>{pick3(lang, "Kies een beschikbare frisdrank om verder te gaan.", "Choose an available soft drink to continue.", "Выберите безалкогольный напиток, чтобы продолжить.")}</p>}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={cinematicRootRef} data-menu-page className={`${styles.page} ${design.menu} page-stage min-h-screen`}>
      <MenuSchema products={visible} />
      <div role="status" aria-atomic="true" className="sr-only">
        {hydrated && `${copy.inCart} · ${itemCount} · ${formatEuro(total, lang)}`}
      </div>
      {/* Closed notice - ordering stays possible, preparation starts at the next opening */}
      {preOrderNote && (
        <details data-menu-ordering-note className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <summary><FaClock aria-hidden="true" /><strong>{t.hours.closedNow}</strong><FaChevronRight aria-hidden="true" /></summary>
          <p>{preOrderNote}</p>
        </details>
      )}

      <div id="menu" data-menu-search className={styles.searchArea}>
        <div className={styles.menuHeading}>
          <h1>{pick3(lang, "Menukaart", "Menu", "Меню")}<span className="sr-only"> — {pick3(lang, "Indiase keuken in Amsterdam-Noord", "Indian dining in Amsterdam-Noord", "Индийская кухня в Амстердам-Норд")}</span></h1>
          <p>Shah Restaurant · Amsterdam-Noord</p>
        </div>
        <div className={styles.searchControls}>
        <form role="search" aria-label={pick3(lang, "Zoek gerechten", "Search dishes", "Поиск блюд")} action={localePath("/order", lang)} method="get" onSubmit={submitSearch} className={styles.searchBox}>
          {(["dish", "cart"] as const).map(name => <input key={name} type="hidden" name={name} defaultValue={firstMenuQueryValue(query[name]) ?? ""} disabled={firstMenuQueryValue(query[name]) === undefined} />)}
          <FaMagnifyingGlass aria-hidden="true" />
          <label htmlFor="order-search" className="sr-only">{pick3(lang, "Zoek gerechten", "Search dishes", "Поиск блюд")}</label>
          <input id="order-search" name="q" ref={searchRef} type="search" maxLength={MENU_SEARCH_MAX_LENGTH} autoComplete="off" spellCheck={false} enterKeyHint="search" value={search} onChange={(event) => {
            setView("category");
            setSearch(event.target.value);
            if (!event.target.value) publishQuery("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && search && !event.nativeEvent.isComposing) {
              event.preventDefault();
              resetSearch();
            }
          }}
          placeholder={pick3(lang, "Gerecht of ingrediënt", "Dish or ingredient", "Блюдо или ингредиент")} aria-describedby="order-search-results" />
          {search && <button type="button" onClick={resetSearch} aria-label={pick3(lang, "Zoekopdracht wissen", "Clear search", "Очистить поиск")} title={pick3(lang, "Zoekopdracht wissen", "Clear search", "Очистить поиск")}><FaXmark aria-hidden="true" /></button>}
          <button type="submit" aria-label={pick3(lang, "Zoek gerechten", "Search dishes", "Поиск блюд")} title={pick3(lang, "Zoek gerechten", "Search dishes", "Поиск блюд")}><FaArrowRight aria-hidden="true" /></button>
        </form>
        <p className="sr-only" id="order-search-results" role="status" aria-live="polite" aria-atomic="true" aria-busy={deferredSearch !== search}>
          {acrossMenu ? pick3(lang, "Alle restaurants", "All restaurants", "Все рестораны") : activeBrandCfg?.name} · {heading} · {menuReady ? dishCount(visible.length, lang) : pick3(lang, "Menukaart laden", "Loading menu", "Загружаем меню")}
        </p>
        </div>
      </div>
      <div className={design.toolbar} role="group" aria-label={copy.browse}>
        <div className={design.filters}>
          {filters.map(key => <button key={key} type="button" aria-pressed={view === key} onClick={() => {
            clearSearch();
            setView(view === key ? "category" : key);
            revealResults();
          }}>{copy[key]}</button>)}
          {acrossMenu && <button type="button" onClick={resetSearch}><FaXmark aria-hidden="true" />{copy.clear}</button>}
        </div>
        <label className={design.sort}>
          <span>{copy.sort}</span>
          <span className={design.compactSort} aria-hidden="true">
            {sort === "low" ? pick3(lang,"Prijs ↑","Price ↑","Цена ↑") : sort === "high" ? pick3(lang,"Prijs ↓","Price ↓","Цена ↓") : sort === "name" ? "A–Z" : copy.sort}
            <FaChevronRight />
          </span>
          <select value={sort} onChange={(event) => setSort(event.target.value as MenuSort)}>
            <option value="default">{searching ? copy.relevance : copy.default}</option>
            <option value="low">{copy.low}</option>
            <option value="high">{copy.high}</option>
            <option value="name">{copy.name}</option>
          </select>
        </label>
        <Link href="/reservations" className={design.reserve} aria-label={pick3(lang, "Reserveer een tafel", "Book a table", "Забронировать столик")}>
          <FaCalendarDays aria-hidden="true" />{pick3(lang, "Reserveer een tafel", "Book a table", "Забронировать столик")}<FaArrowRight aria-hidden="true" />
        </Link>
      </div>
      <div className={design.feedback}><CatalogFeedback /></div>
      {sortedBrands.length > 1 && <div className={styles.mobileKitchens}>{kitchenTabs()}</div>}
      {categoryPicker && drawerBrand && <SideDrawer kind="categories" lang={lang} title={categoriesTitle} close={() => setCategoryPicker(null)}>
        {kitchenTabs(true)}
        <div className={styles.directory} data-category-directory>
          {drawerBrand.categories.map(({ name, subcategories }, index) => {
            const Icon = categoryIconFor(brands, name);
            const current = drawerBrand.id === activeBrand && name === activeCategory && !acrossMenu;
            const subs = (subcategories ?? []).filter(sub => numberOfDishes(name, drawerBrand.id, sub.name) > 0);
            const nested = subs.length > 0;
            const expanded = nested && name === categoryPicker.expanded;
            const title = categoryLabel(name, lang);
            const panelId = "menu-group-" + index;
            return <div key={name}>
              <button type="button" data-jump={name} aria-pressed={nested ? undefined : current}
                aria-current={current ? "true" : undefined} aria-expanded={nested ? expanded : undefined}
                aria-controls={nested ? panelId : undefined} onClick={() => {
                  if (!nested) selectCategory(name, "all", drawerBrand.id);
                  else setCategoryPicker({ brand: drawerBrand.id, expanded: expanded ? null : name });
                }}>
                <Icon aria-hidden /><span>{title}</span>
                <small>{numberOfDishes(name, drawerBrand.id)}</small>
                {nested && <FaChevronRight data-expand aria-hidden />}
              </button>
              {nested && <div id={panelId} role="group" aria-label={title} className={styles.groupChoices} hidden={!expanded}>
                {["all", ...subs.map(sub => sub.name)].map(sub => (
                  <button type="button" key={sub} data-jump-sub={sub}
                    aria-pressed={current && activeSubcategory === sub}
                    onClick={() => selectCategory(name, sub, drawerBrand.id)}>
                    <span>{sub === "all" ? pick3(lang, "Alle ", "All ", "Вся категория · ") + title.toLowerCase() : subLabel(sub, lang)}</span>
                    <small>{numberOfDishes(name, drawerBrand.id, sub)}</small>
                  </button>
                ))}
              </div>}
            </div>;
          })}
        </div>
      </SideDrawer>}

      <div data-menu-desktop className="mx-auto hidden max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[210px_1fr_300px] lg:px-8">
        {/* Desktop: Restaurant + Categories Sidebar */}
        <aside data-kitchens={sortedBrands.length} className={`${styles.categorySidebar} sticky top-[76px] self-start`} aria-label={pick3(lang, "Restaurants en categorieën", "Restaurants and categories", "Кухни и категории")}>
          {kitchenTabs()}
          <button type="button" className={styles.browseAll} data-open-directory
            data-brand={sortedBrands.length === 1 ? activeBrand : undefined} aria-haspopup="dialog"
            onClick={event => showCategories(event.currentTarget)}>
            {categoriesTitle} <FaChevronRight aria-hidden />
          </button>
          <div data-category-list className={styles.directory}>
            {activeBrandCfg?.categories.map(({ name }) => {
              const Icon = categoryIconFor(brands, name);
              const active = name === activeCategory && !acrossMenu;
              const subs = subcategoriesOf(activeBrand, name);
              return <div key={name}>
                <button type="button" data-category={name} aria-pressed={active} onClick={() => selectCategory(name)}>
                  <Icon aria-hidden /><span>{categoryLabel(name, lang)}</span><small>{numberOfDishes(name)}</small>
                </button>
                {active && subs.length > 0 && <div className={styles.subcategories}>
                  {["all", ...subs.map(sub => sub.name)].map(sub => <button key={sub} type="button"
                    data-subcategory={sub} aria-pressed={activeSubcategory === sub} onClick={() => selectCategory(name, sub)}>
                    {sub === "all" ? pick3(lang, "Alles", "All", "Все") : subLabel(sub, lang)}
                  </button>)}
                </div>}
              </div>;
            })}
          </div>
        </aside>

        <section data-menu-results>
          <div data-category-heading className={styles.sectionHeading}>
            <div>
              <small>{acrossMenu && sortedBrands.length > 1 ? pick3(lang, "Beide keukens", "Both kitchens", "Обе кухни") : activeBrandCfg?.name}</small>
              <h2>{categoryTitle}{!acrossMenu && activeSubcategory !== "all" ? " · " + subLabel(activeSubcategory, lang) : ""}</h2>
            </div>
            <span>{dishCount(visible.length, lang)}</span>
          </div>
          {desktopViewport !== false && ProductsGrid()}
        </section>

        {/* Desktop: Cart + Checkout - Right sidebar */}
        <aside data-basket-sidebar className="sticky top-[76px] self-start">
          <div className="premium-panel ember-border lux-sweep texture-linen rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <FaCartShopping className="text-emerald-600 dark:text-emerald-400" /> {t.common.yourOrder}
              </h2>
              <span className={`rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 ${itemCount > 0 ? "animate-pop" : ""}`} key={itemCount}>
                {itemCount} {unit}
              </span>
            </div>
            <div className="gold-rule mt-3" />

            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
              {cartLines.length === 0 ? (
                <div className={styles.emptyBasket}><BagIcon /><p>{t.common.emptyCart}</p></div>
              ) : (
                cartLines.map(({ key, product, qty, sideChoice }) => (
                  <div key={key} data-cart-line={key} className={`${styles.cartLineCard} magnetic-card rounded-2xl border p-2.5`}>
                    <CartLinePhoto product={product} />
                    <div className={styles.cartLine}>
                      <div className="min-w-0 flex-1">
                        <p className={`${styles.cartLineName} text-sm font-semibold text-slate-900 dark:text-white`}>{product.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{formatEuro(product.price, lang)} × {qty}{product.bogoEnabled && ` + ${qty} ${copy.included}`}</p>
                        {sideChoice && (
                          <p className="mt-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            {pick3(lang, "Bijgerecht", "Side", "Гарнир")}: {sideName(sideChoice)}
                          </p>
                        )}
                      </div>
                      <div className={styles.cartLineControls}>
                        <button onClick={() => removeFromCart(product.id, sideChoice)} className={`${styles.cartQuantityButton} text-slate-600 transition hover:text-red-600 dark:text-slate-300`} type="button" aria-label={`${t.common.remove}: ${product.name}${sideChoice ? ` · ${sideName(sideChoice)}` : ""}`}>
                          <span aria-hidden="true" className={`${styles.cartQuantityDisc} bg-white dark:bg-white/10`}>
                            {qty <= 1 ? <FaTrash className="text-[0.65rem]" /> : <FaMinus className="text-[0.65rem]" />}
                          </span>
                        </button>
                        <span className="w-5 text-center text-sm font-bold text-slate-900 dark:text-white">{qty * (product.bogoEnabled ? 2 : 1)}</span>
                        <button onClick={() => addToCart(product.id, sideChoice)} className={`${styles.cartQuantityButton} transition`} type="button" aria-label={`${t.common.add}: ${product.name}${sideChoice ? ` · ${sideName(sideChoice)}` : ""}`} disabled={qty >= 99}>
                          <span aria-hidden="true" className={`${styles.cartQuantityDisc} bg-emerald-600 text-white`}>
                            <FaPlus className="text-[0.65rem]" />
                          </span>
                        </button>
                      </div>
                      <span className={`${styles.cartLinePrice} text-sm font-bold text-slate-900 dark:text-white`}>{formatEuro((product.price * qty), lang)}</span>
                    </div>
                    {renderMenuUpgradeControls(product, qty)}
                  </div>
                ))
              )}
            </div>

            <details data-menu-checkout-detail open={cartLines.length > 0}>
              <summary>{checkoutTitle}{cartLines.length > 0 && " · " + formatEuro(total, lang)}<FaChevronRight aria-hidden="true" /></summary>
              <div className={ui.panel} data-cart-checkout>
                {cartLines.length > 0 && guestHint}
                {cartLines.length > 0 ? checkout : feedback}
              </div>
            </details>
          </div>
        </aside>
      </div>

      {/* Mobile Layout: Products + Cart Footer (Hidden on desktop) */}
      <div className={`${styles.mobileFlow} lg:hidden`}>
        {/* Stop the category bar before the basket and footer. */}
        <section>
          <div ref={categoryBar} data-menu-tabs className={`${styles.categoryBar} sticky z-40`}>
            <div className={styles.categoryRow}>
              <button type="button" data-open-categories data-brand={sortedBrands.length === 1 ? activeBrand : undefined}
                aria-label={pick3(lang, "Alle categorieën", "All categories", "Все категории")} aria-haspopup="dialog" onClick={event => showCategories(event.currentTarget)}>
                <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                  {[2, 11].flatMap(x => [2, 11].map(y => <rect key={x + "-" + y} x={x} y={y} width="6.5" height="6.5" rx="1" />))}
                </svg><span>{pick3(lang, "Alle", "All", "Все")}</span>
              </button>
              <button type="button" data-current-category aria-haspopup="dialog"
                onClick={event => showCategories(event.currentTarget, true)}>
                <span>
                  {!acrossMenu && activeSubcategory !== "all" && <small>{categoryTitle}</small>}
                  {acrossMenu || activeSubcategory === "all" ? categoryTitle : subLabel(activeSubcategory, lang)}
                </span>
                <FaChevronRight aria-hidden />
              </button>
              <button type="button" data-focus-search aria-label={pick3(lang, "Naar zoeken", "Go to search", "К поиску")} onClick={focusSearch}><FaMagnifyingGlass aria-hidden /></button>
            </div>
          </div>
          <div data-menu-mobile data-menu-results className={styles.mobileProducts}>
            {!acrossMenu && <h2 className="sr-only">{categoryTitle} · {activeBrandCfg?.name}</h2>}
            {searching && <div className={styles.searchSummary}>
              <span>{pick3(lang, "Gevonden", "Results", "Результаты")} · {visible.length} — “{deferredSearch}”</span>
              <button type="button" onClick={resetSearch} aria-label={pick3(lang, "Zoekopdracht wissen", "Clear search", "Очистить поиск")}><FaXmark aria-hidden /></button>
            </div>}
            {desktopViewport !== true && ProductsGrid()}
          </div>
        </section>

        {/* Mobile: Cart Footer - Sticky Bottom */}
        {cartLines.length > 0 && (
          <div data-mobile-basket className={`${styles.mobileCartBar} border-t border-emerald-500/20 bg-white/95 dark:border-white/10 dark:bg-[#0c0703]/95 px-4 py-3 sm:px-6`}>
            <button
              aria-haspopup="dialog" onClick={() => setShowCartModal(true)}
              className="btn-ember btn-shine wiggle-hover flex w-full items-center justify-between rounded-full px-4 py-3 text-sm font-bold text-white"
            >
              <span className="flex items-center gap-2">
                <BagIcon /> {pick3(lang, "Bekijk mandje", "View basket", "В корзину")} · {itemCount}
              </span>
              <span className={styles.dockPrice}>{formatEuro(total, lang)} <FaArrowRight aria-hidden /></span>
            </button>
          </div>
        )}
      </div>

      {hydrated && !currentUser && <details data-menu-loyalty className={styles.loyaltyNotice}>
        <summary><FaStar aria-hidden /><strong>{pick3(lang, "Spaar punten met je bestelling", "Earn points on your order", "Копите баллы за заказы")}</strong><FaChevronRight aria-hidden /></summary>
        <div><p>{pick3(lang, "Gebruik je punten voor korting op je volgende bestelling.", "Use your points for a discount on your next order.", "Используйте накопленные баллы для скидки на следующий заказ.")}</p>
          <Link href="/account#register">{pick3(lang, "Registreren", "Register", "Регистрация")}<FaArrowRight aria-hidden /></Link></div>
      </details>}

      {/* Cart Modal - Mobile */}
      {showCartModal && (
        <OrderSheet titleId="cart-sheet-title" onClose={() => setShowCartModal(false)}>
          <div className="relative w-full rounded-t-3xl border-t border-emerald-500/25 bg-white shadow-2xl dark:bg-[#170d04] sm:max-w-md sm:rounded-3xl sm:border">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/10">
              <h2 id="cart-sheet-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">{t.common.yourOrder} · 1/2</h2>
              <button type="button" autoFocus aria-label={pick3(lang, "Sluiten", "Close", "Закрыть")} title={pick3(lang, "Sluiten", "Close", "Закрыть")} onClick={() => setShowCartModal(false)} className={styles.sheetClose}>
                <FaXmark aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2 px-5 py-4 pr-3">
              {cartLines.length === 0 && <p role="status">{t.common.emptyCart}</p>}
              {cartLines.map(({ key, product, qty, sideChoice }) => (
                <div key={key} data-cart-line={key} className={`${styles.cartLineCard} rounded-xl border p-2.5`}>
                  <CartLinePhoto product={product} />
                  <div className={styles.cartLine}>
                    <div className="min-w-0 flex-1">
                      <p className={`${styles.cartLineName} text-sm font-semibold text-slate-900 dark:text-white`}>{product.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{formatEuro(product.price, lang)} × {qty}{product.bogoEnabled && ` + ${qty} ${copy.included}`}</p>
                      {sideChoice && (
                        <p className="mt-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          {pick3(lang, "Bijgerecht", "Side", "Гарнир")}: {sideName(sideChoice)}
                        </p>
                      )}
                    </div>
                    <div className={styles.cartLineControls}>
                      <button onClick={() => removeFromCart(product.id, sideChoice)} className={`${styles.cartQuantityButton} text-slate-600 transition hover:text-red-600 dark:text-slate-300`} type="button" aria-label={`${t.common.remove}: ${product.name}${sideChoice ? ` · ${sideName(sideChoice)}` : ""}`}>
                        <span aria-hidden="true" className={`${styles.cartQuantityDisc} bg-white dark:bg-white/10`}>
                          {qty <= 1 ? <FaTrash className="text-[0.6rem]" /> : <FaMinus className="text-[0.6rem]" />}
                        </span>
                      </button>
                      <span className="w-5 text-center text-sm font-bold text-slate-900 dark:text-white">{qty * (product.bogoEnabled ? 2 : 1)}</span>
                      <button onClick={() => addToCart(product.id, sideChoice)} className={`${styles.cartQuantityButton} transition`} type="button" aria-label={`${t.common.add}: ${product.name}${sideChoice ? ` · ${sideName(sideChoice)}` : ""}`} disabled={qty >= 99}>
                        <span aria-hidden="true" className={`${styles.cartQuantityDisc} bg-emerald-600 text-white`}>
                          <FaPlus className="text-[0.6rem]" />
                        </span>
                      </button>
                    </div>
                    <span className={`${styles.cartLinePrice} text-sm font-bold text-slate-900 dark:text-white`}>{formatEuro((product.price * qty), lang)}</span>
                  </div>
                  {renderMenuUpgradeControls(product, qty)}
                </div>
              ))}
            </div>

            <div className={`${ui.panel} px-5 pb-5`}>
              {cartLines.length > 0 && <>
                {method}
                {loyalty}
                {totals}
                {guestHint}
                {feedback}
              </>}
              <button type="button" onClick={handleProceedToCheckout} data-cart-next aria-haspopup="dialog"
                disabled={cartLines.length === 0 || submitting} className={`btn-ember btn-shine ${ui.primary}`}>
                {pick3(lang, "Verder naar bestellen", "Continue to checkout", "Перейти к оформлению")} <FaArrowRight aria-hidden="true" />
              </button>
              <button className={ui.link} type="button" onClick={() => setShowCartModal(false)}>
                {pick3(lang, "Verder met de menukaart", "Back to menu", "Вернуться к меню")}
              </button>
            </div>
          </div>
        </OrderSheet>
      )}

      {/* Checkout Modal - Mobile */}
      {showCheckoutModal && (
        <OrderSheet titleId="checkout-sheet-title" onClose={() => { if (!submitting) setShowCheckoutModal(false); }}>
          <div className="relative w-full rounded-t-3xl border-t border-emerald-500/25 bg-white shadow-2xl dark:bg-[#170d04] sm:max-w-md sm:rounded-3xl sm:border">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/10">
              <h2 id="checkout-sheet-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">{checkoutTitle} · 2/2</h2>
              <button type="button" autoFocus disabled={submitting} aria-label={pick3(lang, "Sluiten", "Close", "Закрыть")} title={pick3(lang, "Sluiten", "Close", "Закрыть")} onClick={() => setShowCheckoutModal(false)} className={styles.sheetClose}>
                <FaXmark aria-hidden="true" />
              </button>
            </div>

            <div className={`${ui.panel} px-5 py-4`} data-cart-checkout>
              <button className={ui.link} type="button" disabled={submitting} onClick={backToCart} data-cart-back>
                <FaChevronLeft aria-hidden="true" /> {pick3(lang, "Bestelling wijzigen", "Edit basket", "Изменить заказ")}
              </button>
              {checkout}
            </div>
          </div>
        </OrderSheet>
      )}

      {confirmedOrder && <OrderConfirmation order={confirmedOrder} onClose={() => setConfirmedOrder(null)} />}

      {/* Product Details Modal */}
      {selectedProduct && <ProductDetailsModal
        product={selectedProduct}
        brandName={brands.find(brand => brand.id === selectedProduct.brand)?.name}
        onClose={() => setSelectedProduct(null)}
      />}
    </div>
  );
}
