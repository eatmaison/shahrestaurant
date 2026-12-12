/* eslint-disable @typescript-eslint/no-require-imports -- Offline harness for the TypeScript booking handlers. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { PGlite } = require("@electric-sql/pglite");

function load(name, stubs) {
  const filename = path.resolve(__dirname, "../app/lib/" + name + ".ts");
  const source = fs.readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  vm.runInNewContext(outputText, {
    exports: result, require: key => stubs[key] ?? {},
    process: { env: { SHAH_CHRISTMAS_SEATS: "4" } },
  }, { filename });
  return result;
}

test("Christmas payment methods guard the same four synthetic seats per evening", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE reservations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), reservation_number integer GENERATED ALWAYS AS IDENTITY,
      user_id uuid, guest_name text, email text, phone text, date text, time text, guests integer,
      occasion text, note text, status text, site text, created_at timestamptz DEFAULT now()
    );
    CREATE TABLE users (id uuid PRIMARY KEY, role text);
    INSERT INTO users VALUES ('00000000-0000-4000-8000-000000000001','admin');`);

  // PGlite runs one session. Also assert transaction shape and lock keys, since a
  // single-session engine cannot reproduce waiting between two PostgreSQL sessions.
  const keys = [], charges = [];
  let user = null, emails = 0;
  const sql = {
    query(text, params = []) {
      const run = async client => (await client.query(text, [...params])).rows;
      return { text, params, run, then: (ok, fail) => run(db).then(ok, fail) };
    },
    transaction([lock, insert], options) {
      assert.equal(options.isolationLevel, "ReadCommitted");
      assert.match(lock.text, /^SELECT pg_advisory_xact_lock\(hashtext\(\$1\)\)/);
      assert.match(insert.text, /^INSERT INTO (reservations|christmas_bookings).*WHERE .*FROM reservations.*FROM christmas_bookings.*RETURNING/s);
      keys.push(lock.params[0]);
      return db.transaction(async tx => [await lock.run(tx), await insert.run(tx)]);
    },
  };
  const stubs = {
    "node:crypto": require("node:crypto"), zod: require("zod"),
    "./db": { sql, ensureReady: async () => {} }, "./data": { SITE_ID: "shah" },
    "./session": { getSessionUserId: () => user, getOrCreateVisitorId: () => "local-cookie" },
    "./openingHours": { amsterdamNow: () => ({ localDate: "2026-12-10" }), isOpenAt: () => true, timeToMinutes: () => 1080 },
    "./email": { reservationEmail: () => ({}) }, "next/server": { after: () => { emails++; } },
    "./mollie": { mollieEnabled: () => true, createMolliePayment: async ({ amount }) => {
      charges.push(amount);
      return { id: "tr_synthetic" + charges.length, checkoutUrl: "https://checkout.invalid" };
    } },
  };
  for (const name of ["christmas", "reservationSessionLink", "mappers", "christmasSeats", "serverStore", "christmasStore"]) {
    stubs["./" + name] = load(name, stubs);
  }
  const { CHRISTMAS_DATES: [eve, day], CHRISTMAS_LATER_OCCASION: occasion, CHRISTMAS_PRICE_CENTS: expectedPriceCents } = stubs["./christmas"];
  const { christmasAvailability } = stubs["./christmasSeats"];
  const details = { guestName: "Synthetic Guest", phone: "000000000", email: "guest@example.invalid", time: "18:00" };
  const later = (date, guests) => stubs["./serverStore"].createReservation({ ...details, date, guests, occasion });
  const online = (date, guests) => stubs["./christmasStore"].beginChristmasCheckout({ ...details, date, guests, expectedPriceCents }, "https://example.invalid");

  await online(eve, 2);
  assert.equal((await later(eve, 3)).error, "soldOut");
  assert.equal(emails, 0);
  assert.equal((await later(eve, 2)).ok, true); // legacy schema
  assert.equal((await christmasAvailability())[eve], 0);
  assert.equal((await christmasAvailability())[day], 4);
  assert.deepEqual(keys, Array(3).fill("christmas:shah:" + eve));

  await db.exec("ALTER TABLE reservations ADD COLUMN visitor_session_id text");
  assert.equal((await later(day, 3)).ok, true);
  await assert.rejects(online(day, 2), { code: "soldOut", status: 409 });
  await online(day, 1);
  assert.deepEqual(keys.slice(3), Array(3).fill("christmas:shah:" + day));
  assert.deepEqual(charges, [90, 45]);
  assert.equal(emails, 2);
  assert.equal((await db.query("SELECT visitor_session_id FROM reservations WHERE date=$1", [day])).rows[0].visitor_session_id, "local-cookie");
  assert.equal((await christmasAvailability())[day], 0);

  await db.exec(`
    UPDATE christmas_bookings SET created_at=now()-interval '31 minutes';
    UPDATE reservations SET status='cancelled' WHERE date='2026-12-24';
    INSERT INTO reservations (site,date,guests,status) VALUES ('other','2026-12-25',25,'confirmed');`);
  assert.equal((await christmasAvailability())[eve], 4);
  assert.equal((await christmasAvailability())[day], 1);
  const contenders = await Promise.all([later(day, 1), later(day, 1)]);
  assert.equal(contenders.filter(r => r.ok).length, 1);
  assert.equal(contenders.filter(r => r.error === "soldOut").length, 1);
  assert.equal((await christmasAvailability())[day], 0);
  assert.equal(emails, 3);

  user = "00000000-0000-4000-8000-000000000001"; // admin override
  assert.equal((await later(day, 1)).ok, true);
  assert.equal((await db.query("SELECT visitor_session_id FROM reservations WHERE user_id=$1", [user])).rows[0].visitor_session_id, null);
  user = null;
  assert.equal((await stubs["./serverStore"].createReservation({ ...details, date: "2026-12-22", guests: 8 })).ok, true);
  assert.equal(keys.length, 8, "admin and regular reservations must bypass holiday limits");
});
