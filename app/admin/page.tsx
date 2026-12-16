"use client";
import workspace from "../components/Workspace.module.css";
import { ServiceDesk } from "./ServiceDesk";
import { WorkspaceDialog } from "../components/WorkspaceDialog";

import { OrderDetails } from "./OrderDetails";

import { formatEuro } from "../lib/money";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaChevronDown, FaClock, FaCrown, FaLock, FaCircleCheck, FaCircleExclamation, FaShareNodes, FaSpinner, FaUser, FaXmark } from "react-icons/fa6";
import { useLang, useStore } from "../providers";
import { formatOrderNumber } from "../lib/data";
import { SOCIAL_PLATFORMS } from "../components/socialIcons";
import dynamic from "next/dynamic";
import { BusinessOverview } from "./BusinessOverview";
import { AdminOverview } from "./AdminOverview";
import adminStyles from "./admin.module.css";
const PhoneAgentPanel = dynamic(() => import("./PhoneAgentPanel"));
import { isPaidOrder } from "../lib/paidOrderVisibility";
import type { Order } from "../lib/types";
import type { RestaurantOpenOverride } from "../lib/openingHours";
import { OrderDesk } from "./OrderDesk";
import { paymentConflict } from "./shift";

// A shared delivery address or empty pickup address never identifies a guest.
const guestHistoryKey = (order: Order) => {
  const name = order.customerName.trim().toLowerCase();
  const phone = order.phone?.replace(/\D/g,"");
  const postcode = order.postcode?.replace(/\s/g,"").toLowerCase();
  const address = order.address?.trim().toLowerCase();
  return name && phone && postcode && address && order.fulfillment === "delivery"
    ? JSON.stringify([name,phone,postcode,address]) : "receipt:" + order.id;
};

const ADMIN_INITIAL_NOW = Date.now();

export default function AdminPage() {
  const { t, lang } = useLang();
  const { currentUser, dataUpdatedAt, orders, users, vipRequests, vipPurchases, approveVipRequest, rejectVipRequest, socialLinks, updateSocialLink, restaurantStatus, updateRestaurantOpenOverride, recentVisitors, hydrated } = useStore();
  const [now, setNow] = useState(ADMIN_INITIAL_NOW);
  useEffect(() => { if (window.location.hash === "#workspace-products") window.location.replace("/admin/products"); }, []);
  const [restaurantStatusSaving, setRestaurantStatusSaving] = useState<RestaurantOpenOverride | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const [selectedCustomer, setSelectedCustomer] = useState<{ key: string; name: string; address: string; userId?: string } | null>(null);

  const changeRestaurantStatus = async (override: RestaurantOpenOverride) => {
    setRestaurantStatusSaving(override);
    try {
      await updateRestaurantOpenOverride(override);
    } finally {
      setRestaurantStatusSaving(null);
    }
  };

  // Social links panel is collapsed by default to save space in the admin panel.
  const [socialDrafts, setSocialDrafts] = useState<Record<string, string>>({});
  const [socialSavedFor, setSocialSavedFor] = useState<string | null>(null);
  const [socialOpen, setSocialOpen] = useState(false);
  const socialUrl = (platform: string): string =>
    socialDrafts[platform] ?? socialLinks.find((l) => l.platform === platform)?.url ?? "";

  const saveSocialUrl = async (platform: (typeof SOCIAL_PLATFORMS)[number]["id"]) => {
    const stored = socialLinks.find((l) => l.platform === platform);
    const url = socialUrl(platform).trim();
    if (url === (stored?.url ?? "")) return;
    const res = await updateSocialLink(platform, url, stored?.enabled ?? false);
    if (res.ok) {
      setSocialSavedFor(platform);
      setTimeout(() => setSocialSavedFor((p) => (p === platform ? null : p)), 2000);
    }
  };

  const toggleSocial = async (platform: (typeof SOCIAL_PLATFORMS)[number]["id"]) => {
    const stored = socialLinks.find((l) => l.platform === platform);
    await updateSocialLink(platform, socialUrl(platform).trim(), !(stored?.enabled ?? false));
  };

  const customerOrdersForSelection = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders.filter((order) => isPaidOrder(order) && !paymentConflict(order) && (selectedCustomer.userId
      ? order.userId === selectedCustomer.userId
      : !order.userId && guestHistoryKey(order) === selectedCustomer.key));
  }, [orders, selectedCustomer]);

  const selectedCustomerVisitor = useMemo(
    () => selectedCustomer?.userId ? recentVisitors.find((visitor) => visitor.kind === "user" && visitor.id === selectedCustomer.userId) : undefined,
    [recentVisitors, selectedCustomer]
  );

  if (!hydrated) {
    return <div role="status" className={`${workspace.page} ${workspace.loading} mx-auto max-w-md px-4 py-20 text-center`}>{lang === "nl" ? "Dashboard laden…" : "Loading dashboard…"}<noscript><p>{lang === "nl" ? "JavaScript is vereist voor het beheer." : "JavaScript is required for admin tools."}</p></noscript></div>;
  }

  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div data-workspace="denied" className={`${workspace.page} ${workspace.denied} mx-auto max-w-md px-4 py-20 text-center`}>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-red-500/10 text-2xl text-red-500">
          <FaLock />
        </span>
        <h1 className="mt-5 text-2xl font-black text-slate-900 dark:text-white">{t.admin.accessDenied}</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t.admin.accessDeniedText}</p>
        <Link href="/account" className="mt-6 inline-flex rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500">
          {t.common.signIn}
        </Link>
      </div>
    );
  }

  const openCustomerProfile = (order: Order) => {
    const user = order.userId ? users.find((item) => item.id === order.userId) : undefined;
    const key = order.userId ? `user:${order.userId}` : guestHistoryKey(order);
    setSelectedCustomer({ key, name: user?.name ?? order.customerName, address: `${order.address}, ${order.postcode}`.replace(/^, |, $/g, ""), userId: order.userId });
  };

  const renderOrderCard = (order: Order) => <OrderDetails order={order} onProfile={openCustomerProfile} />;

  return (
    <div data-workspace="admin" className="admin-operations">
      <nav className={adminStyles.sectionLinks} aria-label={lang === "nl" ? "Dagelijkse onderdelen" : "Daily operation sections"}>{[ ["workspace-orders", t.fulfillment.orderManagement], ["business-title", lang === "nl" ? "Kassa & voorraad" : "Till & stock"], ["overview-title", lang === "nl" ? "Planning" : "Planner"], ["service-mode", lang === "nl" ? "Open of gesloten" : "Opening status"], ["workspace-reservations", t.admin.reservationsTitle], ["workspace-vip", t.admin.vipRequests], ["workspace-social", t.admin.socialTitle], ["workspace-phone", lang === "nl" ? "Telefoon" : "Phone"] ].map(([id,label]) => <a key={id} href={"#"+id} onClick={() => { if(id === "workspace-social")setSocialOpen(true); const node=document.getElementById(id); const details=node?.closest("details"); if(details)details.open=true; requestAnimationFrame(()=>node?.focus({preventScroll:true})); }}>{label}</a>)}</nav>

      <OrderDesk desk="restaurant" location="Amsterdam-Noord" now={Math.max(now,dataUpdatedAt)} renderDetails={renderOrderCard} />
      <section id="service-mode" tabIndex={-1} className="mb-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">{t.admin.restaurantStatusTitle}</p>
            <div className="mt-2 flex items-center gap-2">
              <span className={`grid h-9 w-9 place-items-center rounded-full ${restaurantStatus.isOpen ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" : "bg-red-500/10 text-red-600 dark:text-red-400"}`}>
                {restaurantStatus.isOpen ? <FaCircleCheck /> : <FaCircleExclamation />}
              </span>
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">{restaurantStatus.isOpen ? t.admin.restaurantStatusOpen : t.admin.restaurantStatusClosed}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.admin.restaurantStatusSub}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["auto", "open", "closed"] as RestaurantOpenOverride[]).map((override) => {
              const active = restaurantStatus.activeOverride === override;
              const disabled = restaurantStatusSaving !== null;
              return (
                <button
                  key={override}
                  type="button"
                  disabled={disabled}
                  onClick={() => void changeRestaurantStatus(override)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                  }`}
                >
                  {restaurantStatusSaving === override ? <FaSpinner className="animate-spin" /> : override === "open" ? <FaCircleCheck /> : override === "closed" ? <FaCircleExclamation /> : <FaClock />}
                  {override === "open" ? t.admin.restaurantStatusSetOpen : override === "closed" ? t.admin.restaurantStatusSetClosed : t.admin.restaurantStatusAuto}
                </button>
              );
            })}
          </div>
        </div>
      </section>


      <BusinessOverview />
      <AdminOverview />
      <ServiceDesk now={now} />

      {/* Social media links (collapsible) */}
      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/5">
        <button
          type="button"
          onClick={() => setSocialOpen((o) => !o)}
          aria-expanded={socialOpen}
          className="flex w-full items-center gap-2 text-left"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <FaShareNodes />
          </span>
          <div className="flex-1">
            <h2 id="workspace-social" className="text-lg font-black text-slate-900 dark:text-white">{t.admin.socialTitle}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.admin.socialSub}</p>
          </div>
          <FaChevronDown
            className={`shrink-0 text-slate-400 transition-transform duration-300 ${socialOpen ? "rotate-180" : ""}`}
          />
        </button>

        <div
          className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
            socialOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {SOCIAL_PLATFORMS.map((p) => {
            const stored = socialLinks.find((l) => l.platform === p.id);
            const enabled = stored?.enabled ?? false;
            const Icon = p.icon;
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-4 transition ${
                  enabled
                    ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-400/30 dark:bg-emerald-400/5"
                    : "border-slate-200 bg-slate-50/60 dark:border-white/10 dark:bg-white/5"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-md"
                    style={{ backgroundColor: p.color }}
                  >
                    <Icon aria-hidden="true" className={p.id === "snapchat" ? "text-slate-900" : undefined} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black text-slate-900 dark:text-white">{p.label}</p>
                    <p className={`text-[11px] font-bold uppercase tracking-wide ${enabled ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`}>
                      {socialSavedFor === p.id ? t.admin.socialSaved : enabled ? t.admin.socialVisible : t.admin.socialHidden}
                    </p>
                  </div>
                  {/* Toggle switch */}
                  <button
                    onClick={() => toggleSocial(p.id)}
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`${p.label}: ${enabled ? t.admin.socialVisible : t.admin.socialHidden}`}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      enabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-white/15"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                        enabled ? "left-[22px]" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    value={socialUrl(p.id)}
                    onChange={(e) => setSocialDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
                    onBlur={() => saveSocialUrl(p.id)}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                    placeholder={t.admin.socialUrlPlaceholder}
                    type="url"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none transition placeholder:text-slate-400 focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                  />
                  {socialUrl(p.id) && (
                    <a
                      href={socialUrl(p.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={t.admin.testLink}
                      className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-emerald-400 hover:text-emerald-600 dark:border-white/10 dark:text-slate-400"
                    >
                      <FaShareNodes className="text-xs" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
            </div>
          </div>
        </div>
      </div>

      {/* VIP card requests */}
      {vipRequests.some((r) => r.status === "pending") && (
        <div className="mt-6 rounded-3xl border border-amber-300/60 bg-amber-50/60 p-5 dark:border-amber-400/30 dark:bg-amber-500/5">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-400/20 text-amber-600 dark:text-amber-400">
              <FaCrown />
            </span>
            <div>
              <h2 id="workspace-vip" tabIndex={-1} className="text-lg font-black text-slate-900 dark:text-white">{t.admin.vipRequests}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.admin.vipRequestsSub}</p>
            </div>
            <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
              {vipRequests.filter((r) => r.status === "pending").length}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {vipRequests
              .filter((r) => r.status === "pending")
              .map((r) => (
                <div key={r.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/5">
                  <a href={r.image} target="_blank" rel="noopener noreferrer" title={t.admin.vipEnlargeImage} className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.image} alt={r.userName} loading="lazy" decoding="async" className="h-40 w-full bg-slate-100 object-contain transition hover:opacity-80 dark:bg-black/20" />
                  </a>
                  <div className="p-3">
                    <p className="flex items-center gap-1.5 text-sm font-black text-slate-900 dark:text-white">
                      <FaUser className="text-amber-500" /> {r.userName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {new Date(r.createdAt).toLocaleString(lang === "nl" ? "nl-NL" : "en-GB")}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => rejectVipRequest(r.id)}
                        className="flex-1 rounded-full border border-slate-200 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                      >
                        {t.admin.reject}
                      </button>
                      <button
                        onClick={() => approveVipRequest(r.id)}
                        className="flex-1 rounded-full bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                      >
                        {t.admin.approve}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}


      <div id="workspace-phone" tabIndex={-1}><PhoneAgentPanel /></div>

      {/* Reservations management */}

      {/* VIP purchase and activation audit */}
      <div className="mt-6 rounded-3xl border border-violet-200 bg-violet-50/60 p-5 dark:border-violet-400/20 dark:bg-violet-500/5">
        <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-300"><FaCrown /></span><div className="flex-1"><h2 className="text-lg font-black text-slate-900 dark:text-white">{t.admin.vipPurchases}</h2><p className="text-xs text-slate-500 dark:text-slate-400">{t.admin.vipPurchasesSub}</p></div><span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-xs font-bold text-violet-700 dark:text-violet-300">{vipPurchases.filter((p) => p.status === "paid").length}</span></div>
        {vipPurchases.filter((p) => p.status === "paid").length === 0 ? <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t.admin.vipNoPurchases}</p> : <ul className="mt-4 max-h-[30rem] space-y-2 overflow-y-auto pr-1">{vipPurchases.filter((p) => p.status === "paid").map((purchase) => { const user = users.find((u) => u.id === purchase.userId); const approvedCard = vipRequests.some((r) => r.userId === purchase.userId && r.status === "approved"); return <li key={purchase.id} className="flex flex-col gap-2 rounded-2xl border border-violet-100 bg-white p-3 dark:border-white/10 dark:bg-white/5 sm:flex-row sm:items-center"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-500/10 text-amber-500"><FaCrown /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-black text-slate-900 dark:text-white">{user?.name ?? purchase.userId}</p><p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email ?? ""}</p></div><div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-bold text-emerald-700 dark:text-emerald-300">{approvedCard ? t.admin.vipCardApprovedSource : t.admin.vipPurchased}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">€{purchase.amount.toFixed(2)}</span><span className={`rounded-full px-2.5 py-1 font-bold ${user?.isVip ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-red-500/10 text-red-700 dark:text-red-300"}`}>{user?.isVip ? t.admin.vipActive : t.admin.vipInactive}</span><time className="text-slate-400" dateTime={new Date(purchase.createdAt).toISOString()}>{new Date(purchase.createdAt).toLocaleDateString(lang === "nl" ? "nl-NL" : "en-GB")}</time></div></li>; })}</ul>}
      </div>

      {/* Order management */}

      {selectedCustomer && (
        <WorkspaceDialog titleId="workspace-customer-title" onClose={() => setSelectedCustomer(null)}>
          <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-[#0c1420] sm:rounded-3xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 id="workspace-customer-title" className="truncate text-xl font-black text-slate-900 dark:text-white">{selectedCustomer.name}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{selectedCustomer.userId ? t.admin.registeredCustomer : `${t.admin.guestCustomer} · ${t.admin.addressMatch}`}</p><p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{selectedCustomer.address || "-"}</p></div><button type="button" onClick={() => setSelectedCustomer(null)} aria-label={t.admin.closeCustomerHistory} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"><FaXmark /></button></div>
            <p className="mt-3 rounded-xl bg-emerald-500/10 px-3 py-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">{customerOrdersForSelection.length} {t.admin.ordersLabel} · {t.admin.reservationsSummary.replace("{maison}", String(selectedCustomerVisitor?.maisonReservationCount ?? 0)).replace("{tandoor}", String(selectedCustomerVisitor?.tandoorReservationCount ?? 0)).replace("{arrived}", String((selectedCustomerVisitor?.maisonArrivedCount ?? 0) + (selectedCustomerVisitor?.tandoorArrivedCount ?? 0)))}</p>
            {!selectedCustomer.userId && customerOrdersForSelection[0] && <Link href={`/admin/customers?order=${encodeURIComponent(customerOrdersForSelection[0].id)}`} className="mt-3 inline-flex min-h-12 items-center font-semibold underline underline-offset-4" onClick={() => setSelectedCustomer(null)}>{lang === "nl" ? "Bezoekers- en bestelcontact bekijken" : "View visitor and order contact"}</Link>}
            <ul tabIndex={0} aria-labelledby="workspace-customer-title" className="mt-4 space-y-2 overflow-y-auto pr-1">{customerOrdersForSelection.map((order) => <li key={order.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5"><div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-black">{formatOrderNumber(order.orderNumber)}</span><span className="font-bold">{formatEuro(order.total,lang)}</span><span className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleString(lang, {timeZone:"Europe/Amsterdam"})}</span></div><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{order.items.map((item) => `${item.qty}x ${item.name}`).join(", ")}</p></li>)}</ul>
            <button type="button" onClick={() => setSelectedCustomer(null)} className="mt-4 rounded-full bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-500">{t.admin.closeCustomerHistory}</button>
          </div>
        </WorkspaceDialog>
      )}
    </div>
  );
}
