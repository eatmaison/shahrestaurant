"use client";
import workspace from "../components/Workspace.module.css";
import { formatEuro } from "../lib/money";

import Link from "next/link";
import { fetchJSON } from "../lib/clientFetch";
import { OrderTotals } from "../components/OrderTotals";
import { useEffect, useRef, useState } from "react";
import {
  FaArrowRightFromBracket,
  FaAward,
  FaBoxOpen,
  FaBuilding,
  FaCircleCheck,
  FaClock,
  FaCloudArrowUp,
  FaCrown,
  FaEnvelope,
  FaGift,
  FaHourglassHalf,
  FaMoneyBillWave,
  FaReceipt,
  FaStar,
  FaTruck,
  FaUser,
} from "react-icons/fa6";
import { useLang, useStore } from "../providers";
import { COMPANY_DISCOUNT_PCT, formatOrderNumber, ORDER_STATUS_FLOW, VIP_DISCOUNT_PCT, VIP_PRICE, VIP_SALE_PRICE } from "../lib/data";
import type { AccountType, OrderStatus } from "../lib/types";

const statusIcons: Record<OrderStatus, typeof FaClock> = {
  new: FaClock,
  preparing: FaBoxOpen,
  delivery: FaTruck,
  delivered: FaCircleCheck,
};

export default function AccountPage() {
  const { t, lang } = useLang();
  const { currentUser, orders, register, login, logout, buyVip, vipRequests, requestVip, reviews, addReview, hydrated } = useStore();

  const [mode, setMode] = useState<"login" | "register">("login");
  useEffect(() => {
    const selectRegistration = () => {
      if (window.location.hash === "#register") setMode("register");
    };
    window.addEventListener("hashchange", selectRegistration);
    const initialSelection = window.requestAnimationFrame(selectRegistration);
    return () => {
      window.cancelAnimationFrame(initialSelection);
      window.removeEventListener("hashchange", selectRegistration);
    };
  }, []);
  const vipCardRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    adminCode: "",
    accountType: "personal" as AccountType,
    btw: "",
    kvk: "",
    agreement: false,
  });
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [actionError, setActionError] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const reviewLock = useRef(false);
  const verifyLock = useRef(false);
  const vipLock = useRef(false);
  const [vipBusy, setVipBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutLock = useRef(false);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  const [submitting, setSubmitting] = useState(false);
  const authLock = useRef(false);
  const [verifyResent, setVerifyResent] = useState(false);
  const [verifySending, setVerifySending] = useState(false);
  const [verifyError, setVerifyError] = useState(false);

  const resendVerification = async () => {
    if (verifyLock.current) return;
    verifyLock.current = true;
    setVerifySending(true);
    setVerifyError(false);
    try {
      const { response, data: result } = await fetchJSON<{ ok?: boolean }>("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resendVerification" }),
      });
      if (!response.ok || !result?.ok) throw new Error("Verification email was not sent");
      setVerifyResent(true);
    } catch {
      setVerifyError(true);
    } finally {
      verifyLock.current = false;
      setVerifySending(false);
    }
  };
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [showAllOrders, setShowAllOrders] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  const errorText = (code?: string) => {
    switch (code) {
      case "emailTaken": return t.auth.emailTaken;
      case "invalidEmail": return lang === "nl" ? "Vul een geldig e-mailadres in." : "Enter a valid email address.";
      case "weakPassword": return lang === "nl" ? "Gebruik een wachtwoord van 6 tot 200 tekens." : "Use a password of 6 to 200 characters.";
      case "tooManyRequests": return lang === "nl" ? "Te veel pogingen. Wacht enkele minuten en probeer opnieuw." : "Too many attempts. Wait a few minutes and try again.";
      case "wrongAdminCode": return t.auth.wrongAdminCode;
      case "invalidLogin": return t.auth.invalidLogin;
      case "fillFields": return t.auth.fillFields;
      case "companyFields": return t.company.fillCompanyFields;
      case "agreement": return t.company.acceptAgreement;
      default:
        return lang === "nl"
          ? "Er is iets misgegaan. Probeer het opnieuw."
          : "Something went wrong. Please try again.";
    }
  };

  const statusLabel = (s: OrderStatus): string =>
    s === "new"
      ? t.fulfillment.statusNew
      : s === "preparing"
        ? t.fulfillment.statusPreparing
        : s === "delivery"
          ? t.fulfillment.statusDelivery
          : t.fulfillment.statusDelivered;

  const paymentLabel = (o: { accountType: AccountType; paid: boolean; paymentStatus?: string }): string => {
    if (o.paid) return t.fulfillment.paid;
    if (o.accountType === "company") return t.fulfillment.invoiced;
    if (o.paymentStatus === "failed") return t.fulfillment.paymentFailed;
    if (o.paymentStatus === "canceled") return t.fulfillment.paymentCanceled;
    if (o.paymentStatus === "expired") return t.fulfillment.paymentExpired;
    if (o.paymentStatus === "pending" || o.paymentStatus === "authorized") return t.fulfillment.paymentPending;
    return t.fulfillment.paymentOpen;
  };

  // Upload a photo of an existing physical VIP card for admin approval.
  const onVipCardFile = (file?: File) => {
    if (!file || vipLock.current) return;
    setActionError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setActionError(lang === "nl" ? "Kies een JPG-, PNG- of WebP-foto van maximaal 5 MB." : "Choose a JPG, PNG or WebP photo up to 5 MB.");
      if (vipCardRef.current) vipCardRef.current.value = "";
      return;
    }
    vipLock.current = true; setVipBusy(true);
    const finish = () => { vipLock.current = false; setVipBusy(false); if (vipCardRef.current) vipCardRef.current.value = ""; };
    const reader = new FileReader();
    reader.onerror = () => { setActionError(errorText("server")); finish(); };
    reader.onload = async () => {
      try { const result = await requestVip(String(reader.result)); if (!result.ok) setActionError(errorText("server")); }
      catch { setActionError(errorText("server")); }
      finally { finish(); }
    };
    reader.readAsDataURL(file);
  };
  const purchaseVip = async () => {
    if (vipLock.current) return;
    vipLock.current = true; setVipBusy(true); setActionError("");
    try { const result = await buyVip(); if (result.ok && result.checkoutUrl) window.location.assign(result.checkoutUrl); else if (!result.ok) setActionError(errorText("server")); }
    catch { setActionError(errorText("server")); }
    finally { vipLock.current = false; setVipBusy(false); }
  };
  const signOut = async () => {
    if (signOutLock.current) return;
    signOutLock.current = true; setSigningOut(true); setActionError("");
    try { await logout(); } catch { setActionError(errorText("server")); }
    finally { signOutLock.current = false; setSigningOut(false); }
  };
  const sendReview = async (orderId: string) => {
    if (reviewLock.current) return;
    reviewLock.current = true; setReviewBusy(true); setActionError("");
    try {
      const result = await addReview({ orderId, rating, text: reviewText });
      if (result.ok) { setReviewingId(null); setReviewText(""); setRating(5); }
      else setActionError(errorText("server"));
    } finally { reviewLock.current = false; setReviewBusy(false); }
  };

  const submit = async () => {
    if (authLock.current) return;
    if (mode === "register" && form.password !== confirmPassword) { setError(t.email.passwordMismatch); return; }
    authLock.current = true;
    setSubmitting(true);
    setError("");
    try {
      const res = mode === "register"
        ? await register({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), agreementAccepted: form.agreement })
        : await login(form.email.trim(), form.password);
      if (!res.ok) setError(errorText(res.error));
    } catch {
      setError(errorText("server"));
    } finally {
      authLock.current = false;
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div role="status" aria-label={lang === "nl" ? "Account laden" : "Loading account"} className={`${workspace.page} ${workspace.loading} page-stage cinematic-hero mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6`}>
        <div className="premium-panel ember-border lux-sweep rounded-3xl p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-2xl text-emerald-600 dark:text-emerald-400">
            <FaUser />
          </span>
          <noscript><p>{lang === "nl" ? "Schakel JavaScript in om uw account te gebruiken." : "Enable JavaScript to use your account."}</p></noscript>
          <div className="mx-auto mt-6 h-2 w-40 overflow-hidden rounded-full bg-emerald-500/10">
            <span className="progress-ember block h-full w-2/3 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  /* Logged-in dashboard */
  if (currentUser) {
    const myOrders = orders.filter((o) => o.userId === currentUser.id);
    const isCompany = currentUser.accountType === "company";
    const discount = isCompany ? COMPANY_DISCOUNT_PCT : currentUser.isVip ? VIP_DISCOUNT_PCT : 0;
    const pendingVipRequest = vipRequests.find((r) => r.userId === currentUser.id && r.status === "pending");

    return (
      <div data-workspace="account" className={`${workspace.page} ${workspace.accountDashboard} page-stage mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8`}>
        <p className={workspace.eyebrow}>SHAH / {t.nav.account}</p>
        <nav className={workspace.accountNav} aria-label={lang === "nl" ? "Accountsecties" : "Account sections"}><a href="#account-overview">{lang === "nl" ? "Overzicht" : "Overview"}</a><a href="#account-membership">{lang === "nl" ? "Voordelen" : "Benefits"}</a><a href="#account-orders">{t.admin.recentOrders}</a></nav>
        <div id="account-overview" tabIndex={-1} className={`${workspace.hero} premium-panel ember-border lux-sweep flex flex-wrap items-center justify-between gap-4 rounded-[2rem] p-5 sm:p-7`}>
          <div className="flex items-center gap-4">
            <span
              className={`grid h-14 w-14 place-items-center rounded-2xl text-2xl ${
                isCompany
                  ? "bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/30"
                  : currentUser.isVip
                    ? "bg-gradient-to-br from-amber-400 to-yellow-600 text-white shadow-lg shadow-amber-500/30"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {isCompany ? <FaBuilding /> : currentUser.isVip || currentUser.role === "admin" ? <FaCrown /> : <FaUser />}
            </span>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.auth.welcome},</p>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">{currentUser.name}</h1>
                {isCompany ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-md shadow-sky-500/30">
                    <FaBuilding className="text-[0.65rem]" /> {t.company.badge} −20%
                  </span>
                ) : currentUser.isVip ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-md shadow-amber-500/30">
                    <FaCrown className="text-[0.65rem]" /> {t.vip.badge}
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{currentUser.email}</p>
              {isCompany && (
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {t.company.btw}: {currentUser.btw} · {t.company.kvk}: {currentUser.kvk}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {currentUser.role === "admin" && (
              <Link href="/admin" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-white/10">
                <FaCrown /> {t.nav.admin}
              </Link>
            )}
            <button type="button" onClick={() => void signOut()} disabled={signingOut} aria-busy={signingOut} className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-400 hover:text-red-600 dark:border-white/10 dark:text-slate-300">
              <FaArrowRightFromBracket /> {t.common.signOut}
            </button>
          </div>
        </div>

        {actionError && <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-4 text-sm text-red-600">{actionError}</p>}
        {/* Email verification banner */}
        {!currentUser.emailVerified && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 px-5 py-4 dark:border-amber-400/30 dark:bg-amber-500/10">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/20 text-amber-600 dark:text-amber-400">
                <FaEnvelope />
              </span>
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-white">{t.email.verifyBanner}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{t.email.verifyBannerSub}</p>
              </div>
            </div>
            {verifyResent ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                <FaCircleCheck /> {t.email.resendSent}
              </span>
            ) : (
              <div className="flex flex-col items-end gap-1">
                {verifyError && (
                  <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300">
                    {lang === "nl" ? "E-mail versturen mislukt. Probeer het opnieuw." : "Could not send the email. Please try again."}
                  </p>
                )}
                <button
                  onClick={resendVerification}
                  disabled={verifySending}
                  className="rounded-full border border-amber-400 bg-white px-4 py-2 text-sm font-bold text-amber-700 transition hover:bg-amber-50 disabled:opacity-50 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
                >
                  {verifySending ? (lang === "nl" ? "Versturen..." : "Sending...") : t.email.resend}
                </button>
              </div>
            )}
          </div>
        )}

        <div data-account-metrics className="stagger-rise mt-8 grid gap-4 sm:grid-cols-3">
          <div className="premium-panel magnetic-card lux-sweep rounded-3xl p-5">
            <FaReceipt className="text-xl text-emerald-600 dark:text-emerald-400" />
            <p className="mt-3 text-3xl font-black text-slate-900 dark:text-white">{currentUser.orderCount}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.auth.ordersPlaced}</p>
          </div>
          <div className="premium-panel magnetic-card lux-sweep rounded-3xl p-5">
            <FaAward className="text-xl text-emerald-600 dark:text-emerald-400" />
            <p className="mt-3 text-3xl font-black text-slate-900 dark:text-white">{currentUser.points}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.auth.loyaltyPoints}</p>
          </div>
          <div className="premium-panel magnetic-card lux-sweep rounded-3xl p-5">
            <FaGift className="text-xl text-emerald-600 dark:text-emerald-400" />
            <p className="mt-3 text-3xl font-black text-emerald-700 dark:text-emerald-300">{discount}%</p>
            <p className="text-sm text-emerald-700/80 dark:text-emerald-300/80">{t.auth.currentDiscount}</p>
          </div>
        </div>

        {/* VIP / Company membership */}
        {isCompany ? (
          <div id="account-membership" tabIndex={-1} data-account-support className="premium-panel lux-sweep mt-4 overflow-hidden rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-xl text-white shadow-lg shadow-sky-500/30">
                <FaBuilding />
              </span>
              <div>
                <p className="text-base font-black text-sky-700 dark:text-sky-300">{t.company.active}</p>
                <p className="text-sm text-sky-700/80 dark:text-sky-300/80">{t.company.activeDesc}</p>
              </div>
            </div>
          </div>
        ) : currentUser.isVip ? (
          <div id="account-membership" tabIndex={-1} data-account-support className="premium-panel lux-sweep mt-4 overflow-hidden rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 text-xl text-white shadow-lg shadow-amber-500/30">
                <FaCrown />
              </span>
              <div>
                <p className="text-base font-black text-amber-700 dark:text-amber-300">{t.vip.active}</p>
                <p className="text-sm text-amber-700/80 dark:text-amber-300/80">{t.vip.activeDesc}</p>
              </div>
            </div>
          </div>
        ) : pendingVipRequest ? (
          <div id="account-membership" tabIndex={-1} data-account-support className="premium-panel lux-sweep mt-4 overflow-hidden rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-400/20 text-xl text-amber-600 dark:text-amber-400">
                <FaHourglassHalf />
              </span>
              <div>
                <p className="text-base font-black text-slate-900 dark:text-white">{t.vip.requestPending}</p>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{t.vip.requestPendingDesc}</p>
              </div>
            </div>
          </div>
        ) : (
          <div id="account-membership" tabIndex={-1} data-account-support className="premium-panel ember-border lux-sweep mt-4 overflow-hidden rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 text-xl text-white shadow-lg shadow-amber-500/30">
                  <FaCrown />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-black text-slate-900 dark:text-white">{t.vip.title}</p>
                    <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                      {t.vip.saleTag}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{t.vip.desc}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-slate-400 line-through dark:text-slate-500">
                    {t.vip.standardPrice}: {formatEuro(VIP_PRICE, lang)}
                  </p>
                  <p className="text-2xl font-black text-amber-600 dark:text-amber-400">{formatEuro(VIP_SALE_PRICE, lang)}</p>
                </div>
                <button
                  onClick={() => void purchaseVip()} disabled={vipBusy} aria-busy={vipBusy}
                  className="rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 px-5 py-3 text-sm font-black text-white shadow-lg shadow-amber-500/30 transition hover:-translate-y-0.5 hover:shadow-xl"
                >
                  {t.vip.buy}
                </button>
              </div>
            </div>

            {/* Already have a physical VIP card? Upload it for approval. */}
            <div className="mt-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
              <span className="text-xs font-bold uppercase tracking-wide text-slate-400">{t.vip.or}</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-amber-300/70 bg-amber-50/50 p-4 dark:border-amber-400/30 dark:bg-amber-500/5">
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-white">{t.vip.haveCard}</p>
                <p className="mt-0.5 max-w-md text-xs text-slate-600 dark:text-slate-400">{t.vip.haveCardDesc}</p>
              </div>
              <button
                onClick={() => vipCardRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400 bg-white px-5 py-2.5 text-sm font-bold text-amber-700 transition hover:bg-amber-50 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
              >
                <FaCloudArrowUp /> {t.vip.uploadCard}
              </button>
              <input ref={vipCardRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={vipBusy} className="hidden" onChange={(e) => onVipCardFile(e.target.files?.[0])} />
            </div>
          </div>
        )}

        <div data-account-support className="premium-panel lux-sweep mt-4 rounded-3xl p-5">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.auth.loyaltyPoints}</p>
          <p className="mt-1 text-sm leading-7 text-slate-600 dark:text-slate-400">{t.auth.loyaltyExplain}</p>
        </div>

        <div className="premium-panel lux-sweep mt-4 rounded-3xl p-5">
          <h2 id="account-orders" tabIndex={-1} className="text-lg font-black text-slate-900 dark:text-white">{t.admin.recentOrders}</h2>
          {myOrders.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t.admin.noOrders}</p>
          ) : (
            <>
            <ul id="account-order-list" className="mt-3 space-y-2">
              {(showAllOrders ? myOrders : myOrders.slice(0, 8)).map((o) => {
                const existing = reviews.find((r) => r.orderId === o.id);
                return (
                  <li key={o.id} className="magnetic-card rounded-2xl border border-emerald-500/10 bg-white/65 px-4 py-3 backdrop-blur dark:border-white/5 dark:bg-white/5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex flex-col text-slate-600 dark:text-slate-300">
                        <span className="font-black text-slate-900 dark:text-white">{formatOrderNumber(o.orderNumber)}</span>
                        <span className="text-xs">
                          {new Date(o.createdAt).toLocaleDateString(lang === "nl" ? "nl-NL" : "en-GB")} · {o.items.reduce((s, i) => s + i.qty, 0)} {t.common.items}
                        </span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{formatEuro(o.total, lang)}</span>
                    </div>

                    <span
                      className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        o.fulfillment === "pickup"
                          ? "bg-amber-400/15 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {o.fulfillment === "pickup" ? "🛍️ " : "🚚 "}
                      {o.fulfillment === "pickup" ? t.order.methodPickup : t.order.methodDelivery}
                    </span>

                    <OrderTotals order={o} />

                    {/* Live order status tracker */}
                    <div className="mt-3 rounded-xl bg-white p-3 dark:bg-white/5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t.fulfillment.trackOrder}</p>
                        {o.paid ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            <FaCircleCheck /> {t.fulfillment.paid}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                            <FaMoneyBillWave /> {paymentLabel(o)}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-center">
                        {ORDER_STATUS_FLOW.map((s, i) => {
                          const StepIcon = statusIcons[s];
                          const currentStep = ORDER_STATUS_FLOW.indexOf(o.status);
                          const reached = i <= currentStep;
                          return (
                            <div key={s} className="flex flex-1 items-center last:flex-none">
                              <div className="flex flex-col items-center">
                                <span
                                  className={`grid h-8 w-8 place-items-center rounded-full text-xs transition ${
                                    reached
                                      ? "bg-emerald-600 text-white"
                                      : "bg-slate-200 text-slate-400 dark:bg-white/10 dark:text-slate-500"
                                  } ${i === currentStep && o.status !== "delivered" ? "ring-4 ring-emerald-500/20" : ""}`}
                                >
                                  <StepIcon />
                                </span>
                                <span
                                  className={`mt-1 hidden text-[10px] font-semibold sm:block ${
                                    reached ? "text-emerald-700 dark:text-emerald-300" : "text-slate-400"
                                  }`}
                                >
                                  {statusLabel(s)}
                                </span>
                              </div>
                              {i < ORDER_STATUS_FLOW.length - 1 && (
                                <div
                                  className={`mx-1 h-0.5 flex-1 rounded-full transition ${
                                    i < currentStep ? "bg-emerald-600" : "bg-slate-200 dark:bg-white/10"
                                  }`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <p className="mt-2 text-center text-xs font-bold text-emerald-700 dark:text-emerald-300 sm:hidden">
                        {statusLabel(o.status)}
                      </p>
                    </div>

                    {o.schedule && (
                      <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
                        📅{" "}
                        {o.schedule.type === "workdays"
                          ? `${t.schedule.everyWorkday} ${o.schedule.time}`
                          : `${t.schedule.scheduledFor} ${o.schedule.date} ${o.schedule.time}`}
                      </p>
                    )}

                    {existing ? (
                      <div className="mt-2 rounded-xl bg-white p-3 dark:bg-white/5">
                        <div className="flex items-center gap-2">
                          <span className="flex text-amber-400">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <FaStar key={s} className={s <= existing.rating ? "" : "opacity-25"} />
                            ))}
                          </span>
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.reviews.reviewed}</span>
                        </div>
                        {existing.text && (
                          <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-300">{existing.text}</p>
                        )}
                      </div>
                    ) : reviewingId === o.id ? (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.reviews.yourRating}</p>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              onClick={() => setRating(s)} aria-pressed={rating === s}
                              className={`text-2xl transition hover:scale-110 ${s <= rating ? "text-amber-400" : "text-slate-300 dark:text-slate-600"}`}
                              aria-label={`${s}/5`}
                            >
                              <FaStar />
                            </button>
                          ))}
                        </div>
                        <textarea maxLength={500} aria-label={lang === "nl" ? "Je ervaring" : "Your experience"}
                          value={reviewText}
                          onChange={(e) => setReviewText(e.target.value)}
                          placeholder={t.reviews.placeholder}
                          rows={3}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                        />
                        <button
                          type="button" onClick={() => void sendReview(o.id)} disabled={reviewBusy} aria-busy={reviewBusy}
                          className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                        >
                          {t.reviews.submit}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setReviewingId(o.id); setActionError(""); setRating(5); setReviewText(""); }}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-400/20 dark:text-amber-300"
                      >
                        <FaStar /> {t.reviews.leaveReview}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {myOrders.length > 8 && <button type="button" className="mt-4 rounded-full border border-emerald-500/30 px-5 py-3 text-sm font-semibold" aria-controls="account-order-list" aria-expanded={showAllOrders} onClick={() => setShowAllOrders(value => !value)}>{showAllOrders ? (lang === "nl" ? "Minder tonen" : "Show fewer") : (lang === "nl" ? `Toon nog ${myOrders.length - 8} bestellingen` : `Show ${myOrders.length - 8} more orders`)}</button>}
            </>
          )}
        </div>
      </div>
    );
  }

  /* Auth form */
  return (
    <div data-workspace="auth" className={`${workspace.page} ${workspace.authRoot} page-stage cinematic-hero mx-auto grid max-w-5xl items-center gap-6 px-4 py-12 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8`}>
      <aside className={`${workspace.authIntro} account-intro premium-panel relative hidden min-h-[520px] overflow-hidden p-8 lg:block`}>
        <div className="spice-dots pointer-events-none absolute inset-0 opacity-25" />
        <div className="flame-glow pointer-events-none absolute -inset-20 opacity-80" />
        <div className="relative flex h-full flex-col justify-between">
          <div>
            <span className="lux-overline text-emerald-300">Shah Restaurant</span>
            <h2 className="font-display mt-5 text-4xl font-semibold leading-tight">
              <span className="ember-text">{mode === "login" ? t.auth.loginTitle : t.auth.registerTitle}</span>
            </h2>
          </div>
          <div className="grid gap-3">
            {[
              { Icon: FaGift, text: t.auth.loyaltyPoints },
              { Icon: FaCrown, text: t.vip.badge },
              { Icon: FaTruck, text: t.common.delivery },
            ].map(({ Icon, text }) => (
              <div key={text} className="magnetic-card flex items-center gap-3 rounded-2xl border border-emerald-400/15 bg-white/5 p-4 backdrop-blur">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                  <Icon />
                </span>
                <span className="text-sm font-bold text-emerald-50">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <div className="premium-panel ember-border lux-sweep rounded-3xl p-6 sm:p-8">
        <div className="mb-6 flex rounded-full bg-slate-100 p-1 dark:bg-white/5">
          <button
            type="button" aria-pressed={mode === "login"} onClick={() => { setMode("login"); setError(""); }}
            className={`flex-1 rounded-full py-2 text-sm font-bold transition ${mode === "login" ? "bg-emerald-600 text-white" : "text-slate-500 dark:text-slate-400"}`}
          >
            {t.common.signIn}
          </button>
          <button
            type="button" aria-pressed={mode === "register"} onClick={() => { setMode("register"); setError(""); }}
            className={`flex-1 rounded-full py-2 text-sm font-bold transition ${mode === "register" ? "bg-emerald-600 text-white" : "text-slate-500 dark:text-slate-400"}`}
          >
            {t.common.signUp}
          </button>
        </div>

        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          {mode === "login" ? t.auth.loginTitle : t.auth.registerTitle}
        </h1>

        <form id="account-auth" aria-describedby={error ? "account-error" : undefined} onSubmit={(event) => { event.preventDefault(); void submit(); }} className="mt-5 space-y-3">
          {mode === "register" && (
            <>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t.company.registerAs}</p>
              <div className="flex rounded-full bg-slate-100 p-1 dark:bg-white/5">
                <button
                  type="button"
                  aria-pressed={form.accountType === "personal"} onClick={() => setForm({ ...form, accountType: "personal" })}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition ${
                    form.accountType === "personal" ? "bg-emerald-600 text-white" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <FaUser className="text-xs" /> {t.company.personal}
                </button>
                <button
                  type="button"
                  aria-pressed={form.accountType === "company"} onClick={() => setForm({ ...form, accountType: "company" })}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition ${
                    form.accountType === "company" ? "bg-sky-600 text-white" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <FaBuilding className="text-xs" /> {t.company.company}
                </button>
              </div>
              {form.accountType === "company" && (
                <p className="rounded-xl bg-sky-500/10 px-3 py-2 text-xs font-semibold leading-5 text-sky-700 dark:text-sky-300">
                  {t.company.badge}: −20% 
                </p>
              )}
              <label className={workspace.fieldLabel} htmlFor="account-name">{t.auth.name}</label>
              <input id="account-name" aria-label={t.auth.name}
                required
                maxLength={100}
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t.auth.name}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
              />
            </>
          )}
          <label className={workspace.fieldLabel} htmlFor="account-email">{t.auth.email}</label>
              <input id="account-email" aria-label={t.auth.email} inputMode="email" autoCapitalize="none" spellCheck={false}
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder={t.auth.email}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
          />
          <label className={workspace.fieldLabel} htmlFor="account-password">{t.auth.password}</label>
          <input id="account-password" aria-label={t.auth.password}
            type={showPassword ? "text" : "password"} autoCapitalize="none" spellCheck={false}
            required
            minLength={mode === "register" ? 6 : 1}
            maxLength={200}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={t.auth.password}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
          />
          <button type="button" aria-controls="account-password" aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} className="min-h-11 px-1 text-sm font-semibold underline">{showPassword ? (lang === "nl" ? "Wachtwoord verbergen" : "Hide password") : (lang === "nl" ? "Wachtwoord tonen" : "Show password")}</button>
          {mode === "register" && (
            <>
              <label className="block text-sm font-semibold" htmlFor="account-password-confirm">{t.email.confirmPassword}</label>
              <input id="account-password-confirm" type={showPassword ? "text" : "password"} required minLength={6} maxLength={200} autoComplete="new-password" autoCapitalize="none" spellCheck={false} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-white/10 dark:bg-white/5" />
              <label className={workspace.fieldLabel} htmlFor="account-phone">{t.auth.phone}</label>
              <input id="account-phone" aria-label={t.auth.phone} type="tel" inputMode="tel" autoComplete="tel" maxLength={30}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder={t.auth.phone}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
              />
              {form.accountType === "company" && (
                <>
                  <label className={workspace.fieldLabel} htmlFor="account-btw">{t.company.btw}</label>
              <input id="account-btw" aria-label={t.company.btw} required maxLength={30}
                    value={form.btw}
                    onChange={(e) => setForm({ ...form, btw: e.target.value })}
                    placeholder={t.company.btw}
                    className="w-full rounded-xl border border-sky-300/60 bg-sky-500/5 px-3.5 py-3 text-sm outline-none transition focus:border-sky-500 dark:border-sky-400/30 dark:bg-white/5 dark:text-white"
                  />
                  <label className={workspace.fieldLabel} htmlFor="account-kvk">{t.company.kvk}</label>
              <input id="account-kvk" aria-label={t.company.kvk} required maxLength={30} inputMode="numeric"
                    value={form.kvk}
                    onChange={(e) => setForm({ ...form, kvk: e.target.value })}
                    placeholder={t.company.kvk}
                    className="w-full rounded-xl border border-sky-300/60 bg-sky-500/5 px-3.5 py-3 text-sm outline-none transition focus:border-sky-500 dark:border-sky-400/30 dark:bg-white/5 dark:text-white"
                  />
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-sky-300/60 bg-sky-500/5 p-3 dark:border-sky-400/30">
                    <input
                      type="checkbox"
                      checked={form.agreement}
                      onChange={(e) => setForm({ ...form, agreement: e.target.checked })}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-sky-600"
                    />
                    <span className="text-xs leading-5 text-slate-600 dark:text-slate-300">{t.company.agreement}</span>
                  </label>
                </>
              )}
              <label className={workspace.fieldLabel} htmlFor="account-admin-code">{t.auth.adminCode}</label>
              <input id="account-admin-code" aria-label={t.auth.adminCode} maxLength={100} autoComplete="off" spellCheck={false}
                value={form.adminCode}
                onChange={(e) => setForm({ ...form, adminCode: e.target.value })}
                placeholder={t.auth.adminCode}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
              />
              <p className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                <FaCircleCheck className="text-emerald-500" /> {t.auth.adminCodeHint}
              </p>
            </>
          )}
        </form>

        {error === t.auth.emailTaken && (
          <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-slate-800 dark:bg-amber-500/10 dark:text-slate-200">
            <p>{lang === "nl" ? "Dit e-mailadres hoort al bij een account in onze gezamenlijke restaurantgroep. Log in of herstel je wachtwoord." : "This email already belongs to an account in our shared restaurant group. Sign in or reset your password."}</p>
            <div className="mt-2 flex flex-wrap gap-4">
              <button type="button" onClick={() => { setMode("login"); setError(""); }} className="font-bold underline">{t.common.signIn}</button>
              <Link href="/forgot-password" className="font-bold underline">{t.email.forgotLink}</Link>
            </div>
          </div>
        )}
        {error && <p ref={errorRef} id="account-error" tabIndex={-1} role="alert" className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

        <button
          type="submit"
          form="account-auth"
          disabled={submitting}
          aria-busy={submitting}
          className="btn-shine mt-5 w-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 bg-[length:200%_auto] py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all duration-300 hover:bg-right"
        >
          {submitting ? (lang === "nl" ? "Even geduld…" : "Please wait…") : mode === "login" ? t.auth.loginButton : t.auth.registerButton}
        </button>

        {mode === "login" && (
          <p className="mt-3 text-center">
            <Link href="/forgot-password" className="text-sm font-semibold text-slate-500 transition hover:text-emerald-600 dark:text-slate-400">
              {t.email.forgotLink}
            </Link>
          </p>
        )}

        <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
          {mode === "login" ? t.auth.noAccount : t.auth.haveAccount}{" "}
          <button
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
            className="font-bold text-emerald-700 dark:text-emerald-400"
          >
            {mode === "login" ? t.common.signUp : t.common.signIn}
          </button>
        </p>
      </div>
    </div>
  );
}
