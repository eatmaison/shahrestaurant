/* eslint-disable @typescript-eslint/no-require-imports -- isolated browser test */
const assert=require("node:assert/strict");
const {chromium}=require(process.env.MENU_PLAYWRIGHT_MODULE||"playwright-core");
const origin="http://127.0.0.1:"+(process.env.MENU_TEST_PORT||"4491");
const address="Klaprozenweg 36a, 1032 KL Amsterdam";
(async()=>{
 const browser=await chromium.launch(process.env.MENU_BROWSER_PATH?{executablePath:process.env.MENU_BROWSER_PATH}:{});
 try{
  for(const [width,reduced] of [[390,true],[1440,true],[1440,false]]){
   const p=await browser.newPage({viewport:{width,height:900},reducedMotion:reduced?"reduce":"no-preference",serviceWorkers:"block",hasTouch:width===390});
   const errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   await p.context().addCookies([{name:"shah_notice_ack_v1",value:"1",url:origin}]);
   await p.route("**/*",r=>{
    const u=new URL(r.request().url());
    if(u.origin!==origin||r.request().method()!=="GET")return r.abort();
    if(u.pathname==="/api/bootstrap")return r.fulfill({json:{brands:[],products:[],reviews:[],reservations:[]}});
    if(u.pathname.startsWith("/api/"))return r.fulfill({json:{}});
    return r.continue();
   });
   await p.addInitScript(()=>{window.copiedAddress=null;window.denyAddress=true;Object.defineProperty(navigator,"clipboard",{value:{writeText: async address=>{if(window.denyAddress)throw Error("fixture denied");window.copiedAddress=address;}}});});
   await p.goto(origin+"/en",{timeout:85000});
   const root=p.locator("[data-cinematic-home]");
   if(reduced)assert.equal(await root.getAttribute("data-motion"),"off");
   const skip=p.locator("[data-film-skip]").first();
   await skip.focus();
   await skip.press("Enter");
   const visit=p.locator("#visit");
   const copy=visit.getByRole("button",{name:"Copy address"});
   await copy.focus();
   await copy.press("Enter");
   const fallback=visit.getByRole("textbox",{name:"Address to copy"});
   await fallback.waitFor();
   assert.deepEqual(await fallback.evaluate(e=>({value:e.value,focused:document.activeElement===e,selection:e.value.slice(e.selectionStart,e.selectionEnd),inside:e.getBoundingClientRect().right<=document.documentElement.clientWidth})),{value:address,focused:true,selection:address,inside:true});
   assert.equal(await p.evaluate(()=>window.copiedAddress),null);
   assert.ok(await visit.locator('a[href^="https://www.google.com/maps/dir/"]').count());
   assert.ok(await visit.locator('a[href="/en/reservations"]').count());
   await p.evaluate(()=>{window.denyAddress=false;});
   await copy.focus();
   await copy.press("Enter");
   assert.equal(await p.evaluate(()=>window.copiedAddress),address);
   await fallback.waitFor({state:"hidden"});
   assert.deepEqual(errors,[]);
   console.log("PASS",width,reduced?"reduced motion":"ordinary motion","film skip, keyboard, denied clipboard selection, successful retry, directions and reservation link");
   await p.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});