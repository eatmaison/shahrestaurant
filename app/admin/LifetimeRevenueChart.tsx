"use client";
import { useMemo } from "react";
import type { Order } from "../lib/types";
import { buildLifetimeRevenueMetrics } from "../lib/adminMetrics";
import { StatisticsTrend } from "./StatisticsTrend";
import type { Language } from "./statistics";
import ui from "./statistics.module.css";

export function LifetimeRevenueChart({ orders, now, lang }: { orders: readonly Order[]; now: number; lang: Language }) {
  const days = useMemo(() => buildLifetimeRevenueMetrics(orders, now).map(row => ({
    date: row.date, end: row.date, orders: row.orders, paidOrders: row.orders, revenue: row.dailyRevenue, paid: row.dailyRevenue, unpaid: 0,
  })), [orders, now]);
  if (!days.length) return <p className={ui.note} role="status">{lang === "nl" ? "Geen geldige betaalde bestellingen in de geladen historie." : "No valid paid orders in the loaded history."}</p>;
  return <StatisticsTrend days={days} lang={lang} lifetime/>;
}
