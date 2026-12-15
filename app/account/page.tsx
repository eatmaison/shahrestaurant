"use client";
import { ShahArrow } from "../components/ShahArrow";
import workspace from "../components/Workspace.module.css";
import { ShahEmblem } from "../components/ShahEmblem";
import styles from "./account.module.css";
import { formatEuro } from "../lib/money";

import Link from "next/link";
import { fetchJSON } from "../lib/clientFetch";
import { Visits } from "./Visits";
import { OrderHistory } from "./OrderHistory";
import { localDate } from "./activity";
import { pick3 } from "../lib/locale";
import dashboard from "./dashboard.module.css";
import { useEffect, useRef, useState } from "react";
import {
  FaArrowRightFromBracket,
  FaAward,
  FaBuilding,
  FaCircleCheck,
  FaCloudArrowUp,
  FaCrown,
  FaEnvelope,
  FaGift,
  FaHourglassHalf,
  FaReceipt,
  FaEye, FaEyeSlash, FaArrowRight,
  FaUser,
} from "react-icons/fa6";
import { useLang, useStore } from "../providers";
import { COMPANY_DISCOUNT_PCT, VIP_DISCOUNT_PCT, VIP_PRICE, VIP_SALE_PRICE } from "../lib/data";
import type { AccountType } from "../lib/types";

export default function AccountPage() {
  const { t, lang } = useLang();
  const { currentUser, register, login, logout, buyVip, vipRequests, requestVip, hydrated, catalogStatus, dataUpdatedAt, refresh } = useStore();

  const label = (nl: string, en: string, ru: string) => pick3(lang, nl, en, ru);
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

  // Upload a photo of an existing physical VIP card for admin approval.
  const onVipCardFile = (file?: File) => {
    if (!file || vipLock.current) return;
    setActionError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setActionError(pick3(lang, "Kies een JPG-, PNG- of WebP-foto van maximaal 5 MB.", "Choose a JPG, PNG or WebP photo up to 5 MB.", "Выберите JPG, PNG или WebP размером до 5 МБ."));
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
    const isCompany = currentUser.accountType === "company";
    const discount = isCompany ? COMPANY_DISCOUNT_PCT : currentUser.isVip ? VIP_DISCOUNT_PCT : 0;
    const pendingVipRequest = vipRequests.find((r) => r.userId === currentUser.id && r.status === "pending");

    return (
      <div data-workspace="account" className={`${styles.profile} ${dashboard.dashboard}`}>
        <header className={styles.person} id="account-overview" tabIndex={-1}>
          <div className={styles.avatar} aria-hidden>{currentUser.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase() || <FaUser />}</div>
          <div>
            <p className={styles.kicker}>{t.auth.welcome}</p>
            <h1>{currentUser.name}</h1>
            <p>{currentUser.email} {currentUser.emailVerified && <FaCircleCheck className="inline" title={label("Geverifieerd", "Verified", "Подтверждено")} />}</p>
            {isCompany && <p>{t.company.btw} {currentUser.btw} · {t.company.kvk} {currentUser.kvk}</p>}
          </div>
          <div className={styles.tools}>
            {currentUser.role === "admin" && <Link href="/admin"><FaCrown aria-hidden /> {t.nav.admin}</Link>}
            <button type="button" onClick={() => void signOut()} disabled={signingOut} aria-busy={signingOut}>
              <FaArrowRightFromBracket aria-hidden /> {t.common.signOut}
            </button>
          </div>
        </header>
        <nav className={styles.shortcuts} aria-label={label("Accountsecties", "Account sections", "Разделы профиля")}>
          <a href="#account-overview">{label("Overzicht", "Overview", "Обзор")}</a>
          <a href="#account-visits">{pick3(lang, "Reserveringen", "Reservations", "Бронирования")}</a>
          <a href="#account-orders">{label("Bestellingen", "Orders", "Заказы")}</a>
          <a href="#account-membership">{label("Voordelen", "Benefits", "Бонусы")}</a>
        </nav>
        <div className={dashboard.bar}>
          <p className={workspace.eyebrow}>Shah Restaurant</p>
          <div className={dashboard.sync}>
            <p role="status">{catalogStatus === "error"
              ? pick3(lang, "Bijwerken mislukt. Gegevens kunnen verouderd zijn.", "Refresh failed. Details may be out of date.", "Обновление не удалось. Данные могут быть устаревшими.")
              : catalogStatus === "loading" ? pick3(lang, "Bijwerken…", "Updating…", "Обновление…")
              : dataUpdatedAt > 0 && <>{pick3(lang, "Bijgewerkt", "Updated", "Обновлено")} {localDate(dataUpdatedAt, lang, true)} · Amsterdam</>}</p>
            <button type="button" className={dashboard.textButton} disabled={catalogStatus === "loading"} onClick={() => void refresh()}>
              {pick3(lang, "Vernieuwen", "Refresh", "Обновить")}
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
                    {lang === "ru" ? "Не удалось отправить письмо. Повторите попытку." : lang === "nl" ? "E-mail versturen mislukt. Probeer het opnieuw." : "Could not send the email. Please try again."}
                  </p>
                )}
                <button
                  onClick={resendVerification}
                  disabled={verifySending}
                  className="rounded-full border border-amber-400 bg-white px-4 py-2 text-sm font-bold text-amber-700 transition hover:bg-amber-50 disabled:opacity-50 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
                >
                  {verifySending ? (lang === "ru" ? "Отправляем…" : lang === "nl" ? "Versturen..." : "Sending...") : t.email.resend}
                </button>
              </div>
            )}
          </div>
        )}

        <dl data-account-metrics className={styles.metrics}>
          <div><dt><FaReceipt aria-hidden />{label("Bestellingen", "Orders", "Заказы")}</dt><dd>{currentUser.orderCount}</dd></div>
          <div><dt><FaAward aria-hidden />{label("Punten", "Points", "Баллы")}</dt><dd>{currentUser.points}</dd></div>
          <div><dt><FaGift aria-hidden />{label("Korting", "Discount", "Скидка")}</dt><dd>{discount}%</dd></div>
        </dl>

        <Visits user={currentUser} key={`visits-${currentUser.id}`} />
        <div className={styles.columns}>
          <div className={styles.history}><OrderHistory userId={currentUser.id} key={`orders-${currentUser.id}`} /></div>
          <aside className={styles.benefits} aria-labelledby="account-membership" data-account-support>
            <h2 id="account-membership" tabIndex={-1}>{label("Mijn voordelen", "My benefits", "Мои бонусы")}</h2>
            <section>
              <h3><FaAward aria-hidden />{t.auth.loyaltyPoints}</h3>
              <p>{t.auth.loyaltyExplain}</p>
            </section>
            {isCompany || currentUser.isVip || pendingVipRequest ? (
              <section>
                <h3>{isCompany ? <FaBuilding aria-hidden /> : currentUser.isVip ? <FaCrown aria-hidden /> : <FaHourglassHalf aria-hidden />}
                  {isCompany ? t.company.active : currentUser.isVip ? t.vip.active : t.vip.requestPending}</h3>
                <p>{isCompany ? t.company.activeDesc : currentUser.isVip ? t.vip.activeDesc : t.vip.requestPendingDesc}</p>
              </section>
            ) : (
              <section>
                <h3><FaCrown aria-hidden />{t.vip.title}</h3>
                <p>{t.vip.desc}</p>
                <div className={styles.rate}>
                  <s aria-label={t.vip.standardPrice}>{formatEuro(VIP_PRICE, lang)}</s>
                  <strong>{formatEuro(VIP_SALE_PRICE, lang)}</strong>
                  <span>{t.vip.saleTag}</span>
                </div>
                <button className={styles.primary} onClick={() => void purchaseVip()} disabled={vipBusy} aria-busy={vipBusy}>{t.vip.buy}<FaArrowRight aria-hidden /></button>
                <details>
                  <summary>{t.vip.haveCard}</summary>
                  <p>{t.vip.haveCardDesc}</p>
                  <button className={styles.upload} onClick={() => vipCardRef.current?.click()} disabled={vipBusy}><FaCloudArrowUp aria-hidden />{t.vip.uploadCard}</button>
                  <input ref={vipCardRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={vipBusy} hidden onChange={event => onVipCardFile(event.target.files?.[0])} />
                </details>
              </section>
            )}
          </aside>
        </div>
        <a className={dashboard.back} href="#account-overview">{label("Naar boven", "Back to top", "Наверх")} <ShahArrow direction="up" /></a>
      </div>
    );
  }

  const registerMode = mode === "register";
  function selectMode(next: "login" | "register") {
    if (submitting || mode === next) return;
    setError("");
    setShowPassword(false);
    setConfirmPassword("");
    setForm(previous => ({ ...previous, password: "" }));
    setMode(next);
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + (next === "register" ? "#register" : ""));
  }

  return (
    <div data-workspace="auth" className={styles.auth}>
      <aside className={styles.intro}>
        <div className={styles.seal} aria-hidden="true"><ShahEmblem /></div>
        <p className={styles.kicker}>Shah Restaurant</p>
        <h2>{label("Mijn account", "My account", "Личный кабинет")}</h2>
        <p>{label("Volg je bestellingen en bekijk je gespaarde punten.", "Track your orders and check your rewards balance.", "Следите за заказами и проверяйте баланс баллов.")}</p>
      </aside>

      <div className={styles.panel}>
        <div className={styles.tabs} role="group" aria-label={t.auth.yourProfile}>
          <button type="button" aria-pressed={!registerMode} disabled={submitting} onClick={() => selectMode("login")}>{t.common.signIn}</button>
          <button type="button" aria-pressed={registerMode} disabled={submitting} onClick={() => selectMode("register")}>{t.common.signUp}</button>
        </div>
        <h1>{registerMode ? t.auth.registerTitle : t.auth.loginTitle}</h1>
        <form id="account-auth" aria-describedby={error ? "account-error" : undefined} onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          {registerMode && (
            <>
              <div className={styles.types} role="group" aria-label={t.company.registerAs}>
                <button type="button" aria-pressed={form.accountType === "personal"} onClick={() => setForm({ ...form, accountType: "personal" })}>
                  <FaUser aria-hidden />{t.company.personal}
                </button>
                <button type="button" aria-pressed={form.accountType === "company"} onClick={() => setForm({ ...form, accountType: "company" })}>
                  <FaBuilding aria-hidden />{t.company.company}
                </button>
              </div>
              {form.accountType === "company" && <p className={styles.hint}>{t.company.active}</p>}
              <div className={styles.pair}>
                <label htmlFor="account-name">{t.auth.name}
                  <input id="account-name" required maxLength={100} autoComplete="name" value={form.name}
                    onChange={event => setForm({ ...form, name: event.target.value })} />
                </label>
                <label htmlFor="account-phone">{t.auth.phone}
                  <input id="account-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={form.phone}
                    onChange={event => setForm({ ...form, phone: event.target.value })} />
                </label>
              </div>
            </>
          )}
          <label htmlFor="account-email">{t.auth.email}
            <input id="account-email" inputMode="email" autoCapitalize="none" spellCheck={false} type="email"
              required maxLength={254} autoComplete="email" placeholder={label("naam@voorbeeld.nl","name@example.com","name@example.com")}
              value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} />
          </label>
          <div className={registerMode ? styles.pair : undefined}>
            <div className={styles.password}>
              <label htmlFor="account-password">{t.auth.password}</label>
              <div>
                <input id="account-password" type={showPassword ? "text" : "password"} autoCapitalize="none" spellCheck={false}
                  required minLength={registerMode ? 6 : 1} maxLength={200} autoComplete={registerMode ? "new-password" : "current-password"}
                  placeholder={registerMode ? label("Min. 6 tekens", "Min. 6 characters", "От 6 символов") : undefined}
                  value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} />
                <button type="button" aria-controls={registerMode ? "account-password account-password-confirm" : "account-password"}
                  aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? label("Wachtwoord verbergen", "Hide password", "Скрыть пароль") : label("Wachtwoord tonen", "Show password", "Показать пароль")}>
                  {showPassword ? <FaEyeSlash aria-hidden /> : <FaEye aria-hidden />}
                </button>
              </div>
            </div>
            {registerMode && <label htmlFor="account-password-confirm">{t.email.confirmPassword}
              <input id="account-password-confirm" type={showPassword ? "text" : "password"} required minLength={6} maxLength={200}
                autoComplete="new-password" autoCapitalize="none" spellCheck={false} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
            </label>}
          </div>
          {registerMode && form.accountType === "company" && <>
            <div className={styles.pair}>
              <label htmlFor="account-btw">{t.company.btw}
                <input id="account-btw" required maxLength={30} value={form.btw} onChange={event => setForm({ ...form, btw: event.target.value })} />
              </label>
              <label htmlFor="account-kvk">{t.company.kvk}
                <input id="account-kvk" required maxLength={30} inputMode="numeric" value={form.kvk} onChange={event => setForm({ ...form, kvk: event.target.value })} />
              </label>
            </div>
            <label className={styles.agree}>
              <input type="checkbox" required checked={form.agreement} onChange={event => setForm({ ...form, agreement: event.target.checked })} />
              <span>{t.company.agreement}</span>
            </label>
          </>}
          {registerMode && <details className={styles.staff}>
            <summary>{t.auth.adminCode}</summary>
            <input id="account-admin-code" aria-label={t.auth.adminCode} maxLength={100} autoComplete="off" spellCheck={false}
              value={form.adminCode} onChange={event => setForm({ ...form, adminCode: event.target.value })} />
            <p>{t.auth.adminCodeHint}</p>
          </details>}
          {error && <p ref={errorRef} id="account-error" tabIndex={-1} role="alert" className={styles.error}>{error}</p>}
          {error === t.auth.emailTaken && <div className={styles.help}>
            <button type="button" onClick={() => selectMode("login")}>{t.common.signIn}</button>
            <Link href="/forgot-password">{t.email.forgotLink}</Link>
          </div>}
          <button type="submit" form="account-auth" disabled={submitting} aria-busy={submitting} className={styles.primary}>
            {submitting ? label("Even geduld…", "Please wait…", "Подождите…") : registerMode ? t.auth.registerButton : t.auth.loginButton}
            <FaArrowRight aria-hidden />
          </button>
        </form>
        {!registerMode && <div className={styles.help}><Link href="/forgot-password">{t.email.forgotLink}</Link></div>}
      </div>
    </div>
  );
}
