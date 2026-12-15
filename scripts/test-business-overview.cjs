/* eslint-disable @typescript-eslint/no-require-imports -- Offline synthetic fixtures for the real TypeScript aggregations. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  new Function("exports", "require", outputText)(result, name => {
    if (name === "zod") return require("zod");
    assert.match(name, /^\.\.?\//);
    return load(path.resolve(path.dirname(file), name + ".ts"));
  });
  return result;
}
const {prepareStatistics} = load(path.resolve(__dirname,"../app/admin/statistics.ts"));
const {kitchenReport,tillReport,restaurantVisits} = load(path.resolve(__dirname,"../app/admin/business.ts"));
const {stockReport} = load(path.resolve(__dirname,"../app/admin/businessStock.ts"));

const now = Date.parse("2026-07-14T22:30Z");
const base = {id:"1",paid:true,total:21.85,createdAt:now,items:[
  {productId:"a",brand:"eattogo",price:6.79,qty:2,name:"Latte"},
  {productId:"b",brand:"tandoor",price:9,qty:1,name:"Soup"},
]};
test("paid totals count mixed orders once, line value belongs to each kitchen",()=>{
  const rows = [base,base,{...base,id:"2",paid:false},{...base,id:"3",paymentStatus:"failed"},
    {...base,id:"4",shopLocation:"utrecht"},{...base,id:"5",createdAt:now+1}];
  const report=kitchenReport(prepareStatistics(rows,now).clean);
  assert.deepEqual([report.count,report.paid,report.mixed],[1,2185,1]);
  assert.equal(report.sources.eattogo.amount,1358);
  assert.equal(report.sources.eattogo.units,2);
  assert.equal(report.sources.tandoor.amount,900);
  assert.equal(report.sources.tandoor.orders,1);
});
test("other brands are not silently assigned to either kitchen",()=>{
  const report=kitchenReport([{...base,items:[{...base.items[0],brand:"other"}]}]);
  assert.equal(report.other,1358);
  assert.equal(report.sources.eattogo.amount+report.sources.tandoor.amount,0);
});
test("till receipts respect Amsterdam midnight, missing days and included adjustments",()=>{
  const rows={through:"2026-07-15",daily:[
    {day:"2026-07-14",receipts:2,cents:925,adjustments:-10},
    {day:"2026-07-08",receipts:3,cents:326,adjustments:0},
    {day:"2026-07-09",receipts:1,cents:-25,adjustments:-25},
  ]};
  const today=tillReport(rows,now,1);
  assert.equal(today.selected.length,0); assert.equal(today.average,null);assert.equal(today.last,"2026-07-14");
  const week=tillReport(rows,now,7);
  assert.deepEqual([week.amount,week.receipts,week.adjustments,week.average,week.selected.length],[900,3,-35,300,2]);
  assert.equal(tillReport(rows,now,30).amount,1226);
});
test("a flagged empty drink appears once; kegs remain in litres; archived items are excluded",()=>{
  const stock=stockReport([
    {name:"A",totalUnits:0,toOrder:true},
    {name:"B",totalUnits:4,caseSize:6},
    {name:"C",totalUnits:0,archived:true},
    {name:"D",totalUnits:0,keg:{capacityMl:20000,sealed:1,openMl:3400}},
  ]);
  assert.deepEqual([stock.total,stock.empty,stock.low,stock.flagged,stock.units,stock.litres],[3,1,1,1,4,23.4]);
  assert.deepEqual(stock.needs.map(x=>x.name),["A","B"]);
});
test("only today's confirmed or seated Shah guests contribute to covers",()=>{
  const visit={site:"tandoor",date:"2026-07-15",guests:2,status:"confirmed"};
  const result=restaurantVisits([visit,{...visit,status:"arrived"},{...visit,site:"themaison"},
    {...visit,status:"cancelled"},{...visit,status:"pending"},{...visit,date:"2026-07-14"}],visit.date);
  assert.deepEqual(result,{bookings:2,guests:4,pending:1});
});
