/* eslint-disable @typescript-eslint/no-require-imports -- local Chrome check with synthetic data. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const port = process.argv[2] || "3362";
assert.match(port, /^\d{1,5}$/);
const base = "http://127.0.0.1:" + port;
const routes = [["nl", "/", "/reserveren", "/menukaart"], ["en", "/en", "/en/reservations", "/en/menu"], ["ru", "/ru", "/ru/reservations", "/ru/menu"]];
const products = Array.from({ length: 10 }, (_, n) => ({
  id: "idea-" + n, name: "Sample " + n, category: "Curries", brand: "tandoor", price: 5.29 + n,
  ingredients: ["Crème", n === 7 ? "Paprika" : "Cumin"], description: "Test dish " + n,
}));
const capture = async (page, name) => {
  if (!process.env.SHAH_TEST_SHOTS) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path: ".next-review-browser/" + name + ".jpg", quality: 87, animations: "disabled", scale: "css"});
};
async function align(locator) {
  await locator.evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await locator.page().waitForTimeout(300);
}
async function check(browser, [lang, home, booking, menu], width) {
  const page = await browser.newPage({
    viewport: {width, height: width < 500 ? 905 : 940}, isMobile: width < 500, hasTouch: width < 500,
    reducedMotion: "reduce", serviceWorkers: "block",
  });
  const errors = [];
  const ctx = page.context();
  await ctx.addCookies([{name:"shah_notice_ack_v1", value:"1", url:base}]);
  await page.clock.setFixedTime(new Date("2026-12-22T14:15:00Z"));
  page.setDefaultTimeout(9000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base) return route.abort();
    if (req.method() !== "GET") {
      if (/reservations|checkout|campaign/.test(url.pathname)) errors.push("Write to " + url.pathname);
      return route.abort();
    }
    if (url.pathname === "/api/bootstrap") return route.fulfill({ json: { products, brands: [], reviews: [], reservations: [] } });
    if (url.pathname === "/api/christmas/checkout") return route.fulfill({json:{available:{"2026-12-24":80,"2026-12-25":40}}});
    if (url.pathname.startsWith("/api/")) return route.fulfill({json:{}});
    return route.continue();
  });
  try {
    await page.goto(base + home + "#table", { timeout: 60000 });
    const table = page.locator("#table"), week = table.locator("#dining-week");
    await page.locator('option[value="2026-12-28"]').first().waitFor({state:"attached"});
    await align(table);
    assert.ok(await week.locator('option[value="2026-12-28"]').isDisabled());
    await table.locator("[role=group] button").last().click();
    await week.selectOption("2026-12-24");
    assert.equal(await table.locator("a").first().getAttribute("href"), booking + "?guests=5&kerst=2026-12-24");
    await week.selectOption("2026-12-23");
    assert.ok((await table.locator("#scheduled-arrival").textContent()).includes("15:00–21:30"));
    await capture(page, "plan-" + lang + "-" + width);
    await table.locator("a").first().click();
    await page.waitForFunction(() => document.querySelector("#booking-date")?.value === "2026-12-23" && document.querySelector("#booking-guests")?.value === "5");
    await page.locator("#booking-date").fill("2026-12-27");
    assert.ok(!page.url().includes("visit="));
    await page.goto(base + booking + "?kerst=2026-12-25&guests=20");
    await page.waitForFunction(() => document.querySelector("#booking-date")?.value === "2026-12-25" && document.querySelector("#booking-guests")?.value === "20");
    await page.goto(base + home + "#visit");
    const directions = page.locator("[data-arrival]").first();
    await align(directions);
    for (const mode of ["driving", "walking", "bicycling", "transit"]) {
      await directions.locator('input[value="' + mode + '"]').check();
      const url = new URL(await directions.locator("a[href*=travelmode]").getAttribute("href"));
      assert.equal(url.searchParams.get("travelmode"), mode);
      assert.match(url.searchParams.get("destination"), /Klaprozenweg 36a/);
      assert.equal(url.searchParams.has("origin"), false);
    }
    assert.match(decodeURIComponent(await directions.locator("a[download]").getAttribute("href")), /TEL;TYPE=WORK,VOICE:\+31203412995/);
    await capture(page,"travel-" + lang + "-" + width);

    const list = page.locator("[data-dish-ideas]"), query = page.locator('#menu input[type="search"]');
    const saves = page.locator("#home-dishes [data-save-dish]");
    await align(page.locator("#menu"));
    await query.fill("paprika CREME");
    assert.equal(await saves.count(), 1);
    await saves.first().click();
    await query.fill("sample");
    await saves.first().click();
    await list.locator("summary").click();
    assert.equal(await list.locator("li").count(), 2);
    assert.match(await list.locator("strong").textContent(), /17[,.]58/);
    const first = list.locator("li a").first();
    assert.equal(await first.getAttribute("href"), menu + "?dish=idea-7");
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {value: {writeText: async str => { window.saved = str; }}, configurable: true}));
    const copy = list.locator("button").filter({hasNot:page.locator("svg")}).first();
    await copy.click();
    assert.ok((await page.evaluate(() => window.saved)).includes("https://shahrestaurant.nl" + menu + "?dish=idea-7"));
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {value: {}, configurable: true}));
    await copy.click();
    assert.ok(await list.locator("textarea").isVisible());
    await list.locator("li button").first().click();
    assert.equal(await list.locator("li").count(), 1);
    await list.locator("button").last().click();
    assert.equal(await list.locator("li").count(), 2);
    await list.locator("button").last().click();
    assert.equal(await list.locator("li").count(), 0);
    await list.locator("button").last().click();
    assert.equal(await list.locator("li").count(), 2);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await query.fill("xyz-invalid-term");
    assert.equal(await saves.count(), 0);
    await page.locator("#home-dishes button").click();
    assert.equal(await query.inputValue(), "");
    assert.equal(await list.locator("li").count(), 2);
    await page.locator("#home-dishes li").first().locator("button").first().click();
    const modal = page.locator("dialog[open]");
    await modal.locator("[data-save-dish]").click();
    await page.keyboard.press("Escape");
    assert.equal(await list.locator("li").count(), 1);
    assert.deepEqual(errors, []);
    console.log("Passed", lang, width);
  } catch (e) {
    await capture(page,"guest-problem");
    console.error(lang, width, page.url(), errors);
    throw e;
  } finally { await ctx.close(); }
}

async function main() {
  const browser = await chromium.launch({channel: "chrome", headless: true});
  try {
    for (const [i, route] of routes.entries()) await check(browser, route, [390, 1366, 320][i]);
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
