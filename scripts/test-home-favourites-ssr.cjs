/* eslint-disable @typescript-eslint/no-require-imports -- in-memory server rendering fixture */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const React=require('react'),ts=require('typescript');
const {PassThrough}=require('node:stream');
const {renderToPipeableStream,renderToStaticMarkup}=require('react-dom/server');
function load(file,imports={}){
  const exports={};
  const source=fs.readFileSync(path.join(__dirname,'../app',file),'utf8');
  new Function('require','exports',ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText)(key=>imports[key]??require(key),exports);
  return exports;
}
const copy={menuLoading:"Waiting for catalogue",menuEmpty:"Menu empty",details:"Details"};
const fixture=[
 ["foreign","Foreign branch",99,"other"],["tdc-biryani-lamb","Live Lamb",18,"tandoor"],["tdc-butter-chicken","Live Butter Chicken",21,"tandoor"],
 ["tdc-tandoori-mixed-grill","Live Grill",32,"tandoor"],["tdc-tandoori-lamb-chops","Live Chops",25,"tandoor"],["extra","Extra menu dish",19,"tandoor"]
].map(([id,name,price,brand])=>({id,name,price,brand,description:name+" description", internalCost:"NON_PUBLIC_COST", stockNote:"NON_PUBLIC_STOCK", groupId:"NON_PUBLIC_GROUP", detailedDescription:{en:"NON_PUBLIC_RICH"}}));
const selection=load("lib/homeFavourites.ts");
assert.deepEqual(selection.selectHomeFavourites(fixture).map(p=>p.name),["Live Butter Chicken","Live Grill","Live Chops","Live Lamb"]);
let mounted=false;
let state={products:[],catalogStatus:"loading",hydrated:false};
const nil=()=>null;
const css={default:new Proxy({},{get:(_,key)=>key})};
const favourites=load("HomeFavourites.tsx",{
 "react":{...React,useSyncExternalStore:()=>mounted},"next/dynamic":{default:()=>nil},"./home.module.css":css,"./components/LocaleLink":{default:nil},
 "./components/CatalogFeedback":{CatalogFeedback:nil},"./components/MenuSchema":{MenuSchema:nil},
 "./components/ProductImage":{ProductImage:nil},"./components/icons/fa6":{FaArrowRight:nil,FaStar:nil,FaUtensils:nil},
 "./lib/categoryLabels":{},"./lib/homeFavourites":selection,"./lib/locale":{pick3:(_,nl)=>nl},
 "./providers":{useLang:()=>({lang:"nl"}),useStore:()=>state}
});
let release;
let hit=0;
const {default:Home}=load('page.tsx',{
 "next/headers":{headers:async()=>new Map()},
 "./HomeExperience":{default:({favourites})=>React.createElement("main",null,"Restaurant shell",favourites)},
 "./HomeFavourites":favourites,"./lib/publicCatalog.server":{loadPublicCatalog:()=>{hit++;return new Promise(resolve=>{release=resolve})}},
 "./lib/homeFavourites":selection,"./components/TakeawayFeature":{TakeawayFeature:nil},"./lib/homeContent":{homeContent:{nl:copy}},
 "./lib/festive":{isFestiveSeason:()=>false},"./lib/restaurantClock":{amsterdamDateTime:()=> "2026-12-16T12:00"}
});
(async()=>{
 const element=await Home();
 const bridge=new PassThrough();
 let captured="";
 bridge.setEncoding("utf8");
 bridge.on("data",chunk=>captured+=chunk);
 const ended=new Promise((resolve,reject)=>{bridge.on("end",resolve);bridge.on("error",reject)});
 const stream=renderToPipeableStream(element,{onShellReady(){stream.pipe(bridge);setImmediate(()=>{
  try{
    assert.match(captured,/Restaurant shell/);assert.match(captured,/Waiting for catalogue/);assert.doesNotMatch(captured,/Live Butter Chicken/);
    release({products:fixture});
  }catch(e){bridge.destroy(e);}
 });},onShellError:error=>bridge.destroy(error)});
 await ended;
 assert.equal(hit,1);
 for(const name of ["Live Butter Chicken","Live Grill","Live Chops","Live Lamb"])assert.match(captured,new RegExp(name));
 assert.doesNotMatch(captured,/Foreign branch|Extra menu dish|NON_PUBLIC_/);
 assert.match(captured,/21,00/);
 assert.ok(selection.projectHomeFavourites(fixture).every(product=>!Object.keys(product).some(key=>["internalCost","groupId","stockNote","detailedDescription"].includes(key))));
 const render=initialFeatured=>renderToStaticMarkup(React.createElement(favourites.HomeFavourites,{copy,initialFeatured}));
 assert.match(render(null),/Waiting for catalogue/);
 mounted=true;
 state={products:[{...fixture[2],name:"Fresh client price",price:25}],catalogStatus:"ready",hydrated:true};
 assert.match(render(selection.selectHomeFavourites(fixture)),/Fresh client price/);
 assert.doesNotMatch(render(selection.selectHomeFavourites(fixture)),/Live Grill/);
 state={products:[],catalogStatus:"error",hydrated:true};
 assert.match(render(selection.selectHomeFavourites(fixture)),/Live Butter Chicken/);
 state={products:[],catalogStatus:"ready",hydrated:true};
 assert.match(render(selection.selectHomeFavourites(fixture)),/Menu empty/);
 console.log("PASS shell before catalogue, four real snapshot favourites in server HTML, latest client catalogue wins, safe unavailable/empty fallback");
})().catch(error=>{console.error(error);process.exitCode=1;});
