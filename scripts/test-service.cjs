/* eslint-disable @typescript-eslint/no-require-imports -- Synthetic reservation fixtures, no API or database. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { modules: base, source, fixtures: overview } = require("./test-overview.cjs");
const modules = {
  ...base, "./serviceModel": "admin/serviceModel.ts", "./ServiceCalendar": "admin/ServiceCalendar.tsx",
  "./CopyValue": "admin/CopyValue.tsx", "./AdminPagination": "admin/AdminPagination.tsx",
  "./ServiceCard": "admin/ServiceCard.tsx", "./ServicePrint": "admin/ServicePrint.tsx",
  "./AdminChristmas": "admin/AdminChristmas.tsx", "./ServiceDesk": "admin/ServiceDesk.tsx",
};

function fixtures() {
  const state = overview();
  state.reservations = state.reservations.map((row, i) => ({
    ...row, guestName: i === 1 ? "Élodie Test" : "Demo Guest " + (i + 1), phone: "+31 20 000 00 " + String(i).padStart(2, "0"),
    email: "example" + i + "@example.invalid", createdAt: row.createdAt + i * 1000,
  }));
  return state;
}
module.exports = { modules, source, fixtures };

if (require.main === module) {
  const registry = { "../lib/data": { SITE_ID: "tandoor" } };
  for (const [name, file] of Object.entries(modules)) {
    if (!file.endsWith(".ts")) continue;
    const exports = {};
    new Function("require", "exports", source(file))(key => registry[key] ?? registry["../lib/" + key.slice(2)] ?? require(key), exports);
    registry[name] = exports;
  }
  const { emptySearch, searchBookings, searchError, attendance, arrivalBands, calendarGrid, printableRows } = registry["./serviceModel"];
  const { reservations } = fixtures();
  const search = patch => searchBookings(reservations, { ...emptySearch, ...patch });
  const ids = patch => search(patch).map(row => row.reservationNumber);
  const scope = { date: "2026-12-24", site: "tandoor" };
  const day = search(scope);
  test("Guest lookup handles accent folding, reversed words, note phrases and email", () => {
    assert.deepEqual(ids({ query: " TEST   elodie " }), [502]);
    assert.deepEqual(ids({ query: "private NOTE" }), [503]);
    assert.deepEqual(ids({ query: "example1@example.invalid" }), [502]);
  });
  test("Local phone search works across punctuation and exact references avoid partial matches", () => {
    assert.deepEqual(ids({ query: "+31 (20) 000-00 01" }), [502]);
    assert.deepEqual(ids({ query: "020 000 00 01" }), [502]);
    assert.deepEqual(ids({ query: "rsv-502" }), [502]);
    assert.deepEqual(ids({ query: "#502" }), [502]);
    assert.deepEqual(ids({ query: "RSV-50" }), []);
  });
  test("Date, site, status and staff-note filters compose", () => {
    assert.deepEqual(ids({ ...scope, status: "active", notes: true }), [503]);
    assert.deepEqual(ids({ ...scope, status: "no_show" }), [508]);
    assert.deepEqual(ids({ site: "themaison" }), [511]);
    assert.deepEqual(ids({ ...scope, status: "cancelled" }), [510]);
  });
  test("Inclusive time and size boundaries omit smaller and larger parties", () => {
    assert.deepEqual(ids({ ...scope, from: "17:30", to: "18:00", minimum: "4", maximum: "5" }), [503, 504, 507]);
    assert.equal(searchError({ ...emptySearch, from: "19:00", to: "18:00" }), "time");
    for (const minimum of ["-1", "1.5", "6"]) assert.equal(searchError({ ...emptySearch, minimum, maximum: "5" }), "size");
  });
  test("All sort orders have predictable results and leave input arrays intact", () => {
    assert.equal(ids({ ...scope, sort: "recent" })[0], 517);
    assert.equal(ids({ ...scope, sort: "largest", status: "active" })[0], 506);
    assert.equal(ids({ ...scope, sort: "reverse" })[0], 517);
    assert.equal(ids({ ...scope, sort: "name" })[0], 501);
    assert.equal(ids(scope)[0], 501);
    assert.equal(reservations[0].reservationNumber, 501);
  });
  test("Statistics exclude inactive guests and keep pending guests outside booked totals", () => {
    assert.deepEqual(attendance(day), { booked: 29, pending: 4, active: 9, inactive: 3, notes: 1, largest: 6 });
  });
  test("Half-hour slots span 00 to 29 or 30 to 59 and separate tentative quantities", () => {
    const rows = ["17:29", "17:30", "17:59", "18:00"].map(time => ({...day[0], time}));
    assert.deepEqual(arrivalBands(rows).map(band => [band.from, band.to, band.active]), [["17:00","17:29",1],["17:30","17:59",2],["18:00","18:29",1]]);
    const six = arrivalBands(day).find(band => band.from === "18:00");
    assert.equal(six.pending, 4);
    assert.equal(six.booked, 4);
  });
  test("Monday-first monthly layout handles leap years and cancelled groups", () => {
    const grid = calendarGrid(reservations, "2026-12");
    assert.equal(grid.offset, 1);
    assert.equal(grid.days[23].booked, 39);
    assert.equal(grid.days[23].inactive, 3);
    assert.equal(grid.days[23].pending, 4);
    assert.equal(calendarGrid([], "2028-02").days.length, 29);
    assert.equal(calendarGrid([], "2026-11").offset, 6);
  });
  test("Print data excludes inactive and private data, includes reference, meal, status, note flag and site", () => {
    const rows = printableRows(day.slice().reverse(), false);
    assert.equal(rows.length, 9);
    assert.equal(rows[0][3], "RSV-501");
    assert.deepEqual(rows[2].slice(5), ["Confirmed","Cocktail","Check"]);
    assert.equal(rows[3][6], "Pay later");
    assert.doesNotMatch(JSON.stringify(rows), /Private note|Guest|example|000 00|Élodie|RSV-508|RSV-509|RSV-510/i);
  });
}
