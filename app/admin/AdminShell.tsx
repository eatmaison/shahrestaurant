"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLang, useStore } from "../providers";
import { adminDataView } from "../lib/adminView";
import { AdminDraftProvider } from "./AdminDrafts";
import workspace from "../components/Workspace.module.css";
import { FaArrowsRotate, FaChartColumn, FaCalendarDays, FaBoxOpen, FaUsers, FaUtensils, FaEnvelope, FaLayerGroup } from "react-icons/fa6";
import { OperationsSummary } from "./RestaurantOperations";
import { BusinessOverview } from "./BusinessOverview";
import AdminLoading from "./loading";
import styles from "./admin.module.css";

function TabIcon({ icon: Icon, loading }: { icon: typeof FaUtensils; loading: boolean }) {
  const { pending } = useLinkStatus();
  return pending || loading ? <FaArrowsRotate className={styles.busyIcon} aria-hidden /> : <Icon aria-hidden />;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { lang } = useLang(), nl = lang === "nl";
  const { currentUser, hydrated, refresh, catalogStatus, dataUpdatedAt, adminView } = useStore();
  const path = usePathname(), view = adminDataView(path);
  const [auto, setAuto] = useState(true), [online, setOnline] = useState(true), [now, setNow] = useState(0);
  const pending = useRef<string | null>(null), failures = useRef(0), retryAfter = useRef(0), previousPath = useRef(path), heading = useRef<HTMLHeadingElement>(null), nav = useRef<HTMLElement>(null);
  const tabs = [
    { href: "/admin", title: nl ? "Dagelijks beheer" : "Daily operations" },
    { href: "/admin/products", title: nl ? "Productbeheer" : "Manage products", description: nl ? "Producten, restaurants en de volgorde van menucategorieën." : "Products, restaurants and menu category order." },
    { href: "/admin/stock", title: nl ? "Voorraad" : "Stock", description: nl ? "Houd drankvoorraad bij met volle dozen en losse stuks." : "Track drink stock by full cases and loose units." },
    { href: "/admin/email", title: "Email", description: nl ? "Bekijk contactgegevens en stuur updates naar abonnees." : "Review customer contacts and send updates to subscribers." },
    { href: "/admin/customers", title: nl ? "Klanten & bezoekers" : "Customers & visitors", description: nl ? "Accounts, contactgegevens en waargenomen bezoekersactiviteit." : "Accounts, contact details and observed visitor activity." },
    { href: "/admin/stats", title: nl ? "Statistieken" : "Statistics", description: nl ? "Online orders per keuken, klantgroepen en Taurus-kassaverkoop." : "Online sales by kitchen, customer groups and Taurus till sales." },
    { href: "/admin/events", title: nl ? "Evenementen & foto's" : "Events & photos", description: nl ? "Evenementen, boekingen en de openbare fotogalerij." : "Events, bookings and the public photo gallery." },
  ];
  const icons = [FaUtensils, FaLayerGroup, FaBoxOpen, FaEnvelope, FaUsers, FaChartColumn, FaCalendarDays];
  const active = tabs.find(tab => tab.href === path) || tabs[0];
  const isDashboard = active.href === "/admin";
  useEffect(() => { const update = () => { setOnline(navigator.onLine); setNow(Date.now()); }; queueMicrotask(update); const timer = setInterval(update, 15_000); window.addEventListener("online", update); window.addEventListener("offline", update); return () => { clearInterval(timer); window.removeEventListener("online", update); window.removeEventListener("offline", update); }; }, []);
  useEffect(() => {
    if (!hydrated || currentUser?.role !== "admin") return;
    const routeChanged = previousPath.current !== path;
    const update = async (force = false) => {
      if (pending.current === path || document.hidden || !navigator.onLine || !force && (!auto || Date.now() < retryAfter.current)) return;
      pending.current = path;
      try { const success = await refresh(); if (success === undefined || pending.current !== path) return; failures.current = success ? 0 : Math.min(4, failures.current + 1); retryAfter.current = success ? 0 : Date.now() + Math.min(300_000, 30_000 * 2 ** failures.current); }
      finally { if (pending.current === path) pending.current = null; }
    };
    if (routeChanged || adminView !== view) { retryAfter.current = 0; void update(true); }
    previousPath.current = path;
    if (routeChanged) heading.current?.focus({ preventScroll: true });
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    const interval = setInterval(() => void update(), 30_000), visible = () => { if (!document.hidden) void update(); }, connected = () => void update(true);
    document.addEventListener("visibilitychange", visible); window.addEventListener("online", connected);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", visible); window.removeEventListener("online", connected); };
  }, [adminView, auto, currentUser?.role, hydrated, path, refresh, view]);
  if (!hydrated || (!currentUser && catalogStatus === "loading")) return <AdminLoading />;
  if (!currentUser && catalogStatus === "error") return <section className={`${workspace.page} ${styles.shell} mx-auto max-w-xl px-4 text-center`} role="alert">
    <h1>{nl ? "Beheer laden mislukt" : "Could not load dashboard"}</h1>
    <button className={styles.button} onClick={() => void refresh()}>{nl ? "Opnieuw proberen" : "Retry"}</button>
  </section>;
  if (currentUser?.role !== "admin") return <section className={`${workspace.page} ${workspace.denied} p-8`}><h1>{nl ? "Beheerder vereist" : "Administrator access required"}</h1><p>{nl ? "Uw sessie heeft geen toegang tot deze gegevens." : "Your session does not have access to this information."}</p><Link prefetch={false} href="/account">{nl ? "Inloggen of account openen" : "Sign in or open account"}</Link></section>;
  const switching = adminView !== view;
  const refreshing = !switching && catalogStatus === "loading";
  const stale = dataUpdatedAt > 0 && now - dataUpdatedAt > 90_000;
  return <AdminDraftProvider key={currentUser.id} userId={currentUser.id}><div data-workspace="admin" className={`${workspace.page} ${styles.shell} mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`}>
    <header className={styles.header}>
      <div className={styles.title}>
        <p className={styles.signature}>Shah Restaurant <span>·</span> Amsterdam-Noord</p>
        <h1 ref={heading} tabIndex={-1}>{active.title}</h1>
        {active.description && <p>{active.description}</p>}
      </div>
      <div className={styles.tools}>
        <div className={styles.refreshControls}>
          <button type="button" className={styles.button} aria-busy={refreshing} disabled={!online || catalogStatus === "loading"} onClick={async () => { retryAfter.current = 0; failures.current = 0; await refresh(); }}>
            <FaArrowsRotate aria-hidden className={refreshing ? styles.busyIcon : undefined} />
            {nl ? "Verversen" : "Refresh"}
          </button>
          <label className={styles.button}>
            <input type="checkbox" checked={auto} onChange={event => setAuto(event.target.checked)} />
            {nl ? "Automatisch verversen" : "Auto refresh"}
          </label>
        </div>
        <Link prefetch={false} href="/terminal" className={styles.button}>{nl ? "Keukenscherm" : "Kitchen terminal"}</Link>
      </div>
    </header>
    <nav ref={nav} className={styles.nav} aria-label={nl ? "Beheerpagina's" : "Workspace pages"}>{tabs.map((tab,index) => {
        const Icon = icons[index];
        return <Link prefetch={false} key={tab.href} href={tab.href} aria-current={path === tab.href ? "page" : undefined}>
          <TabIcon icon={Icon} loading={switching && path === tab.href && online && catalogStatus !== "error"} />{tab.title}
        </Link>;
      })}</nav>
    <div role="status" aria-live="polite" className={styles.workspaceState}>
      {!online ? <p>{nl ? "Offline — gegevens kunnen verouderd zijn." : "Offline — data may be out of date."}</p>
        : catalogStatus === "error" && switching ? <p>{nl ? "Deze pagina kon niet worden geladen. Kies Verversen om opnieuw te proberen." : "Could not load this page. Select Refresh to try again."}</p>
        : catalogStatus === "error" ? <p>{nl ? "Verversen mislukt. Laatst geladen gegevens blijven zichtbaar; automatische pogingen worden vertraagd." : "Refresh failed. Last loaded data remains visible; automatic retries are slowed down."}</p>
        : null}
      {stale && <p className={styles.gold}>{nl ? "Momentopname ouder dan 90 seconden. Controleer nieuwe acties met actuele gegevens." : "Snapshot older than 90 seconds. Check fresh data before taking action."}</p>}
    </div>
    <span role="status" className="sr-only">{refreshing && (nl ? "Gegevens verversen…" : "Refreshing data…")}</span>
    <a className={styles.workspaceSkip} href="#admin-page-content" onClick={() => document.getElementById("admin-page-content")?.focus()}>{nl ? "Naar de werkruimte" : "Skip to workspace content"} ↓</a>
    {isDashboard && adminView === view && <><OperationsSummary /><BusinessOverview /></>}
    <div id="admin-page-content" tabIndex={-1} aria-busy={refreshing}>
      {switching ? (online && catalogStatus !== "error" && <AdminLoading />) : children}
    </div>
  </div></AdminDraftProvider>;
}
