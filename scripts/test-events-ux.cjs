/* eslint-disable @typescript-eslint/no-require-imports -- isolated TypeScript render without the Next.js server. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");
const root = path.resolve(__dirname, "..", "app");
globalThis.fetch = () => { throw Error("No network in Events fixtures"); };
let lang = "nl";
const cache = new Map();
const mocks = {
  "next/image": { default: () => { throw Error("Unexpected upload on a static page"); } },
  "next/link": { default: props => React.createElement("a", { ...props, prefetch: undefined }) },
  "../providers": { useLang: () => ({lang}) },
  "../../providers": { useLang: () => ({lang}) },
};
function load(filename) {
  if (cache.has(filename)) return cache.get(filename);
  const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mod = {exports:{}};
  new Function("require", "module", "exports", output)(id => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    if (["react", "react/jsx-runtime", "react-icons/fi"].includes(id)) return require(id);
    if (id.endsWith(".module.css")) return {default:new Proxy({}, {get: (_, key) => String(key)})};
    assert.ok(id.startsWith("."), id);
    const base = path.resolve(path.dirname(filename), id);
    assert.ok(base.startsWith(root + path.sep));
    return load(base + (fs.existsSync(base + ".tsx") ? ".tsx" : ".ts"));
  }, mod, mod.exports);
  cache.set(filename, mod.exports);
  return mod.exports;
}

const locale = load(path.join(root, "lib", "locale.ts"));
const hashes = new Set();
const targets = new Set();
const seen = new Set();
let count = 0;
for (lang of ["nl", "en"]) {
  for (const [key, paths] of Object.entries(locale.EVENT_PATHS)) {
    const Page = load(path.join(root, paths.nl, "page.tsx")).default;
    const html = renderToStaticMarkup(React.createElement(Page));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.equal((html.match(/id="event-contact"/g) || []).length, 1);
    assert.ok(html.includes('href="' + locale.PUBLIC_PATHS.reservations[lang] + '"'));
    assert.ok(!html.includes("/parties"));
    const address = html.match(/href="mailto:info@shahrestaurant.nl\?subject=([^"]+)&amp;body=([^"]+)"/);
    assert.ok(address, paths[lang]);
    const body = decodeURIComponent(address[2]);
    assert.ok(body.includes(key === "eventsCompanyLunches" ? (lang === "nl" ? "Kantooradres" : "Office address") : (lang === "nl" ? "Aantal gasten" : "Number of guests")));
    assert.match(html, /href="https:\/\/www.google.com\/maps\/dir\//);
    const images = [...html.matchAll(/<img\b[^>]+>/g)].map(m => m[0]);
    assert.equal(images.filter(img => img.includes('loading="eager"')).length, 1, paths[lang]);
    for (const img of images) {
      assert.match(img, /alt="[^"]{12,}"/);
      assert.match(img, /srcSet="/i);
      assert.match(img, /width="[0-9]+"/);
      assert.match(img, /height="[0-9]+"/);
      const src = img.match(/src="([^"]+)"/)[1];
      assert.ok(fs.existsSync(path.join(root, "..", "public", src)), src);
      seen.add(src);
    }
    if (key === "eventsGallery") {
      assert.equal(images.length, 19);
      const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(m => JSON.parse(m[1])).find(s => s["@type"] === "ImageGallery");
      assert.equal(schema.inLanguage, lang === "nl" ? "nl-NL" : "en");
      assert.equal(schema.image.length, images.length);
      schema.image.forEach((photo, i) => {
        assert.equal(photo["@type"], "ImageObject");
        assert.ok(photo.description && photo.caption && photo.width && photo.height);
        assert.ok(images[i].includes('src="' + new URL(photo.contentUrl).pathname + '"'));
        assert.ok(html.includes('href="' + new URL(photo.contentUrl).pathname + '"'));
      });
      for (const match of html.matchAll(/<figure id="([^"]+)"/g)) targets.add(paths[lang] + "#" + match[1]);
    } else {
      assert.equal(images.length, 1);
      const link = html.match(/href="([^"]*\/gallery#[^"]+)"/);
      assert.ok(link);
      hashes.add(link[1]);
      assert.match(html, /id="event-options"/);
    }
    if (key === "eventsBirthdays") {
      assert.equal((html.match(/<details/g) || []).length, 4);
      assert.equal((html.match(/href="mailto:info@shahrestaurant.nl\?subject=/g) || []).length, 5);
    }
    if (key === "eventsCompanyLunches") {
      assert.ok(html.includes("€48"));
      assert.ok(!/two-course|three-course|tweegangen|drie gangen/i.test(html));
    }
    count++;
  }
}
assert.equal(count,14);
assert.equal(seen.size,19);
assert.equal(hashes.size,12);
for (const href of hashes) assert.ok(targets.has(href), href);
console.log("Events offline checks passed", { pages: count, galleryFrames: seen.size, deepLinks: hashes.size, liveAPIs: 0 });
