/* eslint-disable @typescript-eslint/no-require-imports -- Exercise the same TypeScript functions as the form without a server or browser. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function load(file, imports = {}) {
  const source = fs.readFileSync(path.join(__dirname, "..", "app", file), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText;
  const exports = {};
  new Function("require", "exports", code)(name => imports[name] ?? require(name), exports);
  return exports;
}

const christmas = load("lib/christmas.ts");
const locale = load("lib/locale.ts");
const choices = load("reservations/bookingChoices.ts", {
  "../lib/christmas": christmas, "../lib/locale": locale,
  "../lib/openingHours": load("lib/openingHours.ts"),
});
const { arrivalTimes, regularDates, quickTimes, initialPartySize, guestCount, contactIssues } = choices;

test("Christmas party links carry the published party limit only with one explicit dinner date", () => {
  for (const day of christmas.CHRISTMAS_DATES) {
    for (let n = 1; n <= christmas.CHRISTMAS_MAX_GUESTS; n++) {
      assert.equal(initialPartySize(new URLSearchParams("kerst=" + day + "&guests=" + n)), n);
    }
    for (const query of ["guests=21", "guests=09", "guests=20&guests=2", "guests=10&kerst=" + day]) {
      assert.equal(initialPartySize(new URLSearchParams("kerst=" + day + "&" + query)), null);
    }
  }
  assert.equal(initialPartySize(new URLSearchParams("kerst=2026-12-26&guests=15")), null);
});

test("Ordinary table links allow exactly one digit from 1 through 8", () => {
  for (let n = 1; n <= 8; n++) {
    assert.equal(initialPartySize(new URLSearchParams("guests=" + n)), n);
  }
  for (const query of ["", "guests=", "guests=0", "guests=1&guests=2", "guests=9", "guests=2.5", "guests=2p", "guests=02", "guests=-4", "guests=+4"]) {
    assert.equal(initialPartySize(new URLSearchParams(query)), null);
  }
});

test("Regular dates skip Mondays, passed final arrival and both festive menus", () => {
  assert.deepEqual(regularDates(""), []);
  assert.equal(regularDates("2026-12-12T12:00", "2026-12-14")[0], "2026-12-15");
  assert.equal(regularDates("2026-12-12T12:00", "2026-12-24")[0], "2026-12-26");
  assert.equal(regularDates("2026-12-12T12:00", "2026-12-10")[0], "2026-12-12");
  assert.deepEqual(regularDates("2026-12-12T12:00"), ["2026-12-12", "2026-12-13", "2026-12-15"]);
  assert.deepEqual(regularDates("2026-12-23T21:30"), ["2026-12-26", "2026-12-27", "2026-12-29"]);
  assert.deepEqual(regularDates("2026-12-31T21:29"), ["2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.deepEqual(regularDates("2028-02-28T15:00"), ["2028-02-29", "2028-03-01", "2028-03-02"]);
});

test("Arrival options obey the Amsterdam clock and the configured hours", () => {
  const clock = "2026-12-23T19:00";
  for (const day of ["", "2026-12-22", "2026-12-28", "bad-date"]) assert.deepEqual(arrivalTimes(day, clock), []);
  assert.deepEqual(arrivalTimes("2026-12-24", clock, true), []);
  for (const day of christmas.CHRISTMAS_DATES) {
    const all = arrivalTimes(day, clock);
    assert.equal(all.length, 14);
    assert.equal(all[0], "15:00");
    assert.equal(all.at(-1), "21:30");
    assert.deepEqual(arrivalTimes(day, day + "T21:29"), ["21:30"]);
    assert.deepEqual(arrivalTimes(day, day + "T21:30"), []);
  }
});

test("Quick times remain ordered, unique and included in the full selector", () => {
  const day = "2026-12-25";
  const all = arrivalTimes(day, day + "T12:00");
  for (let i = 0; i <= all.length; i++) {
    const slots = all.slice(i);
    const quick = quickTimes(slots);
    assert.equal(quick.length, Math.min(4, slots.length));
    assert.deepEqual(quick, [...new Set(quick)].sort());
    assert.ok(quick.every(time => slots.includes(time)));
    assert.equal(quick[0], slots[0]);
  }
});

test("Localized guest counts cover singular, plurals and Russian teens", () => {
  assert.equal(guestCount("en", 1), "1 guest");
  assert.equal(guestCount("nl", 1), "1 gast");
  assert.equal(guestCount("nl", 8), "8 gasten");
  for (const [n, noun] of [[1, "гость"], [4, "гостя"], [12, "гостей"], [21, "гость"], [32, "гостя"], [40, "гостей"]]) {
    assert.equal(guestCount("ru", n), n + " " + noun);
  }
});

test("Correction hints match the stricter online phone format without applying it to ordinary tables", () => {
  for (const lang of ["nl", "en", "ru"]) {
    const bad = contactIssues(lang, "  ", "123", "test@x", true);
    assert.ok(bad.name && bad.phone && bad.email);
    assert.equal(contactIssues(lang, "Guest", "12345", "user@example.org", false).phone, "");
    assert.ok(contactIssues(lang, "Guest", "12345", "user@example.org", true).phone);
    assert.deepEqual(contactIssues(lang, "Guest", "+31 6 12345678", "user+test@example.org", true), { name: "", phone: "", email: "" });
  }
});

test("Review markup matches the chosen menu, party, amount and unavailability in all locales", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const { translations } = load("lib/translations.ts");
  for (const lang of ["nl", "en", "ru"]) {
    const { BookingReview } = load("reservations/BookingReview.tsx", {
      "../lib/christmas": christmas, "../lib/locale": locale, "./bookingChoices": choices,
      "../providers": { useLang: () => ({ lang, t: translations[lang] }) },
      "./reservations.module.css": { default: {} },
    });
    const markup = extra => renderToStaticMarkup(React.createElement(BookingReview, {
      date: "2026-12-25", formattedDate: "25 Dec", time: "19:30", guests: 3, occasion: "", unavailable: false, ...extra,
    }));
    const total = christmas.christmasEuro(3 * christmas.CHRISTMAS_PRICE_CENTS);
    assert.ok(markup({ plan: "pay" }).includes(christmas.CHRISTMAS_DRINK));
    assert.ok(markup({ plan: "pay" }).includes(total));
    assert.ok(markup({ plan: "later" }).includes(total));
    assert.ok(!markup({ plan: "later" }).includes(christmas.CHRISTMAS_DRINK));
    for (const props of [{}, { plan: "pay", guests: 0 }, { plan: "later", unavailable: true }]) {
      assert.ok(!markup(props).includes("€"));
    }
    assert.ok(markup({ occasion: "Family" }).includes("Family"));
    assert.ok(markup({}).includes("19:30 · Amsterdam"));
    assert.ok(markup({}).includes(guestCount(lang, 3)));
  }
});

test("The dinner week rolls over New Year and only offers future arrivals", () => {
  const local = "2026-12-30T21:15";
  const week = choices.dinnerWeek(local);
  assert.equal(week.length, 7);
  assert.equal(week[6].date, "2027-01-05");
  assert.deepEqual(week[0].times, ["21:30"]);
  assert.deepEqual(week[5].times, []);
  assert.ok(week[5].closed);
  assert.deepEqual(choices.dinnerWeek(""), []);
  assert.deepEqual(choices.dinnerWeek("2026-12-30T21:30")[0].times, []);
});

test("Planner links reject elapsed dates, repeated values and attempts to bypass the Christmas path", () => {
  const local = "2026-12-22T21:30";
  const check = query => choices.initialVisit(new URLSearchParams(query), local);
  assert.equal(check("visit=2026-12-23&guests=3"), "2026-12-23");
  assert.equal(check("visit=2026-12-27"), "2026-12-27");
  for (const date of ["22", "24", "25", "28", "29", "40", "23&visit=2026-12-23", "23&kerst=2026-12-24"]) {
    assert.equal(check("visit=2026-12-" + date), null);
  }
  assert.equal(check("visit=bad-date"), null);
});

test("The weekly day picker uses civil days through both Amsterdam clock changes", () => {
  for (const sunday of ["2026-03-29", "2026-10-25"]) {
    const week = choices.dinnerWeek(sunday + "T02:10");
    assert.equal(week[0].date, sunday);
    assert.ok(week[1].closed);
    assert.equal(new Set(week.map(day => day.date)).size, 7);
    assert.equal(week[0].times[0], "15:00");
    assert.equal(week[0].times.at(-1), "21:30");
  }
});
