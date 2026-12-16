/* eslint-disable @typescript-eslint/no-require-imports -- Offline rendering of selected real TS and TSX modules. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");
const sharp = require("sharp");
const root = path.resolve(__dirname, "..");
const asset = src => path.join(root, "public", src);
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
const json = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
globalThis.fetch = () => { throw Error("No network requests in offline SEO tests"); };

function load(file, imports = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const result = {};
  new Function("require", "exports", outputText)(id => {
    if (id === "react/jsx-runtime") return require(id);
    assert.ok(Object.hasOwn(imports, id), file + " unexpected import " + id);
    return imports[id];
  }, result);
  return result;
}

const locale = load("app/lib/locale.ts");
const { SITE_LOCALES, HREFLANG, PUBLIC_PATHS, EVENT_PATHS } = locale;
const interior = load("app/lib/interiorPhotography.ts");
const edited = load("app/lib/editedRestaurantPhotos.ts");
const gallery = load("app/lib/eventGalleryJpegFallbacks.ts");
const copy = load("app/lib/homeContent.ts");
const christmas = load("app/lib/christmas.ts");
function fixtures(now = "2026-12-12T18:00") {
  const clock = { amsterdamDateTime: () => now };
  const festive = load("app/lib/festive.ts", { "./christmas": christmas, "./restaurantClock": clock });
  const seo = load("app/lib/seo.ts", {
    "./locale": locale, "./christmas": christmas, "./festive": festive, "./restaurantClock": clock,
    "./interiorPhotography": interior, "./editedRestaurantPhotos": edited, "./homeContent": copy,
  });
  const sitemap = load("app/sitemap.ts", {
    "./lib/locale": locale, "./lib/seo": seo, "./lib/festive": festive, "./lib/christmas": christmas,
    "./lib/restaurantClock": clock, "./lib/interiorPhotography": interior, "./lib/editedRestaurantPhotos": edited,
    "./lib/eventGalleryJpegFallbacks": gallery,
  }).default();
  return { sitemap, seo };
}
const { seo, sitemap } = fixtures();
const base = seo.SITE_URL;
const graph = lang => seo.siteSchema(lang)["@graph"];
const restaurant = lang => graph(lang).find(node => node["@type"] === "Restaurant");

test("canonical pages are fully interlinked and sitemap images resolve to distinct public files", () => {
  const entries = new Map(sitemap.map(entry => [entry.url, entry]));
  assert.equal(entries.size, 30);
  assert.equal(entries.size, sitemap.length);
  for (const [key, paths] of Object.entries({ ...PUBLIC_PATHS, ...EVENT_PATHS })) {
    for (const [lang, pathname] of Object.entries(paths)) {
      const row = entries.get(base + pathname);
      assert.equal(row.alternates.languages["x-default"], base + paths.nl);
      for (const [code, url] of Object.entries(paths)) {
        const alternate = row.alternates.languages[HREFLANG[code]];
        assert.equal(alternate, base + url);
        assert.equal(entries.get(alternate).alternates.languages[HREFLANG[lang]], row.url);
      }
      if (PUBLIC_PATHS[key]) assert.equal(row.url, base + seo.publicMetadata(key, lang).alternates.canonical);
      const urls = row.images || [];
      assert.equal(new Set(urls).size, urls.length);
      for (const src of urls) {
        const url = new URL(src);
        assert.equal(url.origin, base);
        assert.match(url.pathname, /^\/brand\/.*\.jpg$/);
        assert.ok(fs.existsSync(asset(url.pathname)), url.pathname);
      }
      if (key === "home") assert.equal(urls.length, 14);
      if (key === "eventsGallery") assert.equal(urls.length, 19);
      if (key === "menu") assert.deepEqual(urls, [base + seo.publicMetadata("menu", lang).openGraph.images[0].url]);
    }
  }
});

test("year-round room and food pictures survive the end of the festive season", () => {
  const winter = fixtures("2027-01-02T18:00").sitemap;
  for (const lang of SITE_LOCALES) {
    const row = key => winter.find(entry => entry.url === base + PUBLIC_PATHS[key][lang]);
    assert.equal(row("home").images.length, 11);
    assert.ok(row("home").images.every(url => !url.includes("christmas-2026")));
    assert.equal(row("reservations").images, undefined);
    assert.equal(row("menu").images.length, 1);
  }
});

test("the 16 public page previews use matching Open Graph and Twitter descriptions and actual file dimensions", async () => {
  for (const [key, paths] of Object.entries(PUBLIC_PATHS)) {
    const descriptions = new Set();
    for (const lang of Object.keys(paths)) {
      const { openGraph, twitter } = seo.publicMetadata(key, lang);
      const [image] = openGraph.images;
      assert.deepEqual(twitter.images, [{ url: image.url, alt: image.alt }]);
      const { width, height, format } = await sharp(asset(image.url)).metadata();
      assert.deepEqual([image.width, image.height, image.type], [width, height, "image/" + format]);
      assert.ok(image.alt.trim().length > 15);
      descriptions.add(image.alt);
    }
    assert.equal(descriptions.size, Object.keys(paths).length);
  }
  for (const lang of SITE_LOCALES) {
    const descriptions = ["tableAlt", "dishAlt", "barAlt"].map(key => copy.homeContent[lang][key]);
    assert.equal(new Set(descriptions).size, 3);
    assert.ok(descriptions.every(description => !description.includes("Amsterdam-Noord")));
  }
});

test("restaurant schema connects the website, photos, map, menu and booking targets", () => {
  for (const lang of SITE_LOCALES) {
    const venue = restaurant(lang);
    const site = graph(lang).find(node => node["@type"] === "WebSite");
    assert.equal(site.about["@id"], venue["@id"]);
    const brand = graph(lang).find(node => node["@type"] === "Brand");
    assert.equal(brand["@id"], "https://shahrestaurant.nl/#brand");
    assert.equal(venue.brand["@id"], brand["@id"]);
    const home = seo.siteSchema(lang, "home")["@graph"].find(node => node["@type"] === "WebPage");
    assert.equal(home.mainEntity["@id"], venue["@id"]);
    assert.equal(home.mentions["@id"], "https://shahtogo.nl/#organization");
    assert.deepEqual(home.relatedLink, ["amsterdam", "utrecht"].map(id =>
      "https://shahtogo.nl" + PUBLIC_PATHS.home[lang] + "?location=" + id));
    assert.equal(venue.acceptsReservations, base + PUBLIC_PATHS.reservations[lang]);
    assert.equal(venue.potentialAction.target, venue.acceptsReservations);
    assert.equal(venue.hasMenu.url, base + PUBLIC_PATHS.menu[lang]);
    assert.equal(new URL(venue.hasMap).searchParams.get("query"), [venue.geo.latitude, venue.geo.longitude].join(","));
    assert.equal(new Set(venue.image.map(photo => photo["@id"])).size, 3);
    for (const key of ["home", "menu", "reservations"]) {
      const [image] = seo.publicMetadata(key, lang).openGraph.images;
      const photo = venue.image.find(item => item.contentUrl === base + image.url);
      assert.equal(photo.caption, image.alt);
      assert.deepEqual([photo.width, photo.height, photo.encodingFormat], [image.width, image.height, image.type]);
    }
  }
});

test("accessible breadcrumb order and canonical structured trail agree in every public locale", () => {
  const { Breadcrumbs } = load("app/components/Breadcrumbs.tsx", {
    "../lib/locale": locale, "../lib/seo": seo, "next/link": { default: "a" },
  });
  for (const [page, paths] of Object.entries(PUBLIC_PATHS)) {
    if (page === "home") continue;
    for (const [lang, url] of Object.entries(paths)) {
      const html = render(Breadcrumbs, { page, locale: lang });
      assert.match(html, /<ol role="list"/);
      assert.match(html, /aria-current="page"/);
      assert.equal(html.match(/<li\b/g).length, 2);
      const trail = json(html);
      assert.equal(trail["@id"], base + url + "#breadcrumb");
      assert.deepEqual(trail.itemListElement.map(item => item.item), [base + PUBLIC_PATHS.home[lang], base + url]);
      assert.ok(html.includes('href="' + PUBLIC_PATHS.home[lang] + '"'));
    }
  }
});

function renderMenu(lang, products) {
  const { MenuSchema } = load("app/components/MenuSchema.tsx", {
    "../lib/locale": locale, "../lib/categoryLabels": load("app/lib/categoryLabels.ts"),
    "../providers": { useLang: () => ({ lang }) },
  });
  return render(MenuSchema, { products });
}
const dish = {
  brand: "tandoor", id: "dish /?&Ж", name: "Test </script>", price: 4.5, category: "Bread",
  description: "Test description", descriptionNl: "Testomschrijving", image: "/photos/test.jpg",
};
test("synthetic dishes keep translated categories, EUR offers and exact deep links without duplicate or invalid items", () => {
  const invalid = [{ price: -1 }, { price: NaN }, { brand: "other" }, { id: "" }, { category: "" }, { name: " " }]
    .map(values => ({ ...dish, ...values }));
  for (const lang of SITE_LOCALES) {
    assert.equal(renderMenu(lang, invalid), "");
    const html = renderMenu(lang, [...invalid, dish, dish, { ...dish, id: "second", category: "Drinks" }]);
    assert.equal(html.match(/<\/script>/g).length, 1);
    const menu = json(html);
    assert.equal(menu["@id"], restaurant(lang).hasMenu["@id"]);
    assert.equal(menu.inLanguage, HREFLANG[lang]);
    assert.equal(menu.hasMenuSection.length, 2);
    const [section] = menu.hasMenuSection;
    assert.equal(section.name, { nl: "Brood", en: "Bread", ru: "Хлеб" }[lang]);
    assert.equal(section.hasMenuItem.length, 1);
    const [item] = section.hasMenuItem;
    assert.equal(item.name, dish.name);
    assert.equal(item.description, lang === "nl" ? dish.descriptionNl : dish.description);
    assert.equal(new URL(item.url).searchParams.get("dish"), dish.id);
    assert.equal(new URL(item.url).pathname, PUBLIC_PATHS.menu[lang]);
    assert.equal(item.offers.seller["@id"], restaurant(lang)["@id"]);
    assert.deepEqual([item.offers.price, item.offers.priceCurrency], ["4.50", "EUR"]);
    assert.equal(item.image, base + dish.image);
  }
});

test("only permanent public dish photos appear in menu data", () => {
  const remote = "https://example.ams3.digitaloceanspaces.com/dish.webp";
  const excluded = [
    "data:image/jpeg;base64,AAAA", "/api/file.jpg", "//example.test/img.jpg", "https://[",
    remote + "?signature=test", remote + "#test", "https://example.test/x.jpg", "/photos/../admin/file.jpg",
    "https://user@example.ams3.digitaloceanspaces.com/image.jpg",
  ];
  const products = [remote, ...excluded].map((image, id) => ({ ...dish, id: String(id), image }));
  const items = json(renderMenu("nl", products)).hasMenuSection[0].hasMenuItem;
  assert.equal(items.length, products.length);
  assert.equal(items[0].image, remote);
  assert.ok(items.slice(1).every(item => !Object.hasOwn(item, "image")));
});

test("Restaurant links keep the locale and distinguish the chooser from explicit shops", () => {
  const { OtherBrands } = load("app/components/other-brands.tsx", {
    "./related-sites": load("app/components/related-sites.ts"),
  });
  const { TakeawayFeature } = load("app/components/TakeawayFeature.tsx", {
    "../lib/locale": locale, "../lib/seo": seo,
    "./ShahPassage": { ShahPassage: ({ links }) => links.map(({ href, label }) => React.createElement("a", { key: href, href }, label)) },
    "./Skyline": { Skyline: () => null }, "./TakeawayFeature.module.css": { default: {} },
  });
  const url = "https://shahtogo.nl";
  const hrefs = html => Array.from(html.matchAll(/href="([^"]*)"/g), match => match[1]).filter(href => href.startsWith(url));
  const pending = process.env.NEXT_PUBLIC_SHAH_TO_GO_PENDING;
  delete process.env.NEXT_PUBLIC_SHAH_TO_GO_PENDING;
  try {
    for (const [language, prefix] of [["nl", "/"], ["en", "/en"], ["ru", "/ru"]]) {
      const expected = url + prefix;
      assert.deepEqual(hrefs(render(OtherBrands, { current: "restaurant", language })), [expected]);
      assert.deepEqual(hrefs(render(TakeawayFeature, { lang: language })), [
        expected + "?location=amsterdam", expected + "?location=utrecht",
      ]);
    }
  } finally {
    if (pending === undefined) delete process.env.NEXT_PUBLIC_SHAH_TO_GO_PENDING;
    else process.env.NEXT_PUBLIC_SHAH_TO_GO_PENDING = pending;
  }
});
