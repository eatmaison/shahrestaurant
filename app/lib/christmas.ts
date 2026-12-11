/**
 * Christmas 2026: "Thali Christmas Experience + one drink", prepaid online.
 * Safe to import in client components (no server-only code here).
 */
export const CHRISTMAS_DATES = ["2026-12-24", "2026-12-25"] as const;
export type ChristmasDate = (typeof CHRISTMAS_DATES)[number];
export const isChristmasDate = (date: string): date is ChristmasDate => (CHRISTMAS_DATES as readonly string[]).includes(date);

/** Price per guest in euro cents. Charged in full before a Christmas table is confirmed. */
export const CHRISTMAS_PRICE_CENTS = 4500;
export const CHRISTMAS_TITLE = "Thali Christmas Experience";
/** Stored in reservations.occasion so the admin can filter Christmas tables. */
export const CHRISTMAS_OCCASION = "christmas";
/** Largest group that can book and pay online; larger groups call the restaurant. */
export const CHRISTMAS_MAX_GUESTS = 20;
/** Guests per evening (paid tables plus checkouts still being paid). Override with SHAH_CHRISTMAS_SEATS. */
export const CHRISTMAS_DEFAULT_SEATS = 100;

/**
 * Photo of the Christmas thali. Put the file in /public/brand/ and set its path here,
 * for example "/brand/christmas-thali.webp". Empty = no photo is shown yet.
 */
export const CHRISTMAS_PHOTO = "";

export const christmasEuro = (cents: number) => `€ ${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

export const CHRISTMAS_RESERVE_URL = "https://shahrestaurant.nl/reserveren?kerst=2026-12-24";
export const CHRISTMAS_RESERVE_URL_EN = "https://shahrestaurant.nl/en/reservations?kerst=2026-12-24";

/** Ready-to-send campaign (Dutch first, English below). Editable in the admin before sending. */
export const CHRISTMAS_INVITATION = {
  subject: "Kerst bij Shah: reserveer nu je tafel, € 45 p.p. · Christmas at Shah",
  body: `${CHRISTMAS_PHOTO ? `![Thali Christmas Experience](https://shahrestaurant.nl${CHRISTMAS_PHOTO})\n\n` : ""}Beste gast,

Heb je nog geen plek voor kerst? Vier het bij Shah Restaurant.

Op donderdag 24 en vrijdag 25 december serveren we de Thali Christmas Experience: een feestelijke thali vol Indiase smaken, met een drankje naar keuze erbij.

• Thali Christmas Experience + 1 drankje
• Slechts € 45 per persoon
• Er zijn nog plaatsen vrij, maar op = op

Kies je dag, tijd en aantal gasten en reken direct online af. Zodra de betaling binnen is, staat je tafel vast.

[Reserveer je kersttafel](${CHRISTMAS_RESERVE_URL})

Fijne feestdagen!
Team Shah Restaurant
Klaprozenweg 36a, Amsterdam · +31 20 341 2995

────────────

Dear guest,

Still looking for a place to celebrate Christmas? Join us at Shah Restaurant.

On Thursday 24 and Friday 25 December we serve the Thali Christmas Experience: a festive thali full of Indian flavours, with a drink of your choice.

• Thali Christmas Experience + 1 drink
• Only € 45 per person
• Tables are still available, but places are limited

Choose your day, time and number of guests and pay online. As soon as your payment is in, your table is confirmed.

[Book your Christmas table](${CHRISTMAS_RESERVE_URL_EN})

Happy holidays!
Team Shah Restaurant`,
};
