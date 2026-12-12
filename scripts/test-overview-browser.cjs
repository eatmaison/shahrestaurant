/* eslint-disable @typescript-eslint/no-require-imports -- local Chrome check with in-memory React fixtures. */
// Run from the project root with playwright-core on NODE_PATH. All network requests are blocked.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { modules, source, fixtures } = require("./test-overview.cjs");
fs.mkdirSync(".next-review-browser", { recursive: true });
const text = file => fs.readFileSync(file, "utf8");
const lib = {
  "react": "react/cjs/react.production.js",
  "react/jsx-runtime": "react/cjs/react-jsx-runtime.production.js",
  "scheduler": "scheduler/cjs/scheduler.production.js",
  "react-dom": "react-dom/cjs/react-dom.production.js",
  "react-dom/client": "react-dom/cjs/react-dom-client.production.js",
};
const registry = Object.entries(lib).map(([name, file]) => [name, text("node_modules/"+file)])
  .concat(Object.entries(modules).map(([name, file]) => [name, source(file)]));
const startup = () => {
  const r = {
    "../lib/data": { SITE_ID:"tandoor" },
    "../providers": { useLang: () => ({lang: window.lang}), useStore: () => window.state },
    "../lib/locale": { contentLang: lang => lang },
    "next/link": { default: ({href,children}) => r.react.createElement("a",{href},children) },
    "./overview.module.css": { default: new Proxy({}, {get:(_,key)=>key}) },
  };
  const require = name => r[name] || r["../lib/" + name.slice(2)];
  for(const [name, js] of window.registry) {
    const mod={exports:{}};
    new Function("require","exports","module",js)(require,mod.exports,mod);
    r[name]=mod.exports;
  }
  const root = r["react-dom/client"].createRoot(document.querySelector("#root"));
  window.show = () => root.render(r.react.createElement(r["./AdminOverview"].AdminOverview));
  window.show();
};
const css = [
  text("app/fonts.css"),
  text("app/design-system.css").split("body, .dark body")[0].replace(/^@import.*$/gm,""),
  "*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--shah-page);--font-cormorant:'Cormorant Garamond';font:14px Jost,Arial,sans-serif;}button,summary{cursor:pointer}main{max-width:1280px;margin:auto;padding:16px}#demo{letter-spacing:.15em;font-size:12px;color:var(--shah-muted);margin:0 0 12px}",
  text("app/admin/overview.module.css"),
].join("\n").replace(/url\(["']?(\/(?:fonts|brand)\/[\w.-]+)["']?\)/g, (_,file) => "url(data:"+(file.endsWith(".svg")?"image/svg+xml":"font/woff2")+";base64,"+fs.readFileSync("public"+file).toString("base64")+")");

(async()=>{
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const errors=[];
    for(const [width,lang,dark] of [[1280,"nl",true],[1024,"en",false],[768,"nl",false],[390,"en",true],[320,"nl",true]]) {
      const ctx=await browser.newContext({ viewport:{width,height:920},reducedMotion:"reduce",serviceWorkers:"block",offline:true });
      await ctx.route("**/*",route=>{ errors.push("blocked "+route.request().url().slice(0,40));return route.abort(); });
      const p=await ctx.newPage();
      p.on("pageerror",error=>errors.push(String(error)));
      await p.setContent("<!doctype html><html lang='"+lang+"' class='"+(dark?"dark":"")+"'><head><meta charset='utf-8'><style>"+css+"</style></head><body><main><p id='demo'>SHAH RESTAURANT / DEMO · "+(lang==="nl"?"FICTIEVE GEGEVENS":"SYNTHETIC DATA")+"</p><div id='root'></div></main></body></html>");
      await p.evaluate(data=>Object.assign(window, data)&&null, { lang, state:fixtures(),registry });
      await p.evaluate(startup);
      await p.locator(".week").waitFor({timeout:4000});
      await p.evaluate(()=>document.fonts.ready);
      const verify=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      await verify();
      assert.equal(await p.locator(".list li").count(),4);
      assert.equal(await p.locator(".week button").count(),7);
      await p.screenshot({path:path.join(".next-review-browser","overview-"+width+".png"),fullPage:true});
      await p.locator(".arrivals > button").click();
      assert.equal(await p.locator(".list li").count(),6);
      await p.locator(".groups button").nth(1).click();
      assert.match(await p.locator(".list").innerText(),/RSV-502/);
      await p.locator(".week button").nth(1).focus();
      await p.keyboard.press("Enter");
      assert.match(await p.locator(".list").innerText(),/RSV-512/);
      const [download]=await Promise.all([p.waitForEvent("download"),p.locator(".foot button").click()]);
      assert.equal(download.suggestedFilename(),"shah-2026-12-25.csv");
      assert.doesNotMatch(text(await download.path()),/Private/);
      await p.locator(".week button").nth(2).click();
      assert.equal(await p.locator(".foot button").isDisabled(),true);
      await p.locator(".details summary").click();
      await verify();
      const [orders]=await Promise.all([p.waitForEvent("download"),p.locator(".details button").click()]);
      assert.equal(orders.suggestedFilename(),"orders.csv");
      assert.match(text(await orders.path()),/Example/);
      await ctx.close();
      console.log("OK",width,lang,dark?"dark":"light");
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
