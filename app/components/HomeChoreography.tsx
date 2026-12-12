"use client";

import { useEffect, type RefObject } from "react";

/** Scene motion is optional: server content and native scrolling remain intact. */
export function useHomeChoreography(
  rootRef: RefObject<HTMLDivElement | null>,
  trackRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onSection: (id: string) => void,
) {
  useEffect(() => {
    const root = rootRef.current, track = trackRef.current;
    if (!root || !track) return;
    if (!("IntersectionObserver" in window)) {
      root.dataset.filmView = "content";
      root.dataset.choreography = "static";
      return;
    }
    const footer = document.querySelector<HTMLElement>("[data-site-footer]");
    const seen = new WeakSet<HTMLElement>();
    const reveals = new Set<HTMLElement>();
    const scenes = new Set<HTMLElement>();
    const activeScenes = new Set<HTMLElement>();
    const entrances = new Map<HTMLElement, number>();
    let frame = 0, disposed = false, scanQueued = false;
    const entryFrames = new Set<number>();
    let previousView = "";
    let previousChapter = "";
    const progressBar = root.querySelector<HTMLElement>("[data-page-progress]");
    const fine = window.matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");

    const reveal = (node: HTMLElement) => {
      if (enabled && node.dataset.reveal === "pending") {
        if (entrances.size >= 6 || node.matches(":focus-within")) node.dataset.revealInstant = "true";
        else entrances.set(node, window.setTimeout(() => entrances.delete(node), 1250));
      }
      const show = () => { if (!disposed) node.dataset.reveal = "visible"; };
      // The opening can already be in view after a return visit or film fallback.
      // Allow its initial 3D pose to paint before revealing, without delaying focus.
      if (enabled && node.dataset.reveal === "pending" && node.closest("[data-opening-chapter]") && !node.matches(":focus-within")) {
        const first = requestAnimationFrame(() => {
          entryFrames.delete(first);
          const second = requestAnimationFrame(() => { entryFrames.delete(second); show(); });
          entryFrames.add(second);
        });
        entryFrames.add(first);
      } else show();
      reveals.delete(node);
      observer.unobserve(node);
    };
    const mayReveal = (node: HTMLElement) => {
      // Ordinary film traversal finishes its decoded frame before the first chapter opens.
      // Focus/hash navigation and the static fallback always retain immediate access.
      return !node.closest("[data-opening-chapter]") || track.dataset.filmConsumed === "true" || track.dataset.filmComplete === "true" || track.dataset.filmBypassed === "true" ||
        Boolean(track.dataset.filmFallback) || node.matches(":focus-within");
    };
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target as HTMLElement;
        if (mayReveal(node)) reveal(node);
      }
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });

    const sample = () => {
      frame = 0;
      if (disposed) return;
      const viewport = window.innerHeight;
      const filmBounds = track.getBoundingClientRect();
      const sceneMeasurements = [...activeScenes].map(scene => ({ scene, bounds: scene.getBoundingClientRect() }));
      // Pick the chapter crossing the reading line, independent of observer entry order.
      const line = viewport * .38;
      const chapter = sceneMeasurements.find(({ scene, bounds }) => scene.hasAttribute("data-section") && bounds.top <= line && bounds.bottom > line)?.scene.id;
      if (chapter && chapter !== previousChapter) { onSection(chapter); previousChapter = chapter; }
      const scrollable = document.documentElement.scrollHeight - viewport;
      const fraction = Math.min(1, Math.max(0, window.scrollY / Math.max(1, scrollable)));
      if (progressBar) progressBar.style.transform = "scaleX(" + fraction.toFixed(5) + ")";
      const travelFactor = fine.matches ? 48 : 20;
      const dismissed = track.dataset.filmConsumed === "true" || track.dataset.filmHandoff === "true" || !!track.dataset.filmFallback;
      const view = !dismissed && filmBounds.bottom > 1 && filmBounds.top < viewport ? "opening" : "content";
      if (root.dataset.filmView !== view) root.dataset.filmView = view;
      if (view !== previousView) {
        previousView = view;
        if (view === "opening") window.dispatchEvent(new Event("shah:film-opening"));
      }
      for (const { scene, bounds } of sceneMeasurements) {
        const progress = Math.max(0, Math.min(1, (viewport - bounds.top) / Math.max(1, viewport + bounds.height)));
        if (!enabled) continue;
        scene.style.setProperty("--scene-progress", progress.toFixed(4));
        const travel = (0.5 - progress) * travelFactor;
        scene.style.setProperty("--scene-shift", `${travel.toFixed(2)}px`);
      }
    };
    const schedule = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(sample); };
    const sceneObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const scene = entry.target as HTMLElement;
        scene.dataset.sceneActive = entry.isIntersecting ? "true" : "false";
        if (entry.isIntersecting) activeScenes.add(scene); else activeScenes.delete(scene);
      }
      schedule();
    }, { rootMargin: "12% 0px 12% 0px", threshold: 0 });

    type RevealMetrics = { top: number; focused: boolean; viewport: number };
    const measureReveal = (node: HTMLElement, viewport = window.innerHeight): RevealMetrics => enabled
      ? { top: node.getBoundingClientRect().top, focused: node.matches(":focus-within"), viewport }
      : { top: 0, focused: false, viewport };
    const register = (node: HTMLElement, kind = "rise", delay = 0, captured?: RevealMetrics) => {
      if (seen.has(node)) return;
      // Standalone registrations (the footer) also read before their first DOM write.
      const metrics = captured ?? measureReveal(node);
      seen.add(node);
      node.dataset.revealKind ||= kind;
      node.style.setProperty("--reveal-delay", `${Math.min(delay, 300)}ms`);
      const openingEntrance = !!node.closest("[data-opening-chapter]");
      if (!enabled || (!openingEntrance && metrics.top < metrics.viewport * 0.92) || metrics.focused) {
        node.dataset.reveal = "visible";
      } else {
        node.dataset.reveal = "pending";
        reveals.add(node);
        observer.observe(node);
      }
    };
    const scan = () => {
      scanQueued = false;
      if (disposed) return;
      const newScenes = [...root.querySelectorAll<HTMLElement>("[data-scene]")].filter(scene => !scenes.has(scene));
      const newSceneSet = new Set(newScenes);
      const candidates = new Map<HTMLElement, { kind: string; delay: number }>();
      const collect = (node: HTMLElement, kind = "rise", delay = 0) => {
        if (!seen.has(node) && !candidates.has(node)) candidates.set(node, { kind, delay });
      };
      root.querySelectorAll<HTMLElement>("[data-dish-list] > li").forEach((node, i) => collect(node, "row", Math.min(i, 5) * 55));
      root.querySelectorAll<HTMLElement>("[data-evening-card]").forEach((node, i) => collect(node, "rise", i * 110));
      root.querySelectorAll<HTMLElement>("[data-review-card]").forEach((node, i) => collect(node, "quote", i * 90));
      root.querySelectorAll<HTMLElement>("[data-reveal]").forEach(node => collect(node, node.dataset.revealKind || "rise", Number(node.dataset.revealDelay || 0)));
      const regularCount = candidates.size;
      const partners = root.querySelector<HTMLElement>("#drankenpartners");
      const addPartners = !!partners && !scenes.has(partners) && !newSceneSet.has(partners);
      if (partners && addPartners) {
        const heading = partners.querySelector<HTMLElement>("h2");
        if (heading) collect(heading, "rise");
        partners.querySelectorAll<HTMLElement>("li").forEach((node, i) => collect(node, "quiet", i * 60));
      }
      // Snapshot every new node before any reveal attributes or custom properties change.
      const viewport = window.innerHeight;
      const registrations = [...candidates].map(([node, options]) => ({ node, ...options, metrics: measureReveal(node, viewport) }));
      for (const node of reveals) {
        if (node.isConnected) continue;
        observer.unobserve(node); reveals.delete(node);
      }
      for (const scene of newScenes) { scenes.add(scene); sceneObserver.observe(scene); }
      for (let i = 0; i < regularCount; i++) {
        const { node, kind, delay, metrics } = registrations[i];
        register(node, kind, delay, metrics);
      }
      if (partners && addPartners) {
        partners.dataset.scene = "partners"; scenes.add(partners); sceneObserver.observe(partners);
      }
      for (let i = regularCount; i < registrations.length; i++) {
        const { node, kind, delay, metrics } = registrations[i];
        register(node, kind, delay, metrics);
      }
      schedule();
    };
    const mutation = new MutationObserver(() => {
      if (scanQueued || disposed) return;
      scanQueued = true; queueMicrotask(scan);
    });
    const forceTarget = (target: Element | null) => {
      if (!target || !root.contains(target)) return;
      const chapter = target.closest<HTMLElement>("[data-scene]");
      if (chapter) chapter.querySelectorAll<HTMLElement>("[data-reveal]").forEach(reveal);
      if (target instanceof HTMLElement && target.hasAttribute("data-reveal")) reveal(target);
    };
    const focus = (event: FocusEvent) => {
      if (!(event.target instanceof Element) || !root.contains(event.target)) return;
      if (root.dataset.filmView === "opening" && !event.target.closest("[data-film-track] video, [data-film-actions]")) window.dispatchEvent(new Event("shah:film-skip"));
      forceTarget(event.target);
      schedule();
    };
    const hash = () => {
      let id = "";
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
      if (id) forceTarget(document.getElementById(id));
      schedule();
    };
    const film = () => {
      if (track.dataset.filmConsumed === "true" || track.dataset.filmComplete === "true" || track.dataset.filmBypassed === "true" || track.dataset.filmFallback) {
        for (const node of [...reveals]) {
          const bounds = node.getBoundingClientRect();
          if (bounds.top < window.innerHeight * 0.94 && bounds.bottom > 0) reveal(node);
        }
      }
      schedule();
    };
    const visibility = () => { if (!document.hidden) schedule(); };

    const footerMetrics = footer ? measureReveal(footer) : undefined;
    root.dataset.choreography = enabled ? "ready" : "static";
    if (footer) {
      footer.dataset.cinematicFooter = "true";
      footer.dataset.reveal = "visible";
      register(footer, "footer", 0, footerMetrics);
    }
    scan(); hash(); sample();
    mutation.observe(root, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", hash);
    root.addEventListener("shah:film-state", film);
    document.addEventListener("focusin", focus);
    document.addEventListener("visibilitychange", visibility);
    fine.addEventListener("change", schedule);
    return () => {
      disposed = true; cancelAnimationFrame(frame);
      for (const entryFrame of entryFrames) cancelAnimationFrame(entryFrame);
      for (const timer of entrances.values()) clearTimeout(timer);
      entrances.clear();
      observer.disconnect(); sceneObserver.disconnect(); mutation.disconnect();
      window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", hash); root.removeEventListener("shah:film-state", film);
      document.removeEventListener("focusin", focus); document.removeEventListener("visibilitychange", visibility);
      fine.removeEventListener("change", schedule);
      root.querySelectorAll<HTMLElement>("[data-opening-chapter] [data-reveal]").forEach(node => { node.dataset.reveal = "visible"; });
      for (const node of reveals) node.dataset.reveal = "visible";
      if (progressBar) progressBar.style.removeProperty("transform");
      for (const scene of scenes) {
        scene.style.removeProperty("--scene-progress"); scene.style.removeProperty("--scene-shift");
        delete scene.dataset.sceneActive;
      }
      if (footer) { delete footer.dataset.cinematicFooter; delete footer.dataset.reveal; }
    };
  }, [enabled, onSection, rootRef, trackRef]);
}
