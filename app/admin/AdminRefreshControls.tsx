"use client";

import { FaArrowsRotate } from "react-icons/fa6";
import styles from "./admin.module.css";

type Props = {
  nl: boolean;
  loading: boolean;
  refreshing: boolean;
  online: boolean;
  auto: boolean;
  updatedAt?: number;
  onAutoChange: (enabled: boolean) => void;
  onRefresh: () => void;
};

export function AdminRefreshControls({ nl, loading, refreshing, online, auto, updatedAt, onAutoChange, onRefresh }: Props) {
  const validTime = typeof updatedAt === "number" && Number.isFinite(updatedAt) && updatedAt > 0;
  return <div className={styles.syncControls} data-admin-sync-controls>
    <div className={styles.refreshControls}>
      <button type="button" className={styles.button} aria-controls="admin-page-content"
        aria-busy={refreshing} disabled={!online || loading} onClick={onRefresh}>
        <FaArrowsRotate aria-hidden className={refreshing ? styles.busyIcon : undefined} />
        {nl ? "Verversen" : "Refresh"}
      </button>
      <label className={styles.button}>
        <input type="checkbox" checked={auto} onChange={event => onAutoChange(event.target.checked)} />
        {nl ? "Automatisch verversen" : "Auto refresh"}
      </label>
    </div>
    {validTime && <p className={styles.syncTimestamp} data-admin-last-refresh>
      {nl ? "Bijgewerkt" : "Last updated"}{" "}
      <time dateTime={new Date(updatedAt).toISOString()}>
        {new Intl.DateTimeFormat(nl ? "nl-NL" : "en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }).format(updatedAt)}
      </time>
      {" · Amsterdam"}
    </p>}
  </div>;
}
