/** Re-opening event: free food, guests pay only for drinks. */
export const EVENT_DAY = "2026-12-09";
/** Stored in reservations.occasion so the admin can count event guests. */
export const EVENT_OCCASION = "event-day";
export const EVENT_RESERVE_URL = "https://shahrestaurant.nl/reserveren?event=" + EVENT_DAY;
export const EVENT_RESERVE_URL_EN = "https://shahrestaurant.nl/en/reservations?event=" + EVENT_DAY;

export const isEventDay = (date: string) => date === EVENT_DAY;

/** Ready-to-send invitation (Dutch first, English below). Editable in the admin before sending. */
export const EVENT_INVITATION = {
  subject: "Je bent uitgenodigd: heropening Shah Restaurant op 9 december · You're invited",
  body: `Beste gast,

Shah Restaurant is nu ruim een half jaar open, en we hebben niet stilgezeten: een vernieuwd interieur, een nieuwe naam en een nieuw logo. Dat willen we graag samen met jou vieren!

Op woensdag 9 december 2026 houden we onze feestelijke heropening.

• Het eten is die dag van het huis: je betaalt alleen voor je drankjes.
• Iedereen is welkom. Neem gerust familie, vrienden of collega's mee.

Meld je nu aan en reserveer je plek. Kies je tijd en met hoeveel personen je komt:

[Ik kom! Reserveer mijn plek](${EVENT_RESERVE_URL})

Tot 9 december!
Team Shah Restaurant
Klaprozenweg 36a, Amsterdam · +31 20 341 2995

────────────

Dear guest,

Shah Restaurant has been open for more than half a year, and we have been busy: a refreshed interior, a new name and a new logo. We would love to celebrate it with you!

On Wednesday 9 December 2026 we are hosting our grand re-opening.

• The food is on us that day: you only pay for your drinks.
• Everyone is welcome. Bring your family, friends or colleagues.

Sign up now and reserve your spot. Choose your time and how many people are coming:

[Count me in! Reserve my spot](${EVENT_RESERVE_URL_EN})

See you on 9 December!
Team Shah Restaurant`,
};
