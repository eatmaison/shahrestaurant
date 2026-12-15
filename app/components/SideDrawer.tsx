"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { FaMoon, FaSun, FaXmark } from "./icons/fa6";
import type { SiteLocale } from "../lib/locale";
import styles from "./SideDrawer.module.css";

// Safari may keep :focus-visible on the dialog's first button and restored trigger
// after touch. Capture input before showModal() or focus restoration can run.
export function useDrawerInputMode() {
  useEffect(() => {
    const root = document.documentElement;
    const attribute = "data-shah-drawer-pointer";
    const pointer = () => root.setAttribute(attribute, "");
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Tab" || event.key === "Enter" || event.key === " " || event.key.startsWith("Arrow")) {
        root.removeAttribute(attribute);
      }
    };
    document.addEventListener("pointerdown", pointer, { capture: true, passive: true });
    document.addEventListener("touchstart", pointer, { capture: true, passive: true });
    document.addEventListener("keydown", keyboard, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("touchstart", pointer, true);
      document.removeEventListener("keydown", keyboard, true);
      root.removeAttribute(attribute);
    };
  }, []);
}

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

type PreferencesProps = {
  children: ReactNode;
  lang: SiteLocale;
  gold: boolean;
  toggleTheme: () => void;
};

export function DrawerPreferences({ children, lang, gold, toggleTheme }: PreferencesProps) {
  const themeLabel = lang === "ru" ? "Сменить тему" : lang === "nl" ? "Wissel kleurthema" : "Change colour theme";
  return <div className={styles.preferences} data-drawer-preferences>
    {children}
    <button className={styles.themeControl} type="button" onClick={toggleTheme} data-drawer-theme
      aria-label={themeLabel} aria-pressed={gold}>
      {gold ? <FaMoon aria-hidden="true" /> : <FaSun aria-hidden="true" />}
    </button>
  </div>;
}
