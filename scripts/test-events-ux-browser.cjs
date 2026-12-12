/* eslint-disable @typescript-eslint/no-require-imports -- local browser smoke test with external requests blocked. */
// Run with a local Next.js server and playwright-core on NODE_PATH.
// node scripts/test-events-ux-browser.cjs 3362
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const port = process.argv[2] || "3000";
assert.match(port, /^\d{1,5}$/);
const base = "http://127.0.0.1:" + port;
const paths = ["", "/about", "/birthdays", "/celebrations", "/company-catering", "/company-lunches", "/gallery"];

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  let checked = 0;
  try {
    const context = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block" });
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (url.pathname === "/api/gallery") {
        return route.fulfill({ json: { ok: true, images: [
          { url: "javascript:void(0)", category: "bar", alt: "bad fixture" },
          { url: "/brand/shah-interior-photos-v1/shah-gedekte-tafel-1440.jpg", category: "interior", alt: "duplicate" },
          { url: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", category: "bar", alt: "Test photo", altNl: "Testfoto" },
        ] } });
      }
      if (url.pathname.startsWith("/api/")) return route.fulfill({ json: { ok: true, user: null, products: [], categories: [], links: [] } });
      if (url.pathname === "/_next/image" && !url.searchParams.get("url")?.startsWith("/")) return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", msg => { if (msg.type() === "error" && /hydration|cannot be a descendant|cannot be a child/i.test(msg.text())) errors.push(msg.text()); });
    for (const [prefix, width] of [["", 320], ["/en", 1366]]) {
      const nl = prefix === "";
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths) {
        const url = base + prefix + "/events" + path;
        const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
        assert.equal(response.status(), 200, url);
        const root = page.locator(".events-pages");
        await root.locator("h1").waitFor({ timeout: 12000 });
        await page.evaluate(() => document.fonts.ready);
        const consent = page.locator("[data-cookie-notice] button").first();
        if (await consent.isVisible()) await consent.click();
        const layout = await root.evaluate(el => ({
          overflow: el.scrollWidth - el.clientWidth,
          page: document.body.scrollWidth - innerWidth,
          viewport: innerWidth,
          lang: document.documentElement.lang,
          short: [...el.querySelectorAll("a, button, summary")].filter(a => a.offsetHeight && a.offsetHeight < 47).map(a => a.outerHTML.slice(0,120)),
          missing: [...el.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).length
        }));
        assert.equal(layout.lang, nl ? "nl" : "en");
        assert.ok(layout.overflow < 2 && layout.page < 2, JSON.stringify({url, layout}));
        assert.deepEqual(layout.short, [], url);
        assert.equal(layout.missing, 0, url);
        assert.equal(await root.locator("#event-contact").count(), 1);
        assert.equal(await root.locator("#event-contact a[href='" + (nl ? "/reserveren" : "/en/reservations") + "']").count(), 1);
        if (path !== "/gallery") {
          const image = root.locator("header img");
          await image.evaluate(img => img.decode());
          assert.equal(await image.evaluate(img => getComputedStyle(img).objectFit), "contain");
          await root.locator("a[href='#event-options']").click();
          assert.equal(await page.evaluate(() => document.activeElement?.id), "event-options");
          if (path === "/birthdays" || path === "/company-catering") {
            const input = root.locator("#event-guests");
            const items = root.locator("#event-options article");
            const birthday = path === "/birthdays";
            for (const [size, expected] of [["4", birthday ? 2 : 1], ["20", birthday ? 3 : 5], ["100", birthday ? 2 : 3], ["101", birthday ? 4 : 6]]) {
              await input.fill(size);
              assert.equal(await items.count(), expected, path + " " + size);
              assert.equal(await input.getAttribute("aria-invalid"), String(size === "101"));
            }
            await root.locator("#event-options button").first().click();
            assert.equal(await input.inputValue(), "");
          }
          if (path === "/birthdays") {
            await root.locator("details summary").first().click();
            assert.equal(await root.locator("details[open]").count(), 1);
          }
        } else {
          const photos = root.locator("#gallery-photos figure");
          await root.locator('img[alt="' + (nl ? "Testfoto" : "Test photo") + '"]').waitFor();
          assert.equal(await photos.count(), 20);
          const controls = root.locator("button[aria-pressed]");
          assert.equal(await controls.count(), 5);
          await controls.nth(1).click();
          assert.equal(await controls.nth(1).getAttribute("aria-pressed"), "true");
          const count = await photos.count();
          assert.ok(count > 1 && count < 20);
          const trigger = photos.first().locator("a");
          await trigger.focus();
          await page.keyboard.press("Enter");
          const dialog = root.locator("dialog[open]");
          await dialog.waitFor();
          const status = dialog.locator('[role="status"]');
          assert.ok((await status.textContent()).startsWith("1 / "));
          await page.keyboard.press("ArrowLeft");
          assert.ok((await status.textContent()).startsWith(count + " / "));
          await page.keyboard.press("Home");
          await dialog.locator("button").last().click();
          assert.ok((await status.textContent()).startsWith("2 / "));
          await page.keyboard.press("End");
          assert.ok((await status.textContent()).startsWith(count + " / "));
          await page.keyboard.press("ArrowRight");
          assert.ok((await status.textContent()).startsWith("1 / "));
          await dialog.locator("img").evaluate(img => img.decode());
          assert.ok(await dialog.locator("img").evaluate(img => img.height > 100 && getComputedStyle(img).objectFit === "contain"));
          await page.keyboard.press("Escape");
          await dialog.waitFor({state:"hidden"});
          assert.ok(await trigger.evaluate(a => document.activeElement === a));
          await trigger.locator("svg").click();
          await dialog.waitFor();
          await dialog.locator("button").first().click();
          await dialog.waitFor({state:"hidden"});
        }
        console.log("PASS", width, prefix + "/events" + path);
        checked++;
      }
    }
    assert.deepEqual(errors, []);
    console.log("Events browser checks passed", { checked, liveAPIs: 0 });
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
