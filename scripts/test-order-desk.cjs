/* eslint-disable @typescript-eslint/no-require-imports -- fixed dates, no network. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { modules, plain } = require("./shah-test-runtime.cjs");
const { shiftSnapshot, inQueue, kitchenName } = modules()("app/admin/shift.ts");
const now = Date.parse("2026-07-14T22:30Z");
const base = {
  id:"one", total:18.93, shopLocation:"amsterdam", createdAt:now-600000, status:"new", paid:true,
  items:[{brand:"tandoor"},{brand:"eattogo"}], accountType:"personal", fulfillment:"delivery",
};
test("Order desk isolates channel, kitchen, branch, valid receipt and monetary value",()=>{
  const rows = [base,{...base,id:"two",total:3.49,shopLocation:undefined}, {...base,id:"three",shopLocation:"utrecht",items:[{brand:"eattogo"}]},
    {...base,id:"four",shopLocation:"other"},{...base,id:"five",paid:false,paymentStatus:"open"},
    {...base,id:"six",paid:false,paymentStatus:"canceled",paymentMethod:"pay_on_pickup"},
    {...base,id:"seven",paid:false,accountType:"company",total:6.79},
    {...base,id:"eight",paid:false,paymentMethod:"pay_on_pickup",total:12.14},
    {...base,id:"nine",createdAt:Date.parse("2026-07-14T21:59Z"),status:"delivered"},
    {...base,id:"ten",total:NaN}, {...base,id:"eleven",createdAt:now+1}, {...base,id:"one"}];
  const r = shiftSnapshot(rows,"restaurant",now);
  assert.deepEqual(plain(r.counts), {all:5,new:4,preparing:0,delivery:0,planned:0,delivered:1,due:2,paid:2});
  assert.equal(shiftSnapshot(rows,"amsterdam",now).counts.all,4);
  assert.equal(shiftSnapshot(rows,"utrecht",now).counts.all,1);
  assert.equal(r.paidCents,2242);
  assert.equal(r.dueCents,1893);
  assert.equal(r.invalid,2);
  assert.equal(kitchenName(base),"To Go + Restaurant");
  assert.deepEqual(plain(r.sorted.filter(ticket=>inQueue(ticket,"paid")).map(ticket=>ticket.channel)),["toGo","restaurant"]);
  assert.deepEqual(plain(r.sorted.filter(ticket=>inQueue(ticket,"due")).map(ticket=>ticket.order.id)),["eight","seven"]);
});
test("Amsterdam slots follow both DST changes and do not age from the day the order was placed",()=>{
  for (const [date,hour] of [["2026-03-29","13"],["2026-10-25","14"]]) {
    const due = Date.parse(date+"T"+hour+":00Z");
    const booking = {...base,createdAt:due-2*86400000,schedule:{type:"once",date,time:"15:00"}};
    const repeat = {...booking,id:"repeat",schedule:{type:"workdays",time:"16:00"}};
    const ready = {...booking,id:"ready",status:"delivery"};
    const done = {...booking,id:"done",status:"delivered"};
    const before = shiftSnapshot([repeat,booking,ready,done],"restaurant",due-1);
    assert.deepEqual(plain(before.sorted.map(x=>x.stage)),["delivery","planned","planned","delivered"]);
    assert.equal(before.counts.new,0);
    const after = shiftSnapshot([repeat,booking,ready,done],"restaurant",due);
    assert.equal(after.counts.new,1);
    assert.equal(after.counts.planned,1);
    assert.equal(after.sorted[0].sortAt,due);
    assert.equal(after.paidCents,0);
    assert.equal(shiftSnapshot([{...booking,schedule:{type:"once",date,time:"25:00"}}],"restaurant",due).sorted[0].schedule,"invalid");
  }
});

test("Reporting filters follow the receipt across kitchens and separate company balances",()=>{
  const { reportTotals, selectOrders } = modules()("app/admin/reportScopeData.ts");
  const orders = [
    base, {...base,total:6.79}, // newest copy wins
    {...base,id:"dine",shopLocation:undefined,total:12.14,fulfillment:"pickup"},
    {...base,id:"open",accountType:"company",paid:false,total:15.35,fulfillment:"pickup"},
    {...base,id:"attempt",paid:false},
    {...base,id:"ut",shopLocation:"utrecht",items:[{brand:"eattogo"}],total:5.79,fulfillment:"pickup"},
    {...base,id:"bad",shopLocation:"unknown"},{...base,id:"old",createdAt:1},
  ];
  const within = time => time > 1;
  const sum = desk => plain(reportTotals(orders,desk,within)).map(r=>[r.key,r.count,r.paid,r.cents,r.outstanding,r.openCents]);
  assert.deepEqual(sum("restaurant"),[
    ["all",3,2,1893,1,1535],["restaurant",1,1,1214,0,0],["toGo",2,1,679,1,1535],
  ]);
  assert.deepEqual(sum("amsterdam"),[
    ["all",2,1,679,1,1535],["pickup",1,0,0,1,1535],["delivery",1,1,679,0,0],["other",0,0,0,0,0],
  ]);
  assert.deepEqual(sum("utrecht")[0],["all",1,1,579,0,0]);
  assert.equal(selectOrders(orders,null).length,0);
  assert.deepEqual(plain(selectOrders(orders,"restaurant","restaurant")).map(o=>o.id),["dine"]);
  assert.deepEqual(plain(selectOrders(orders,"amsterdam","pickup")).map(o=>o.id),["open"]);
});

test("Hold conflicting receipts for review and never print them on a different shop terminal",()=>{
  const { kitchenOrders } = modules()("app/admin/shift.ts");
  const rows = [base,{...base,id:"wrong",paymentStatus:"failed"},
    {...base,id:"elsewhere",shopLocation:"utrecht",paymentStatus:"expired"},
    {...base,id:"lag",paid:false,paymentStatus:"paid",accountType:"company"}];
  for (const desk of ["restaurant","amsterdam"]) {
    const { held, ready } = kitchenOrders(rows,desk);
    assert.deepEqual(plain(held.map(o=>o.id)),["wrong","lag"]);
    assert.deepEqual(plain(ready.map(o=>o.id)),["one"]);
    const visible = shiftSnapshot(rows,desk,now);
    assert.equal(visible.paidCents,1893);
    assert.equal(visible.dueCents,0);
  }
  assert.equal(kitchenOrders(rows,"utrecht").held.length,1);
  assert.equal(kitchenOrders(rows,null).ready.length,0);
});
