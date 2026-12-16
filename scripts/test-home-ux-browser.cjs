/* eslint-disable @typescript-eslint/no-require-imports -- isolated local Chrome integration check. */
// Use a local test build and playwright-core on NODE_PATH. No remote hosts, form submissions or real API calls.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const port = process.argv[2] || "3000";
assert.match(port, /^\d{1,5}$/);
const base = "http://127.0.0.1:" + port;
const routes = [["nl", "/", "/reserveren"], ["en", "/en", "/en/reservations"], ["ru", "/ru", "/ru/reservations"]];
const reviews = [1, 4, 2, 3].map(day => ({
  id: String(day), site: "tandoor", userName: "Demo", rating: day === 2 ? 3 : 5,
  text: "Sample " + day, createdAt: Date.UTC(2026, 8, day),
}));

async function preview(browser, width, height, scripts = true, reduced = false) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: width < 500, isMobile: width < 500,
    javaScriptEnabled: scripts, reducedMotion: reduced ? "reduce" : "no-preference",
    serviceWorkers: "block",
  });
  await context.addCookies([{ name: "shah_notice_ack_v1", value: "1", url: base }]);
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", e => problems.push(e.message));
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base) return route.abort();
    if (req.method() !== "GET") {
      if (/checkout|reservations|campaign/.test(url.pathname)) problems.push("Unexpected write " + url.pathname);
      return route.abort();
    }
    if (url.pathname === "/api/bootstrap") return route.fulfill({ json: { products: [], brands: [], reviews, reservations: [] } });
    if (url.pathname.startsWith("/api/")) return route.fulfill({ json: {} });
    return route.continue();
  });
  return { page, context, problems };
}

async function goToSection(locator) {
  await locator.evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
}

async function check(browser, [locale, home, booking], [width, height, party]) {
  const reduced = width === 320;
  const { page, context, problems } = await preview(browser, width, height, true, reduced);
  try {
    await page.goto(base + home + "#table");
    const table = page.locator("#table"), slider = table.locator("input");
    const settings = table.locator("[data-place-setting]");
    const buttons = table.locator("[role=group] button");
    await page.locator("[data-review-card]").first().waitFor();
    assert.deepEqual(await page.locator("[data-review-card] blockquote").allTextContents(), ["Sample 4", "Sample 3", "Sample 2"]);
    const rating = await page.locator('[data-scene="reviews"] strong').first().textContent();
    assert.ok(rating.includes(locale === "en" ? "4.5" : "4,5"));
    await goToSection(table);
    assert.equal(await settings.count(), 4);
    for (let i = 0; i < Math.abs(party - 4); i++) await buttons.nth(party > 4 ? 1 : 0).click();
    assert.equal(await settings.count(), party);
    assert.equal(await table.locator("a").first().getAttribute("href"), booking + "?guests=" + party);
    assert.equal(await table.locator("a").last().getAttribute("href"), booking);
    if (party === 8 || party === 1) assert.ok(await buttons.nth(party === 8 ? 1 : 0).isDisabled());
    await slider.press("ArrowRight");
    assert.equal(await slider.inputValue(), "5");
    await table.locator("button").last().click();
    assert.equal(await slider.inputValue(), "0");
    if (width === 390) {
      await goToSection(table);
      const rect = await settings.first().locator("..").boundingBox();
      const session = await context.newCDPSession(page);
      const touch = (type, fraction) => session.send("Input.dispatchTouchEvent", {
        type, touchPoints: fraction ? [{ x: rect.x + rect.width * fraction, y: rect.y + rect.height / 2 }] : [],
      });
      await touch("touchStart", .3);
      await touch("touchMove", .48);
      await touch("touchMove", .66);
      await touch("touchEnd");
      assert.ok(Number(await slider.inputValue()) > 10);
    }

    assert.equal(await page.locator("[data-chapters] button").count(), 0);
    if (reduced) {
      await page.locator('[data-motion="off"]').waitFor();
      assert.equal(await page.locator("[data-gallery-pinned]").count(), 0);
    } else {
      await page.locator('[data-motion="on"]').waitFor();
      const scene = page.locator("[data-gallery-pinned]");
      if (await scene.count()) {
        for (const fraction of [0, .5, 1, .5, 0]) {
          await scene.evaluate((el, f) => {
            const stage = el.querySelector("[data-gallery-stage]");
            const top = el.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top);
            window.scrollBy({ top: top + (el.offsetHeight - stage.offsetHeight) * f, behavior: "instant" });
          }, fraction);
          await page.waitForFunction(step => document.querySelector("[data-gallery-pinned]")?.dataset.galleryStep === step, String(fraction * 2 + 1));
          assert.ok(await scene.locator("figure[aria-hidden=false]").count() > 0);
          const clear = await scene.evaluate(el => el.querySelector("[data-gallery-footer]").getBoundingClientRect().bottom
            <= innerHeight - document.querySelector("[data-mobile-actions]").offsetHeight + 2);
          assert.ok(clear, "Dock must not cover the pinned gallery controls");
        }
      }
    }

    await goToSection(page.locator("#faq"));
    assert.equal(await page.locator("#faq :is(input, [role=search], [role=status])").count(), 0);
    assert.ok(await page.locator('#faq a[href="mailto:info@shahrestaurant.nl"]').isVisible());
    const answers = page.locator("#faq details");
    const count = await answers.count();
    assert.ok(count > 0);
    const faq = await page.locator("#faq").evaluate(section => {
      const structured = [...section.ownerDocument.querySelectorAll('script[type="application/ld+json"]')]
        .map(script => JSON.parse(script.textContent)).find(data => data["@type"] === "FAQPage");
      const button = document.querySelector("[data-back-top]").getBoundingClientRect();
      const summaries = [...section.querySelectorAll("details summary")];
      return {
        questions: summaries.map(summary => summary.querySelector("span:nth-child(2)").textContent),
        indexed: structured.mainEntity.map(question => question.name),
        clear: summaries.every(summary => summary.getBoundingClientRect().right <= button.left),
      };
    });
    assert.deepEqual(faq.questions, faq.indexed);
    assert.ok(faq.clear, "Keep question controls clear of the fixed return arrow");
    for (const answer of [answers.first(), answers.last()]) {
      const summary = answer.locator("summary");
      await summary.press("Enter");
      assert.ok(await answer.locator("p").isVisible());
      await summary.press("Enter");
      assert.ok(await answer.locator("p").isHidden());
    }
    assert.equal(await answers.count(), count);

    await goToSection(page.locator("#visit"));
    const copy = page.locator("#visit [data-js-control] button");
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(Error("denied")) }, configurable: true }));
    await copy.click();
    const manual = page.locator("#visit [data-js-control] input[readonly]");
    await manual.waitFor({state:"visible"});
    await manual.evaluate(input => { if (document.activeElement !== input || input.selectionStart !== 0 || input.selectionEnd !== input.value.length) throw Error("Address fallback is not selected"); });
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async str => { window.copied = str; } }, configurable: true }));
    await copy.click();
    assert.equal(await page.evaluate(() => window.copied), "Klaprozenweg 36a, 1032 KL Amsterdam");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await goToSection(table);
    await table.locator("a").first().click();
    await page.waitForFunction(n => Number(document.querySelector("#booking-guests")?.value) === n, party);
    assert.equal(new URL(page.url()).pathname, booking);
    assert.deepEqual(problems, []);
    console.log("Passed", locale, width);
  } finally { await context.close(); }
}

async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const route of routes) {
      for (const size of [[1366, 900, 8], [390, 844, 3], [320, 670, 1], [820, 730, 6]]) {
        await check(browser, route, size);
      }
      const { context, page } = await preview(browser, 390, 844, false);
      try {
        await page.goto(base + route[1] + "#faq");
        assert.ok(await page.locator("#faq details").count() > 0);
        assert.equal(await page.locator("[data-js-control]:visible").count(), 0);
        assert.ok(await page.locator("#table a").first().isVisible());
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
