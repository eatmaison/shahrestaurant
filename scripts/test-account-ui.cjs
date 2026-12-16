/* eslint-disable @typescript-eslint/no-require-imports -- standalone Node test runner */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");

// Run the production modules with in-memory providers. No browser, DB or dev server required.
function load(file, imports = {}) {
  const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, "..", "app", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  new Function("require", "exports", output)(name => imports[name] ?? require(name), exports);
  return exports;
}
const locale = load("lib/locale.ts");
const { translations } = load("lib/translations.ts");
const data = { SITE_ID: "tandoor", formatOrderNumber: n => "ETG-" + n, ORDER_STATUS_FLOW: ["new", "preparing", "delivery", "delivered"] };
const visibility = load("lib/paidOrderVisibility.ts");
const activity = load("account/activity.ts", {
  "../lib/locale": locale,
  "../lib/data": data,
  "../lib/paidOrderVisibility": visibility,
  "../lib/reservationOwnership": load("lib/reservationOwnership.ts"),
});
const { localDate, guestVisits, filterOrders, guestPayment, personalOrders, personalReviews } = activity;
const user = { id: "guest", email: "me@example.invalid", role: "user", emailVerified: true };
const now = "2026-12-24T19:29";
const visit = { id: "a", site: "tandoor", userId: user.id, reservationNumber: 11, email: user.email,
  status: "confirmed", date: "2026-12-25", time: "19:30", guests: 4, notes: "PRIVATE", occasion: "christmas-pay-later" };
const reservations = [
  visit,
  { ...visit, id: "b", reservationNumber: 12, userId: undefined, email: " ME@EXAMPLE.INVALID ", date: "2026-12-24", occasion: "christmas" },
  { ...visit, id: "c", reservationNumber: 13, status: "cancelled" },
  { ...visit, id: "d", reservationNumber: 14, date: "2026-12-23", guests: 9, occasion: "PRIVATE" },
  { ...visit, id: "e", reservationNumber: 15, userId: "other", email: "other@example.invalid" },
  { ...visit, id: "f", reservationNumber: 16, site: "other" },
];
const first = { id: "o1", userId: user.id, orderNumber: 601, createdAt: 100, fulfillment: "pickup", status: "delivery",
  total: 32, paid: true, items: [{ name: "Café", qty: 2, price: 16, sideLabel: "Рис" }], notes: "PRIVATE" };
const orders = [
  first, { ...first, id: "o2", orderNumber: 602, createdAt: 200, total: 21, fulfillment: "delivery", status: "delivered" },
  { ...first, id: "o3", orderNumber: 603, createdAt: 300, total: 28, paid: false, paymentStatus: "failed" },
  { ...first, id: "o4", orderNumber: 604, createdAt: 400, total: 40, paid: false, paymentMethod: "pay_on_pickup" },
  { ...first, id: "o5", orderNumber: 605, createdAt: 500, total: 45, paid: false, accountType: "company" },
];
const reviews = [{ orderId: "o2", userId: "other", text: "PRIVATE" }];
const ids = rows => rows.map(row => row.id);
const search = (query = "", method = "all", filter = "all", sort = "latest", mine = reviews) =>
  ids(filterOrders(orders, personalReviews(mine, user.id), query, method, filter, sort));

test("personal timeline observes site, ownership, verification and chronological boundaries", () => {
  const { upcoming, archive } = guestVisits(reservations, user, now);
  assert.deepEqual(ids(upcoming), ["b", "a"]);
  assert.deepEqual(ids(archive), ["c", "d"]);
  assert.deepEqual(ids(guestVisits(reservations, { ...user, emailVerified: false }, now).upcoming), ["a"]);
  assert.deepEqual(ids(guestVisits(reservations, user, "2026-12-24T19:31").upcoming), ["a"]);
  for (const status of ["declined", "cancelled", "arrived", "no_show"]) {
    assert.equal(guestVisits([{ ...visit, status }], user, now).upcoming.length, 0);
  }
  assert.equal(guestVisits([{ ...visit, status: "pending" }], user, "2026-12-25T19:30").upcoming.length, 1);
});
test("Amsterdam timestamps cross midnight in winter and summer", () => {
  assert.match(localDate(Date.parse("2026-12-23T23:15Z"), "en", true), /24 Dec 2026.*00:15/);
  assert.match(localDate(Date.parse("2026-06-23T22:15Z"), "en", true), /24 Jun 2026.*00:15/);
  assert.equal(localDate("bad", "nl"), "—");
});
test("order and review searches are restricted to the guest and public dish details", () => {
  assert.deepEqual(personalOrders([first, { ...first, userId: "other" }], user.id), [first]);
  assert.equal(personalReviews(reviews, user.id).size, 0);
  assert.deepEqual(search("rice"), []);
  assert.deepEqual(search("ETG 602 РИС CAFE"), ["o2"]);
  assert.deepEqual(search("PRIVATE"), []);
});
test("filters compose with stable totals and chronology without mutating input", () => {
  assert.deepEqual(search("", "delivery", "finished"), ["o2"]);
  assert.deepEqual(search("", "all", "active"), ["o5", "o4", "o1"]);
  assert.deepEqual(search("", "all", "unreviewed"), ["o2"]);
  assert.deepEqual(search("", "all", "unreviewed", "latest", [{ orderId: "o2", userId: "guest" }]), []);
  assert.deepEqual(search("", "pickup", "all", "largest"), ["o5", "o4", "o1", "o3"]);
  assert.deepEqual(search("", "all", "all", "oldest"), ids(orders));
  assert.deepEqual(ids(orders), ["o1", "o2", "o3", "o4", "o5"]);
});
test("paid lists use the server flag, include zero totals, and preserve explicit pickup exceptions", () => {
  const fixtures = [...orders, { ...first, id: "free", total: 0 }, { ...first, id: "paid-company", accountType: "company" },
    { ...first, id: "bogus", paid: false, total: 0, paymentStatus: "paid" },
    { ...first, id: "authorized", paid: false, paymentStatus: "authorized" },
    { ...orders[3], id: "expired-pickup", paymentStatus: "expired" }];
  assert.deepEqual(ids(personalOrders(fixtures, user.id)), ["o1", "o2", "free", "paid-company"]);
  assert.deepEqual(ids(visibility.paidPersonalOrders(fixtures)), ["o1", "o2", "free"]);
  assert.deepEqual(ids(visibility.pickupPaymentsDue(fixtures)), ["o4"]);
});

test("online, deferred and invoice payment labels stay distinct", () => {
  assert.deepEqual(orders.map(order => guestPayment(order, "en")), ["Paid", "Paid", "Payment failed", "Pay on pickup", "By invoice"]);
  assert.equal(guestPayment({ ...orders[4], invoiceSent: true }, "en"), "Invoice sent");
  for (const status of ["failed", "expired", "canceled", "authorized", "pending"]) {
    assert.match(guestPayment({ ...orders[2], paymentStatus: status }, "en"), /^Payment /);
  }
});

for (const lang of ["nl", "en", "ru"]) {
  test("guest account renders localized visit actions and private receipts in " + lang, () => {
    const imports = {
      "../providers": {
        useLang: () => ({ lang, t: translations[lang] }),
        useStore: () => ({ orders: [...orders, { ...first, userId: "other", orderNumber: 777 }], reviews, reservations, catalogStatus: "ready" }),
      },
      "../lib/useRestaurantClock": { useRestaurantClock: () => now },
      "../lib/reservationCalendar": {},
      "../lib/christmas": load("lib/christmas.ts"),
      "../lib/locale": locale,
      "./activity": activity,
      "./dashboard.module.css": { default: {} },
      "../lib/money": load("lib/money.ts"),
      "../lib/data": data,
      "../components/OrderTotals": { OrderTotals: () => null },
      "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
    };
    const { Visits } = load("account/Visits.tsx", imports);
    const { OrderHistory } = load("account/OrderHistory.tsx", imports);
    const visits = renderToStaticMarkup(React.createElement(Visits, { user }));
    const history = renderToStaticMarkup(React.createElement(OrderHistory, { userId: user.id }));
    const base = locale.PUBLIC_PATHS.reservations[lang];
    assert.ok(visits.indexOf("RSV-12") >= 0 && visits.indexOf("RSV-12") < visits.indexOf("RSV-11"));
    assert.ok(visits.includes(base + "#my-reservations") && visits.includes(base + "?guests=4"));
    assert.doesNotMatch(visits + history, /PRIVATE|RSV-1[56]|guests=9|ETG-777/);
    assert.ok(history.includes(locale.PUBLIC_PATHS.menu[lang]));
    assert.doesNotMatch(history, /ETG-60[345]|value="payment"/);
    assert.match(history, /ETG-60[12]/);
    assert.ok(history.includes({ nl: "Klaar voor afhalen", en: "Ready for pickup", ru: "Можно забрать" }[lang]));
    assert.equal(history.match(/aria-current="step"/g)?.length, 2);
    assert.match(history, /Café/);
  });
}

test("bootstrap order queries retain company invoices for staff reports, but reserve pickup exceptions for operations", async () => {
  const source = fs.readFileSync(path.join(__dirname, "../app/lib/serverStore.ts"), "utf8");
  const file = ts.createSourceFile("serverStore.ts", source, ts.ScriptTarget.Latest, true);
  const statement = file.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "loadOrders");
  assert.ok(statement);
  const calls = [];
  const sql = { query: async (query, params) => { calls.push({ query, params }); return []; } };
  const compiled = ts.transpileModule(statement.getText(file), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const loadOrders = new Function("sql", "amsterdamOrderSQL", compiled + "\nreturn loadOrders;")(sql, load("lib/amsterdamOrders.server.ts").amsterdamOrderSQL);
  assert.deepEqual(await loadOrders("account"), []);
  assert.deepEqual(await loadOrders(), []);
  assert.deepEqual(await loadOrders(undefined, true), []);
  assert.deepEqual(calls.map(call => call.params), [["account"], [false], [true]]);
  for (const call of calls) assert.match(call.query, /shop_location.*amsterdam/);
  assert.match(calls[0].query, /WHERE o.user_id = \$1 AND o.paid IS TRUE/);
  assert.match(calls[1].query, /o.paid IS TRUE OR o.account_type = 'company'/);
  assert.match(calls[1].query, /OR \(\$1::boolean AND to_jsonb\(o\)->>'payment_method' = 'pay_on_pickup'/);
  assert.match(calls[2].query, /pay_on_pickup/);
  assert.match(source, /loadOrders\(undefined, adminView === "operations"\)/);
  assert.match(source, /visitor_session_id = visitor_sessions.id/);
  assert.match(source, /FROM orders o WHERE o.user_id IS NULL AND o.paid IS TRUE/);
});
