/* eslint-disable @typescript-eslint/no-require-imports -- local Chrome check with in-memory React fixtures. */
// Run from the project root with playwright-core on NODE_PATH. All network requests are blocked.
const fs = require("node:fs"), assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const ts = require("typescript");
fs.mkdirSync(".next-review-browser", { recursive: true });
const source = name => fs.readFileSync(name,"utf8");
const modules = {};
for(const [name,file] of Object.entries({
  react:"react/cjs/react.production.js", "react-dom":"react-dom/cjs/react-dom.production.js",
  "react-dom/client":"react-dom/cjs/react-dom-client.production.js", scheduler:"scheduler/cjs/scheduler.production.js",
  "react/jsx-runtime":"react/cjs/react-jsx-runtime.production.js"
})) modules[name] = source("node_modules/"+file);
for(const name of ["StatsControls","AdminStats","RestaurantOperations","business","money","StatisticsTrend","StatisticsTables","StatisticsSummary","DailySalesChart","LifetimeRevenueChart","AdminPagination","AdminDateRange","AdminExport","CustomerInsights","adminFormat","statistics","locale","adminMetrics","adminOrderQuality","adminCustomerMetrics","adminList","adminComparison","restaurantClock"]){
  const file = ["admin/stats","admin","lib"].flatMap(dir=>[".ts",".tsx"].map(ext=>"app/"+dir+"/"+name+ext)).find(f=>fs.existsSync(f));
  modules[name]=ts.transpileModule(source(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
}
const font=(name,file)=>'@font-face{font-family:'+name+';font-weight:100 900;src:url(data:font/woff2;base64,'+fs.readFileSync("public/fonts/"+file).toString("base64")+')}';
const css=font('Jost','jost-latin-235d8f8964bf-v1.woff2')+font('Cormorant','cormorant-garamond-latin-5d618c462b7a-v1.woff2')+
  '*{box-sizing:border-box;margin:0;padding:0}html{--font-cormorant:Cormorant} body{font-family:Jost,sans-serif;}button,input,select{font:inherit;color:inherit;} button{cursor:pointer} main{max-width:1280px;margin:auto;padding:16px;}ol,ul{list-style:none} .flex{display:flex}.justify-between{justify-content:space-between}.py-3{padding-block:12px}.mx-auto{margin-inline:auto}.mt-4{margin-top:16px}'+
  source("app/design-system.css").replace(/@import[^;]*;/g,"")+
  source("app/components/Workspace.module.css").replace(/:global\(([^)]+)\)/g,"$1")+source("app/admin/restaurantOperations.module.css")+source("app/admin/admin.module.css").replaceAll(":global(.dark)",".dark")+
  source("app/admin/stats/statsControls.module.css")+
  source("app/admin/statistics.module.css").replace(/\.([a-zA-Z])([a-zA-Z0-9_-]*)/g,".stat-$1$2");
async function mount(page, lang) {
  await page.setContent('<!doctype html><html lang="'+lang+'" class="dark"><meta charset="utf-8"><body><main class="page shell"><p style="font-size:12px;letter-spacing:1.75px">SHAH &nbsp; / &nbsp; '+(lang==="en"?"DEMO · SYNTHETIC ORDERS":"DEMO · FICTIEVE BESTELLINGEN")+'</p><div id="stat"></div></main></body></html>');
  await page.addStyleTag({content:css});
  await page.evaluate(({modules, lang})=>{
    const stamp=Date.parse("2026-12-12T14:00:00Z");
    const orders=Array.from({length:360},(_,i)=>({
      id:"demo"+i,createdAt:stamp - i * 7 * 60 * 60 * 1000 - ((i*431)%874) * 60000,
      paid:i%5!==0, accountType:i%5===0?"company":"personal", invoiceSent:i%3===0,total:10+((i * 7 + (i*i % 41)) % 15) * 3.25,customerName:"Demo "+(i+1),
      fulfillment:i%3===0?"pickup":"delivery",
      items:[{productId:"demo-"+(i%17),name:i%17===2?"Naan":"Example "+(i%17),category:i%2?"Bread":"Curry",qty:i%3+1,price:2.55,brand:i%2?"tandoor":"demo"}]
    }));
    const cache={data:{SITE_ID:"tandoor"},providers:{useLang:()=>({lang}),useStore:()=>({dataUpdatedAt:stamp,orders,products:[],users:[]})},
      TaurusSales:{default:()=>null},WorkspaceDialog:{WorkspaceDialog:()=>null},
      "statsControls.module.css":{default:new Proxy({},{get:(_,key)=>key})}, "restaurantOperations.module.css":{default:new Proxy({},{get:(_,key)=>key})}, "statistics.module.css":{default:new Proxy({},{get:(_,key)=>"stat-"+key})}, "admin.module.css":{default:new Proxy({},{get:(_,key)=>key})}};
    const load=name=>{
      const key=name.startsWith(".")?name.split("/").at(-1):name;
      if(cache[key])return cache[key];
      if(!modules[key])throw new Error(key);
      const mod={exports:{}};
      cache[key]=mod.exports;
      new Function("require","module","exports",modules[key])(load,mod,mod.exports);
      return cache[key]=mod.exports;
    };
    load("react-dom/client").createRoot(document.querySelector("#stat")).render(load("react").createElement(load("AdminStats").default));
  },{modules,lang});
  await page.locator("#statistics-dates").waitFor();
  await page.evaluate(()=>document.fonts.ready);
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    for(const lang of ["en","nl"]){
      const ctx=await browser.newContext({viewport:{width:1180,height:940},timezoneId:"America/Los_Angeles",acceptDownloads:true});
      const p=await ctx.newPage(),errors=[];
      p.on("pageerror",error=>{console.error(error);errors.push(String(error))});
      await p.route("**/*",route=>route.abort());
      p.setDefaultTimeout(5000);
      await mount(p,lang);
      const nl=lang==="nl";
      const button=name=>p.getByRole("button",{name,exact:true}).first();
      const trend=p.locator("#workspace-progress");
      assert.equal(await p.locator('#statistics-history').getAttribute('open'), "");
      await p.locator('#statistics-history summary').click();
      assert.equal(await p.locator('#statistics-history').getAttribute('open'), null);
      await p.locator('#statistics-history summary').click();
      const yesterday = button(nl ? "Gisteren" : "Yesterday");
      await yesterday.click();
      assert.equal(await yesterday.getAttribute('aria-pressed'), 'true');
      const reset = button(nl ? "Terug naar 30 dagen" : "Reset to 30 days");
      await reset.click();
      assert.equal(await reset.isDisabled(), true);
      await p.locator("#statistics-days summary").click();
      const fit=async()=> {
        const problem=await p.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,bad:[...document.querySelectorAll("main *")].filter(n=>n.getBoundingClientRect().right>innerWidth+2&&!n.closest(".stat-table")).slice(0,5).map(x=>[x.tagName,x.className])}));
        console.log(lang,problem);assert.equal(problem.w,problem.sw);
      };
      for(const width of [1180,720,390,320]) {
        await p.setViewportSize({width,height:950});
        await fit();
        if(width!==720){
          await p.evaluate(()=>scrollTo(0,0));
          await p.screenshot({path:".next-review-browser/stats-"+lang+"-"+width+".jpg",quality:86});
          await trend.screenshot({path:".next-review-browser/stats-trend-"+lang+"-"+width+".jpg",quality:86});
        }
      }
      await p.locator(".stat-top select").first().selectOption("weekday");
      await button(nl?"Dit jaar":"Year to date").click();
      assert.equal(await p.locator(".stat-delta").count(),0);
      await button(nl?"30 dagen":"30 days").click();
      await trend.locator("select").first().selectOption("unpaid");
      await trend.locator("select").last().selectOption("week");
      const slider=trend.locator("input[type=range]");
      await slider.press("Home");assert.equal(await slider.inputValue(),"0");
      await slider.press("ArrowRight");assert.equal(await slider.inputValue(),"1");
      await trend.locator("svg").click({position:{x:4,y:45}});
      assert.equal(await slider.inputValue(),"0");
      await button(nl?"Ga naar hoogste waarde":"Jump to highest value").click();
      await button(nl?"Naar laatste punt":"Jump to latest").click();
      assert.equal(await slider.inputValue(),await slider.getAttribute("max"));
      await button(nl?"Dit tijdvak bekijken →":"Inspect this interval →").click();
      await button(nl?"← Vorige selectie":"← Restore selection").click();
      await button(nl?"Alleen Shah":"Shah only").click();
      await p.locator("#statistics-products input[type=search]").fill("Naan");
      await p.locator("#statistics-products li").filter({hasText:"Naan"}).first().waitFor();
      await p.locator("#statistics-products select").first().selectOption("baskets");
      const itemDownload=p.waitForEvent("download");
      await p.locator("#statistics-products").getByRole("button",{name:nl?/Artikelen exporteren/:/Export items/}).click();
      const itemFile=await itemDownload;
      assert.match(itemFile.suggestedFilename(),/items-shah/);
      const itemRows=fs.readFileSync(await itemFile.path(),"utf8").split("\n");
      assert.equal(itemRows.length,2); assert.ok(itemRows[1].includes("Naan"));
      await p.locator(".stat-notes summary").first().click();
      await p.locator(".stat-audit").waitFor();
      await p.locator("[aria-label='Ordering patterns'] select, [aria-label='Bestelpatronen'] select").first().selectOption("value");
      await button(nl?"7 volledige dagen":"7 complete days").click();
      await p.locator("#statistics-days summary").click();
      assert.equal(await p.locator(".stat-table tbody tr").count(),7);
      const download=p.waitForEvent("download");
      await p.locator("#statistics-days").getByRole("button",{name:nl?/Dagen exporteren/:/Export days/}).click();
      const file=await download;
      assert.match(file.suggestedFilename(),/2026-12-05_to_2026-12-11/);
      const rows=fs.readFileSync(await file.path(),"utf8").split("\n");
      assert.equal(rows.length,8);assert.ok(rows[0].includes("Paid orders")); assert.ok(!rows.join("").includes("Example"));
      await p.locator("#statistics-days select").first().selectOption("zero");
      assert.equal(await p.locator(".stat-table tbody tr").count(),0);
      await fit();
      await button(nl?"Vandaag":"Today").click();assert.equal(await trend.locator("input[type=range]").count(),0);
      await button(nl?"Alle tijd":"All time").click();
      await trend.locator("select").last().selectOption("day");
      assert.equal(await trend.locator("svg title").count(),90);
      await trend.locator("input[type=range]").press("Home");
      assert.equal(await trend.locator("input[type=range]").inputValue(),"0");
      await p.locator("input[type=date]").first().fill("2026-12-11");
      assert.equal(await p.locator("#comparison-title").count(),0);
      assert.deepEqual(errors,[]);
      console.log("PASS",lang);
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
