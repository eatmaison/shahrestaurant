"use client";

import { inAmsterdam } from "./lib/orderOrigin";
import type { Bootstrap } from "./lib/serverStore";
import type { CategoryOrderInput } from "./lib/brandCategoryOrder";
import { adminBootstrapView, type AdminDataView } from "./lib/adminView";
import type { VisitorTelemetryStatus } from "./lib/visitorSignals";
import { usePathname } from "next/navigation";
import { getLocalizedRoute, resolveSiteLocale, switchLocalePath } from "./lib/locale";
import { fetchJSON } from "./lib/clientFetch";
import { readStoredJSON, readStoredCart, writeStoredJSON } from "./lib/clientStorage";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import { checkoutRequestKey, clearCheckoutRequest } from "./lib/checkoutRequest";
import type { Dictionary } from "./lib/translations";
import { DEFAULT_BRAND_CONFIGS } from "./lib/brandDefaults";
import { cartKeyForProduct, parseCartKey } from "./lib/cart";
import { normalizeMenuUpgrades, withMenuCartQuantity, type MenuCartState } from "./lib/menuUpgrades";
import { restaurantStatus as getRestaurantStatus, type RestaurantOpenOverride, type RestaurantStatus } from "./lib/openingHours";
import type { AccountType, BrandConfig, GrillSideChoice, Lang, MenuUpgrades, Order, OrderFulfillment, OrderSchedule, OrderStatus, Product, ProductContent, ProductTarget, RecentVisitor, Reservation, Review, SocialLink, SocialPlatform, User, VipPurchase, VipRequest } from "./lib/types";

const JSON_HEADERS = { "Content-Type": "application/json" } as const;
type Dictionaries = Partial<Record<Lang, Dictionary>>;
let deferredDictionaries: Promise<Record<Lang, Dictionary>> | undefined;

function loadDictionaries() {
  return deferredDictionaries ??= import("./lib/translations")
    .then(module => module.translations)
    .catch(error => { deferredDictionaries = undefined; throw error; });
}

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

// Keep the saved "light" key compatible: it now selects the second, dark-gold palette.
type Theme = "light" | "dark";

interface ThemeCtx {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeCtx | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within Providers");
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Language                                                            */
/* ------------------------------------------------------------------ */

interface LangCtx {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dictionary;
}

const LanguageContext = createContext<LangCtx | null>(null);

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used within Providers");
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Store (products, cart, auth, orders)                                */
/* ------------------------------------------------------------------ */

interface StoreCtx {
  products: Product[];
  addProduct: (p: Omit<Product, "id">) => Promise<{ ok: boolean; error?: string }>;
  removeProduct: (id: string) => Promise<void>;
  updateProduct: (id: string, patch: Partial<Omit<Product, "id">>) => Promise<{ ok: boolean; error?: string }>;
  /** Admin: move one grouped product before/after another in the menu order. */
  moveProduct: (id: string, targetId: string, placement: "before" | "after") => Promise<{ ok: boolean; error?: string }>;
  /** Admin: create the same product at several restaurants at once. */
  addProductGroup: (content: ProductContent, targets: ProductTarget[]) => Promise<{ ok: boolean; error?: string }>;
  /** Admin: edit a product across every restaurant it is sold at (adds/removes restaurants as needed). */
  updateProductGroup: (id: string, content: ProductContent, targets: ProductTarget[]) => Promise<{ ok: boolean; error?: string }>;

  /** Admin-managed restaurants and their menu categories. */
  brands: BrandConfig[];
  /** Admin: add/remove restaurants and categories. `error` is a code for translation. */
  manageBrands: (
    input:
      | { action: "addBrand"; name: string }
      | { action: "removeBrand"; id: string }
      | { action: "addCategory"; brandId: string; name: string; icon: string }
      | { action: "updateCategory"; brandId: string; name: string; nextName: string; icon: string }
      | { action: "removeCategory"; brandId: string; name: string }
      | { action: "addSubcategory"; brandId: string; categoryName: string; name: string; icon: string }
      | { action: "updateSubcategory"; brandId: string; categoryName: string; name: string; nextName: string; icon: string }
      | { action: "removeSubcategory"; brandId: string; categoryName: string; name: string }
      | { action: "setLogo"; brandId: string; logo: string }
      | ({ action: "moveCategory" } & CategoryOrderInput)
  ) => Promise<{ ok: boolean; error?: string }>;

  cart: Record<string, number>;
  menuUpgrades: MenuUpgrades;
  setMenuUpgrades: Dispatch<SetStateAction<MenuUpgrades>>;
  addToCart: (id: string, sideChoice?: GrillSideChoice) => void;
  removeFromCart: (id: string, sideChoice?: GrillSideChoice) => void;
  clearCart: () => void;

  users: User[];
  currentUser: User | null;
  register: (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    adminCode?: string;
    accountType?: AccountType;
    btw?: string;
    kvk?: string;
    agreementAccepted?: boolean;
  }) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  setUserEmailVerified: (userId: string, verified: boolean, expectedVerified?: boolean, expectedEmail?: string) => Promise<{ ok: boolean; error?: string }>;
  setUserAccountType: (userId: string, expectedAccountType: AccountType, accountType: AccountType) => Promise<{ ok: boolean; error?: string }>;

  orders: Order[];
  paymentReview?: number[];
  placeOrder: (details: {
    customerName: string;
    email: string;
    address: string;
    postcode: string;
    phone: string;
    note?: string;
    pointsToUse?: number;
    menuUpgrades?: MenuUpgrades;
    schedule?: OrderSchedule;
    fulfillment?: OrderFulfillment;
  }) => Promise<{ ok: boolean; error?: string; order?: Order; checkoutUrl?: string }>;

  /** Admin: advance an order's fulfilment status. */
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  /** Admin: mark an order's payment as received (or revert). */
  setOrderPaid: (orderId: string, paid: boolean) => Promise<void>;
  /** Admin: mark a company order's invoice as sent (or revert). */
  setInvoiceSent: (orderId: string, sent: boolean) => Promise<void>;
  /** Admin: delete an unpaid expired/canceled/failed order attempt. */
  deleteOrder: (orderId: string) => Promise<void>;

  buyVip: () => Promise<{ ok: boolean; checkoutUrl?: string }>;

  /** VIP card requests (photo of a physical card awaiting admin approval). */
  vipRequests: VipRequest[];
  vipPurchases: VipPurchase[];
  /** Customer: submit a photo of an existing VIP card for approval. */
  requestVip: (image: string) => Promise<{ ok: boolean }>;
  /** Admin: approve a pending VIP request - activates the customer's VIP. */
  approveVipRequest: (requestId: string) => Promise<void>;
  /** Admin: reject a pending VIP request. */
  rejectVipRequest: (requestId: string) => Promise<void>;

  reviews: Review[];
  addReview: (data: { orderId: string; rating: number; text: string }) => Promise<{ ok: boolean }>;
  /** Leave a review for a confirmed reservation that already took place. */
  addReservationReview: (data: { reservationId: string; rating: number; text: string }) => Promise<{ ok: boolean; error?: string }>;

  /** Personal bookings outside admin; full bookings only in the admin workspace. */
  reservations: Reservation[];
  /** Customer-facing restaurant status, computed in Europe/Amsterdam time. */
  restaurantStatus: RestaurantStatus;
  /** Admin: override today's customer-facing open/closed status. */
  updateRestaurantOpenOverride: (override: RestaurantOpenOverride) => Promise<{ ok: boolean }>;
  /** Book a table. `error` is a code for translation. */
  createReservation: (data: {
    guestName: string;
    email?: string;
    phone: string;
    date: string;
    time: string;
    guests: number;
    occasion?: string;
    note?: string;
    lang?: Lang;
    /** Spam guards: a field people never see, and the time spent on the form. */
    trap?: string;
    elapsedMs?: number;
  }) => Promise<{ ok: boolean; error?: "fillFields" | "invalidSlot" | "pastDate" | "invalidInput" | "prepaymentRequired" | "soldOut"; reservation?: Reservation }>;
  /** Customer: cancel an upcoming reservation. Admin: cancel any. */
  cancelReservation: (id: string) => Promise<{ ok: boolean }>;
  /** Admin: confirm or decline a pending reservation. */
  setReservationStatus: (id: string, action: "confirm" | "decline" | "arrived" | "no_show") => Promise<void>;
  /** Admin: permanently delete a reservation (e.g. duplicates). */
  deleteReservation: (id: string) => Promise<void>;

  /** Social media links shown in the footer (all platforms, enabled or not). */
  socialLinks: SocialLink[];
  /** Admin: set the URL and visibility of a social media link. */
  updateSocialLink: (platform: SocialPlatform, url: string, enabled: boolean) => Promise<{ ok: boolean }>;

  /** Reload all server-backed data (used by the staff terminal for polling). */
  /** Number of anonymous guests active on the site in the last few minutes (admin only). */
  onlineVisitors: number;
  /** Recent signed-in and guest visitors shown in the admin visitor overview. */
  recentVisitors: RecentVisitor[];

  refresh: () => Promise<boolean | undefined>;

  hydrated: boolean;
  catalogStatus: "loading" | "ready" | "error";
  dataUpdatedAt: number;
  staffWriteFailed: boolean;
  adminView?: AdminDataView;
  visitorTelemetryStatus: VisitorTelemetryStatus;
}

const StoreContext = createContext<StoreCtx | null>(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within Providers");
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const LS = {
  theme: "tm.theme",
  lang: "tm.lang",
  cart: "tm.cart",
  menuUpgrades: "tm.menuUpgrades",
};

const readJSON = readStoredJSON;

function readMenuCart(): MenuCartState {
  const cart = readStoredCart(LS.cart);
  return { cart, menuUpgrades: normalizeMenuUpgrades(readJSON<unknown>(LS.menuUpgrades, {}), cart) };
}

function readThemePreference(fallback: Theme): Theme {
  const value = readJSON<unknown>(LS.theme, fallback);
  return value === "light" || value === "dark" ? value : fallback;
}

function stableRestaurantStatus(previous: RestaurantStatus, next: RestaurantStatus): RestaurantStatus {
  return previous.isOpen === next.isOpen && previous.override === next.override &&
    previous.activeOverride === next.activeOverride && previous.overrideDate === next.overrideDate &&
    previous.canOverride === next.canOverride && previous.nextOpening?.daysAhead === next.nextOpening?.daysAhead &&
    previous.nextOpening?.weekday === next.nextOpening?.weekday ? previous : next;
}

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

export function Providers({ children, initialLang = "nl", initialDictionaries }: { children: ReactNode; initialLang?: Lang; initialDictionaries: Dictionaries }) {
  const [hydrated, setHydrated] = useState(false);
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">("loading");
  const checkoutBusy = useRef(false);
  const bootstrapController = useRef<AbortController | null>(null);
  const adminIdentity = useRef<string | undefined>(undefined);
  const statusController = useRef<AbortController | null>(null);

  const [theme, setTheme] = useState<Theme>("dark");
  const pathname = usePathname();
  const [languagePreference, setLangState] = useState<Lang>(initialLang);
  const lang = resolveSiteLocale(pathname, languagePreference);
  const [loadedDictionaries, setLoadedDictionaries] = useState<Dictionaries>({});
  const dictionaryCache = useRef<Dictionaries>(initialDictionaries);
  const languageRequest = useRef(0);
  const invalidateLanguageRequest = useCallback(() => { languageRequest.current++; }, []);
  const dictionary = loadedDictionaries[lang] ?? initialDictionaries[lang];
  const initialDictionary = initialDictionaries[initialLang]!;
  const ensureLanguage = useCallback(async (nextLang: Lang) => {
    const cached = dictionaryCache.current[nextLang];
    if (cached) {
      setLoadedDictionaries(previous => previous[nextLang] ? previous : { ...previous, [nextLang]: cached });
      return;
    }
    const complete = await loadDictionaries();
    dictionaryCache.current = complete;
    setLoadedDictionaries(complete);
  }, []);
  const selectUtilityLanguage = useCallback((nextLang: Lang, persist: boolean) => {
    const request = ++languageRequest.current;
    const requestedPath = window.location.pathname;
    void ensureLanguage(nextLang).then(() => {
      // A slower language request must not override a later choice or navigation.
      if (request !== languageRequest.current || window.location.pathname !== requestedPath || getLocalizedRoute(requestedPath)) return;
      if (persist) writeStoredJSON(LS.lang, nextLang);
      setLangState(nextLang);
    }).catch(() => { /* Keep the current form and language intact if a chunk fails. */ });
  }, [ensureLanguage]);

  useEffect(() => {
    invalidateLanguageRequest();
    const route = getLocalizedRoute(pathname);
    let active = true;
    if (route) queueMicrotask(() => { if (active) setLangState(route.locale); });
    return () => { active = false; invalidateLanguageRequest(); };
  }, [pathname, invalidateLanguageRequest]);
  useEffect(() => {
    const route = getLocalizedRoute(pathname);
    // Warm the alternate dictionary only when a utility screen actually needs it.
    if (!route || !dictionary) void ensureLanguage(!dictionary ? lang : lang === "nl" ? "en" : "nl").catch(() => {});
  }, [pathname, lang, dictionary, ensureLanguage]);

  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<BrandConfig[]>(DEFAULT_BRAND_CONFIGS);
  const [{ cart, menuUpgrades }, setMenuCart] = useState<MenuCartState>({ cart: {}, menuUpgrades: {} });
  const setCart: Dispatch<SetStateAction<Record<string, number>>> = useCallback(update => {
    setMenuCart(current => withMenuCartQuantity(current, typeof update === "function" ? update(current.cart) : update));
  }, []);
  const setMenuUpgrades: StoreCtx["setMenuUpgrades"] = useCallback(update => {
    setMenuCart(current => ({ ...current, menuUpgrades: normalizeMenuUpgrades(
      typeof update === "function" ? update(current.menuUpgrades) : update, current.cart,
    ) }));
  }, []);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [paymentReview, setPaymentReview] = useState<number[]>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [vipRequests, setVipRequests] = useState<VipRequest[]>([]);
  const [vipPurchases, setVipPurchases] = useState<VipPurchase[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [onlineVisitors, setOnlineVisitors] = useState(0);
  const [recentVisitors, setRecentVisitors] = useState<RecentVisitor[]>([]);
  const [staffWriteFailed, setStaffWriteFailed] = useState(false);
  const [dataUpdatedAt, setDataUpdatedAt] = useState(0);
  const [adminView, setAdminView] = useState<AdminDataView>();
  const [visitorTelemetryStatus, setVisitorTelemetryStatus] = useState<VisitorTelemetryStatus>("not-configured");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [restaurantStatus, setRestaurantStatus] = useState<RestaurantStatus>(() => getRestaurantStatus());

  const invalidateAdminSnapshot = useCallback(() => {
    window.dispatchEvent(new Event("shah:admin-session-reset"));
    adminIdentity.current = undefined;
    setStaffWriteFailed(false);
    setCurrentUser(null); setOrders([]); setPaymentReview(undefined); setUsers([]); setVipRequests([]); setVipPurchases([]);
    setReservations([]); setRecentVisitors([]); setOnlineVisitors(0); setAdminView(undefined);
  }, []);

  // Load server-backed data (products, session user, orders, reviews, VIP requests).
  const refresh = useCallback(async () => {
    bootstrapController.current?.abort();
    const controller = new AbortController();
    bootstrapController.current = controller;
    setCatalogStatus("loading");
    try {
      const path = window.location.pathname;
      const view = adminBootstrapView(path);
      const url = view ? `/api/bootstrap?admin=${view}` : "/api/bootstrap";
      const { response: res, data } = await fetchJSON<Bootstrap>(url, { cache: "no-store", signal: controller.signal });
      if (controller.signal.aborted || view !== adminBootstrapView(window.location.pathname)) return;
      if (!res.ok || !Array.isArray(data?.products) || !Array.isArray(data?.brands)) throw new Error("Invalid catalogue response");
      const nextAdmin = data.currentUser?.role === "admin" ? data.currentUser.id : undefined;
      if (adminIdentity.current && adminIdentity.current !== nextAdmin) window.dispatchEvent(new Event("shah:admin-session-reset"));
      adminIdentity.current = nextAdmin;
      setCatalogStatus("ready");
      setProducts(data.products ?? []);
      setBrands(data.brands ?? []);
      setCurrentUser(data.currentUser ?? null);
      setOrders((data.orders ?? []).filter(inAmsterdam));
      setUsers(data.users ?? []);
      setReviews(data.reviews ?? []);
      setVipRequests(data.vipRequests ?? []);
      setVipPurchases(data.vipPurchases ?? []);
      setSocialLinks(data.socialLinks ?? []);
      setOnlineVisitors(data.onlineVisitors ?? 0);
      setRecentVisitors(data.recentVisitors ?? []);
      setPaymentReview(view === "operations" && nextAdmin ? data.paymentReview : undefined);
      setDataUpdatedAt(Date.now());
      setAdminView(data.currentUser?.role === "admin" ? data.adminView ?? view : undefined);
      setVisitorTelemetryStatus(data.visitorTelemetryStatus ?? "not-configured");
      setReservations(data.reservations ?? []);
      const status = data.restaurantStatus;
      setRestaurantStatus(previous => stableRestaurantStatus(previous, getRestaurantStatus(status?.override ?? "auto", status?.overrideDate)));
      return true;
    } catch {
      if (!controller.signal.aborted) setCatalogStatus("error");
      // Keep the current cart/catalogue during transient failures.
      return controller.signal.aborted ? undefined : false;
    } finally {
      if (bootstrapController.current === controller) bootstrapController.current = null;
    }
  }, []);

  const previousBootstrapView = useRef(adminBootstrapView(pathname));
  useEffect(() => {
    const previous = previousBootstrapView.current;
    const next = adminBootstrapView(pathname);
    previousBootstrapView.current = next;
    if (previous === undefined || next !== undefined) return;
    // Public navigation must drop the administrative snapshot, even if a refresh fails.
    bootstrapController.current?.abort();
    queueMicrotask(() => {
      setUsers([]); setOrders([]); setPaymentReview(undefined); setVipRequests([]); setVipPurchases([]);
      setReservations([]); setRecentVisitors([]); setOnlineVisitors(0); setAdminView(undefined);
      void refresh();
    });
  }, [pathname, refresh]);

  const refreshRestaurantStatus = useCallback(async () => {
    if (statusController.current) return;
    const controller = new AbortController();
    statusController.current = controller;
    try {
      const { response: res, data } = await fetchJSON<{ restaurantStatus?: RestaurantStatus }>("/api/restaurant-status", { cache: "no-store", signal: controller.signal });
      if (res.ok && data.restaurantStatus && !controller.signal.aborted) {
        const status = data.restaurantStatus;
        setRestaurantStatus(previous => stableRestaurantStatus(previous, getRestaurantStatus(status.override ?? "auto", status.overrideDate)));
      }
    } catch {
      if (!controller.signal.aborted) setRestaurantStatus(status => stableRestaurantStatus(status, getRestaurantStatus(status.override, status.overrideDate)));
    } finally {
      if (statusController.current === controller) statusController.current = null;
    }
  }, []);

  // Storage can be unavailable in private browsers; the in-memory cart still works.
  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted) return;
      const initialTheme = readThemePreference(document.documentElement.dataset.shahTheme === "gold" ? "light" : "dark");
      setTheme(current => current === initialTheme ? current : initialTheme);
      const savedLang = readJSON<unknown>(LS.lang, "nl");
      setLangState(getLocalizedRoute(window.location.pathname)?.locale ?? (savedLang === "en" ? "en" : "nl"));
      setMenuCart(readMenuCart());
      void refresh().finally(() => { if (mounted) setHydrated(true); });
    });
    return () => { mounted = false; bootstrapController.current?.abort(); statusController.current?.abort(); };
  }, [refresh]);

  useEffect(() => {
    const tick = () => {
      document.documentElement.dataset.pageHidden = String(document.hidden);
      if (!document.hidden && navigator.onLine) void refreshRestaurantStatus();
    };
    document.documentElement.dataset.pageHidden = String(document.hidden);
    const id = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
      delete document.documentElement.dataset.pageHidden;
    };
  }, [refreshRestaurantStatus]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === LS.cart || event.key === LS.menuUpgrades || event.key === null) setMenuCart(readMenuCart());
      if (event.key === LS.theme || event.key === null) setTheme(readThemePreference("dark"));
      if (event.key === LS.lang || event.key === null) {
        const route = getLocalizedRoute(window.location.pathname);
        if (route) { languageRequest.current++; setLangState(route.locale); }
        else selectUtilityLanguage(readJSON<unknown>(LS.lang, "nl") === "en" ? "en" : "nl", false);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [selectUtilityLanguage]);
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => { if (event.persisted && navigator.onLine) void refresh(); };
    const online = () => { if (catalogStatus === "error") void refresh(); };
    window.addEventListener("pageshow", restored); window.addEventListener("online", online);
    return () => { window.removeEventListener("pageshow", restored); window.removeEventListener("online", online); };
  }, [refresh, catalogStatus]);

  // Apply + persist theme.
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.classList.add("dark");
    if (theme === "light") root.dataset.shahTheme = "gold";
    else delete root.dataset.shahTheme;
    writeStoredJSON(LS.theme, theme);
  }, [theme, hydrated]);

  // Persist language + reflect on <html lang>.
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("lang", lang);
    writeStoredJSON(LS.lang, lang);
  }, [lang, hydrated]);

  // Persist the cart (client-only; users/orders/etc. live in the database).
  useEffect(() => {
    if (hydrated) {
      writeStoredJSON(LS.cart, cart);
      writeStoredJSON(LS.menuUpgrades, menuUpgrades);
    }
  }, [cart, menuUpgrades, hydrated]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === "light" ? "dark" : "light")), []);
  const setLang = useCallback((l: Lang) => {
    const route = getLocalizedRoute(pathname);
    if (route && route.locale !== l) {
      languageRequest.current++;
      writeStoredJSON(LS.lang, l);
      window.location.assign(switchLocalePath(pathname, l) + window.location.search + window.location.hash);
      return;
    }
    if (route) { languageRequest.current++; setLangState(l); }
    else selectUtilityLanguage(l, true);
  }, [pathname, selectUtilityLanguage]);

  const addProduct = useCallback<StoreCtx["addProduct"]>(async (p) => {
    try {
      const res = await fetch("/api/products", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(p) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false, error: data?.error ?? `HTTP ${res.status}` };
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "network" };
    }
  }, [refresh]);
  const removeProduct = useCallback<StoreCtx["removeProduct"]>(async (pid) => {
    await fetch(`/api/products?id=${encodeURIComponent(pid)}`, { method: "DELETE" });
    setCart((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (parseCartKey(key).productId === pid) delete next[key];
      }
      return next;
    });
    await refresh();
  }, [refresh, setCart]);
  const updateProduct = useCallback<StoreCtx["updateProduct"]>(async (pid, patch) => {
    // Serialize undefined fields as explicit null so cleared values (e.g. a removed
    // image or detailed description) are sent - JSON.stringify omits undefined keys,
    // which would otherwise leave the old value untouched on the server.
    const body = JSON.stringify({ id: pid, ...patch }, (_key, value) => (value === undefined ? null : value));
    try {
      const res = await fetch("/api/products", { method: "PATCH", headers: JSON_HEADERS, body });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false, error: data?.error ?? `HTTP ${res.status}` };
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "network" };
    }
  }, [refresh]);
  const moveProduct = useCallback<StoreCtx["moveProduct"]>(async (pid, targetId, placement) => {
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify({ action: "moveProductGroup", id: pid, targetId, placement }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false, error: data?.error ?? `HTTP ${res.status}` };
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "network" };
    }
  }, [refresh]);
  const addProductGroup = useCallback<StoreCtx["addProductGroup"]>(async (content, targets) => {
    try {
      const res = await fetch("/api/products", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ ...content, targets }) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false, error: data?.error ?? `HTTP ${res.status}` };
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "network" };
    }
  }, [refresh]);
  const updateProductGroup = useCallback<StoreCtx["updateProductGroup"]>(async (pid, content, targets) => {
    // Send cleared values as explicit null (see updateProduct) so removing a photo
    // or detailed description also clears it across every restaurant.
    const body = JSON.stringify({ id: pid, ...content, targets }, (_key, value) => (value === undefined ? null : value));
    try {
      const res = await fetch("/api/products", { method: "PATCH", headers: JSON_HEADERS, body });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false, error: data?.error ?? `HTTP ${res.status}` };
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "network" };
    }
  }, [refresh]);

  const manageBrands = useCallback<StoreCtx["manageBrands"]>(async (input) => {
    try {
      const { action, ...payload } = input;
      const res = await fetch(action === "moveCategory" ? "/api/brands/categories/order" : "/api/brands", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(action === "moveCategory" ? payload : input) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return { ok: false, error: data?.error ?? `HTTP ${res.status}` };
      if (action === "moveCategory" && Array.isArray(data.categories)) {
        setBrands(current => current.map(brand => brand.id === data.brandId ? { ...brand, categories: data.categories } : brand));
      }
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "network" };
    }
  }, [refresh]);

  const addToCart = useCallback((pid: string, sideChoice?: GrillSideChoice) => {
    const key = cartKeyForProduct(pid, sideChoice);
    setCart((prev) => ({ ...prev, [key]: Math.min(99, (prev[key] || 0) + 1) }));
  }, [setCart]);
  const removeFromCart = useCallback((pid: string, sideChoice?: GrillSideChoice) => {
    const key = cartKeyForProduct(pid, sideChoice);
    setCart((prev) => {
      const next = { ...prev };
      if ((next[key] || 0) <= 1) delete next[key];
      else next[key] = next[key] - 1;
      return next;
    });
  }, [setCart]);
  const clearCart = useCallback(() => setCart({}), [setCart]);

  const register: StoreCtx["register"] = useCallback(
    async (data) => {
      try {
        const { response: res, data: json } = await fetchJSON<{ ok: boolean; error?: string; user?: User }>("/api/auth", {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({ action: "register", ...data }),
        });
        if (!res.ok || !json) return { ok: false, error: json?.error ?? "server" };
        if (json.ok && json.user) {
          setCurrentUser(json.user);
          void refresh();
        }
        return json;
      } catch {
        return { ok: false, error: "server" };
      }
    },
    [refresh]
  );

  const login: StoreCtx["login"] = useCallback(
    async (email, password) => {
      try {
        const { response: res, data: json } = await fetchJSON<{ ok: boolean; error?: string; user?: User }>("/api/auth", {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({ action: "login", email, password }),
        });
        if (!res.ok || !json) return { ok: false, error: json?.error ?? "server" };
        if (json.ok && json.user) {
          setCurrentUser(json.user);
          void refresh();
        }
        return json;
      } catch {
        return { ok: false, error: "server" };
      }
    },
    [refresh]
  );

  const logout = useCallback<StoreCtx["logout"]>(async () => {
    const { response, data } = await fetchJSON<{ ok?: boolean }>("/api/auth", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ action: "logout" }) });
    if (!response.ok || !data?.ok) throw new Error("Sign out failed");
    invalidateAdminSnapshot();
    await refresh();
  }, [refresh, invalidateAdminSnapshot]);

  const setUserEmailVerified = useCallback<StoreCtx["setUserEmailVerified"]>(async (userId, verified, expectedVerified, expectedEmail) => {
    try {
      const { response, data } = await fetchJSON<{ ok: boolean; error?: string }>("/api/auth", {
        method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ action: "setUserEmailVerified", userId, verified, expectedVerified, expectedEmail }),
      });
      if (response.status === 401) invalidateAdminSnapshot();
      if (data?.ok) await refresh();
      return { ok: response.ok && Boolean(data?.ok), error: response.status === 401 ? "unauthorized" : data?.error };
    } catch { return { ok: false, error: "unconfirmed" }; }
  }, [refresh, invalidateAdminSnapshot]);

  const setUserAccountType = useCallback<StoreCtx["setUserAccountType"]>(async (userId, expectedAccountType, accountType) => {
    try {
      const { response, data } = await fetchJSON<{ ok: boolean; user?: User; error?: string }>("/api/auth", {
        method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ action: "setUserAccountType", userId, expectedAccountType, accountType }),
      });
      if (response.status === 401) invalidateAdminSnapshot();
      if (response.ok && data?.ok && data.user) { setUsers(previous => previous.map(user => user.id === userId ? data.user! : user)); await refresh(); }
      return { ok: response.ok && Boolean(data?.ok), error: response.status === 401 ? "unauthorized" : data?.error };
    } catch { return { ok: false, error: "unconfirmed" }; }
  }, [refresh, invalidateAdminSnapshot]);

  const buyVip = useCallback<StoreCtx["buyVip"]>(async () => {
    try {
      const { response, data } = await fetchJSON<{ ok: boolean; checkoutUrl?: string }>("/api/vip", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ action: "buy" }) }, 30_000);
      if (!response.ok || !data?.ok) return { ok: false };
      if (!data.checkoutUrl) void refresh(); return data;
    } catch { return { ok: false }; }
  }, [refresh]);
  const requestVip = useCallback<StoreCtx["requestVip"]>(async image => {
    try {
      const { response, data } = await fetchJSON<{ ok: boolean }>("/api/vip", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ action: "request", image }) }, 30_000);
      if (!response.ok || !data?.ok) return { ok: false };
      void refresh(); return data;
    } catch { return { ok: false }; }
  }, [refresh]);

  const approveVipRequest = useCallback<StoreCtx["approveVipRequest"]>(async (requestId) => {
    await fetch("/api/vip", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ action: "approve", id: requestId }) });
    await refresh();
  }, [refresh]);

  const rejectVipRequest = useCallback<StoreCtx["rejectVipRequest"]>(async (requestId) => {
    await fetch("/api/vip", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ action: "reject", id: requestId }) });
    await refresh();
  }, [refresh]);

  const addReview: StoreCtx["addReview"] = useCallback(async ({ orderId, rating, text }) => {
    try {
      const { response, data } = await fetchJSON<{ ok: boolean; error?: string }>("/api/reviews", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ orderId, rating, text }) });
      if (!response.ok || !data?.ok) return { ok: false, error: data?.error ?? "server" };
      void refresh(); return data;
    } catch { return { ok: false, error: "network" }; }
  }, [refresh]);

  const addReservationReview: StoreCtx["addReservationReview"] = useCallback(async ({ reservationId, rating, text }) => {
    try {
      const { response, data } = await fetchJSON<{ ok: boolean; error?: string }>("/api/reviews", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ reservationId, rating, text }) });
      if (!response.ok || !data?.ok) return { ok: false, error: data?.error ?? "server" };
      void refresh(); return data;
    } catch { return { ok: false, error: "network" }; }
  }, [refresh]);

  const createReservation: StoreCtx["createReservation"] = useCallback(
    async (data) => {
      try {
        const { response: res, data: json } = await fetchJSON<Awaited<ReturnType<StoreCtx["createReservation"]>>>("/api/reservations", {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({ ...data, email: data.email ?? "", lang: data.lang ?? lang }),
        });
        if (!res.ok || !json) return { ok: false, error: "invalidInput" as const };
        if (json.ok) void refresh();
        return json;
      } catch {
        return { ok: false, error: "invalidInput" as const };
      }
    },
    [lang, refresh]
  );

  const cancelReservation = useCallback<StoreCtx["cancelReservation"]>(async (id) => {
    try {
      const { response, data } = await fetchJSON<{ ok?: boolean }>("/api/reservations", { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify({ id, action: "cancel" }) });
      if (!response.ok || !data?.ok) return { ok: false };
      void refresh(); return { ok: true };
    } catch { return { ok: false }; }
  }, [refresh]);

  const setReservationStatus = useCallback<StoreCtx["setReservationStatus"]>(async (id, action) => {
    await fetch("/api/reservations", { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify({ id, action }) });
    await refresh();
  }, [refresh]);

  const deleteReservation = useCallback<StoreCtx["deleteReservation"]>(async (id) => {
    await fetch("/api/reservations", { method: "DELETE", headers: JSON_HEADERS, body: JSON.stringify({ id }) });
    await refresh();
  }, [refresh]);

  const updateRestaurantOpenOverride = useCallback<StoreCtx["updateRestaurantOpenOverride"]>(async (override) => {
    const res = await fetch("/api/restaurant-status", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ override }) });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.restaurantStatus) {
      const status = json.restaurantStatus;
      setRestaurantStatus(previous => stableRestaurantStatus(previous, getRestaurantStatus(status.override ?? "auto", status.overrideDate)));
      return { ok: true };
    }
    return { ok: false };
  }, []);

  const placeOrder: StoreCtx["placeOrder"] = useCallback(
    async (details) => {
      if (checkoutBusy.current) return { ok: false, error: "processing" };
      checkoutBusy.current = true;
      const payload = { ...details, cart, menuUpgrades: details.menuUpgrades ?? menuUpgrades, lang };
      const identity = { userId: currentUser?.id ?? "guest", ...payload };
      try {
        const idempotencyKey = await checkoutRequestKey(identity);
        const { response: res, data: json } = await fetchJSON<Awaited<ReturnType<StoreCtx["placeOrder"]>>>("/api/orders", {
          method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ ...payload, idempotencyKey }),
        }, 45_000);
        if (!res.ok || !json) return { ok: false, error: json?.error ?? "network" };
        if (json.ok && json.order) {
          setCart({});
          writeStoredJSON(LS.cart, {});
          writeStoredJSON(LS.menuUpgrades, {});
          const confirmedOrder = json.order;
          setOrders(previous => [confirmedOrder, ...previous.filter(order => order.id !== confirmedOrder.id)]);
          void refresh();
          // Confirmation must not depend on bootstrap or browser storage.
          void clearCheckoutRequest(identity).catch(() => {});
        } else if (json.error === "checkoutFailed") {
          await clearCheckoutRequest(identity);
        }
        return json;
      } catch {
        // Keep the key: the server may already have committed the order.
        return { ok: false, error: "network" };
      } finally {
        checkoutBusy.current = false;
      }
    },
    [cart, menuUpgrades, currentUser?.id, refresh, setCart, lang]
  );

  const changeStaffOrder = useCallback(async (id: string, patch?: Record<string, boolean | string>) => {
    if (!orders.some(order => order.id === id && inAmsterdam(order))) {
      setStaffWriteFailed(true);
      return;
    }
    try {
      const result = await fetchJSON<{ok: boolean}>("/api/orders", {
        method: patch ? "PATCH" : "DELETE", headers: JSON_HEADERS, body: JSON.stringify({ id, ...patch }),
      });
      setStaffWriteFailed(!result.response.ok || !result.data?.ok);
    } catch { setStaffWriteFailed(true); }
    await refresh();
  }, [orders, refresh]);
  const updateOrderStatus = useCallback<StoreCtx["updateOrderStatus"]>((id, status) => changeStaffOrder(id, { status }), [changeStaffOrder]);
  const setOrderPaid = useCallback<StoreCtx["setOrderPaid"]>((id, paid) => changeStaffOrder(id, { paid }), [changeStaffOrder]);
  const setInvoiceSent = useCallback<StoreCtx["setInvoiceSent"]>((id, invoiceSent) => changeStaffOrder(id, { invoiceSent }), [changeStaffOrder]);
  const deleteOrder = useCallback<StoreCtx["deleteOrder"]>(id => changeStaffOrder(id), [changeStaffOrder]);

  const updateSocialLink = useCallback<StoreCtx["updateSocialLink"]>(async (platform, url, enabled) => {
    const res = await fetch("/api/social", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ platform, url, enabled }),
    });
    const json = await res.json().catch(() => ({ ok: false }));
    if (json.ok) {
      // Optimistic local update - no full refresh needed for a single link.
      setSocialLinks((prev) => {
        const others = prev.filter((l) => l.platform !== platform);
        return [...others, { platform, url: url.trim(), enabled }];
      });
    }
    return { ok: !!json.ok };
  }, []);

  const themeValue = useMemo<ThemeCtx>(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  const langValue = useMemo<LangCtx>(
    () => ({ lang, setLang, t: dictionary ?? initialDictionary }),
    [lang, setLang, dictionary, initialDictionary]
  );
  const storeValue = useMemo<StoreCtx>(
    () => ({
      products,
      addProduct,
      removeProduct,
      updateProduct,
      moveProduct,
      addProductGroup,
      updateProductGroup,
      brands,
      manageBrands,
      cart,
      menuUpgrades,
      setMenuUpgrades,
      addToCart,
      removeFromCart,
      clearCart,
      users,
      currentUser,
      register,
      login,
      logout,
      setUserEmailVerified,
      setUserAccountType,
      orders,
      paymentReview,
      placeOrder,
      updateOrderStatus,
      setOrderPaid,
      setInvoiceSent,
      deleteOrder,
      buyVip,
      vipRequests,
      vipPurchases,
      requestVip,
      approveVipRequest,
      rejectVipRequest,
      reviews,
      addReview,
      addReservationReview,
      reservations,
      restaurantStatus,
      updateRestaurantOpenOverride,
      createReservation,
      cancelReservation,
      setReservationStatus,
      deleteReservation,
      socialLinks,
      updateSocialLink,
      onlineVisitors,
      recentVisitors,
      refresh,
      hydrated,
      catalogStatus,
      dataUpdatedAt,
      staffWriteFailed,
      adminView,
      visitorTelemetryStatus,
    }),
    [
      products,
      addProduct,
      removeProduct,
      updateProduct,
      moveProduct,
      addProductGroup,
      updateProductGroup,
      brands,
      manageBrands,
      cart,
      menuUpgrades,
      setMenuUpgrades,
      addToCart,
      removeFromCart,
      clearCart,
      users,
      currentUser,
      register,
      login,
      logout,
      setUserEmailVerified,
      setUserAccountType,
      orders,
      paymentReview,
      placeOrder,
      updateOrderStatus,
      setOrderPaid,
      setInvoiceSent,
      deleteOrder,
      buyVip,
      vipRequests,
      vipPurchases,
      requestVip,
      approveVipRequest,
      rejectVipRequest,
      reviews,
      addReview,
      addReservationReview,
      reservations,
      restaurantStatus,
      updateRestaurantOpenOverride,
      createReservation,
      cancelReservation,
      setReservationStatus,
      deleteReservation,
      socialLinks,
      updateSocialLink,
      onlineVisitors,
      recentVisitors,
      refresh,
      hydrated,
      catalogStatus,
      dataUpdatedAt,
      staffWriteFailed,
      adminView,
      visitorTelemetryStatus,
    ]
  );

  return (
    <ThemeContext.Provider value={themeValue}>
      <LanguageContext.Provider value={langValue}>
        <StoreContext.Provider value={storeValue}>
          {dictionary ? children : <main role="status" aria-live="polite" className="p-8 text-center">
            <p>{lang === "en" ? "Loading translation…" : "Vertaling laden…"}</p>
            <button type="button" className="btn-ghost mt-4" onClick={() => { void ensureLanguage(lang).catch(() => {}); }}>{lang === "en" ? "Try again" : "Opnieuw proberen"}</button>
          </main>}
        </StoreContext.Provider>
      </LanguageContext.Provider>
    </ThemeContext.Provider>
  );
}
