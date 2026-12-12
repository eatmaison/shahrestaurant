import { sql } from "./db";
import { SITE_ID } from "./data";
import { CHRISTMAS_DATES, CHRISTMAS_DEFAULT_SEATS } from "./christmas";

/**
 * Pending online checkouts hold seats for 30 minutes. Pay-at-the-restaurant
 * reservations are stored directly in the shared reservations table.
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
export function ensureChristmas() {
  if (!ready) ready = (async () => { for (const statement of DDL) await sql.query(statement); })().catch(error => { ready = undefined; throw error; });
  return ready;
}

export const christmasSeats = () => {
  const configured = Number(process.env.SHAH_CHRISTMAS_SEATS);
  return Number.isInteger(configured) && configured > 0 ? configured : CHRISTMAS_DEFAULT_SEATS;
};

/**
 * Guests already counted for an evening: every reservation still expected that day (prepaid, pay-later
 * and tables the admin added) plus online checkouts started in the last 30 minutes and not yet paid.
 */
function takenSql(site: number, date: number) {
  return `(SELECT COALESCE(sum(guests),0) FROM reservations WHERE site=$${site}::text AND date=$${date}::text
      AND status NOT IN ('cancelled','declined','no_show'))
    + (SELECT COALESCE(sum(guests),0) FROM christmas_bookings WHERE site=$${site}::text AND date=$${date}::text
      AND status='pending' AND created_at > now() - interval '30 minutes')`;
}

/**
 * Serialize both booking methods on the same evening. The capacity check must be
 * a separate statement AFTER the lock: under READ COMMITTED its snapshot then
 * includes the previous lock holder's insert, even if this request had to wait.
 * Only pass an internal, parameterized INSERT ... SELECT without WHERE/RETURNING.
 */
export async function insertChristmasSeats(date: string, guests: number, insert: {
  select: string; params: unknown[]; returning?: "id,total_cents";
}) {
  const n = insert.params.length;
  const [, rows] = await sql.transaction([
    sql.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`christmas:${SITE_ID}:${date}`]),
    sql.query(`${insert.select}
      WHERE (${takenSql(n + 1, n + 2)}) + $${n + 3}::integer <= $${n + 4}::integer
      RETURNING ${insert.returning ?? "*"}`, [...insert.params, SITE_ID, date, guests, christmasSeats()]),
  ], { isolationLevel: "ReadCommitted" });
  return rows;
}

/** Free places per Christmas evening. */
export async function christmasAvailability(): Promise<Record<string, number>> {
  await ensureChristmas();
  const result: Record<string, number> = {};
  for (const date of CHRISTMAS_DATES) {
    const [row] = await sql.query(`SELECT (${takenSql(1, 2)})::integer AS taken`, [SITE_ID, date]) as { taken: number }[];
    result[date] = Math.max(0, christmasSeats() - (row?.taken ?? 0));
  }
  return result;
}
