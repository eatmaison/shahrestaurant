import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { sql } from "./db";
import { SITE_ID } from "./data";
import { formatReservationNumber, getCurrentUser } from "./serverStore";
import { createMolliePayment, getMolliePayment, mollieEnabled } from "./mollie";
import { christmasConfirmationEmail, emailEnabled, sendMail } from "./email";
import { amsterdamNow, isOpenAt, timeToMinutes } from "./openingHours";
import { CHRISTMAS_DATES, CHRISTMAS_DEFAULT_SEATS, CHRISTMAS_MAX_GUESTS, CHRISTMAS_OCCASION, CHRISTMAS_PRICE_CENTS, CHRISTMAS_TITLE } from "./christmas";

/**
 * Christmas tables are paid in full before they exist. A checkout lives in christmas_bookings;
 * only a paid checkout creates a (confirmed) row in the shared reservations table.
 */
const DDL = [
  `CREATE TABLE IF NOT EXISTS christmas_bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    site text NOT NULL,
    access_token_hash text NOT NULL UNIQUE,
    user_id uuid,
    guest_name text NOT NULL,
    email text NOT NULL,
    phone text NOT NULL,
    date text NOT NULL,
    time text NOT NULL,
    guests integer NOT NULL CHECK (guests BETWEEN 1 AND 40),
    note text,
    lang text NOT NULL DEFAULT 'nl',
    price_cents integer NOT NULL CHECK (price_cents > 0),
    total_cents integer GENERATED ALWAYS AS (guests * price_cents) STORED,
    mollie_payment_id text UNIQUE,
    payment_status text NOT NULL DEFAULT 'open',
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','failed')),
    reservation_id uuid,
    reservation_number integer,
    email_sent_at timestamptz,
    email_claimed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (status <> 'confirmed' OR payment_status = 'paid')
  )`,
  `CREATE INDEX IF NOT EXISTS christmas_bookings_day ON christmas_bookings(site, date, status)`,
];

let ready: Promise<void> | undefined;
function ensureChristmas() {
  if (!ready) ready = (async () => { for (const statement of DDL) await sql.query(statement); })().catch(error => { ready = undefined; throw error; });
  return ready;
}

export class ChristmasError extends Error {
  constructor(public code: "invalidInput" | "pastDate" | "invalidSlot" | "soldOut" | "paymentUnavailable", public status = 400) { super(code); }
}

const seats = () => {
  const configured = Number(process.env.SHAH_CHRISTMAS_SEATS);
  return Number.isInteger(configured) && configured > 0 ? configured : CHRISTMAS_DEFAULT_SEATS;
};
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export const christmasCheckoutSchema = z.object({
  guestName: z.string().trim().min(1).max(100),
  email: z.email().max(254).transform(value => value.toLowerCase()),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{7,30}$/),
  date: z.enum(CHRISTMAS_DATES),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  guests: z.number().int().min(1).max(CHRISTMAS_MAX_GUESTS),
  note: z.string().trim().max(500).optional(),
  lang: z.enum(["nl", "en", "ru"]).optional(),
  expectedPriceCents: z.literal(CHRISTMAS_PRICE_CENTS),
  trap: z.string().max(200).optional(),
  elapsedMs: z.number().nonnegative().optional(),
});

/** Guests still free per Christmas evening (paid tables plus checkouts started in the last 30 minutes count). */
export async function christmasAvailability(): Promise<Record<string, number>> {
  await ensureChristmas();
  const rows = await sql.query(`SELECT date, COALESCE(sum(guests),0)::integer AS taken FROM christmas_bookings
    WHERE site=$1 AND (status='confirmed' OR (status='pending' AND created_at > now() - interval '30 minutes'))
    GROUP BY date`, [SITE_ID]) as { date: string; taken: number }[];
  return Object.fromEntries(CHRISTMAS_DATES.map(date => [date, Math.max(0, seats() - (rows.find(row => row.date === date)?.taken ?? 0))]));
}

export async function beginChristmasCheckout(raw: unknown, origin: string): Promise<{ checkoutUrl: string }> {
  if (!mollieEnabled()) throw new ChristmasError("paymentUnavailable", 503);
  const parsed = christmasCheckoutSchema.safeParse(raw);
  if (!parsed.success) throw new ChristmasError("invalidInput");
  const { trap, elapsedMs, ...details } = parsed.data;
  if (trap || (elapsedMs !== undefined && elapsedMs < 2500)) throw new ChristmasError("invalidInput");

  const minutes = timeToMinutes(details.time);
  if (Number.isNaN(minutes) || !isOpenAt(new Date(`${details.date}T00:00:00Z`).getUTCDay(), minutes)) throw new ChristmasError("invalidSlot");
  const now = amsterdamNow();
  if (details.date < now.localDate || (details.date === now.localDate && minutes <= now.minutes)) throw new ChristmasError("pastDate");

  await ensureChristmas();
  const user = await getCurrentUser().catch(() => null);
  const token = randomBytes(32).toString("hex");
  // Insert only while the evening still has room (checked in the same statement).
  const [, rows] = await sql.transaction([
    sql.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`christmas:${SITE_ID}:${details.date}`]),
    sql.query(`INSERT INTO christmas_bookings(site,access_token_hash,user_id,guest_name,email,phone,date,time,guests,note,lang,price_cents)
    SELECT $1::text,$2::text,$3::uuid,$4::text,$5::text,$6::text,$7::text,$8::text,$9::integer,$10::text,$11::text,$12::integer
    WHERE (SELECT COALESCE(sum(guests),0) FROM christmas_bookings WHERE site=$1::text AND date=$7::text
      AND (status='confirmed' OR (status='pending' AND created_at > now() - interval '30 minutes'))) + $9::integer <= $13::integer
    RETURNING id,total_cents`,
    [SITE_ID, tokenHash(token), user?.id ?? null, details.guestName, details.email, details.phone, details.date, details.time, details.guests, details.note || null, details.lang ?? "nl", CHRISTMAS_PRICE_CENTS, seats()]),
  ]) as [unknown, { id: string; total_cents: number }[]];
  const booking = rows[0];
  if (!booking) throw new ChristmasError("soldOut", 409);

  try {
    const payment = await createMolliePayment({
      amount: booking.total_cents / 100,
      description: `${CHRISTMAS_TITLE} ${details.date.slice(8)} Dec - ${details.guests} pers.`,
      redirectUrl: `${origin}/reserveren/kerst#token=${token}`,
      webhookUrl: origin.startsWith("https://") ? `${origin}/api/christmas/webhook` : undefined,
      metadata: { kind: "christmas", bookingId: booking.id, site: SITE_ID },
      idempotencyKey: booking.id,
    });
    await sql.query(`UPDATE christmas_bookings SET mollie_payment_id=$2,updated_at=now() WHERE id=$1`, [booking.id, payment.id]);
    return { checkoutUrl: payment.checkoutUrl };
  } catch (error) {
    console.error("[christmas] payment could not be started", error);
    await sql.query(`UPDATE christmas_bookings SET status='failed',payment_status='not_started',updated_at=now() WHERE id=$1 AND status='pending'`, [booking.id]);
    throw new ChristmasError("paymentUnavailable", 502);
  }
}

type BookingRow = {
  id: string; guest_name: string; email: string; date: string; time: string; guests: number; total_cents: number; lang: string;
  status: "pending" | "confirmed" | "failed"; payment_status: string; mollie_payment_id: string | null;
  reservation_number: number | null; email_sent_at: string | null;
};
const bookingColumns = `id,guest_name,email,date,time,guests,total_cents,lang,status,payment_status,mollie_payment_id,reservation_number,email_sent_at::text`;

async function sendConfirmation(booking: BookingRow) {
  if (!emailEnabled() || booking.status !== "confirmed" || booking.email_sent_at || !booking.reservation_number) return;
  const claimed = await sql.query(`UPDATE christmas_bookings SET email_claimed_at=now() WHERE id=$1 AND email_sent_at IS NULL
    AND (email_claimed_at IS NULL OR email_claimed_at < now() - interval '5 minutes') RETURNING id`, [booking.id]);
  if (!claimed.length) return;
  try {
    const { subject, html } = christmasConfirmationEmail({
      base: process.env.APP_URL?.trim().replace(/\/+$/, "") || "https://shahrestaurant.nl",
      guestName: booking.guest_name, number: formatReservationNumber(booking.reservation_number), date: booking.date,
      time: booking.time, guests: booking.guests, totalCents: booking.total_cents, lang: booking.lang === "en" ? "en" : "nl",
    });
    await sendMail({ to: booking.email, subject, html, idempotencyKey: `shah-christmas-${booking.id}` });
    await sql.query(`UPDATE christmas_bookings SET email_sent_at=now(),email_claimed_at=NULL WHERE id=$1`, [booking.id]);
  } catch (error) {
    await sql.query(`UPDATE christmas_bookings SET email_claimed_at=NULL WHERE id=$1`, [booking.id]);
    console.error("[christmas] confirmation email failed", error);
  }
}

/** Called by the Mollie webhook and the return page. Idempotent. */
export async function reconcileChristmasPayment(paymentId: string) {
  if (!/^tr_[A-Za-z0-9]+$/.test(paymentId)) throw new ChristmasError("invalidInput");
  await ensureChristmas();
  const payment = await getMolliePayment(paymentId);
  const bookingId = payment.metadata.bookingId;
  if (payment.metadata.kind !== "christmas" || payment.metadata.site !== SITE_ID || typeof bookingId !== "string" || !z.uuid().safeParse(bookingId).success) throw new ChristmasError("invalidInput", 404);
  const [booking] = await sql.query(`SELECT ${bookingColumns} FROM christmas_bookings WHERE id=$1 AND site=$2`, [bookingId, SITE_ID]) as BookingRow[];
  if (!booking || (booking.mollie_payment_id && booking.mollie_payment_id !== paymentId) ||
      payment.amount.currency !== "EUR" || payment.amount.value !== (booking.total_cents / 100).toFixed(2)) throw new ChristmasError("invalidInput", 409);

  if (payment.status === "paid") {
    // One statement: lock the checkout, create the confirmed reservation once, link it.
    await sql.query(`WITH b AS (
        SELECT * FROM christmas_bookings WHERE id=$1 AND status IN ('pending','failed') AND reservation_id IS NULL FOR UPDATE
      ), r AS (
        INSERT INTO reservations (user_id, guest_name, email, phone, date, time, guests, occasion, note, status, site)
        SELECT user_id, guest_name, email, phone, date, time, guests, $3,
          'KERST PREPAID ' || to_char(total_cents/100.0,'FM9990.00') || ' EUR (' || $2 || ')' || COALESCE(' · ' || note, ''), 'confirmed', site FROM b
        RETURNING id, reservation_number
      )
      UPDATE christmas_bookings c SET status='confirmed', payment_status='paid', mollie_payment_id=$2,
        reservation_id=r.id, reservation_number=r.reservation_number, updated_at=now()
      FROM r WHERE c.id=$1`, [booking.id, paymentId, CHRISTMAS_OCCASION]);
  } else if (["failed", "canceled", "expired"].includes(payment.status)) {
    await sql.query(`UPDATE christmas_bookings SET status='failed',payment_status=$2,updated_at=now() WHERE id=$1 AND status='pending'`, [booking.id, payment.status]);
  } else {
    await sql.query(`UPDATE christmas_bookings SET payment_status=$2,updated_at=now() WHERE id=$1 AND status='pending'`, [booking.id, payment.status]);
  }
  const [current] = await sql.query(`SELECT ${bookingColumns} FROM christmas_bookings WHERE id=$1`, [booking.id]) as BookingRow[];
  await sendConfirmation(current);
  return current;
}

export type ChristmasBookingView = {
  status: "pending" | "confirmed" | "failed"; paymentStatus: string; date: string; time: string; guests: number;
  totalCents: number; guestName: string; email: string; reservationNumber?: string;
};

/** Return page: look up a checkout by its private token and refresh it from Mollie when still open. */
export async function getChristmasBooking(token: string): Promise<ChristmasBookingView | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  await ensureChristmas();
  const select = `SELECT ${bookingColumns} FROM christmas_bookings WHERE access_token_hash=$1 AND site=$2`;
  let [row] = await sql.query(select, [tokenHash(token), SITE_ID]) as BookingRow[];
  if (!row) return null;
  if (row.mollie_payment_id && (row.status === "pending" || (row.status === "confirmed" && !row.email_sent_at))) {
    try { row = await reconcileChristmasPayment(row.mollie_payment_id) ?? row; } catch (error) { console.error("[christmas] reconciliation needs retry", error); }
  }
  return {
    status: row.status, paymentStatus: row.payment_status, date: row.date, time: row.time, guests: row.guests,
    totalCents: row.total_cents, guestName: row.guest_name, email: row.email,
    reservationNumber: row.reservation_number ? formatReservationNumber(row.reservation_number) : undefined,
  };
}
