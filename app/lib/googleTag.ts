import { VISIT_ANALYTICS_COOKIE } from "./visitorSignals";

/** Google Tag Manager container for shahrestaurant.nl. */
export const GOOGLE_TAG_ID = "GTM-PPDFMM8V";
export const GOOGLE_TAG_SRC = `https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`;

/**
 * Runs first in the head. Google Consent Mode v2: everything is denied by default and
 * analytics storage is granted only when the visitor has chosen "Allow visit analytics"
 * in our cookie notice. Advertising storage stays denied (we use no advertising trackers).
 */
export function googleTagBootstrap(): string {
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}`
    + `(function(){var a=false;try{a=document.cookie.split(";").some(function(c){return c.trim()===${JSON.stringify(VISIT_ANALYTICS_COOKIE + "=allowed")};});}catch(e){}`
    + `gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:a?"granted":"denied",wait_for_update:500});})();`
    + `gtag("js",new Date());`
    // Loaded from here (not a separate <script src>) so the consent defaults always run first.
    + `(function(){var s=document.createElement("script");s.async=true;s.src=${JSON.stringify(GOOGLE_TAG_SRC)};document.head.appendChild(s);})();`;
}
