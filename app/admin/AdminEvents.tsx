"use client";
import dynamic from "next/dynamic";
import { useLang } from "../providers";
import { useUnsavedAdminDraft } from "./AdminDrafts";
import styles from "./admin.module.css";
const GalleryManager = dynamic(() => import("./GalleryManager"));

export default function AdminEvents() {
  const { lang } = useLang(), nl = lang === "nl";
  const hasDraft = useUnsavedAdminDraft();
  return <div className={styles.stack}>
    {hasDraft && <p role="status" className={styles.notice}>{nl ? "Er is een niet-opgeslagen concept. Uitloggen of het tabblad sluiten wist het geheugen." : "There is an unsaved draft. Signing out or closing the tab clears that memory."}</p>}
    <p className={styles.notice}>{nl ? "Foto's in dit onderdeel worden in de openbare galerij getoond. Uploaden en verwijderen gebeurt pas na uw actie." : "Photos in this area appear in the public gallery. Uploads and deletions happen only when you choose an action."}</p>
    <GalleryManager />
  </div>;
}
