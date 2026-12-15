"use client";

import { usePathname } from "next/navigation";
import { BrandLogo } from "../components/BrandLogo";
import { adminDataView } from "../lib/adminView";
import { useLang } from "../providers";
import styles from "./admin.module.css";

const messages = {
  operations: ["Beheer laden…", "Loading dashboard…", "Загружаем панель…"],
  products: ["Producten laden…", "Loading products…", "Загружаем товары…"],
  stock: ["Voorraad laden…", "Loading stock…", "Загружаем остатки…"],
  stats: ["Statistieken laden…", "Loading statistics…", "Загружаем статистику…"],
  customers: ["Klanten laden…", "Loading customers…", "Загружаем клиентов…"],
  events: ["Evenementen laden…", "Loading events…", "Загружаем события…"],
  email: ["E-mail laden…", "Loading email…", "Загружаем почту…"],
} as const;

export default function AdminLoading() {
  const { lang } = useLang();
  const view = adminDataView(usePathname());
  const locale = lang === "nl" ? 0 : lang === "ru" ? 2 : 1;

  return (
    <div className={styles.loader} data-admin-loading={view} role="status" aria-atomic="true">
      <div className={styles.emblem} aria-hidden="true">
        <BrandLogo className={styles.mark} variant="mark" tone="gold" alt="" eager />
      </div>
      <span className={styles.loaderBrand}>Shah Restaurant</span>
      <span className={styles.loaderTitle}>{messages[view][locale]}</span>
      <noscript>{["Schakel JavaScript in voor beheer.", "Enable JavaScript to open the dashboard.", "Включите JavaScript для доступа к панели."][locale]}</noscript>
    </div>
  );
}
