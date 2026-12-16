/* eslint-disable @typescript-eslint/no-require-imports -- Offline execution of real route/metadata/JSX modules with isolated browser/data dependencies. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { NextRequest } = require("next/server");
const root = path.resolve(__dirname, "..");
globalThis.fetch = () => { throw new Error("Network requests are forbidden in this offline test"); };
const source = file => fs.readFileSync(path.join(root, file), "utf8");
function load(file, imports = {}) {
  const output = ts.transpileModule(source(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const evaluated = { exports: {} };
  new Function("require", "module", "exports", output)(id => {
    if (id.endsWith("/ShahArrow")) return load("app/components/ShahArrow.tsx");
    if (id === "react-icons/fi") return require(id);
    if (Object.hasOwn(imports, id)) return imports[id];
    if (["react", "react/jsx-runtime", "react-icons/fa6", "next/server"].includes(id)) return require(id);
    const iconPack = id.match(/(?:^|\/)icons\/(fa6|si|md)$/)?.[1];
    if (iconPack) {
      const resolved = path.relative(root, path.resolve(root, path.dirname(file), id + ".tsx")).replaceAll("\\", "/");
      assert.equal(resolved, `app/components/icons/${iconPack}.tsx`);
      return load(resolved, { "../SpriteIcon": load("app/components/SpriteIcon.tsx") });
    }
    if (id.endsWith(".css")) return { default: new Proxy({}, { get: (_target, key) => String(key) }) };
    throw new Error(`Unexpected dependency ${id} in ${file}`);
  }, evaluated, evaluated.exports);
  return evaluated.exports;
}
const locale = load("app/lib/locale.ts");
const christmas = load("app/lib/christmas.ts");
let amsterdamNow = "2026-12-12T18:00";
const clock = { amsterdamDateTime: () => amsterdamNow };
const festive = load("app/lib/festive.ts", { "./christmas": christmas, "./restaurantClock": clock });
const interior = load("app/lib/interiorPhotography.ts");
const editedPhotos = load("app/lib/editedRestaurantPhotos.ts");
const site = load("app/lib/seo.ts", {
  "./locale": locale, "./christmas": christmas, "./restaurantClock": clock, "./festive": festive,
  "./interiorPhotography": interior, "./editedRestaurantPhotos": editedPhotos, "./homeContent": load("app/lib/homeContent.ts"),
});
const assets = load("app/lib/interiorPhotoAssets.ts");
const eventSeo = load("app/lib/eventSeo.ts", { "./locale": locale, "./seo": site });
const shell = load("app/components/EventsShell.tsx", { "../lib/seo": site });
const cookieNotice = load("app/lib/cookieNotice.ts");
const translations = load("app/lib/translations.ts").translations;
const allPairs = { ...locale.PUBLIC_PATHS, ...locale.EVENT_PATHS };
const allRoutes = Object.values(allPairs).flatMap(Object.values);
let pathname = "/events", renderedLanguage = "nl", guardCalls = 0;
const providers = {
  useLang: () => ({ lang: renderedLanguage, t: translations[renderedLanguage], setLang: () => {} }),
  useStore: () => ({ cart: {}, currentUser: null, socialLinks: [] }),
  useTheme: () => ({ theme: "light", toggleTheme: () => {} }),
};
const NativeLink = ({ href, children, ...props }) => { delete props.prefetch; return React.createElement("a", { ...props, href }, children); };
const Link = load("app/components/LocaleLink.tsx", { "next/link": { default: NativeLink }, "../providers": providers, "../lib/locale": locale }).default;
const crumbs = load("app/components/EventBreadcrumbs.tsx", { "./LocaleLink": { default: Link }, "../providers": providers, "../lib/locale": locale });
const cta = load("app/components/EventsContactCta.tsx", { "./LocaleLink": { default: Link }, "../providers": providers });
const galleryPhotos = load("app/lib/eventGalleryPhotos.ts");
const galleryFallbacks = load("app/lib/eventGalleryJpegFallbacks.ts");
const galleryPhoto = load("app/components/EventGalleryPhoto.tsx", {
  "../lib/interiorPhotoAssets": assets,
  "../lib/editedRestaurantPhotos": editedPhotos,
  "../lib/eventGalleryPhotos": galleryPhotos,
  "../lib/eventGalleryJpegFallbacks": galleryFallbacks,
  "next/image": { default: ({ src, alt }) => React.createElement("img", { src, alt }) },
});
const hero = load("app/events/EventHero.tsx", {
  "../components/LocaleLink": { default: Link }, "../components/EventGalleryPhoto": galleryPhoto,
  "../lib/interiorPhotography": interior, "../providers": providers,
});
const diningImports = { "next/link": { default: NativeLink }, "../lib/locale": locale, "../lib/festive": festive, "../lib/christmas": christmas };
const dinner = load("app/kerstdiner-amsterdam/ChristmasDinner.tsx", {
  ...diningImports, "../lib/restaurantClock": clock,
  "./DinnerPlanner": load("app/kerstdiner-amsterdam/DinnerPlanner.tsx", {
    ...diningImports, "../components/ChristmasDates": load("app/components/ChristmasDates.tsx", diningImports),
    "../lib/restaurantClock": clock,
  }),
  "../components/Breadcrumbs": load("app/components/Breadcrumbs.tsx", { ...diningImports, "../lib/seo": site }),
  "../components/ChristmasDates": load("app/components/ChristmasDates.tsx", diningImports),
  "./ChristmasGallery": load("app/kerstdiner-amsterdam/ChristmasGallery.tsx", {
    ...diningImports, "../components/FestivePhoto": load("app/components/FestivePhoto.tsx", diningImports),
  }),
});
const navigation = { usePathname: () => pathname, useRouter: () => ({ push: () => {} }) };
const guestNavigation = load("app/components/guestNavigation.ts", {
  "../lib/locale": locale, "../lib/christmas": christmas, "../lib/restaurantClock": clock,
});
const header = load("app/components/header.tsx", {
  "./SideDrawer": load("app/components/SideDrawer.tsx"),
  "./guestNavigation": guestNavigation,
  "./LocaleLink": { default: Link }, "../lib/locale": locale, "./BrandLogo": { BrandLogo: () => null },
  "next/navigation": navigation, "../lib/clientStorage": { writeSessionValue: () => true }, "../providers": providers,
});
const footer = load("app/components/footer.tsx", {
  "./guestNavigation": guestNavigation, "next/navigation": navigation,
  "./LocaleLink": { default: Link }, "./BrandLogo": { BrandLogo: () => null }, "../providers": providers,
  "./socialIcons": { SOCIAL_PLATFORMS: [] }, "../lib/locale": locale,
  "./other-brands": load("app/components/other-brands.tsx", { "./related-sites": load("app/components/related-sites.ts") }),
});
const consent = load("app/components/CookieConsent.tsx", {
  "./LocaleLink": { default: Link }, "../providers": providers, "../lib/cookieNotice": cookieNotice,
  "../lib/locale": locale, "../lib/visitorSignals": load("app/lib/visitorSignals.ts"),
  "next/dynamic": { default: () => () => null },
});
const { proxy } = load("proxy.ts", { "./app/lib/locale": locale, "./app/lib/eventAccess": { hasEventAdminAccess: async () => { guardCalls++; return false; } } });
const request = url => new NextRequest(url, { headers: { host: new URL(url).host, "x-shah-locale": "forged", "x-shah-path": "/forged" } });
const rootLayout = load("app/layout.tsx", {
  "./lib/introSession": load("app/lib/introSession.ts"),
  "./lib/introMedia": load("app/lib/introMedia.ts"),
  "./lib/festive": festive, "./components/Snowfall": load("app/components/Snowfall.tsx"),
  "next/headers": {
    headers: async () => new Headers({ "x-shah-path": pathname, "x-shah-locale": locale.getLocalizedRoute(pathname)?.locale || "nl" }),
    cookies: async () => ({ get: () => undefined }),
  },
  "./lib/locale": locale, "./lib/seo": site, "./lib/cookieNotice": cookieNotice, "./lib/translations": { translations },
  "./components/CinematicSections": { CinematicSections: () => null },
  "./providers": { Providers: ({ initialLang, initialDictionaries, children }) => {
    assert.deepEqual(Object.keys(initialDictionaries), [initialLang]);
    assert.deepEqual(initialDictionaries[initialLang], translations[initialLang]);
    renderedLanguage = initialLang; return children;
  } },
  "./components/header": header, "./components/footer": footer, "./components/CookieConsent": consent,
}).default;
const expectedHeadings = {
  events: { nl: "Momenten die het vieren waard zijn", en: "Occasions worth celebrating" },
  eventsAbout: { nl: "Over Shah Restaurant Amsterdam", en: "About Shah Restaurant Amsterdam" },
  eventsGallery: { nl: "Sfeer, gerechten en momenten", en: "Ambiance, dishes and moments" },
  eventsBirthdays: { nl: "Vier uw verjaardag bij Shah Restaurant", en: "Celebrate your birthday at Shah Restaurant" },
  eventsCelebrations: { nl: "Bruiloften & vieringen bij Shah Restaurant", en: "Weddings & celebrations at Shah Restaurant" },
  eventsCompanyCatering: { nl: "Bedrijfscatering", en: "Corporate catering" },
  eventsCompanyLunches: { nl: "Bedrijfslunches & kantoor-catering in Amsterdam", en: "Company lunches & office catering in Amsterdam" },
};
const decode = text => text.replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
const plain = text => decode(text.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
function languages(paths, base = "") {
  return { "nl-NL": base + paths.nl, en: base + paths.en, ...(paths.ru ? { ru: base + paths.ru } : {}), "x-default": base + paths.nl };
}
const stats = { publicRoutes: 0, slashRedirects: 0, caseRedirects: 0, eventMetadata: 0, eventServerRenders: 0, christmasServerRenders: 0 };
(async () => {
  assert.equal(allRoutes.length, 30);
  assert.equal(new Set(allRoutes).size, 30);
  assert.equal(Object.keys(locale.PUBLIC_PATHS).length, 6);
  assert.deepEqual(locale.PUBLIC_PATHS.christmas, {
    nl: "/kerstdiner-amsterdam", en: "/en/christmas-dinner-amsterdam", ru: "/ru/christmas-dinner-amsterdam",
  });
  assert.equal(locale.contentLang("ru"), "en");
  for (const [key, paths] of Object.entries(allPairs)) {
    const hasRussian = ["home", "menu", "christmas", "reservations"].includes(key);
    assert.deepEqual(locale.availableLocales(paths), hasRussian ? ["nl", "en", "ru"] : ["nl", "en"]);
    // A destination link falls back to English; explicitly switching language goes to the Russian home.
    assert.equal(locale.localePath(paths.nl + "?q=one#target", "ru"), (hasRussian ? paths.ru : paths.en) + "?q=one#target");
    assert.equal(locale.switchLocalePath(paths.en, "ru"), hasRussian ? paths.ru : "/ru");
  }
  assert.equal(locale.getPublicRoute("/events"), null);
  assert.equal(locale.getPublicRoute("/en/events"), null);
  for (const [key, paths] of Object.entries(allPairs)) for (const lang of Object.keys(paths)) {
    const route = paths[lang], info = locale.getLocalizedRoute(route);
    assert.ok(fs.existsSync(path.join(root, "app", route, "page.tsx")), route);
    assert.equal(info.key, key); assert.equal(info.locale, lang); assert.equal(info.canonical, route);
    assert.equal(locale.resolveSiteLocale(route, lang === "nl" ? "en" : "nl"), lang, "URL wins over the opposite saved preference");
    assert.equal(locale.localePath(paths.nl + "?q=one%20two#target", lang), route + "?q=one%20two#target");
    assert.equal(locale.localePath(paths.en, lang), route);
    const response = await proxy(request(site.SITE_URL + route));
    assert.equal(response.status, 200); assert.equal(response.headers.get("location"), null);
    assert.equal(response.headers.get("x-middleware-request-x-shah-locale"), lang);
    assert.equal(response.headers.get("x-middleware-request-x-shah-path"), route);
    stats.publicRoutes++;
    if (route !== "/") {
      const slash = await proxy(request(site.SITE_URL + route + "/?q=one%20two"));
      assert.equal(slash.status, 308); assert.equal(slash.headers.get("location"), site.SITE_URL + route + "?q=one%20two"); stats.slashRedirects++;
      const upper = await proxy(request(site.SITE_URL + route.toUpperCase() + "/?q=one%20two"));
      assert.equal(upper.status, 308); assert.equal(upper.headers.get("location"), site.SITE_URL + route + "?q=one%20two"); stats.caseRedirects++;
    }
  }
  assert.equal(guardCalls, 0);
  const www = await proxy(request("https://www.shahrestaurant.nl/EN/EVENTS/GALLERY/?q=one%20two"));
  assert.equal(www.headers.get("location"), site.SITE_URL + "/en/events/gallery?q=one%20two");
  assert.equal(locale.localePath("/parties", "en"), "/parties");
  assert.equal(locale.getLocalizedRoute("/en/parties"), null);
  assert.equal((await proxy(request(site.SITE_URL + "/parties"))).status, 404);
  assert.equal((await proxy(request(site.SITE_URL + "/api/parties"))).status, 403);
  assert.equal((await proxy(request(site.SITE_URL + "/api/parties/webhook"))).status, 200);
  assert.equal(guardCalls, 2);
  const titles = [], descriptions = [];
  for (const [key, paths] of Object.entries(locale.EVENT_PATHS)) for (const lang of ["nl", "en"]) {
    const m = eventSeo.eventMetadata(key, lang), title = m.title.absolute;
    assert.ok(title.length >= 50 && title.length <= 60); assert.ok(m.description.length >= 140 && m.description.length <= 158);
    assert.equal(m.alternates.canonical, paths[lang]);
    assert.deepEqual(m.alternates.languages, { "nl-NL": paths.nl, en: paths.en, "x-default": paths.nl });
    assert.equal(m.robots.index, true); assert.equal(m.robots.follow, true);
    assert.equal(m.openGraph.title, title); assert.equal(m.openGraph.description, m.description); assert.equal(m.openGraph.url, paths[lang]);
    assert.equal(m.openGraph.locale, lang === "nl" ? "nl_NL" : "en_GB");
    assert.deepEqual(m.openGraph.images, [{ url: site.SOCIAL_IMAGE, width: 1200, height: 630, alt: "Shah Restaurant in Amsterdam-Noord" }]);
    assert.equal(m.twitter.title, title); assert.equal(m.twitter.description, m.description); assert.equal(m.twitter.card, "summary_large_image"); assert.deepEqual(m.twitter.images, [site.SOCIAL_IMAGE]);
    titles.push(title); descriptions.push(m.description); stats.eventMetadata++;
    const segment = paths.nl.slice("/events".length), base = "app" + paths.nl + "/page.tsx";
    const view = load(base, {
      "./EventHero": hero, "../EventHero": hero, "../components/EventsContactCta": cta,
      [segment ? "../../components/EventBreadcrumbs" : "../components/EventBreadcrumbs"]: crumbs,
      [segment ? "../../components/LocaleLink" : "../components/LocaleLink"]: { default: Link },
      [segment ? "../../providers" : "../providers"]: providers,
      "../../lib/locale": locale, "../../lib/seo": site, "../../lib/editedRestaurantPhotos": editedPhotos,
      "../../lib/interiorPhotoAssets": assets, "../../lib/interiorPhotography": interior,
      "../../components/EventsContactCta": cta, "../../components/EventGalleryPhoto": galleryPhoto, "../../lib/eventGalleryPhotos": galleryPhotos,
    });
    let Page = view.default;
    if (lang === "en") {
      const wrapped = load("app" + paths.en + "/page.tsx", {
        [segment ? "../../../events" + segment + "/page" : "../../events/page"]: view,
        "../../../lib/eventSeo": eventSeo,
      });
      if (segment) assert.equal(wrapped.metadata.alternates.canonical, paths.en);
      Page = wrapped.default;
    }
    const parent = lang === "en"
      ? load("app/en/events/layout.tsx", { "../../lib/eventSeo": eventSeo, "../../components/EventsShell": shell })
      : load("app/events/layout.tsx", { "../lib/eventSeo": eventSeo, "../components/EventsShell": shell });
    pathname = paths[lang];
    const html = renderToStaticMarkup(await rootLayout({ children: React.createElement(parent.default, null, React.createElement(Page)) }));
    assert.ok(html.includes('<html lang="' + lang + '"'));
    const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map(x => plain(x[1]));
    assert.deepEqual(h1, [expectedHeadings[key][lang]], "Existing translated page heading is server-rendered");
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(x => JSON.parse(x[1]));
    const graph = schemas.find(x => x["@graph"]); assert.deepEqual(graph, site.siteSchema(lang));
    assert.equal(schemas.filter(x => x["@graph"]).length, 1);
    assert.equal(schemas.filter(x => x["@type"] === "Restaurant").length, 0);
    const breadcrumb = schemas.find(x => x["@type"] === "BreadcrumbList");
    const crumbLabel = lang === "nl" ? "Kruimelpad" : "Breadcrumb";
    assert.equal((html.match(new RegExp('<nav\\b[^>]*aria-label="' + crumbLabel + '"', "g")) || []).length, 1);
    assert.equal(breadcrumb.itemListElement.at(-1).item, site.SITE_URL + paths[lang]);
    assert.equal(breadcrumb.itemListElement[0].item, site.SITE_URL + locale.PUBLIC_PATHS.home[lang]);
    if (segment) assert.equal(breadcrumb.itemListElement[1].item, site.SITE_URL + locale.EVENT_PATHS.events[lang]);
    for (const schema of schemas.filter(x => ["Service", "ImageGallery"].includes(x["@type"]))) assert.equal(schema.url, site.SITE_URL + paths[lang]);
    for (const match of html.matchAll(/<a\b[^>]*>/g)) {
      if (match[0].includes("data-language-link")) continue;
      const href = decode(match[0].match(/href="([^"]*)"/)?.[1] || "");
      if (!href.startsWith("/") || href.startsWith("//")) continue;
      const target = locale.getLocalizedRoute(href.split(/[?#]/, 1)[0]);
      if (target) assert.equal(target.locale, lang, `${pathname} href ${href}`);
    }
    const languageLinks = [...html.matchAll(/<a\b[^>]*>/g)].map(match => match[0]).filter(tag => tag.includes("data-language-link"));
    assert.ok(languageLinks.some(tag => tag.includes('href="' + paths[lang === "en" ? "nl" : "en"] + '"')));
    assert.ok(languageLinks.some(tag => tag.includes('href="/ru"') && tag.includes('lang="ru"')));
    if (key === "eventsCelebrations") {
      assert.equal((html.match(/href="#event-contact"/g) || []).length, 6);
      assert.equal((html.match(/id="event-contact"/g) || []).length, 1);
      assert.ok(html.includes('href="tel:+31203412995"'));
      assert.ok(html.includes('href="mailto:info@shahrestaurant.nl"'));
      const service = schemas.find(x => x["@type"] === "Service");
      assert.ok(service.audience.audienceType.includes("100"));
      assert.ok(m.description.includes("100"));
    }
    stats.eventServerRenders++;
  }
  for (const [key, paths] of Object.entries(locale.PUBLIC_PATHS)) for (const lang of Object.keys(paths)) {
    const metadata = site.publicMetadata(key, lang);
    assert.equal(metadata.alternates.canonical, paths[lang]);
    assert.deepEqual(metadata.alternates.languages, languages(paths));
    assert.equal(metadata.robots.index, true);
    assert.equal(metadata.openGraph.url, paths[lang]);
    if (key === "christmas") {
      const restaurant = site.siteSchema(lang)["@graph"].find(item => item["@type"] === "Restaurant");
      assert.equal(restaurant.maximumAttendeeCapacity, 100);
      assert.equal(restaurant.potentialAction["@type"], "ReserveAction");
      assert.equal(restaurant.potentialAction.target, site.SITE_URL + locale.PUBLIC_PATHS.reservations[lang]);
      assert.match(metadata.title.absolute, /24.*25/);
      assert.match(metadata.title.absolute, /2026/);
      assert.ok(metadata.description.includes(String(christmas.CHRISTMAS_PRICE_CENTS / 100)));
      assert.equal(metadata.openGraph.images[0].url, festive.photoJpeg(festive.DINNER_PHOTOS[0]));
      assert.equal(metadata.openGraph.images[0].alt, festive.PHOTO_ALT[festive.DINNER_PHOTOS[0]][lang]);
      assert.equal(metadata.openGraph.images[0].height, 400);
      assert.ok(fs.existsSync(path.join(root, "public", metadata.openGraph.images[0].url)));
    }
    titles.push(metadata.title.absolute); descriptions.push(metadata.description);
  }
  assert.equal(new Set(titles).size, 30); assert.equal(new Set(descriptions).size, 30);
  // Guests may arrive from a search result or a shared link after an evening has ended.
  for (const [lang, route] of Object.entries(locale.PUBLIC_PATHS.christmas)) {
    const { default: Page } = load("app" + route + "/page.tsx", {
      [lang === "nl" ? "./ChristmasDinner" : "../../kerstdiner-amsterdam/ChristmasDinner"]: dinner,
    });
    const reservations = locale.PUBLIC_PATHS.reservations[lang];
    for (const [now, dates] of [
      ["2026-12-24T21:29", ["2026-12-24", "2026-12-25"]],
      ["2026-12-24T21:30", ["2026-12-25"]],
      ["2026-12-25T21:30", []],
    ]) {
      amsterdamNow = now;
      const html = renderToStaticMarkup(React.createElement(Page));
      const links = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
      assert.deepEqual(links.filter(href => href.includes("?kerst=")), dates.map(day => reservations + "?kerst=" + day));
      assert.ok(links.includes(reservations) && links.includes(locale.PUBLIC_PATHS.menu[lang]));
      assert.ok(html.includes(festive.FESTIVE_COPY[lang].title));
      assert.equal(html.includes(christmas.CHRISTMAS_DRINK), dates.length > 0);
      const metadata = site.publicMetadata("christmas", lang);
      assert.equal(metadata.alternates.canonical, route);
      assert.equal(metadata.title.absolute.includes("2026"), dates.length > 0);
      assert.equal(metadata.title.absolute.includes("24"), dates.length === 2);
      assert.equal(metadata.title.absolute.includes("25"), dates.length > 0);
      assert.equal((html.match(/<picture\b/g) ?? []).length, 7);
      assert.equal((html.match(/data-thumbnail="true"/g) ?? []).length, 6);
      assert.equal((html.match(/loading="eager"/g) ?? []).length, 1);
      for (const photo of festive.DINNER_PHOTOS) {
        assert.ok(html.includes(festive.photoJpeg(photo)));
        assert.ok(html.includes(festive.PHOTO_ALT[photo][lang]));
      }
      assert.equal(metadata.description.includes("€"), dates.length > 0);
      stats.christmasServerRenders++;
    }
  }
  // Validate the actual variants referenced by the picture elements, not just their URLs.
  const sharp = require("sharp");
  const photos = [...festive.HOME_PHOTOS, ...festive.DINNER_PHOTOS, "festive-entrance", "thali"];
  assert.equal(photos.length, 11);
  assert.equal(new Set(photos).size, 11);
  const outputs = new Map();
  for (const id of photos) {
    for (const lang of ["nl", "en", "ru"]) assert.ok(festive.PHOTO_ALT[id][lang].length > 20);
    const dish = id === "thali";
    const expected = dish ? [240, 420, 720, 1080, 1448] : [480, 828, 1200, 1620, 2172];
    outputs.set(festive.photoJpeg(id), { width: dish ? 1080 : 1200, dish });
    for (const type of ["avif", "webp", "jpg"]) {
      for (const thumbnail of festive.DINNER_PHOTOS.includes(id) ? [false, true] : [false]) {
        const widths = festive.photoSources(id, type, thumbnail).split(", ").map(candidate => {
          const [url, descriptor] = candidate.split(" ");
          const width = parseInt(descriptor, 10);
          assert.ok(url.endsWith(`/${id}-${width}.${type}`));
          outputs.set(url, { width, dish });
          return width;
        });
        if (type === "jpg") {
          assert.deepEqual(widths, thumbnail ? [360] : dish ? [420, 1080] : [480, 828, 1200]);
          assert.ok(outputs.has(festive.photoJpeg(id, thumbnail)));
        } else assert.deepEqual(widths, thumbnail ? [240, 360, 480] : expected);
      }
    }
  }
  for (const [url, { width, dish }] of outputs) {
    const file = path.join(root, "public", url);
    const meta = await sharp(file).metadata();
    assert.equal(meta.width, width, url);
    assert.equal(meta.height, dish ? width * 3 / 4 : width / 3, url);
    assert.ok(!meta.exif && !meta.xmp && !meta.iptc, url);
    assert.ok(fs.statSync(file).size < 400 * 1024, url);
  }
  console.log(`Verified ${photos.length} festive photos and ${outputs.size} uncropped files`);
  amsterdamNow = "2026-12-12T18:00";
  const makeSitemap = load("app/sitemap.ts", {
    "./lib/editedRestaurantPhotos": editedPhotos, "./lib/eventGalleryJpegFallbacks": galleryFallbacks,
    "./lib/christmas": christmas, "./lib/restaurantClock": clock,
    "./lib/locale": locale, "./lib/seo": site, "./lib/festive": festive, "./lib/interiorPhotography": interior,
  }).default;
  const sitemap = makeSitemap();
  assert.equal(sitemap.length, 30); assert.equal(new Set(sitemap.map(x => x.url)).size, 30);
  for (const [key, paths] of Object.entries(allPairs)) for (const lang of Object.keys(paths)) {
    const row = sitemap.find(x => x.url === site.SITE_URL + paths[lang]); assert.ok(row, key);
    assert.deepEqual(row.alternates.languages, languages(paths, site.SITE_URL));
    const photos = key === "christmas" ? festive.DINNER_PHOTOS
      : key === "home" ? festive.HOME_PHOTOS : key === "reservations" ? ["festive-entrance", "thali"] : [];
    const linked = (row.images || []).filter(image => image.includes("/christmas-2026-"));
    assert.deepEqual(linked, photos.map(photo => site.SITE_URL + festive.photoJpeg(photo)));
    for (const image of linked) assert.ok(fs.existsSync(path.join(root, "public", new URL(image).pathname)));
  }
  for (const [now, count] of [["2026-12-25T21:30", 1], ["2027-01-02T00:00", 0]]) {
    amsterdamNow = now;
    const rows = makeSitemap();
    for (const url of Object.values(locale.PUBLIC_PATHS.reservations)) {
      const booking = rows.find(row => row.url === site.SITE_URL + url);
      assert.equal(booking.images?.length || 0, count);
      assert.ok(!booking.images?.some(image => image.includes("thali")));
    }
  }
  assert.ok(sitemap.every(x => !x.url.includes("/parties")));
  const robots = load("app/robots.ts", { "./lib/seo": site }).default();
  assert.ok(!robots.rules.disallow.includes("/parties")); assert.ok(!robots.rules.disallow.includes("/events")); assert.ok(!robots.rules.disallow.includes("/en/events"));
  console.log(JSON.stringify({ ...stats, uniqueMetadataSets: titles.length, sitemapUrls: sitemap.length,
    sitemapAlternates: sitemap.reduce((sum, item) => sum + Object.keys(item.alternates.languages).length, 0),
    eventPairs: Object.keys(locale.EVENT_PATHS).length, privatePartyGuestChecksPass: true, coreOnlyRouteApiPreserved: true, networkCalls: 0, productionDatabaseCalls: 0, compiledHttpVerification: false }));
})().catch(error => { console.error(error); process.exitCode = 1; });
