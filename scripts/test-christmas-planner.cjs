/* eslint-disable @typescript-eslint/no-require-imports -- isolated server rendering without a running site */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");
const root = path.join(__dirname, "..");
globalThis.fetch = () => { throw new Error("Network requests are forbidden."); };

function load(name, deps = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path.join(root, "app", name), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const result = {};
  new Function("require", "exports", outputText)(id => {
    if (id.endsWith("/ShahArrow")) return load("components/ShahArrow.tsx");
    if (id === "react-icons/fi") return require(id);
    if (id === "react" || id === "react/jsx-runtime") return require(id);
    if (id.endsWith(".module.css")) return { default: {} };
    if (Object.hasOwn(deps, id)) return deps[id];
    throw new Error("Unmapped dependency " + id);
  }, result);
  return result;
}

const christmas = load("lib/christmas.ts");
const locale = load("lib/locale.ts");
const clock = load("lib/restaurantClock.ts");
const festive = load("lib/festive.ts", { "./christmas": christmas, "./restaurantClock": clock });
const imports = {
  "../lib/christmas": christmas, "../lib/festive": festive, "../lib/locale": locale,
  "../lib/restaurantClock": clock,
  "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
};
const calendar = load("components/ChristmasDates.tsx", imports);
const planner = load("kerstdiner-amsterdam/DinnerPlanner.tsx", {
  ...imports, "../components/ChristmasDates": calendar,
});
const { initialPartySize } = load("reservations/bookingChoices.ts", {
  ...imports, "../lib/openingHours": load("lib/openingHours.ts"),
});
const links = html => [...html.matchAll(/href="([^"]+\?kerst=[^"]+)"/g)].map(m => m[1].replaceAll("&amp;", "&"));
let pages = 0, bookings = 0;
for (const lang of locale.SITE_LOCALES) {
  const path = locale.PUBLIC_PATHS.reservations[lang];
  for (const [time, days] of [
    ["2026-12-23T12:00", ["2026-12-24", "2026-12-25"]],
    ["2026-12-24T21:29", ["2026-12-24", "2026-12-25"]],
    ["2026-12-24T21:30", ["2026-12-25"]],
    ["2026-12-25T21:30", []],
    ["2027-01-03T11:00", []],
  ]) {
    const html = renderToStaticMarkup(React.createElement(planner.DinnerPlanner, {
      lang, initialTime: time, gallery: "gallery", example: "example", address: "example address",
    }));
    assert.deepEqual(links(html), days.map(day => path + "?kerst=" + day));
    assert.equal(html.includes("Christmas Cocktail"), Boolean(days.length));
    assert.equal(html.includes('id="christmas-guests"'), Boolean(days.length));
    assert.ok(html.includes("gallery"));
    if (days.length) {
      assert.equal((html.match(/<option /g) || []).length, christmas.CHRISTMAS_MAX_GUESTS);
      assert.equal((html.match(/<summary>/g) || []).length, 4);
      assert.equal((html.match(/<strong>[^<]*90[^<]*<\/strong>/g) || []).length, 3);
      assert.ok(html.includes("aria-live=\"polite\""));
      assert.ok(html.includes("tel:+31203412995"));
      assert.ok(html.includes("mailto:info@shahrestaurant.nl?"));
    } else {
      assert.ok(html.includes('href="' + path + '"'));
      assert.ok(!html.includes("<output") && !html.includes("€"));
    }
    pages++;
  }
  for (const guests of [undefined, -1, 0, 1.5, 21, ...Array.from({ length: 20 }, (_, i) => i + 1)]) {
    const html = renderToStaticMarkup(React.createElement(calendar.ChristmasDates, {
      lang, dates: christmas.CHRISTMAS_DATES, guests,
    }));
    const urls = links(html);
    assert.equal(urls.length, 2);
    urls.forEach((href, i) => {
      const expected = Number.isInteger(guests) && guests >= 1 && guests <= 20 ? guests : null;
      assert.equal(href, path + "?kerst=" + christmas.CHRISTMAS_DATES[i] + (expected ? "&guests=" + expected : ""));
      assert.equal(initialPartySize(new URLSearchParams(href.split("?")[1])), expected);
      bookings++;
    });
  }
}
console.log("Christmas planner offline checks passed", { pages, bookings, network: 0 });
