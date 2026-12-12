/* eslint-disable @typescript-eslint/no-require-imports -- Isolated TypeScript tests with synthetic admin data. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

function load(file, imports = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, "..", "app", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  new Function("require", "exports", code)(name => Object.hasOwn(imports, name) ? imports[name] : require(name), exports);
  return exports;
}

const christmas = load("lib/christmas.ts");
const admin = load("admin/adminReservations.ts", { "../lib/christmas": christmas, "../lib/data": { SITE_ID: "tandoor" } });
const [eve, day] = christmas.CHRISTMAS_DATES;
const base = { site: "tandoor", date: eve, time: "17:00", status: "confirmed", guests: 2, occasion: christmas.CHRISTMAS_OCCASION };
const rows = [
  { ...base, id: "later", guests: 4, time: "19:00", occasion: christmas.CHRISTMAS_LATER_OCCASION },
  { ...base, id: "online" },
  { ...base, id: "manual", guests: 3, occasion: "birthday", status: "pending" },
  { ...base, id: "arrived", date: day, status: "arrived" },
  { ...base, id: "other-site", site: "themaison", guests: 21 },
  { ...base, id: "ordinary", date: "2026-12-23", occasion: undefined },
  ...["cancelled", "declined", "no_show"].map(status => ({ ...base, id: status, status })),
];

test("Christmas stats distinguish active guests, pending tables and payment options by evening and site", () => {
  assert.deepEqual(admin.christmasTotals(rows), [
    { day: eve, bookings: 3, guests: 9, online: 2, later: 4, other: 3, pending: 1 },
    { day, bookings: 1, guests: 2, online: 2, later: 0, other: 0, pending: 0 },
  ]);
  assert.deepEqual(admin.christmasTotals([]).map(item => item.guests), [0, 0]);
});

test("Evening filters are chronological and keep inactive history separate from service", () => {
  const ids = (group, day) => admin.filterReservations(rows, { group, day }, eve).map(row => row.id);
  assert.deepEqual(ids("active", eve), ["online", "manual", "later"]);
  assert.deepEqual(ids("online"), ["online", "arrived"]);
  assert.deepEqual(ids("later", eve), ["later"]);
  assert.deepEqual(ids("other"), ["manual"]);
  assert.deepEqual(ids("pending"), ["manual"]);
  assert.deepEqual(ids("inactive"), ["cancelled", "declined", "no_show"]);
  assert.deepEqual(ids("later", day), []);
  assert.equal(admin.filterReservations(rows, "all", eve).length, rows.length);
  assert.deepEqual(admin.filterReservations(rows, "upcoming", eve).map(row => row.id), ["online", "manual", "other-site", "later"]);
  assert.equal(rows[0].id, "later");
});

test("Availability reflects the server count, including zero, with unknown on bad responses", () => {
  const response = { available: { [eve]: 61, [day]: 0 } };
  assert.equal(admin.availableSeats(response, eve), 61);
  assert.equal(admin.availableSeats(response, day), 0);
  for (const data of [null, {}, ...[-1, 1.5, "12", null].map(value => ({ available: { [eve]: value } }))]) {
    assert.equal(admin.availableSeats(data, eve), null);
  }
});

test("Calendar moves one month across year and daylight saving boundaries", () => {
  assert.equal(admin.shiftReservationMonth("2026-12", 1), "2027-01");
  assert.equal(admin.shiftReservationMonth("2027-01", -1), "2026-12");
  assert.equal(admin.shiftReservationMonth("2026-03", 1), "2026-04");
  assert.equal(admin.shiftReservationMonth("2026-11", -1), "2026-10");
});

test("Dutch and English panel render both evenings with the selected day and option, including archived view", () => {
  for (const lang of ["nl", "en"]) {
    let reservations = rows;
    const { AdminChristmas } = load("admin/AdminChristmas.tsx", {
      "../lib/christmas": christmas,
      "./adminReservations": admin,
      "./admin.module.css": { default: {} },
      "../providers": { useLang: () => ({ lang }), useStore: () => ({ reservations, dataUpdatedAt: 1 }) },
    });
    const panel = today => renderToStaticMarkup(React.createElement(AdminChristmas, { today, filter: { day, group: "later" } }));
    const html = panel(eve);
    assert.ok(html.includes(eve) && html.includes(day));
    assert.match(html, /aria-pressed="true"/);
    assert.match(html, /value="later" selected=""/);
    const availability = lang === "nl" ? "Vrije plaatsen" : "Free seats";
    assert.ok(html.includes(availability));
    assert.ok(!panel("2026-12-26").includes(availability));
    const warning = lang === "nl" ? "Meer dan 100 gasten" : "Over 100 guests";
    reservations = Array.from({ length: 5 }, () => ({ ...base, guests: 20 }));
    assert.ok(!panel(eve).includes(warning));
    reservations = [...reservations, base];
    assert.ok(panel(eve).includes(warning));
  }
});
