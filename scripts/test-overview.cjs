/* eslint-disable @typescript-eslint/no-require-imports -- Exercise the real admin modules with synthetic data only. */
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const modules = {
  "../lib/adminOrderQuality": "lib/adminOrderQuality.ts", "../lib/restaurantClock": "lib/restaurantClock.ts",
  "../lib/adminMetrics": "lib/adminMetrics.ts", "../lib/adminList": "lib/adminList.ts",
  "../lib/christmas": "lib/christmas.ts", "./adminReservations": "admin/adminReservations.ts",
  "./adminFormat": "admin/adminFormat.ts", "./overviewData": "admin/overviewData.ts",
  "./AdminAttention": "admin/AdminAttention.tsx", "./AdminOverview": "admin/AdminOverview.tsx",
};

function source(file) {
  return ts.transpileModule(fs.readFileSync(path.resolve(__dirname, "../app", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}

function fixtures() {
  const at = Date.parse("2026-12-24T16:30:25Z");
  const order = (i, overrides) => ({
    id: "order" + i, orderNumber: 700 + i, createdAt: at - 600000,
    accountType: "personal", paymentMethod: "online", fulfillment: "delivery", paid: true,
    paymentStatus: "paid", total: 45, status: "new", customerName: "Example", ...overrides,
  });
  const reservation = (i, time, guests, overrides) => ({
    id: "table" + i, reservationNumber: 500 + i, site: "tandoor", date: "2026-12-24",
    time, guests, createdAt: at - 3600000, status: "confirmed", guestName: "Private guest", ...overrides,
  });
  return {
    dataUpdatedAt: at, users: [{ emailVerified: true }, { emailVerified: false }], vipRequests: [{ status: "pending" }],
    reservations: [
      reservation(1, "16:00", 3, { status: "arrived" }), reservation(2, "17:15", 2),
      reservation(3, "17:30", 5, { note: "Private note", occasion: "christmas" }),
      reservation(4, "18:00", 4, { occasion: "christmas-pay-later" }), reservation(5, "18:30", 2),
      reservation(6, "19:00", 6), reservation(7, "18:00", 4, { status: "pending" }),
      reservation(8, "19:00", 6, { status: "no_show" }), reservation(9, "19:00", 11, { status: "declined" }),
      reservation(10, "19:00", 12, { status: "cancelled" }), reservation(11, "19:00", 10, { site: "themaison" }),
      reservation(12, "19:00", 8, { date: "2026-12-25" }), reservation(13, "19:00", 2, { date: "2026-12-30" }),
      reservation(14, "19:00", 9, { date: "2026-12-31" }), reservation(15, "19:00", 2, { date: "2026-12-23", status: "pending" }),
      reservation(16, "19:30", 4), reservation(17, "21:00", 3),
    ],
    orders: [
      order(1, { total: 37.5 }), order(2, { status: "preparing" }), order(3, { status: "delivery" }),
      order(4, { status: "delivery", fulfillment: "pickup", paymentMethod: "pay_on_pickup", paid: false, paymentStatus: "open" }),
      order(5, { createdAt: at - 9 * 86400000, status: "delivered" }),
      order(6, { createdAt: at - 7 * 86400000, total: 77.5, status: "delivered" }),
      order(7, { createdAt: at - 7 * 86400000 + 1000, total: 10, status: "delivered" }),
      order(8, { accountType: "company", paid: false, paymentStatus: "not_required", schedule: { type: "workdays", time: "13:00" } }),
    ],
  };
}

module.exports = { modules, source, fixtures };

if (require.main === module) {
  let lang = "nl", state = fixtures();
  const registry = {
    "../lib/data": { SITE_ID: "tandoor" }, "../providers": { useLang: () => ({ lang }), useStore: () => state },
    "../lib/locale": { contentLang: value => value }, "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
    "./overview.module.css": { default: new Proxy({}, { get: (_, key) => key }) },
  };
  for (const [name, file] of Object.entries(modules)) {
    const exports = {};
    new Function("require", "exports", source(file))(key => registry[key] ?? registry["../lib/" + key.slice(2)] ?? require(key), exports);
    registry[name] = exports;
  }
  const { diningOverview, ordersOverview, orderSheet, serviceSheet } = registry["./overviewData"];
  const { csvText } = registry["./adminFormat"];
  const { reservations, orders, dataUpdatedAt: at } = state;
  const dining = diningOverview(reservations, at);
  const work = ordersOverview(orders, at);
  const render = () => renderToStaticMarkup(React.createElement(registry["./AdminOverview"].AdminOverview));

  test("Shah service window covers today to day six only and excludes pending, inactive and sibling guests", () => {
    assert.equal(dining.today, "2026-12-24");
    assert.equal(dining.clock, "17:30");
    assert.equal(dining.days.length, 7);
    assert.deepEqual(dining.days.map(day => day.bookedGuests), [29, 8, 0, 0, 0, 0, 2]);
    assert.equal(dining.weekGuests, 39);
    assert.equal(dining.weekPending, 4);
    assert.equal(dining.pending, 1);
    assert.equal(dining.oldest, at - 3600000);
  });
  test("Meal service separates elapsed bookings from arrivals and uses an exclusive 60-minute cutoff", () => {
    const day = dining.days[0];
    assert.deepEqual(day.upcoming.map(row => row.time), ["17:30", "18:00", "18:30", "19:00", "19:30", "21:00"]);
    assert.equal(day.elapsed.length, 1);
    assert.equal(day.nextHourGuests, 9);
    assert.equal(day.arrivedGuests, 3);
    assert.equal(day.withNotes, 1);
    assert.equal(day.noShows, 1);
    assert.deepEqual(day.peak, ["19:00", 10]);
    assert.equal(dining.days[1].upcoming.length, 1);
  });
  test("Malformed rows are reported without poisoning counts, last copy of an ID wins", () => {
    const raw = reservations[0];
    const result = diningOverview([raw, { ...raw, guests: 8 },
      { ...raw, id: "badDate", date: "2026-02-31" }, { ...raw, id: "badTime", time: "26:01" },
      { ...raw, id: "badGuests", guests: -8 }], at);
    assert.equal(result.invalid, 3);
    assert.equal(result.duplicates, 1);
    assert.equal(result.weekGuests, 8);
  });
  test("Amsterdam midnight rolls the planner to January regardless of device timezone", () => {
    const result = diningOverview([], Date.parse("2026-12-31T23:01Z"));
    assert.equal(result.today, "2027-01-01");
    assert.equal(result.days.at(-1).date, "2027-01-07");
  });
  test("Work stages distinguish pickup, delivery and scheduled orders", () => {
    assert.deepEqual(work.queue, { new: 1, preparing: 1, delivery: 1, pickup: 1 });
    assert.equal(work.scheduled, 1);
    assert.equal(work.open, 4);
  });
  test("Only valid paid orders count and the prior week stops at the same second", () => {
    assert.deepEqual(work.paid, { count: 3, cents: 12750 });
    assert.deepEqual(work.prior, { count: 1, cents: 7750 });
    assert.ok(work.history);
    assert.equal(ordersOverview(orders.slice(0, 2), at).history, false);
  });
  test("Comparison handles the spring and autumn offset changes", () => {
    for (const [today, prior] of [["2026-03-30T16:00Z", "2026-03-23T17:00Z"], ["2026-10-26T17:00Z", "2026-10-19T16:00Z"]]) {
      const probe = [0, 1000].map((delta, i) => ({ ...orders[i], createdAt: Date.parse(prior) + delta }));
      const result = ordersOverview([...probe, { ...orders[2], createdAt: Date.parse(prior) - 86400000 }], Date.parse(today));
      assert.equal(result.prior.count, 1);
      assert.equal(result.prior.cents, 3750);
    }
  });
  test("Failed, conflicting, future, malformed and duplicate payments do not inflate sales", () => {
    const result = ordersOverview([orders[0], orders[0], { ...orders[1], paid: false, paymentStatus: "failed" },
      { ...orders[2], paymentStatus: "expired" }, { ...orders[3], createdAt: at + 1 },
      { ...orders[4], createdAt: NaN }, { ...orders[5], total: NaN }], at);
    assert.equal(result.badTime, 2);
    assert.equal(result.badValue, 1);
    assert.equal(result.failed, 1);
    assert.equal(result.conflicts, 1);
    assert.equal(result.duplicates, 1);
    assert.equal(result.paid.cents, 3750);
  });
  test("Delivered pay-at-pickup and unpaid company invoice exceptions are separate", () => {
    const result = ordersOverview([{ ...orders[3], status: "delivered" }, { ...orders[7], status: "delivered" }], at);
    assert.equal(result.pickupDue, 1);
    assert.equal(result.invoiceDue, 1);
    assert.equal(result.open, 0);
  });
  test("Day sheet omits names, contact details and free text but retains meal type and note flag", () => {
    const sheet = csvText(serviceSheet(dining.days[0]));
    assert.doesNotMatch(sheet, /Private|no_show|cancelled|declined/);
    assert.match(sheet, /"online","yes"/);
    assert.match(sheet, /"later","no"/);
    assert.match(sheet, /RSV-507/);
  });
  test("Order sheet safely formats malformed dates, non-finite amounts and spreadsheet formulas", () => {
    const text = csvText(orderSheet([{ ...orders[0], createdAt: Infinity, total: NaN, customerName: "=1+2" }]));
    assert.doesNotMatch(text, /NaN|Infinity|Invalid Date/);
    assert.ok(text.includes("'=1+2"));
  });
  test("Dutch and English render day choices, both meal options, valid navigation and no personal data", () => {
    for (lang of ["nl", "en"]) {
      const html = render();
      assert.equal(html.match(/aria-controls="service-day"/g).length, 7);
      assert.match(html, lang === "nl" ? /Zaalplanning/ : /Dining room/);
      assert.match(html, lang === "nl" ? /Kerst met cocktail/ : /Christmas with cocktail/);
      assert.match(html, lang === "nl" ? /ter plaatse betalen/ : /pay later/);
      assert.match(html, /href="#workspace-vip"/);
      assert.doesNotMatch(html, /Private|NaN|undefined/);
    }
  });
  test("No phantom VIP link, no invented baseline or fake 1970 snapshot", () => {
    lang = "en";
    state = { reservations: [], orders: [], users: [], vipRequests: [], dataUpdatedAt: at };
    const html = render();
    assert.doesNotMatch(html, /workspace-vip/);
    assert.match(html, /Insufficient history/);
    assert.match(html, /No outstanding items/);
    state.dataUpdatedAt = 0;
    assert.match(render(), /Waiting for the first update/);
  });
}
