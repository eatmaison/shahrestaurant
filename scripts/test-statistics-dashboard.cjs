/* eslint-disable @typescript-eslint/no-require-imports -- Offline synthetic fixtures for the real TypeScript aggregations. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  new Function("exports", "require", outputText)(result, name => {
    assert.match(name, /^\.\.?\//);
    return load(path.resolve(path.dirname(file), name + ".ts"));
  });
  return result;
}
const { prepareStatistics, comparisonWindow, quickRange, statisticsForRange, groupDays, totals, itemPerformance, trendPoints } =
  load(path.resolve(__dirname, "../app/admin/statistics.ts"));
const now = Date.parse("2026-12-12T12:15:40.500Z");
function order(id, date, total, extra = {}) {
  return { id, createdAt: Date.parse(date), total, paid: true, accountType: "personal", fulfillment: "delivery", items: [], ...extra };
}
const item = { productId: "A", name: "Naam", price: 4.1, qty: 1, category: "Bread", brand: "tandoor" };
const fixture = [
  order("older", "2026-12-09T12:00Z", 50),
  order("before", "2026-12-10T22:59Z", 11.55),
  order("start", "2026-12-10T23:00Z", 0.1, { items: [item] }),
  order("evening", "2026-12-11T19:00Z", 0.2, { fulfillment: "pickup" }),
  order("unpaid", "2026-12-11T21:00Z", 15, { paid: false, accountType: "company", invoiceSent: true }),
  order("company", "2026-12-12T09:00Z", 1.99, { paid: false, accountType: "company" }),
  order("excluded", "2026-12-12T10:00Z", 99, { paid: false }),
  order("cutoff", "2026-12-12T12:15:40.500Z", 0),
];
const dates = (startDate, endDate) => ({ preset: "date", startDate, endDate });
const window = dates("2026-12-11", "2026-12-12");
const run = (range = window, rows = fixture, at = now) => statisticsForRange(prepareStatistics(rows, at), range, at, "previous");

test("window includes Amsterdam midnight and snapshot, with integer-cent totals", () => {
  const { current, daily, activeDays, prior, byHour, channels } = run();
  assert.deepEqual(current, { paid: 0.3, unpaid: 16.99, invoiced: 15, toInvoice: 1.99, value: 17.29, count: 5, paidOrders: 3, excluded: 1, median: 0.2, average: 17.29 / 5 });
  assert.equal(prior.value, 50, "late orders on the comparison date are excluded");
  assert.equal(activeDays, 2);
  assert.deepEqual(daily.map(d => d.revenue), [15.3, 1.99]);
  assert.equal(byHour[0].count, 1);
  assert.equal(channels[0][1].count, 4);
  assert.equal(channels[1][1].cents, 20);
  assert.equal(totals(fixture.slice(2, 4)).median, 0.15);
});

test("incomplete, reversed, impossible, ancient or future ranges have no result", () => {
  for (const range of [dates("", "2026-12-01"), dates("2026-12-02", "2026-12-01"), dates("2026-02-29", "2026-03-01"),
    dates("1200-03-14", "2026-12-01"), dates("2026-12-12", "2026-12-13")]) assert.equal(run(range), undefined);
  const empty = run({ preset: "all" }, []);
  assert.equal(empty.daily.length, 0);
  assert.equal(empty.current.average, undefined);
  assert.equal(empty.current.median, undefined);
  assert.equal(empty.prior, undefined);
});

test("shortcuts use the Amsterdam date and cross calendar years", () => {
  const jan = Date.parse("2026-12-31T23:15Z");
  assert.deepEqual(quickRange("month", jan), dates("2027-01-01", "2027-01-01"));
  assert.deepEqual(quickRange("year", now), dates("2026-01-01", "2026-12-12"));
  assert.deepEqual(quickRange("completeWeek", jan), dates("2026-12-25", "2026-12-31"));
  assert.deepEqual(quickRange("yesterday", jan), dates("2026-12-31", "2026-12-31"));
});

test("compare through the same wall clock in Amsterdam after a DST change", () => {
  const stamp = Date.parse("2026-03-29T13:03:17.650Z");
  const prior = comparisonWindow({ preset: "today" }, stamp, "previous");
  assert.equal(prior.until, "15:03");
  assert.equal(prior.matches(Date.parse("2026-03-28T14:03:17.650Z")), true);
  assert.equal(prior.matches(Date.parse("2026-03-28T14:03:17.651Z")), false);
  assert.equal(prior.matches(Date.parse("2026-03-27T23:00Z")), true);
  const weekday = comparisonWindow({ preset: "30d" }, now, "weekday");
  assert.equal(weekday.startDate, "2026-10-09");
  assert.equal(weekday.endDate, "2026-11-07");
  const historic = comparisonWindow(dates("2026-11-01", "2026-11-02"), now, "previous");
  assert.equal(historic.until, undefined);
  assert.equal(historic.matches(Date.parse("2026-10-31T22:59Z")), true);
});

test("23 and 25 hour days retain both local borders and repeated clock hours", () => {
  const spring = run(dates("2026-03-29", "2026-03-29"), ["2026-03-28T23:00Z", "2026-03-29T21:59Z", "2026-03-29T22:00Z"].map((ts, i) => order(String(i), ts, 1)));
  assert.equal(spring.current.count, 2);
  const autumn = run(dates("2026-10-25", "2026-10-25"), ["2026-10-24T22:00Z", "2026-10-25T00:30Z", "2026-10-25T01:30Z", "2026-10-25T22:59Z", "2026-10-25T23:00Z"].map((ts, i) => order(String(i), ts, 1)));
  assert.equal(autumn.current.count, 4);
  assert.equal(autumn.byHour[2].count, 2);
});

test("unusable dates and amounts, duplicates, conflicts, future rows and broken lines are audited without mutation", () => {
  const data = Object.freeze([fixture[0], { ...fixture[0], total: 25 }, { ...fixture[1], createdAt: -1 }, { ...fixture[2], total: NaN },
    { ...fixture[3], paymentStatus: "failed" }, { ...fixture[4], paymentStatus: "paid" }, { ...fixture[5], createdAt: now + 1 },
    { ...fixture[6], id: "", items: [item, { ...item, qty: -1 }, { ...item, price: Infinity }] }]);
  const { clean, audit, firstDate } = prepareStatistics(data, now);
  assert.equal(clean.length, 2);
  assert.equal(clean[1].items.length, 1);
  assert.equal(data.at(-1).items.length, 3);
  assert.equal(clean[0].total, 25);
  assert.equal(firstDate, "2026-12-09");
  assert.deepEqual(audit, { duplicates: 1, invalidDates: 1, invalidAmounts: 1, conflictingPayments: 2, future: 1, missingId: 1, noItems: 5, invalidItems: 2 });
});

test("week and month buckets clip to actual dates and preserve zero days and cent totals", () => {
  const { daily, weekdays } = run(dates("2026-11-29", "2026-12-12"));
  const weeks = groupDays(daily, "week"), months = groupDays(daily, "month");
  assert.deepEqual(weeks.map(d => [d.date, d.end]), [["2026-11-29", "2026-11-29"], ["2026-11-30", "2026-12-06"], ["2026-12-07", "2026-12-12"]]);
  assert.deepEqual(months.map(m => m.revenue), [0, 78.84]);
  assert.equal(weekdays.reduce((a, d) => a + d.days, 0), 3);
  assert.equal(weekdays[5].days, 0);
  assert.equal(trendPoints(weeks, "revenue", false).at(-1).orders, 7);
  assert.equal(trendPoints(weeks, "paid", false).at(-1).orders, 5);
  assert.equal(trendPoints(weeks, "unpaid", false).at(-1).orders, 2);
  assert.equal(trendPoints(daily, "paid", true).at(-1).revenue, 61.85);
});

test("product units, basket counts and Shah totals distinguish repeated products and mixed-brand baskets", () => {
  const first = { ...fixture[0], items: [item, { ...item, qty: 2 }, { ...item, productId: "other", price: 9, brand: "elsewhere" }] };
  const last = { ...fixture[1], items: [{ ...item, category: "", name: "Naan" }] };
  const data = itemPerformance([last, first], [{ id: "A", category: "Current" }], "tandoor", true);
  assert.equal(data.gross, 16.4);
  assert.equal(data.shahGross, 16.4);
  assert.equal(data.products[0].quantity, 4);
  assert.equal(data.products[0].baskets, 2);
  assert.equal(data.products[0].name, "Naan");
  assert.equal(data.mixed, 1);
  assert.equal(data.fallback, 1);
  assert.deepEqual(data.categories, [{ name: "Bread", gross: 12.3 }, { name: "Current", gross: 4.1 }]);
  assert.equal(itemPerformance([last, first], [], "tandoor", false).gross, 25.4);
});
