/* eslint-disable @typescript-eslint/no-require-imports -- Execute isolated TypeScript modules and React markup offline. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
globalThis.fetch = () => { throw Error("No fetches in navigation tests"); };
function load(file, dependencies = {}) {
  const script = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, "..", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  new Function("require", "exports", script)(id => {
    if (id.endsWith("/ShahArrow")) return load("app/components/ShahArrow.tsx");
    if (id === "react-icons/fi") return require(id);
    if (Object.hasOwn(dependencies, id)) return dependencies[id];
    if (["react", "react/jsx-runtime"].includes(id)) return require(id);
    throw Error("Unexpected dependency " + id);
  }, exports);
  return exports;
}
const locale = load("app/lib/locale.ts");
const { SITE_LOCALES, PUBLIC_PATHS, EVENT_PATHS } = locale;
const tools = load("app/components/guestNavigation.ts", {
  "../lib/locale": locale,
  "../lib/restaurantClock": load("app/lib/restaurantClock.ts"),
  "../lib/christmas": load("app/lib/christmas.ts"),
});
test("current item follows localized route identity and private navigation respects path boundaries", () => {
  for (const [key, paths] of Object.entries(EVENT_PATHS)) {
    for (const [lang, pathname] of Object.entries(paths)) {
      for (const [candidate, item] of Object.entries(EVENT_PATHS)) {
        assert.equal(tools.activeDestination(pathname, item.nl, lang), key === candidate);
      }
    }
  }
  assert.equal(tools.activeDestination("/account/settings", "/account", "en"), true);
  assert.equal(tools.activeDestination("/accounting", "/account", "en"), false);
  assert.equal(tools.activeDestination("/en/menu", "/order", "en"), true);
});
test("switching languages preserves equivalent booking and menu context and drops unrelated fallbacks", () => {
  for (const lang of SITE_LOCALES) {
    for (const guests of [9, 12, 20]) {
      const suffix = "?kerst=2026-12-24&guests=" + guests + "#booking-title";
      assert.equal(tools.languageDestination("/en/reservations", lang, suffix).href, PUBLIC_PATHS.reservations[lang] + suffix);
    }
    const regular = "?visit=2026-12-20";
    assert.equal(tools.languageDestination("/reserveren", lang, regular).href, PUBLIC_PATHS.reservations[lang] + regular);
    const search = "?q=curry%20naan#order-search";
    assert.equal(tools.languageDestination("/menukaart", lang, search).href, PUBLIC_PATHS.menu[lang] + search);
  }
  assert.deepEqual(tools.languageDestination("/en/events/gallery", "ru", "?filter=food#photo"), { href: "/ru", fallback: true });
});
test("Amsterdam Monday and last festive arrival respect boundary minutes", () => {
  for (const lang of SITE_LOCALES) {
    assert.equal(tools.visitInfo("", lang).dinner, "");
    assert.equal(tools.visitInfo("2026-11-30T23:59", lang).dinner, "");
    assert.equal(tools.visitInfo("2026-12-14T00:00", lang).monday, true);
    assert.equal(tools.visitInfo("2026-12-15T00:00", lang).monday, false);
    assert.ok(tools.visitInfo("2026-12-24T21:30", lang).dinner);
    assert.ok(tools.visitInfo("2026-12-25T21:29", lang).dinner);
    assert.equal(tools.visitInfo("2026-12-25T21:30", lang).dinner, "");
    assert.equal(tools.visitInfo("2027-12-24T11:00", lang).dinner, "");
  }
});
test("contact card stores only public details with a localized home link", () => {
  for (const lang of SITE_LOCALES) {
    const home = PUBLIC_PATHS.home[lang];
    const card = decodeURIComponent(tools.contactCard(home).split(",")[1]);
    assert.ok(card.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n"));
    assert.ok(card.endsWith("\r\nEND:VCARD\r\n"));
    assert.ok(card.includes("URL:https://shahrestaurant.nl" + home + "\r\n"));
    assert.ok(card.includes(tools.PHONE.slice(4)));
    assert.ok(card.includes("info@shahrestaurant.nl"));
  }
});
test("links to social platforms require HTTPS and reject credentials", () => {
  for (const url of ["", "not a URL", "javascript:void(0)", "//test.invalid", "https://user:test@example.invalid"]) {
    assert.equal(tools.socialUrl(url), undefined);
  }
  assert.equal(tools.socialUrl("https://example.invalid/path"), "https://example.invalid/path");
});

const translations = load("app/lib/translations.ts").translations;
let lang = "nl", cart = {}, role = null, pathname = "/";
const providers = {
  useLang: () => ({ lang, t: translations[lang] }),
  useStore: () => ({ currentUser: role ? { role } : null, cart, socialLinks: [] }),
  useTheme: () => ({ theme: "dark" }),
};
const NativeLink = ({ href, children, ...props }) => {
  delete props.prefetch;
  return React.createElement("a", { ...props, href }, children);
};
const Link = load("app/components/LocaleLink.tsx", { "next/link": { default: NativeLink }, "../lib/locale": locale, "../providers": providers });
const imports = {
  "../lib/locale": locale, "../providers": providers, "./LocaleLink": Link, "./guestNavigation": tools,
  "next/navigation": { usePathname: () => pathname }, "./BrandLogo": { BrandLogo: () => null },
  "./icons/fa6": new Proxy({}, { get: () => () => null }),
  "./header.module.css": { default: {} }, "./footer.module.css": { default: {} },
  "./socialIcons": { SOCIAL_PLATFORMS: [] }, "./other-brands": { OtherBrands: () => null },
};
const drawer = load("app/components/SideDrawer.tsx", {
  "./SideDrawer.module.css": { default: {} }, "./icons/fa6": imports["./icons/fa6"],
});
const { Header } = load("app/components/header.tsx", { ...imports, "./SideDrawer": drawer });
const { Footer } = load("app/components/footer.tsx", imports);
const render = Component => renderToStaticMarkup(React.createElement(Component));
test("server markup keeps the film skip, guest tools and locale-aware footer without expired dates", () => {
  for (lang of SITE_LOCALES) {
    pathname = PUBLIC_PATHS.home[lang];
    role = null;
    const header = render(Header);
    const footer = render(Footer);
    assert.ok(header.includes('href="#intro"'));
    assert.ok(header.includes("data-film-skip"));
    assert.ok(header.includes('href="' + PUBLIC_PATHS.reservations[lang] + '"'));
    assert.ok(header.includes('href="' + PUBLIC_PATHS.menu[lang] + '"'));
    for (const html of [header, footer]) {
      assert.doesNotMatch(html, /\u2197|\uFE0F/u);
      if (html === footer) assert.match(html, /<svg[^>]*focusable="false"/);
      assert.ok(!html.includes("/admin") && !html.includes("/parties"));
      assert.ok(!html.includes('href="' + PUBLIC_PATHS.christmas[lang] + '"'));
    }
    for (const href of ["/order", "/reservations", "/events", "/events/gallery", "/#faq"]) {
      assert.ok(!footer.includes('href="' + locale.localePath(href, lang) + '"'), href);
    }
    for (const href of ["/privacy", "/terms", "/"]) {
      assert.ok(footer.includes('href="' + locale.localePath(href, lang) + '"'), href);
    }
    assert.equal((footer.match(/data-back-top/g) || []).length, 1);
    assert.ok(!footer.includes("data-footer-docked"));
    assert.ok(footer.includes('aria-label="' + { nl: "Terug naar boven", en: "Back to top", ru: "Наверх" }[lang] + '"'));
    assert.ok(footer.includes('aria-labelledby="guest-legal"'));
    assert.ok(footer.includes('download="Shah-Restaurant.vcf"'));
    assert.ok(footer.includes('href="tel:+31203412995"'));
    assert.equal((footer.match(/<time /g) || []).length, 2);
    if (lang === "ru") assert.ok(!/\(EN\)\s*<small/.test(footer));
  }
});
test("logged-in users retain booking and account links and a full cart links directly to the right menu", () => {
  for (lang of SITE_LOCALES) {
    role = "user";
    pathname = PUBLIC_PATHS.reservations[lang];
    cart = { a: 92, b: 10 };
    const html = render(Header);
    assert.ok(html.includes('href="' + PUBLIC_PATHS.menu[lang] + '?cart=1"'));
    assert.ok(html.includes("99+") && html.includes("102"));
    assert.ok(html.includes('href="/account"'));
    assert.ok(html.includes('href="' + PUBLIC_PATHS.reservations[lang] + '"'));
    assert.ok(html.includes('href="#main-content"'));
    assert.ok(!html.includes("/parties"));
    role = "admin";
    assert.ok(render(Header).includes('href="/parties"'));
    cart = {};
    assert.ok(!render(Header).includes("?cart=1"));
  }
});
