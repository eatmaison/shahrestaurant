/* eslint-disable @typescript-eslint/no-require-imports -- isolated browser fixture */
const assert=require("node:assert/strict");
const {chromium}=require(process.env.MENU_PLAYWRIGHT_MODULE||"playwright-core");
const origin="http://127.0.0.1:"+(process.env.MENU_TEST_PORT||"4491");
const products=["tdc-butter-chicken","tdc-tandoori-mixed-grill","tdc-tandoori-lamb-chops","tdc-biryani-lamb","extra","foreign"].map((id,i)=>({
 id,name:"Test favourite "+i,brand:i===5?"other":"tandoor",category:"Curries",description:"Sample menu description",price:17+i
}));
(async()=>{const browser=await chromium.launch(process.env.MENU_BROWSER_PATH?{executablePath:process.env.MENU_BROWSER_PATH}:{});
try{
  const p=await browser.newPage({viewport:{width:390,height:900},reducedMotion:"reduce",serviceWorkers:"block"});
  let release,requests=0,blockedWrites=[]; const errors=[]; p.on("pageerror",error=>errors.push(error.message)); p.on("console",message=>{if(message.type()==="error")console.log("browser",message.text());});
  const data=new Promise(resolve=>{release=resolve});
  await p.context().addCookies([{name:"shah_notice_ack_v1",value:"1",url:origin}]);
  await p.route("**/*",async r=>{
    const url=new URL(r.request().url());if(url.origin!==origin)return r.abort();
    if(r.request().method()!=="GET"){ blockedWrites.push(url.pathname);return r.abort();}
    if(url.pathname==="/api/bootstrap"){requests++;await data;return r.fulfill({json:{products,brands:[],reviews:[],reservations:[]}});}
    if(url.pathname.startsWith("/api/"))return r.fulfill({json:{}});
    return r.continue();
  });
  const response=await p.goto(origin+"/en",{waitUntil:"domcontentloaded",timeout:85000});assert.equal(response.status(),200);
  const html=await response.text();
  assert.match(html,/id="menu-title"/);
  assert.doesNotMatch(html,/Test favourite/);
  await p.locator("#menu-title").waitFor({state:"attached"});
  release();
  const dishes=p.locator("#home-dishes [data-dish-list] > li");
  await dishes.first().waitFor({timeout:30000});
  assert.equal(await dishes.count(),4);
  assert.deepEqual(await dishes.locator("button").evaluateAll(items=>items.map(item=>item.getAttribute("aria-label").match(/Test favourite [0-9]/)?.[0])),products.slice(0,4).map(p=>p.name));
  await p.locator("[data-film-skip]").first().evaluate(button=>button.click());
  await dishes.first().locator("button").click();
  const dialog=p.locator("dialog[open]");
  await dialog.locator("h2").waitFor();
  assert.match(await dialog.locator("h2").innerText(),/Test favourite 0/);
  assert.equal(await dialog.locator('a[href*="dish=tdc-butter-chicken"]').count(),1);
  assert.ok(requests>0);
  assert.ok(blockedWrites.every(path=>path==="/api/visits"||path==="/__nextjs_original-stack-frames"),JSON.stringify(blockedWrites));
  assert.deepEqual(errors,[]); console.log("PASS /en actual isolated home route, absent server DB fallback, latest four client fixtures, modal and dish link");
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
