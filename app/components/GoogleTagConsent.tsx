"use client";

import { useEffect } from "react";
import { readVisitAnalyticsChoice, VISIT_ANALYTICS_CHANGE } from "../lib/visitorSignals";

type Gtag = (...args: unknown[]) => void;

/** Passes the visitor's cookie-notice choice on to Google Tag Manager (Consent Mode v2). */
export function GoogleTagConsent() {
  useEffect(() => {
    const update = () => {
      const gtag = (window as unknown as { gtag?: Gtag }).gtag;
      if (typeof gtag !== "function") return;
      gtag("consent", "update", { analytics_storage: readVisitAnalyticsChoice() === "allowed" ? "granted" : "denied" });
    };
    window.addEventListener(VISIT_ANALYTICS_CHANGE, update);
    return () => window.removeEventListener(VISIT_ANALYTICS_CHANGE, update);
  }, []);
  return null;
}
