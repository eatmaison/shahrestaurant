/* eslint-disable @typescript-eslint/no-require-imports -- isolated API and PostgreSQL fixture */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");
const sharp = require("sharp");
const { NextRequest } = require("next/server");
const { PGlite } = require("@electric-sql/pglite");

test("Shah Restaurant admin lists the canonical To Go catalog and updates only its photo", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec("CREATE TABLE public.products(id text PRIMARY KEY, image text); INSERT INTO public.products VALUES ('v5-plain-naan', 'legacy.jpg')");
  const seedPath = process.env.SHAH_TOGO_SEED || path.resolve(__dirname, "../../shahtogo/db/migrations/20261214_shah_togo_catalog.sql");
  await db.exec(fs.readFileSync(seedPath, "utf8"));
  let user = { role: "admin" }, uploads = 0;
  const sql = (strings, ...values) => sql.query(strings.reduce((s, part, index) => s + (index ? "$" + index : "") + part, ""), values);
  sql.query = async (text, args) => (await db.query(text, args)).rows;
  const dependencies = {
    "../../../lib/db": { sql },
    "../../../lib/serverStore": { getCurrentUser: async () => user },
    "../../../lib/rateLimit": { enforceRateLimit: () => null },
    "../../../lib/spaces": { storeImage: async () => { uploads++; return "https://example.test/togo.jpg"; } },
  };
  const src = fs.readFileSync(path.resolve(__dirname, "../app/api/admin/shah-togo/route.ts"), "utf8");
  const code = ts.transpile(src, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true });
  const result = {};
  new Function("require", "exports", code)(id => dependencies[id] || require(id), result);

  const url = "https://shahrestaurant.nl/api/admin/shah-togo";
  const get = () => result.GET(new NextRequest(url));
  const patch = (body, origin = "https://shahrestaurant.nl") => result.PATCH(new NextRequest(url, {
    method: "PATCH", headers: { "content-type": "application/json", origin }, body: JSON.stringify(body),
  }));
  user = { role: "user" };
  assert.equal((await get()).status, 401);
  assert.equal((await patch({ id: "v5-plain-naan", image: null })).status, 401);
  user = { role: "admin" };
  assert.equal((await patch({ id: "v5-plain-naan", image: null }, "https://external.test")).status, 403);
  const initial = await get();
  assert.equal(initial.headers.get("cache-control"), "private, no-store");
  const { products } = await initial.json();
  assert.equal(products.length, 82);
  assert.equal(new Set(products.map(product => product.category)).size, 12);
  assert.equal(products.find(p => p.id === "v5-make-your-own-bowl").price, null);
  assert.equal(products.find(p => p.id === "v5-plain-naan").price, 1.99);
  assert.ok(products.every(p => p.image === null));
  const jpeg = await sharp({ create: { width: 4, height: 4, channels: 3, background: "green" } }).jpeg().toBuffer();
  const image = "data:image/jpeg;base64," + jpeg.toString("base64");
  assert.equal((await patch({ id: "v5-plain-naan", image, price: 99 })).status, 400);
  assert.equal((await patch({ id: "v5-plain-naan", image: "data:image/jpeg;base64,AAAA" })).status, 400);
  assert.equal((await patch({ id: "v5-missing", image })).status, 404);
  assert.equal(uploads, 0);
  const saved = await patch({ id: "v5-plain-naan", image });
  assert.equal(saved.status, 200);
  assert.deepEqual((await saved.json()).product, { ...products.find(p => p.id === "v5-plain-naan"), image: "https://example.test/togo.jpg" });
  assert.equal(uploads, 1);
  assert.equal((await patch({ id: "v5-plain-naan", image: null })).status, 200);
  assert.equal((await db.query("SELECT image FROM public.products")).rows[0].image, "legacy.jpg");
  assert.deepEqual((await (await get()).json()).products, products);
});
