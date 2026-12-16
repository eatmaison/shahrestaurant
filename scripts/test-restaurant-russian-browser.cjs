/* eslint-disable @typescript-eslint/no-require-imports -- Browser regression on an isolated local Next server. */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.MENU_PLAYWRIGHT_MODULE || "playwright-core");
const origin = "http://127.0.0.1:" + (process.env.MENU_TEST_PORT || "4491");
const chicken = {
 id:"dish",brand:"tandoor",category:"Grill Dishes",name:"Chicken Tikka",price:14,
 description:"Chicken breast marinated in yogurt and spices, grilled in the tandoor.",
 descriptionNl:"Kip uit de tandoor.", detailedDescription:{nl:"<p>Een notitie</p>",en:"<p>Kitchen note kept intact.</p>"},
 ingredients:["Chicken"], allergens:["Milk"],
};
const edited = {...chicken,id:"edited",name:"Chicken Tikka Special",description:"Fresh chef wording.",descriptionNl:"Gewijzigde tekst.",detailedDescription:undefined};
const catalog = {brands:[{id:"tandoor",name:"Shah Restaurant",logo:"",categories:[{name:"Grill Dishes"}]}],products:[chicken,edited]};
const ruName="\u041a\u0443\u0440\u0438\u0446\u0430 \u0442\u0438\u043a\u043a\u0430";
const ruDescQuery="\u043a\u0443\u0440\u0438\u043d\u0430\u044f \u0433\u0440\u0443\u0434\u043a\u0430";
(async()=>{
 const browser=await chromium.launch(process.env.MENU_BROWSER_PATH?{executablePath:process.env.MENU_BROWSER_PATH}:{});
 try{
   for(const [lang,width] of [["ru",390],["nl",390],["en",1440]]){
     const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce",serviceWorkers:"block"});
     await page.context().addCookies([{name:"shah_notice_ack_v1",value:"1",url:origin}]);
     await page.route("**/*",request=>{
       const url=new URL(request.request().url());
       if(url.origin!==origin || request.request().method()!=="GET") return request.abort();
       if(url.pathname==="/api/bootstrap") return request.fulfill({json:catalog});
       if(url.pathname.startsWith("/api/")) return request.fulfill({json:{}});
       return request.continue();
     });
     const result=await page.goto(origin+(lang==="nl"?"/menukaart":"/"+lang+"/menu"),{timeout:85000});
     assert.equal(result.status(),200);
     const card=page.locator('[data-menu-dish="dish"]');
     await card.waitFor();
     const copy=await card.locator("h3").innerText();
     const desc=await card.locator("[data-dish-description]").innerText();
     if(lang==="ru"){
       assert.equal(copy,ruName);
       assert.match(desc,/\p{Script=Cyrillic}/u);
       assert.equal(await page.locator('[data-menu-dish="edited"] [data-dish-description]').innerText(),edited.description);
       await card.locator("[data-details]").click();
       const dialog=page.locator("dialog[open]");
       assert.equal(await dialog.locator("h2").innerText(),ruName);
       assert.equal(await dialog.locator("[data-ru-dish-description]").innerText(),desc);
       await dialog.getByText("Kitchen note kept intact.").waitFor();
       await dialog.getByText(/Milk/).waitFor();
       await page.keyboard.press("Escape");
       await dialog.waitFor({state:"hidden"});
       for(const query of [ruName,ruDescQuery,"Chicken Tikka"]){
         await page.locator("#order-search").fill(query);
         await page.locator("#order-search").press("Enter");
         await page.waitForURL(url=>url.searchParams.get("q")===query);
         await card.waitFor();
         if(query!=="Chicken Tikka") await page.locator('[data-menu-dish="edited"]').waitFor({state:"hidden"});
       }
     }else{
       assert.equal(copy,chicken.name);
       assert.equal(desc,lang==="nl"?chicken.descriptionNl:chicken.description);
     }
     console.log("PASS",lang,width);
     await page.close();
   }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
