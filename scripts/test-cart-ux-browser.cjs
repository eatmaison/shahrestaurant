/* eslint-disable @typescript-eslint/no-require-imports -- Offline browser QA against an isolated local Next server. */
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(require.resolve("playwright-core", { paths: [__dirname, path.resolve(__dirname, "../.next-review-browser")] }));
const origin = "http://127.0.0.1:" + Number(process.env.CART_TEST_PORT || 3362);
const categories = ["Soups", "Curries", "Grill Dishes", "Drinks"].map(name => ({
  name, subcategories: name === "Curries" ? [{ name: "Paneer" }, { name: "Dal" }] : [],
}));
const brand = "tandoor";
const catalog = {
  brands: [{ id: brand, name: "Shah", logo: "", categories }, { id: "other", name: "Partner", logo: "", categories: [{ name: "Bread" }] }],
  products: [
    { id: "1", brand, category: "Soups", name: "Red lentil soup", description: "Lentils and garlic", descriptionNl: "Linzen en knoflook", price: 8, ingredients: ["Cumin"], allergens: ["Milk"], bogoEnabled: true, image: "/brand/christmas-2026-v1/email-hero.jpg" },
  ],
};
async function run(browser, lang, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: width === 320 ? "reduce" : "no-preference", serviceWorkers: "block" });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message.slice(0, 280)));
  page.on("console", item => { if (item.type() === "error" && /hydration|did not match|failed to compile/i.test(item.text())) errors.push(item.text().slice(0, 280)); });
  await page.context().addCookies([{ name: "shah_notice_ack_v1", value: "1", url: origin }]);
  const writes = [];
  let releaseFirst;
  const firstResponse = new Promise(resolve => { releaseFirst = resolve; });
  const company = width === 1024;
  const delivery = width === 414;
  const fixture = delivery ? {
    brands: [{ id: brand, name: "Shah", logo: "", categories: [{ name: "Wraps" }, { name: "Drinks" }] }],
    products: [{ id: "11", name: "Test wrap", category: "Wraps", price: 26, brand },
      { id: "12", name: "Cola", category: "Drinks", subcategory: "Soft drinks", price: 3, brand }],
  } : catalog;
  const currentUser = company ? { id: "org-test", accountType: "company", name: "Example", email: "example@example.test", points: 6, phone: "0200000000" } : null;
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/bootstrap") return route.fulfill({ json: { ...fixture, currentUser } });
    if (url.pathname === "/api/orders" && route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      writes.push(body);
      if (delivery) return route.fulfill({ json: { ok: true, order: {
        id: "offline-delivery", orderNumber: 76544, createdAt: Date.UTC(2026, 11, 24, 23, 45),
        items: [{ name: "Test wrap", qty: 1, price: 26 }, { name: "Menu", qty: 1, price: 4 }, { name: "Cola", qty: 1, price: 0 }],
        subtotal: 30, delivery: 0, discount: 0, total: 30, paid: true,
        pointsUsed: 0, pointsEarned: 0, accountType: "personal",
        address: body.address, postcode: body.postcode, fulfillment: body.fulfillment,
      } } });
      if (writes.length === 1) {
        await firstResponse;
        return route.fulfill({ status: 503, json: { ok: false, error: "network" } });
      }
      const order = {
        id: "offline", orderNumber: 76543, createdAt: Date.UTC(2026, 11, 24, 23, 45),
        items: [{ name: "Red lentil soup", qty: 1, price: 8, sideChoice: "rice" },
          { name: "Red lentil soup (2 for 1)", qty: 1, price: 0 }],
        subtotal: 8, delivery: 0, discount: company ? 1.6 : 0, total: company ? 6.4 : 8, paid: !company,
        pointsUsed: 0, pointsEarned: company ? 2 : 0, accountType: company ? "company" : "personal",
        userId: currentUser?.id, address: body.address, postcode: body.postcode,
        fulfillment: body.fulfillment, note: body.note, schedule: body.schedule,
      };
      return route.fulfill({ json: { ok: true, order } });
    }
    if (url.pathname.startsWith("/api/")) {
      if (route.request().method() !== "GET") errors.push("Unexpected write " + url.pathname);
      return route.fulfill({ json: {} });
    }
    return route.continue();
  });
  const url = origin + (lang === "nl" ? "/menukaart" : "/" + lang + "/menu") + "?source=fixture";
  const result = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  assert.equal(result.status(), 200);
  const root = page.locator("[data-menu-page]");
  const products = root.locator("[data-menu-dish]:visible");
  await products.first().locator("fieldset button").first().click();
  const mobile = width < 1024;
  const dialog = page.locator("dialog[open]");
  const panel = page.locator("[data-cart-checkout]:visible");
  const basket = mobile ? dialog : panel;
  const overflow = async target => {
    const [viewport, content] = await target.evaluate(el => [el.clientWidth, el.scrollWidth]);
    assert.ok(content <= viewport + 1, "overflow " + JSON.stringify({ width, viewport, content }));
  };
  if (mobile) await page.locator('[data-menu-mobile] > div > button[aria-haspopup="dialog"]').click();
  if (delivery) {
    const progress = basket.locator("progress");
    await progress.waitFor();
    assert.equal(await progress.getAttribute("value"), "26");
    assert.equal(await progress.getAttribute("max"), "30");
    await basket.locator("[data-menu-upgrade-count]").selectOption("1");
    await progress.waitFor({ state: "hidden" });
    await basket.locator("[data-cart-next]").click();
    await panel.locator('[name="name"]').fill("Test Guest");
    await panel.locator('[name="email"]').fill("test@example.test");
    await panel.locator('[name="phone"]').fill("0200000000");
    await panel.locator('[name="postcode"]').fill("1032");
    await panel.locator('[name="address"]').fill("Example Street 1");
    const submit = panel.locator("[data-checkout-submit]");
    await submit.click();
    assert.equal(writes.length, 0);
    assert.equal(await page.evaluate(() => document.activeElement.name), "postcode");
    await panel.locator('[name="postcode"]').fill("1032 kl");
    await panel.locator("summary").click();
    assert.match(await panel.locator("[data-checkout-review]").innerText(), /Cola/);
    assert.match(await submit.innerText(), /30\.00/);
    await submit.click();
    const receipt = dialog.locator("[data-order-receipt]");
    await receipt.waitFor();
    assert.deepEqual(writes[0].menuUpgrades, { "11": ["12"] });
    assert.equal(writes[0].fulfillment, "delivery");
    assert.equal(writes[0].postcode, "1032 kl");
    assert.match(await receipt.innerText(), /Example Street 1/);
    assert.equal(await receipt.locator('a[href*="maps"]').count(), 0);
    await overflow(dialog);
    assert.deepEqual(errors, []);
    console.log("PASS", lang, width, "mocked delivery, upgrade, free threshold, address and receipt");
    await page.close();
    return;
  }
  await basket.locator('[class*="deliveryGap"]').waitFor();
  await overflow(basket);
  if (mobile) {
    await basket.locator("[data-cart-next]").click();
    await basket.getByRole("alert").waitFor();
  }
  await basket.locator("fieldset button[aria-pressed]").nth(1).click();
  assert.equal(await basket.locator('[class*="deliveryGap"]').count(), 0);
  assert.ok(await basket.locator('a[href*="maps"]').count());
  if (mobile) await basket.locator("[data-cart-next]").click();
  await panel.waitFor();
  const field = key => panel.locator('[name="' + key + '"]');
  const submit = panel.locator("[data-checkout-submit]");
  const methods = panel.locator("fieldset button[aria-pressed]");
  assert.equal(await field("postcode").count(), 0);
  assert.equal(await field("address").count(), 0);
  if (!company) {
    await submit.click();
    assert.equal(await field("name").evaluate(el => el === document.activeElement), true);
    await field("name").fill("Test Guest");
    await field("name").press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.name), "email");
    await field("email").fill("test@example");
    await field("phone").fill("0200000000");
    await submit.click();
    assert.equal(await field("email").getAttribute("aria-invalid"), "true");
    await field("email").fill("test@example.test");
  } else {
    assert.equal(await field("email").getAttribute("readonly") !== null, true);
    const points = panel.locator('input[type="range"]');
    await points.locator("..").locator("button").last().click();
    assert.equal(await points.inputValue(), "6");
    await points.locator("..").locator("button").first().click();
    assert.equal(await points.inputValue(), "0");
    await methods.nth(3).click();
    await field("date").fill("2035-02-01");
    await field("time").fill("17:35");
    assert.ok((await panel.textContent()).includes("2035"));
    await methods.nth(4).click();
    assert.equal(await field("date").count(), 0);
    assert.ok((await panel.textContent()).includes("17:35"));
  }
  await field("note").fill("No onions");
  assert.ok((await panel.textContent()).includes("9 / 500"));
  await methods.first().click();
  await field("postcode").fill("1032");
  await field("address").fill("Example Street 1");
  assert.equal(await field("postcode").getAttribute("aria-invalid"), "true");
  await field("postcode").fill("1032 kl");
  assert.equal(await field("postcode").getAttribute("aria-invalid"), null);
  await field("postcode").fill("9999 AA");
  await field("postcode").locator("..").locator("button").click();
  await methods.nth(1).waitFor();
  await page.waitForFunction(() => document.activeElement.getAttribute("aria-pressed") === "true");
  await methods.first().click();
  assert.equal(await field("address").inputValue(), "Example Street 1");
  await methods.nth(1).click();
  if (mobile) {
    await panel.locator("[data-cart-back]").click();
    await page.locator('dialog[open][aria-labelledby="cart-sheet-title"]').waitFor();
    await basket.locator("[data-cart-next]").click();
    await page.locator('dialog[open][aria-labelledby="checkout-sheet-title"]').waitFor();
    assert.equal(await field("note").inputValue(), "No onions");
    assert.equal(await field("name").inputValue(), "Test Guest");
  }
  const review = panel.locator("[data-checkout-review]");
  await review.locator("summary").click();
  assert.match(await review.textContent(), /2 × Red lentil soup/);
  const total = await panel.locator("[data-cart-totals] dd").last().textContent();
  assert.ok((await submit.textContent()).includes(total));
  await overflow(panel);
  assert.equal(writes.length, 0);
  await submit.click();
  try {
    await panel.locator('[data-checkout-submit][aria-busy="true"]').waitFor();
    assert.equal(await submit.isDisabled(), true);
    assert.equal(await field("note").isDisabled(), true);
    if (mobile) {
      await page.keyboard.press("Escape");
      assert.equal(await dialog.isVisible(), true);
      assert.equal(await panel.locator("[data-cart-back]").isDisabled(), true);
    }
  } finally { releaseFirst(); }
  await panel.getByRole("alert").waitFor();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].fulfillment, "pickup");
  assert.equal(writes[0].address, "");
  assert.equal(writes[0].postcode, "");
  assert.equal(writes[0].note, "No onions");
  assert.deepEqual(writes[0].cart, { "1": 1 });
  if (company) assert.deepEqual(writes[0].schedule, { type: "workdays", time: "17:35" });
  await submit.click();
  const receipt = dialog.locator("[data-order-receipt]");
  await receipt.waitFor();
  assert.equal(writes.length, 2);
  assert.equal(writes[0].idempotencyKey, writes[1].idempotencyKey);
  const text = await receipt.textContent();
  assert.match(text, /ETG-76543/);
  assert.match(text, /00:45/);
  assert.match(text, /No onions/);
  assert.match(text, /Rice|Рис|Rijst/i);
  assert.equal(await receipt.locator('a[href*="maps"]').count(), 1);
  assert.equal(await receipt.locator('a[href^="tel:"]').count(), 1);
  assert.equal(await receipt.locator('a[href*="account"]').count(), company ? 1 : 0);
  await receipt.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async value => { window.testNumber = value; } } });
  });
  await receipt.locator("[data-copy-number]").click();
  assert.equal(await page.evaluate(() => window.testNumber), "ETG-76543");
  await receipt.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined }));
  const previous = await receipt.getByRole("status").last().innerText();
  await receipt.locator("[data-copy-number]").click();
  assert.notEqual(await receipt.getByRole("status").last().innerText(), previous);
  await overflow(dialog);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await panel.locator("[data-checkout-submit]").waitFor({ state: "hidden" });
  if (!mobile) {
    await products.first().locator("fieldset button").first().click();
    await submit.waitFor();
    assert.ok(!(await panel.innerText()).includes("ETG-76543"));
    const total = await panel.locator("[data-cart-totals] dd").last().innerText();
    const summary = page.locator("[data-menu-checkout-detail] > summary:visible");
    await summary.click();
    assert.ok((await summary.innerText()).includes(total));
    assert.equal(await submit.isVisible(), false);
    await summary.click();
  }
  assert.deepEqual(errors, []);
  console.log("PASS", lang, width, company ? "company" : "guest", "mocked pickup, validation, retry and receipt");
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [lang, width] of [["en", 414], ["en", 1366], ["nl", 390], ["ru", 320], ["en", 1024]]) await run(browser, lang, width);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
