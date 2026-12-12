/* eslint-disable @typescript-eslint/no-require-imports -- Offline browser QA against an isolated local Next server. */
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(require.resolve("playwright-core", { paths: [__dirname, path.resolve(__dirname, "../.next-review-browser")] }));
const origin = "http://127.0.0.1:" + Number(process.env.MENU_TEST_PORT || 3362);
const categories = ["Soups", "Curries", "Grill Dishes", "Drinks"].map(name => ({
  name, subcategories: name === "Curries" ? [{ name: "Paneer" }, { name: "Dal" }] : [],
}));
const brand = "tandoor";
const catalog = {
  brands: [{ id: brand, name: "Shah", logo: "", categories }, { id: "other", name: "Partner", logo: "", categories: [{ name: "Bread" }] }],
  products: [
    { id: "1", brand, category: "Soups", name: "Red lentil soup", description: "Lentils and garlic", descriptionNl: "Linzen en knoflook", price: 8, ingredients: ["Cumin"], allergens: ["Milk"], bogoEnabled: true, image: "/brand/christmas-2026-v1/email-hero.jpg" },
    { id: "2", brand, category: "Curries", subcategory: "Paneer", name: "Paneer tikka", price: 14, description: "Curry", isPopular: true, detailedDescription: { en: "<p>Cheese</p>", nl: "<p>Kaas</p>" } },
    { id: "3", brand, category: "Curries", subcategory: "Dal", name: "Dal makhani", price: 12, description: "Lentils", isNew: true },
    { id: "4", brand, category: "Grill Dishes", name: "Grill", price: 16, description: "Grilled" },
    { id: "5", brand, category: "Drinks", name: "Mango lassi", price: 4, description: "Mango" },
    { id: "6", brand: "other", category: "Bread", name: "Naan", price: 4.5, description: "Bread" },
  ],
};
async function run(browser, lang, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: width === 320 ? "reduce" : "no-preference", serviceWorkers: "block" });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message.slice(0, 280)));
  page.on("console", item => { if (item.type() === "error" && /hydration|did not match|failed to compile/i.test(item.text())) errors.push(item.text().slice(0, 280)); });
  await page.context().addCookies([{ name: "shah_notice_ack_v1", value: "1", url: origin }]);
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/bootstrap") return route.fulfill({ json: catalog });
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
  const search = page.locator("#order-search");
  const area = root.locator("[data-menu-results]:visible");
  const toolbar = root.locator('[role="group"]').filter({ has: page.locator('option[value="low"]') }).first();
  const forms = toolbar.locator("select");
  const testSize = async () => {
    const size = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.scrollWidth]);
    assert.ok(size[1] <= size[0] + 1, "overflow " + JSON.stringify(size));
  };
  const names = async expected => {
    await page.waitForFunction(names => JSON.stringify([...document.querySelectorAll("[data-menu-dish]")].filter(el => el.offsetWidth).map(el => el.querySelector("h3").textContent)) === JSON.stringify(names), expected);
    assert.deepEqual(await products.locator("h3").allTextContents(), expected);
    await testSize();
  };
  await names(["Red lentil soup"]);
  await root.locator("[data-menu-hero] img").evaluate(img => img.decode());
  await root.locator("[data-menu-hero] button").click();
  assert.ok(await search.evaluate(el => document.activeElement === el));
  assert.ok(await root.locator('[data-menu-hero] a[href*="reserv"]').count());
  await products.first().locator('[aria-haspopup="dialog"]').click();
  const dialog = page.locator("dialog[open]");
  await dialog.getByText("Cumin").waitFor();
  await dialog.locator("img").evaluate(img => img.decode());
  assert.ok((await dialog.textContent()).includes("Milk"));
  assert.equal(await dialog.locator('a[href="tel:+31203412995"]').count(), 1);
  await testSize();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await products.first().locator('[aria-haspopup="dialog"]').evaluate(el => el === document.activeElement));
  if (width < 1024) {
    await root.locator("[data-menu-tabs] button[aria-label]").first().click();
    assert.ok(await search.evaluate(el => document.activeElement === el));
  }
  await search.fill(lang === "ru" ? "карри" : lang === "nl" ? "Curry’s" : "Curries");
  await names(["Paneer tikka", "Dal makhani"]);
  await forms.selectOption("low");
  await names(["Dal makhani", "Paneer tikka"]);
  await search.press("Enter");
  await page.waitForURL(/q=/);
  await search.press("Escape");
  await names(["Red lentil soup"]);
  assert.equal(new URL(page.url()).search, "?source=fixture");
  await page.goBack();
  await names(["Dal makhani", "Paneer tikka"]);
  await page.goForward();
  await names(["Red lentil soup"]);
  await toolbar.locator("button").nth(1).click();
  await names(["Paneer tikka"]);
  await toolbar.locator("button").nth(2).click();
  await names(["Dal makhani"]);
  await toolbar.locator("button").nth(3).click();
  await names(["Red lentil soup"]);
  await products.first().locator("fieldset button").first().click();
  await page.locator('[data-selected="true"]:visible').first().waitFor();
  if (width < 1024) await page.locator('[data-menu-mobile] > div > button[aria-haspopup="dialog"]').click();
  const cart = page.locator('[data-cart-line="1"]:visible');
  const locale = lang === "en" ? "en-IE" : lang === "nl" ? "nl-NL" : "ru-RU";
  const euro = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  assert.equal(await root.locator('[data-menu-dish]:visible [aria-haspopup="dialog"]').count(), 1);
  assert.ok((await root.locator('[role="status"][aria-atomic="true"]').first().textContent()).includes("2"));
  assert.ok((await page.locator('strong[class*="deliveryGap"]:visible').first().textContent()).includes(euro.format(12)));
  await cart.waitFor();
  assert.ok((await cart.textContent()).includes("+ 1"));
  if (width < 1024) {
    await cart.locator("button").first().click();
    await dialog.locator("button:disabled").first().waitFor();
    await page.keyboard.press("Escape");
  }
  await search.fill("Grill");
  await names(["Grill"]);
  const sideLabels = await area.locator("fieldset button[aria-label]").evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label")));
  assert.equal(new Set(sideLabels).size, 2);
  assert.ok(sideLabels.every(label => label.includes("Grill")));
  await products.first().locator("fieldset button").first().click();
  await testSize();
  await search.fill("nothing matches");
  await names([]);
  await area.locator("[data-menu-products] button").click();
  assert.equal(await search.inputValue(), "");
  assert.equal(await search.evaluate(el => document.activeElement === el), true);
  await search.fill("Partner");
  await names(["Naan"]);
  await forms.selectOption("default");
  const nav = width < 1024 ? root.locator("[data-menu-tabs]") : root.locator("[data-menu-desktop] aside").first();
  await nav.locator("button").filter({hasText: /Curries|Curry's|Карри/}).first().click();
  await names(["Paneer tikka", "Dal makhani"]);
  const selected = nav.locator('button[aria-pressed="true"]').filter({hasText: /Curries|Curry's|Карри/}).first();
  assert.ok((await selected.textContent()).includes("2"));
  await nav.locator("button").filter({hasText: "Dal"}).first().click();
  await names(["Dal makhani"]);
  await page.waitForFunction(() => {
    const row = [...document.querySelectorAll("[data-menu-dish]")].find(el => el.offsetWidth);
    const tabs = document.querySelector("[data-menu-tabs]");
    const header = document.querySelector("[data-site-header]");
    return row && row.getBoundingClientRect().top >= Math.max(tabs.getBoundingClientRect().bottom, header?.getBoundingClientRect().bottom ?? 0) - 1;
  });
  assert.deepEqual(errors, []);
  console.log("PASS", lang, width, "menu, dialog, filter, search/history, cart, category, viewport");
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [lang, width] of [["en", 1366], ["nl", 390], ["ru", 320], ["en", 1024]]) await run(browser, lang, width);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
