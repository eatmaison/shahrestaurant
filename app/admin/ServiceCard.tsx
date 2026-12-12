import { useRef, useState } from "react";
import { useLang, useStore } from "../providers";
import { CHRISTMAS_DRINK } from "../lib/christmas";
import type { Reservation } from "../lib/types";
import { absoluteTime } from "./adminFormat";
import { christmasPackage } from "./adminReservations";
import { CopyValue } from "./CopyValue";
import { siteName } from "./serviceModel";
import styles from "./service.module.css";

type Action = "confirm" | "decline" | "arrived" | "no_show" | "cancel" | "delete";

export function useServiceLabels() {
  const { t } = useLang();
  return {
    pending: t.reservations.statusPending, confirmed: t.reservations.statusConfirmed,
    arrived: t.admin.resArrivedStatus, no_show: t.admin.resNoShowStatus,
    declined: t.reservations.statusDeclined, cancelled: t.reservations.statusCancelled,
  };
}

export function ServiceCard({ row, privateMode }: { row: Reservation; privateMode: boolean }) {
  const { lang, t } = useLang();
  const nl = lang === "nl";
  const { setReservationStatus, cancelReservation, deleteReservation } = useStore();
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const labels = useServiceLabels();
  const ref = "RSV-" + row.reservationNumber;
  const pack = christmasPackage(row);
  const option = pack === "online" ? (nl ? "Online vooruitbetaald" : "Prepaid online") + " · " + CHRISTMAS_DRINK :
    pack === "later" ? (nl ? "Betalen in het restaurant · exclusief drankjes" : "Pay at restaurant · drinks excluded") :
    privateMode ? undefined : row.occasion;
  const when = new Date(row.date + "T12:00Z");
  const date = Number.isFinite(when.valueOf()) ? when.toLocaleDateString(nl ? "nl-NL" : "en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam",
  }) : row.date;
  const actions: Record<Action, string> = {
    confirm: t.admin.resConfirm, decline: t.admin.resDecline, arrived: t.admin.resArrived,
    no_show: t.admin.resNoShow, cancel: t.admin.resCancelAdmin, delete: t.admin.resDelete,
  };
  const allowed: Action[] = row.status === "pending" ? ["confirm", "decline"] :
    row.status === "confirmed" ? ["arrived", "no_show", "cancel"] : row.status === "no_show" ? ["confirm"] : [];

  async function change(action: Action) {
    if (busy.current) return;
    if (["delete", "cancel", "decline", "no_show"].includes(action)) {
      const question = action === "delete" ? t.admin.resDeleteConfirm : actions[action] + "?";
      if (!window.confirm([question, ref + " · " + siteName(row.site), date + " · " + row.time + " · " + row.guests + (nl ? " gasten" : " guests")].join("\n"))) return;
    }
    busy.current = true;
    setSaving(true);
    setFailed(false);
    try {
      if (action === "delete") await deleteReservation(row.id);
      else if (action === "cancel") {
        const response = await cancelReservation(row.id);
        if (!response.ok) setFailed(true);
      } else await setReservationStatus(row.id, action);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return <li className={styles.card} aria-label={ref} aria-busy={saving}>
    <header>
      <time dateTime={row.date + "T" + row.time}>{row.time}</time>
      <div><strong>{date}</strong><p>{siteName(row.site)} · {ref}</p></div>
      <span className={styles.state} data-status={row.status}>{labels[row.status]}</span>
    </header>
    <div className={styles.guest}>
      <strong>{row.guests} {row.guests === 1 ? (nl ? "gast" : "guest") : (nl ? "gasten" : "guests")}</strong>
      {!privateMode && <span dir="auto">{row.guestName}</span>}
    </div>
    {option && <p className={styles.option}>{option}</p>}
    {row.note?.trim() && <p className={styles.note} dir="auto">{privateMode ? (nl ? "Notitie afgeschermd" : "Note hidden") : row.note}</p>}
    <div className={styles.contact}>
      {!privateMode && <>
        {row.phone && <a href={"tel:" + row.phone}>{row.phone}</a>}
        {row.email && <a href={"mailto:" + row.email}>{row.email}</a>}
      </>}
      <CopyValue value={ref} label={(nl ? "Kopieer " : "Copy ") + ref} />
    </div>
    <p>{t.admin.bookedOn} · {Number.isFinite(row.createdAt) && row.createdAt <= 8640000000000000
      ? absoluteTime(row.createdAt, nl ? "nl" : "en") : "—"}</p>
    <div className={styles.actions} role="group" aria-label={(nl ? "Acties voor " : "Actions for ") + ref}>
      {allowed.map(action => <button type="button" key={action} disabled={saving}
        className={action === "confirm" || action === "arrived" ? styles.primary : styles.button}
        onClick={() => void change(action)}>{actions[action]}</button>)}
      <details>
        <summary>{nl ? "Meer" : "More"}</summary>
        <button type="button" disabled={saving} className={styles.remove} onClick={() => void change("delete")}>{actions.delete}</button>
      </details>
    </div>
    {saving && <p role="status">{nl ? "Bezig met opslaan…" : "Saving…"}</p>}
    {failed && <p role="alert">{nl ? "Wijziging niet bevestigd. Ververs en controleer de status." : "Change unconfirmed. Refresh and check the status."}</p>}
  </li>;
}
