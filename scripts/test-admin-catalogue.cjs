const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const ts=require("typescript");
const source=fs.readFileSync(path.join(__dirname,"../app/admin/products/catalogue.ts"),"utf8");
const mod={exports:{}};
new Function("exports","module",ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod.exports,mod);
const {catalogueTerms,matchesCatalogueTerms,catalogueAudit,sortCatalogue}=mod.exports;
test("catalogue search folds accents, can combine words across fields and accepts decimal commas",()=>{
 assert.ok(matchesCatalogueTerms(catalogueTerms("creme smoky EUR 8,75"), ["Crème Paneer","smoky tomato","EUR","8.75"]));
 assert.ok(matchesCatalogueTerms(catalogueTerms("C-001"), ["C-001","Paneer"]));
 assert.ok(!matchesCatalogueTerms(catalogueTerms("creme paneer"), ["Éclair","tandoor"]));
});
test("audit flags absent images, untranslated Dutch copy and actual BOGO independently",()=>{
 const product={name:"Test",image:" ",descriptionNl:"",price:2,bogoEnabled:false};
 assert.equal(catalogueAudit(product,"photo"),true);
 assert.equal(catalogueAudit(product,"dutch"),true);
 assert.equal(catalogueAudit(product,"promotion"),false);
 assert.equal(catalogueAudit({...product,bogoEnabled:true},"promotion"),true);
 assert.equal(catalogueAudit({...product,image:"/fixture.webp"},"photo"),false);
});
test("alternate sorting keeps the original catalogue intact and puts pending prices last",()=>{
 const rows=[
  {product:{name:"Course 10",price:8}},
  {product:{name:"Course 2",price:5}},
  {product:{name:"Flexible",price:0,pricePending:true}}
 ];
 const names=r=>r.map(x=>x.product.name);
 assert.equal(sortCatalogue(rows,"menu","en"),rows);
 assert.deepEqual(names(sortCatalogue(rows,"az","en")),["Course 2","Course 10","Flexible"]);
 assert.deepEqual(names(sortCatalogue(rows,"price-up","en")),["Course 2","Course 10","Flexible"]);
 assert.deepEqual(names(sortCatalogue(rows,"price-down","en")),["Course 10","Course 2","Flexible"]);
 assert.deepEqual(names(rows),["Course 10","Course 2","Flexible"]);
});
