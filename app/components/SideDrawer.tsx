"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { FaXmark } from "./icons/fa6";
import type { SiteLocale } from "../lib/locale";
import styles from "./SideDrawer.module.css";

type DrawerProps = {
  kind: "navigation" | "categories";
  title: string;
  lang: SiteLocale;
  close: () => void;
  children: ReactNode;
};

/** A native modal keeps the basket and the rest of the page out of the tab order. */
export function SideDrawer({ kind, title, lang, close, children }: DrawerProps) {
  const panel = useRef<HTMLDialogElement>(null);
  const titleId = "shah-" + kind + "-title";
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;
    const trigger = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={panel} className={styles.drawer} data-drawer={kind} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className={styles.panel}>
      <div className={styles.top}>
        <h2 id={titleId}>{title}</h2>
        <button type="button" aria-label={lang === "ru" ? "Закрыть" : lang === "nl" ? "Sluiten" : "Close"} data-close-drawer onClick={close}><FaXmark aria-hidden /></button>
      </div>
      <div className={styles.body} data-drawer-scroll>{children}</div>
    </div>
  </dialog>;
}
