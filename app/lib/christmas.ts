/**
 * Christmas 2026. Prepaid thali includes a cocktail. Pay-at-restaurant excludes drinks.
 * Safe to import in client components (no server-only code here).
 */
export const CHRISTMAS_DATES = ["2026-12-24", "2026-12-25"] as const;
export type ChristmasDate = (typeof CHRISTMAS_DATES)[number];
export const isChristmasDate = (date: string): date is ChristmasDate => (CHRISTMAS_DATES as readonly string[]).includes(date);

/** Last arrival slot is 21:30. Compare against the Amsterdam clock, including on the day itself. */
export function upcomingChristmasDates(localDateTime: string) {
  return CHRISTMAS_DATES.filter(day => day + "T21:30" > localDateTime);
}

/** Price per guest in euro cents for either payment option. */
export const CHRISTMAS_PRICE_CENTS = 4500;
export const CHRISTMAS_TITLE = "Thali Christmas Experience";
/** Stored in reservations.occasion: paid online, Thali + Christmas Cocktail. */
export const CHRISTMAS_OCCASION = "christmas";
/** Stored in reservations.occasion: booked without prepayment, pays in the restaurant, Thali only (drinks not included). */
export const CHRISTMAS_LATER_OCCASION = "christmas-pay-later";
export const isChristmasOccasion = (occasion?: string) => occasion === CHRISTMAS_OCCASION || occasion === CHRISTMAS_LATER_OCCASION;
/** What each option includes, for page, emails and admin. */
export const CHRISTMAS_DRINK = "Christmas Cocktail";
/** Largest group that can book and pay online; larger groups call the restaurant. */
export const CHRISTMAS_MAX_GUESTS = 20;
/** Guests per evening (all reservations that evening plus checkouts still being paid). Override with SHAH_CHRISTMAS_SEATS. */
export const CHRISTMAS_DEFAULT_SEATS = 100;

/**
 * Photo of the Christmas thali. Put the file in /public/brand/ and set its path here,
 * for example "/brand/christmas-thali.webp". Empty = no photo is shown yet.
 */
export const CHRISTMAS_PHOTO = "";

/** Photo of the decorated restaurant that opens the Christmas email (JPEG: every mail app shows it). */
export const CHRISTMAS_EMAIL_PHOTO = "/brand/christmas-2026-v1/email-hero.jpg";

export const christmasEuro = (cents: number) => `€ ${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

export const CHRISTMAS_RESERVE_URL = "https://shahrestaurant.nl/reserveren?kerst=2026-12-24";
export const CHRISTMAS_RESERVE_URL_EN = "https://shahrestaurant.nl/en/reservations?kerst=2026-12-24";

/**
 * Ready-to-send campaign (Dutch first, English below). Editable in the admin before sending.
 * "[kerst]" on the first line switches on the Christmas design (see campaignFormat.ts).
 */
export const CHRISTMAS_INVITATION = {
  subject: "🎄 Kerst bij Shah: Thali met bijna 20 gerechten, € 45 p.p. · Christmas at Shah",
  body: `[kerst]
![Shah Restaurant in kerstsfeer](https://shahrestaurant.nl${CHRISTMAS_EMAIL_PHOTO})

# Kerst bij Shah
Beste gast,

Heb je nog geen plek voor kerst? Vier het bij Shah Restaurant.

Op donderdag 24 en vrijdag 25 december serveren we de Thali Christmas Experience: een indrukwekkende culinaire beleving met bijna 20 gerechten. Kaarsjes op tafel, warme kruiden in de lucht en de mensen van wie je houdt om je heen: zo voelt kerst bij Shah.

${CHRISTMAS_PHOTO ? `![Thali Christmas Experience](https://shahrestaurant.nl${CHRISTMAS_PHOTO})\n\n` : ""}## ✨ Wat kun je verwachten?

• Een feestelijke Thali met bijna 20 verschillende gerechten.
• Een bijzondere selectie authentieke Indiase specialiteiten.
• Een feestelijke Christmas Cocktail.
• Een warme, sfeervolle kerstambiance.
• Een onvergetelijke culinaire ervaring met familie en vrienden.

## 🎁 Twee manieren om te reserveren

• Direct online betalen: € 45 per persoon voor de Thali Christmas Experience + een Christmas Cocktail. Je tafel is meteen bevestigd.
• Nu reserveren, later betalen: € 45 per persoon voor de Thali Christmas Experience, te betalen in het restaurant. Drankjes zijn dan niet inbegrepen.

Er zijn nog plaatsen vrij, maar op = op.

[Reserveer je kersttafel](${CHRISTMAS_RESERVE_URL})

Fijne feestdagen en tot snel!
Team Shah Restaurant
Klaprozenweg 36a, Amsterdam · +31 20 341 2995

────────────

# Christmas at Shah
Dear guest,

Still looking for a place to celebrate Christmas? Join us at Shah Restaurant.

On Thursday 24 and Friday 25 December we serve the Thali Christmas Experience: an impressive culinary journey with almost 20 dishes. Candlelight on the table, warm spices in the air and your loved ones around you: that is Christmas at Shah.

## ✨ What can you expect?

• A festive Thali with almost 20 different dishes.
• A special selection of authentic Indian specialities.
• A festive Christmas Cocktail.
• A warm, cosy Christmas atmosphere.
• An unforgettable culinary experience with family and friends.

## 🎁 Two ways to book

• Pay online now: € 45 per person for the Thali Christmas Experience + a Christmas Cocktail. Your table is confirmed straight away.
• Book now, pay later: € 45 per person for the Thali Christmas Experience, paid in the restaurant. Drinks are not included.

Tables are still available, but places are limited.

[Book your Christmas table](${CHRISTMAS_RESERVE_URL_EN})

Happy holidays and see you soon!
Team Shah Restaurant`,
};

/** Tag of the guests imported from the old Fork booking lists of The Tandoor Company and The Maison. */
export const FORK_CLIENTS_TAG = "Fork clients #1";

/**
 * Christmas invitation for former guests of The Tandoor Company and The Maison (tag "Fork clients #1"):
 * same offer as CHRISTMAS_INVITATION, plus the news that both restaurants are now one Shah Restaurant.
 */
export const CHRISTMAS_FORK_INVITATION = {
  subject: "🎄 The Tandoor Company & The Maison zijn nu Shah Restaurant · Vier kerst bij ons",
  body: `[kerst]
![Shah Restaurant in kerstsfeer](https://shahrestaurant.nl${CHRISTMAS_EMAIL_PHOTO})

# Kerst in het nieuwe Shah Restaurant
Beste gast,

Je was eerder bij ons te gast in The Tandoor Company of The Maison. Dank je wel daarvoor! We hebben nieuws: onze restaurants gaan nu samen verder als één groot Shah Restaurant. Een nieuwe naam, een nieuwe sfeer en dezelfde liefde voor de Indiase keuken.

En we zijn helemaal klaar voor kerst. Het restaurant is binnen en buiten feestelijk versierd, en we zouden het heel fijn vinden om jou dit jaar terug te zien. Vier kerst niet in het oude The Tandoor Company, maar in het nieuwe Shah Restaurant.

Op donderdag 24 en vrijdag 25 december serveren we de Thali Christmas Experience: een indrukwekkende culinaire beleving met bijna 20 gerechten. Kaarsjes op tafel, warme kruiden in de lucht en de mensen van wie je houdt om je heen: zo voelt kerst bij Shah.

${CHRISTMAS_PHOTO ? `![Thali Christmas Experience](https://shahrestaurant.nl${CHRISTMAS_PHOTO})\n\n` : ""}## ✨ Wat kun je verwachten?

• Een feestelijke Thali met bijna 20 verschillende gerechten.
• Een bijzondere selectie authentieke Indiase specialiteiten.
• Een feestelijke Christmas Cocktail.
• Een warme, sfeervolle kerstambiance in ons vernieuwde restaurant.
• Een onvergetelijke culinaire ervaring met familie en vrienden.

## 🎁 Twee manieren om te reserveren

• Direct online betalen: € 45 per persoon voor de Thali Christmas Experience + een Christmas Cocktail. Je tafel is meteen bevestigd.
• Nu reserveren, later betalen: € 45 per persoon voor de Thali Christmas Experience, te betalen in het restaurant. Drankjes zijn dan niet inbegrepen.

Er zijn nog plaatsen vrij, maar op = op.

[Reserveer je kersttafel](${CHRISTMAS_RESERVE_URL})

Fijne feestdagen en graag tot snel in het nieuwe Shah Restaurant!
Team Shah Restaurant
Klaprozenweg 36a, Amsterdam · +31 20 341 2995

────────────

# Christmas at the new Shah Restaurant
Dear guest,

You have dined with us before at The Tandoor Company or The Maison. Thank you! We have news: our restaurants now continue together as one big Shah Restaurant. A new name, a new atmosphere and the same love for Indian cuisine.

And we are all set for Christmas. The restaurant is festively decorated inside and out, and we would love to welcome you back this year. Spend Christmas not at the old The Tandoor Company, but at the new Shah Restaurant.

On Thursday 24 and Friday 25 December we serve the Thali Christmas Experience: an impressive culinary journey with almost 20 dishes. Candlelight on the table, warm spices in the air and your loved ones around you: that is Christmas at Shah.

## ✨ What can you expect?

• A festive Thali with almost 20 different dishes.
• A special selection of authentic Indian specialities.
• A festive Christmas Cocktail.
• A warm, cosy Christmas atmosphere in our renewed restaurant.
• An unforgettable culinary experience with family and friends.

## 🎁 Two ways to book

• Pay online now: € 45 per person for the Thali Christmas Experience + a Christmas Cocktail. Your table is confirmed straight away.
• Book now, pay later: € 45 per person for the Thali Christmas Experience, paid in the restaurant. Drinks are not included.

Tables are still available, but places are limited.

[Book your Christmas table](${CHRISTMAS_RESERVE_URL_EN})

Happy holidays and see you soon at the new Shah Restaurant!
Team Shah Restaurant`,
};
