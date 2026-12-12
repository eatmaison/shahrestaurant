/* eslint-disable @typescript-eslint/no-require-imports -- Offline synthetic observations only. */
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
const { acquisitionSnapshot, initialFilters, selectAcquisition, rankAcquisition } = load(path.resolve(__dirname, "../app/admin/acquisition.ts"));
const at = Date.parse("2026-12-12T13:00:00Z");
const hour = 3600000, day = 24 * hour;
const google = { kind: "search", label: "Google", referrerHost: "www.google.nl" };
const campaign = { kind: "campaign", label: "google", medium: "email", campaign: "kerst", referrerHost: "google.nl" };
const social = { kind: "social", label: "Instagram", referrerHost: "l.instagram.com" };
function visitor(source = google, lastPath = "/", info = {}, extra = {}) {
  return { kind: "guest", name: "Sensitive Name", id: "private_id", email: "private@example.invalid",
    visitCount: 12345, orderCount: 789, tandoorReservationCount: 44,
    observation: { source, classification: "interaction-reported", firstObservedAt: at - hour, lastObservedAt: at, lastPath, ...info },
    ...extra };
}
const report = (rows, changes = {}, stamp = at) => selectAcquisition(acquisitionSnapshot(rows, stamp), { ...initialFilters, ...changes });
const rank = (rows, dimension, sort = "volume", changes) => rankAcquisition(report(rows, changes).selected, dimension, sort);
const fixture = [
  visitor(google, "/reserveren"),
  visitor(google, "/ru/christmas-dinner-amsterdam", {}, { kind: "user" }),
  visitor({ referrerHost: "www.bing.com" }, "/en/menu", { classification: "unknown" }),
  visitor(campaign, "/kerstdiner-amsterdam"),
  visitor(social, "/en/events/birthdays"),
  visitor({ kind: "unknown", label: "Google" }, "/ru/reservations", { classification: "unknown" }),
  visitor({ referrerHost: "example.invalid" }, "/en"),
  visitor(google, "/en/reservations", { classification: "possible-automation" }),
];

test("all counts describe browser contexts, independently of personal fields, orders and reservations", () => {
  const source = [visitor(), visitor(google, "/", {}, { recordKind: "order-history" }), visitor(google, "/", {}, { role: "admin" }), { kind: "user" }];
  const data = acquisitionSnapshot(source, at);
  assert.equal(data.contexts.length, 1);
  assert.doesNotMatch(JSON.stringify(data), /Sensitive|private|@|visitCount|orderCount|tandoorReservationCount|identity|sessionId|email/);
  assert.equal(report(source).totals.reservation, 0);
  assert.equal(source[0].name, "Sensitive Name");
});

test("Google referrals require a recognized host and are kept separate from tagged links", () => {
  const rows = [...fixture, visitor({ kind: "search", label: "Google", referrerHost: "google.com.example.invalid" })];
  const result = report(rows);
  assert.equal(result.totals.search, 3);
  assert.equal(result.totals.google, 2);
  assert.equal(result.totals.unknown, 1);
  assert.equal(report(rows, { engine: "Google" }).totals.count, 2);
  assert.equal(report(rows, { channel: "campaign" }).totals.count, 1);
  assert.equal(report(rows, { channel: "referral" }).totals.count, 2);
  assert.deepEqual(rank(rows, "search").ranked.map(x => x.key), ["Google", "Bing"]);
  assert.deepEqual(rank(rows, "social").ranked.map(x => x.key), ["Instagram"]);
});

test("reported interactions, unknown signals and possible bots never become proof of a person", () => {
  const { totals, excludedAutomation } = report(fixture);
  assert.equal(totals.count, 7);
  assert.equal(excludedAutomation, 1);
  assert.equal(totals.interaction, 5);
  assert.equal(totals.automation, 0);
  assert.equal(report(fixture, { signal: "all" }).totals.automation, 1);
  assert.equal(report(fixture, { signal: "possible-automation" }).totals.count, 1);
  assert.equal(report(fixture, { signal: "unknown" }).totals.count, 2);
  assert.equal(report(fixture, { signal: "interaction-reported" }).totals.count, 5);
});

test("last public route and language remain distinct from first source and from booking completions", () => {
  assert.equal(report(fixture, { section: "christmas" }).totals.count, 2);
  assert.equal(report(fixture, { section: "reservations" }).totals.count, 2);
  assert.equal(report(fixture, { section: "events" }).totals.count, 1);
  assert.equal(report(fixture, { section: "menu", language: "en" }).totals.count, 1);
  assert.equal(report(fixture, { audience: "user", language: "ru", channel: "search" }).totals.christmas, 1);
  assert.equal(report(fixture, { audience: "guest", language: "ru" }).totals.christmas, 0);
  assert.equal(rank(fixture, "page").total, 7);
  assert.equal(rank(fixture, "language").ranked.reduce((n, item) => n + item.count, 0), 7);
  assert.equal(rank(fixture, "channel", "christmas").ranked[0].christmas, 1);
});

test("private, query-bearing, offsite and unknown paths never enter the aggregate or its links", () => {
  const paths = ["/admin", "/reserveren?private=value", "//example.invalid", "/account", "/pay", "/en/menu#token", "/future-page"];
  const rows = paths.map(p => visitor(google, p));
  const snapshot = acquisitionSnapshot(rows, at);
  assert.equal(snapshot.hiddenPaths, paths.length);
  assert.equal(rank(rows, "page").total, 0);
  assert.equal(report(rows, { section: "other" }).totals.count, paths.length);
  for (const raw of paths) assert.ok(!JSON.stringify(snapshot).includes(raw));
});

test("invalid dates, future activity and stale observations are excluded", () => {
  const snapshot = acquisitionSnapshot([visitor(), ...[
    { firstObservedAt: NaN }, { lastObservedAt: Infinity }, { firstObservedAt: -1 }, { lastObservedAt: at - day },
    { lastObservedAt: at + 1 }, { firstObservedAt: at - 30 * day },
  ].map(info => visitor(google, "/", info))], at);
  assert.equal(snapshot.invalidDates, 5);
  assert.equal(snapshot.expired, 1);
  assert.equal(snapshot.contexts.length, 1);
});

test("first and latest observation windows resolve Amsterdam midnight and a rolling 24-hour boundary", () => {
  const rows = [visitor(google, "/", { firstObservedAt: at - 25 * hour, lastObservedAt: at - hour }),
    visitor(google, "/", { firstObservedAt: at - day, lastObservedAt: at - day }),
    visitor(google, "/", { firstObservedAt: Date.parse("2026-12-11T23:00Z"), lastObservedAt: at - hour })];
  assert.equal(report(rows).totals.count, 2);
  assert.equal(report(rows, { basis: "first" }).totals.count, 1);
  assert.equal(report(rows, { basis: "first", period: "today" }).totals.count, 1);
  assert.equal(report(rows, { basis: "last", period: "today" }).totals.count, 2);
  assert.equal(report(rows, { basis: "first", period: "retained" }).totals.count, 3);
});

test("the day strip preserves empty days, handles DST and keeps other days when focusing one date", () => {
  const stamp = Date.parse("2026-10-25T22:30Z");
  const rows = ["2026-10-25T00:15Z", "2026-10-25T01:15Z", "2026-10-21T11:00Z"].map(ts => visitor(google, "/", { firstObservedAt: Date.parse(ts), lastObservedAt: Date.parse(ts) }));
  const result = report(rows, { period: "7d", date: "2026-10-25" }, stamp);
  assert.deepEqual(result.days.map(x => x.count), [0, 0, 1, 0, 0, 0, 2]);
  assert.equal(result.totals.search, 2);
  assert.equal(report(rows, { period: "7d", date: "2026-01-01" }, stamp).activeDate, "");
  assert.equal(report(rows, { period: "24h" }, stamp).days.length, 1);
});

test("referral names and campaign tags are sanitized, pooled below three, and re-pooled after filtering", () => {
  const referral = visitor({ referrerHost: "WWW.Example.invalid" });
  assert.equal(rank([referral, referral], "referral").ranked[0].key, "");
  assert.equal(rank([referral, referral, referral], "referral").ranked[0].key, "example.invalid");
  const tag = visitor(campaign), rows = [tag, tag, visitor(campaign, "/en/menu")];
  assert.equal(rank(rows, "source").ranked[0].key, "google");
  assert.equal(rank(rows, "medium").ranked[0].key, "email");
  assert.equal(rank(rows, "campaign").ranked[0].key, "kerst");
  assert.equal(rank(rows, "campaign", "volume", { section: "menu" }).ranked[0].key, "");
  const sensitive = visitor({ ...campaign, campaign: "person123456789" });
  assert.equal(rank([sensitive, sensitive, sensitive], "campaign").ranked[0].key, "");
  const malformed = visitor({ ...campaign, campaign: "name@example.invalid", medium: "user?query" });
  assert.equal(rank([malformed], "campaign").total, 0);
  assert.equal(report([malformed]).totals.partialTag, 1);
});

test("channel ranking respects the selected criterion with stable ties and exact denominators", () => {
  const rows = [visitor(google), visitor(google), visitor(campaign, "/reserveren"), visitor(social, "/kerstdiner-amsterdam")];
  const first = key => rank(rows, "channel", key).ranked[0].key;
  assert.equal(first("volume"), "search");
  assert.equal(first("name"), "campaign");
  assert.equal(first("reservation"), "campaign");
  assert.equal(first("christmas"), "social");
  assert.equal(first("interaction"), "search");
  assert.equal(rank(rows, "channel").total, 4);
  assert.equal(rank(rows, "referral").total, 0);
  assert.equal(rank([], "channel").ranked.length, 0);
});
