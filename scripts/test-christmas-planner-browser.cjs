/* eslint-disable @typescript-eslint/no-require-imports -- local Playwright smoke tests */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const port = process.argv[2] || "3362";
assert.match(port, /^\d{1,5}$/);
const base = "http://127.0.0.1:" + port;
const cases = [
  ["nl", "/kerstdiner-amsterdam", "/reserveren", 1366],
  ["en", "/en/christmas-dinner-amsterdam", "/en/reservations", 390],
  ["ru", "/ru/christmas-dinner-amsterdam", "/ru/reservations", 320],
];

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block", timezoneId: "America/Los_Angeles" });
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (url.pathname.startsWith("/api/")) return route.fulfill({ json: { ok: true, user: null, products: [], categories: [], links: [] } });
      if (url.pathname === "/_next/image" && !url.searchParams.get("url")?.startsWith("/")) return route.abort();
      return route.continue();
    });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async text => {
        if (window.deny) throw new Error("offline test");
        window.copied = text;
      } } });
    });
    for (const [lang, path, booking, width] of cases) {
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.on("pageerror", e => errors.push(e.message));
      page.on("console", msg => { if (msg.type() === "error" && /hydration|cannot be a descendant|cannot be a child/i.test(msg.text())) errors.push(msg.text()); });
      await page.clock.setFixedTime(new Date("2026-12-24T20:29:00Z"));
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 60000 });
      assert.equal(response.status(), 200);
      const html = await response.text();
      for (const day of ["24", "25"]) assert.ok(html.includes('href="' + booking + '?kerst=2026-12-' + day + '"'));
      const article = page.locator("article#christmas");
      const guests = article.locator("#christmas-guests");
      await article.locator("#christmas-guests:enabled").waitFor();
      const consent = page.locator("[data-cookie-notice] button").first();
      if (await consent.isVisible()) await consent.click();
      await page.evaluate(() => document.fonts.ready);
      const layout = () => article.evaluate(el => ({
        language: document.documentElement.lang,
        broken: [...el.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).length,
        overflow: Math.max(document.documentElement.scrollWidth - innerWidth, el.scrollWidth - el.clientWidth),
      }));
      assert.deepEqual(await layout(), { language: lang, broken: 0, overflow: 0 });
      assert.equal(await article.locator('a[href$="#table"]').getAttribute("href"), (lang === "nl" ? "/" : "/" + lang) + "#table");
      const dates = article.locator('#christmas-dates a[href*="?kerst="]');
      const step = article.locator("#christmas-dates button");
      assert.equal(await dates.count(), 2);
      assert.match(await dates.first().innerText(), /today|vandaag|сегодня/i);
      assert.equal(await guests.inputValue(), "2");
      assert.equal(await guests.locator("option").count(), 20);
      for (const n of [1, 4, 8, 9, 20]) {
        await guests.selectOption(String(n));
        assert.equal(await step.first().isDisabled(), n === 1);
        assert.equal(await step.last().isDisabled(), n === 20);
        assert.equal(new URL(page.url()).searchParams.get("guests"), String(n));
        for (const [i, day] of ["24", "25"].entries()) {
          assert.equal(await dates.nth(i).getAttribute("href"), booking + "?kerst=2026-12-" + day + "&guests=" + n);
        }
        const totals = await article.locator("output strong, #christmas-thali section strong").allTextContents();
        assert.deepEqual(totals.map(s => s.replace(/\D/g, "")), Array(3).fill(String(n * 45)));
      }
      await step.first().click();
      assert.equal(await guests.inputValue(), "19");
      await step.last().click();
      await page.reload({ waitUntil: "domcontentloaded" });
      await article.locator("#christmas-guests:enabled").waitFor();
      assert.equal(await guests.inputValue(), "20");
      const gallery = article.locator("#christmas-room");
      const arrows = gallery.locator('a[aria-controls="room-stage"]');
      const cover = gallery.locator("#room-stage > a img");
      assert.equal(await arrows.count(), 8);
      await arrows.first().click();
      assert.match(await cover.getAttribute("src"), /bar-entrance/);
      await arrows.nth(1).click();
      assert.match(await cover.getAttribute("src"), /blue-sofas/);
      await arrows.last().focus();
      await page.keyboard.press("Home");
      assert.equal(await arrows.nth(2).getAttribute("aria-current"), "true");
      await gallery.locator('a[aria-haspopup="dialog"]').first().click();
      await gallery.locator("dialog[open]").waitFor();
      await page.keyboard.press("Escape");
      await gallery.locator("dialog[open]").waitFor({ state: "hidden" });
      const dish = article.locator('a[aria-controls="thali-example"]');
      assert.equal(await article.locator("#thali-example img").count(), 0);
      await dish.click();
      const image = article.locator("#thali-example img");
      await image.evaluate(img => img.decode());
      assert.equal(await image.evaluate(img => getComputedStyle(img).objectFit), "contain");
      assert.ok(await article.locator("#thali-example figcaption").innerText());
      await dish.click();
      assert.equal(await article.locator("#thali-example img").count(), 0);
      const copyPlan = article.locator("#christmas-thali button");
      await copyPlan.click();
      const shared = await page.evaluate(() => window.copied);
      assert.ok(shared.includes("https://shahrestaurant.nl" + path + "?guests=20"));
      assert.ok(shared.includes("900") && shared.includes("Christmas Cocktail"));
      const faq = article.locator("#christmas-questions summary");
      assert.equal(await faq.count(), 4);
      for (const summary of await faq.all()) await summary.click();
      const mail = new URL(await article.locator('a[href^="mailto:"]').getAttribute("href"));
      assert.equal(mail.pathname, "info@shahrestaurant.nl");
      assert.equal(mail.searchParams.get("body").split(/\r?\n/).length, 4);
      const visit = article.locator("#christmas-visit");
      for (const mode of ["driving", "transit"]) {
        const url = new URL(await visit.locator('a[href*="travelmode=' + mode + '"]').getAttribute("href"));
        assert.equal(url.searchParams.get("destination"), await visit.locator("address").innerText());
      }
      await page.evaluate(() => { window.deny = true; });
      await visit.locator("button").click();
      await visit.locator("textarea").waitFor();
      assert.equal(await visit.locator("textarea").inputValue(), await visit.locator("address").innerText());
      assert.deepEqual(await layout(), { language: lang, broken: 0, overflow: 0 });
      for (const id of ["christmas-room", "christmas-thali", "christmas-guests", "christmas-dates", "christmas-questions", "christmas-visit", "christmas"]) {
        await article.locator('a[href="#' + id + '"]').first().click();
        assert.equal(await page.evaluate(() => document.activeElement?.id), id);
      }
      for (const query of ["guests=21", "guests=2&guests=4", "guests=1.5"]) {
        await page.goto(base + path + "?" + query, { waitUntil: "domcontentloaded" });
        await article.locator("#christmas-guests:enabled").waitFor();
        assert.equal(await guests.inputValue(), "2");
        assert.ok(!(await dates.first().getAttribute("href")).includes("&guests="));
      }
      await page.clock.setFixedTime(new Date("2026-12-24T20:30:00Z"));
      await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
      await article.locator('a[href*="?kerst=2026-12-24"]').waitFor({ state: "detached" });
      assert.equal(await dates.count(), 1);
      await page.clock.setFixedTime(new Date("2026-12-25T20:30:00Z"));
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await guests.waitFor({ state: "detached" });
      assert.equal(await dates.count(), 0);
      assert.equal(await article.locator("#christmas-thali").count(), 0);
      assert.equal(await gallery.locator("picture").count(), 7);
      assert.ok(await article.locator('a[href="' + booking + '"]').count());
      console.log("PASS", lang, width, "guest, cost, links, photos, clipboard, navigation, cutoffs");
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
