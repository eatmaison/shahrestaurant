/* eslint-disable @typescript-eslint/no-require-imports -- isolated browser check with test responses. */
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const port = process.argv[2] || "3362";
assert.match(port, /^\d{1,5}$/);
const base = "http://127.0.0.1:" + port;

async function check(browser, lang, width, reduced = false) {
  const context = await browser.newContext({
    viewport: { width, height: width < 500 ? 844 : 900 },
    isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block",
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const errors = [];
  // An old browser preference must no longer turn off the automatic animation.
  await context.addInitScript(() => localStorage.setItem("shah-home-motion", "off"));
  const page = await context.newPage();
  const shot = async name => {
    if (!process.env.SHAH_TEST_SHOTS || ![320, 390, 1024, 1366, 1440].includes(width)) return;
    await page.screenshot({path: ".next-review-browser/" + name + "-" + lang + "-" + width + ".jpg", quality: 90});
  };
  page.setDefaultTimeout(9000);
  page.on("pageerror", e => errors.push(e.message));
  await context.addCookies([{ name: "shah_notice_ack_v1", value: "1", url: base }]);
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base || req.method() !== "GET") return route.abort();
    if (url.pathname === "/api/bootstrap") return route.fulfill({ json: { products: [], brands: [], reviews: [], reservations: [] } });
    if (url.pathname.startsWith("/api/")) return route.fulfill({ json: {} });
    return route.continue();
  });
  const jump = async (target, block = "center") => {
    await target.evaluate((el, pos) => el.scrollIntoView({ behavior: "instant", block: pos }), block);
    await page.waitForTimeout(260);
  };
  try {
    await page.goto(base + (lang === "nl" ? "/" : "/" + lang) + "#intro", {timeout: 30000});
    const nav = page.locator("[data-chapters]"), toggle = nav.locator("button");
    const ornament = page.locator("[data-welcome-emblem]");
    const footer = page.locator("[data-site-footer]"), back = page.locator("[data-back-top]");
    await page.evaluate(() => document.fonts.ready);
    await page.locator(reduced ? '[data-cinematic-home][data-choreography="static"]' : '[data-cinematic-home][data-choreography="ready"]').waitFor({ state: "attached" });
    await jump(page.locator("#intro"), "start");
    const movement = () => ornament.evaluate(el => el.getAnimations({subtree:true}).filter(a => a.effect.getTiming().iterations === Infinity).length);
    assert.equal(await toggle.count(), 0);
    assert.equal(await page.locator('#intro a[href="#table"]').count(), 0);
    assert.equal(await page.locator('#intro a[href^="tel:"]').count(), 1);
    if (!reduced) {
      await page.waitForFunction(() => document.querySelector("[data-welcome-emblem] svg g").getAnimations().length > 0);
      assert.ok(await movement() >= 2);
      const offsets = await ornament.evaluate(el => {
        const logo = el.querySelector("span").getBoundingClientRect();
        const rings = el.getAnimations({subtree:true}).filter(a => a.animationName?.includes("turn-emblem"));
        return rings.map(a => {
          a.pause();
          const radius = Array.from({length: 9}, (_, i) => {
            a.currentTime = i * a.effect.getTiming().duration / 8;
            const r = a.effect.target.getBoundingClientRect();
            return Math.hypot((r.left + r.right - logo.left - logo.right) / 2, (r.top + r.bottom - logo.top - logo.bottom) / 2);
          });
          a.play();
          return Math.max(...radius);
        });
      });
      assert.equal(offsets.length, 2);
      assert.ok(offsets.every(n => n < 1), "Ring centre drift in CSS pixels: " + JSON.stringify(offsets));
    } else {
      assert.equal(await movement(), 0);
    }
    await page.waitForTimeout(950);
    await shot("welcome");
    const obstruction = await ornament.evaluate(el => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const title = document.querySelector("#home-title");
      const targets = [title, document.querySelector("[data-welcome-entry] p"), title.previousElementSibling];
      return targets.some(target => {
        const range = document.createRange();
        range.selectNodeContents(target);
        return [...range.getClientRects()].some(b => {
          if (!b.width || !b.height || b.width >= target.parentElement.clientWidth - 1) return false;
          const dx = Math.max(b.left - cx, 0, cx - b.right) / (r.width / 2);
          const dy = Math.max(b.top - cy, 0, cy - b.bottom) / (r.height / 2);
          return dx * dx + dy * dy < .96;
        });
      });
    });
    assert.equal(obstruction, false, "The emblem needs its own space next to the text");
    await jump(nav);
    assert.deepEqual(await nav.locator("a").evaluateAll(links => links.map(a => a.hash)),
      ["#menu", "#atmosphere", "#story", "#table", "#visit", "#faq"]);
    const layout = await nav.evaluate(n => {
      const row = n.getBoundingClientRect();
      const clipped = [n, ...n.querySelectorAll("div,a,button")].filter(el =>
        el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1
        || [getComputedStyle(el).overflowY, getComputedStyle(el).overflowX].some(v => v === "auto" || v === "scroll"));
      return {
        width: document.documentElement.scrollWidth - innerWidth,
        clipped: clipped.map(el => el.className),
        heights: [...n.querySelectorAll("button,a")].map(el => el.offsetHeight),
        contained: [...n.querySelectorAll("button,a")].every(el => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth && r.top >= row.top && r.bottom <= row.bottom;
        }),
      };
    });
    assert.equal(layout.width, 0);
    assert.deepEqual(layout.clipped, []);
    assert.ok(layout.contained && layout.heights.every(v => v >= 44 && v <= 54), JSON.stringify(layout));
    await shot("chapters");
    await back.waitFor();
    assert.equal(await back.count(), 1);
    const checkPlacement = () => back.evaluate(b => {
      const r = b.getBoundingClientRect();
      const atPoint = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const overlaps = [...document.querySelectorAll("[data-site-footer] :is(button,a,input,summary),[data-mobile-actions]")].some(el => {
        if (el === b || !el.getClientRects().length || getComputedStyle(el).visibility === "hidden") return false;
        const box = el.getBoundingClientRect();
        return r.right > box.left && r.left < box.right && r.bottom > box.top && r.top < box.bottom;
      });
      return { fixed: getComputedStyle(b).position === "fixed", right: innerWidth - r.right, top: r.top, clickable: b.contains(atPoint), overlaps };
    });
    const first = await checkPlacement();
    assert.ok(first.fixed && first.right >= 0 && first.right <= 40 && first.clickable && !first.overlaps, JSON.stringify(first));
    await jump(footer, "start");
    assert.equal(await footer.locator('a[href*="menu"], a[href*="reserv"], a[href*="events"], a[href*="kerstdiner"], a[href*="christmas"], a[href*="#faq"]').count(), 0);
    assert.deepEqual(await checkPlacement(), first);
    await page.evaluate(() => window.scrollTo({top: document.body.scrollHeight, behavior:"instant"}));
    await page.waitForTimeout(360);
    await shot("footer");
    assert.deepEqual(await checkPlacement(), first);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    const groups = footer.locator("details");
    assert.equal(await groups.count(), 2);
    assert.equal(await footer.locator("details[open]").count(), 0);
    assert.ok((await footer.boundingBox()).height <= (width >= 1000 ? 260 : 565), "Keep the closed footer compact");
    const websites = groups.first();
    await websites.locator("summary").press("Enter");
    await websites.locator("nav").waitFor();
    assert.ok(await websites.locator("a").count() >= 3);
    await websites.locator("summary").press("Enter");
    const legal = groups.last();
    await legal.locator("summary").click();
    await legal.locator("nav").waitFor();
    assert.equal(await legal.locator("a").count(), 2);
    assert.equal(await legal.locator("button").count(), 1);
    assert.deepEqual(await checkPlacement(), first);
    await legal.locator("summary").click();
    const copy = footer.locator("address button");
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {value: {writeText: async str => { window.savedAddress = str; }}, configurable: true}));
    await copy.click();
    assert.equal(await page.evaluate(() => window.savedAddress), "Klaprozenweg 36a, 1032 KL Amsterdam");
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {value: {}, configurable: true}));
    await copy.click();
    const field = footer.locator("input[readonly]");
    await field.waitFor();
    assert.equal(await field.inputValue(), "Klaprozenweg 36a, 1032 KL Amsterdam");
    assert.deepEqual(await checkPlacement(), first);
    await back.click();
    await page.waitForFunction(() => window.scrollY < 2);
    await back.waitFor({state: "hidden"});
    assert.deepEqual(errors, []);
    console.log("PASS", lang, width, reduced ? "reduced" : "motion", first.right, layout.heights);
  } catch (e) {
    await shot("layout-failure");
    console.error(lang, width, errors);
    throw e;
  } finally { await context.close(); }
}

async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [lang, width, reduced] of [["en", 1366], ["nl", 390], ["ru", 320, true], ["en", 390],
      ["ru", 390], ["ru", 1024], ["nl", 1180], ["ru", 768], ["en", 820], ["nl", 360], ["ru", 1440], ["en", 1920, true]]) {
      await check(browser, lang, width, reduced);
    }
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
