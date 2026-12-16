/* eslint-disable @typescript-eslint/no-require-imports -- local PGlite only, with synthetic records. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");
const { modules, plain } = require("./shah-test-runtime.cjs");
const id = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const ids = result => plain(result.orders.map(o => o.orderNumber)).sort((a,b) => a-b);

async function fixture(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE orders (id uuid PRIMARY KEY, order_number int, user_id text, shop_location text,
      paid boolean DEFAULT true, total numeric DEFAULT 18.93, status text DEFAULT 'new', invoice_sent boolean DEFAULT false,
      account_type text DEFAULT 'personal', payment_method text DEFAULT 'online', created_at timestamptz DEFAULT now(),
      visitor_session_id text, customer_name text, customer_email text, phone text, address text, postcode text, fulfillment text);
    CREATE TABLE order_items (order_id uuid REFERENCES orders ON DELETE CASCADE, name text, product_id text, brand text);
    CREATE TABLE payments (id uuid PRIMARY KEY, order_id uuid REFERENCES orders ON DELETE SET NULL, kind text DEFAULT 'order',
      status text DEFAULT 'paid', mollie_payment_id text, failure_reason text, created_at timestamptz DEFAULT now(), updated_at timestamptz, payload jsonb);
    CREATE TABLE visitor_sessions (id text, created_at timestamptz, last_seen_at timestamptz, last_seen_site text, visit_count int, active_seconds int);
    CREATE TABLE reviews(id text, order_id uuid, created_at timestamptz);
  `);
  const orders = [
    [1, null, "tandoor", "curry"],                 // Restaurant, old schema
    [2, "amsterdam", "eattogo", "ams:v5-naan"],  // To Go
    [3, "amsterdam", "tandoor", "rice"],         // also has a To Go line
    [4, "utrecht", "eattogo", "utrecht:v5-naan"],
    [5, "invalid", "tandoor", "curry"],
    [6, null, "eattogo", "utrecht:v5-naan"],
    [7, "amsterdam", "eattogo", "bogo-free:utrecht:v5-naan"],
    [8, null, "themaison", "other"],
    [9, "utrecht", "tandoor", "curry"],
    [10, "utrecht", "eattogo", "utrecht:v5-bowl"], // guest
    [11, "amsterdam", "eattogo", "ams:v5-wrap"],   // guest
    [12, "utrecht", "eattogo", "utrecht:v5-tea"],  // expired
    [13, null, "eattogo", "ams:v5-tea"],
    [14, "amsterdam", "eattogo", "ams:v5-tea"],    // abandoned
    [15, "amsterdam", "eattogo", "ams:v5-tea"],    // company commitment
    [16, "amsterdam", "tandoor", "soup"],          // placed pickup, not paid
    [17, "amsterdam", "eattogo", "ams:v5-tea"],    // canceled pickup
  ];
  for (const [n, city, kitchen, product] of orders) {
    const guest = [10,11].includes(n);
    const paid = ![12,14,15,16,17].includes(n);
    await db.query(`INSERT INTO orders(id,order_number,user_id,shop_location,paid,visitor_session_id,customer_name,customer_email,account_type,payment_method)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id(n), n, guest ? null : "buyer", city, paid, guest ? "guest-"+n : null,
      "Test Buyer "+n, "test"+n+"@example.invalid", n===15 ? "company" : "personal", n>=16 ? "pay_on_pickup" : "online"]);
    await db.query("INSERT INTO order_items VALUES ($1,'Item',$2,$3)", [id(n),product,kitchen]);
    if (guest) await db.query("INSERT INTO visitor_sessions VALUES ($1,now()-interval '3 days',now()-interval '3 days','tandoor',1,5)", ["guest-"+n]);
    await db.query("INSERT INTO reviews VALUES ($1,$2,now())", ["review-"+n,id(n)]);
    if (![15,16].includes(n)) await db.query("INSERT INTO payments(id,order_id,status,mollie_payment_id) VALUES ($1,$2,$3,$4)",
      [id(100+n),id(n),n===12 ? "expired" : n===14 ? "open" : n===17 ? "canceled" : "paid","p"+n]);
  }
  await db.query("INSERT INTO order_items VALUES ($1,'Wrap','ams:v5-wrap','eattogo')",[id(3)]);
  const user = who => ({ id: who, role: who==="owner" ? "admin" : "user", email_verified: true, order_count: 111,
    email: who+"@example.invalid", created_at:new Date(1) });
  const sql = { query: async (statement, args = []) => {
    const q = statement.trim().replace(/\s+/g," ");
    if (q.startsWith("SELECT * FROM users WHERE id")) return [user(args[0])];
    if (q.startsWith("SELECT * FROM users ORDER BY")) return [user("buyer")];
    if (q.startsWith("SELECT 1 FROM app_migrations")) return [{done:true}];
    if (/^(UPDATE users SET active_seconds|DELETE FROM visitor_sessions|SELECT .*FROM (vip_requests|reservations|social_links|restaurant_open_overrides))/.test(q)) return [];
    if (/^(SELECT|WITH)/.test(q) && /products|brands|catalog/i.test(q)) return [];
    if (q.includes("FROM payments WHERE kind = 'vip'")) return [];
    return (await db.query(statement,args)).rows;
  }};
  const scope = actor => modules({
    "./db": {sql,ensureReady:async()=>{}},
    "./visitorObservationStore": {loadVisitorObservations:async visitors => ({visitors,status:"not-configured"})},
    "./session": {getSessionUserId:async()=>actor,getOrCreateVisitorId:async()=>id(333)},
    "./mollie": {getMolliePayment:async()=>assert.fail("Unexpected provider lookup")},
  });
  const owner = scope("owner");
  return {db, owner:owner("app/lib/serverStore.ts"), customer:scope("buyer")("app/lib/serverStore.ts"), ownerModules:owner};
}

test("Only Restaurant and Amsterdam To Go orders reach Restaurant operations, history, reviews or staff mutations", async t => {
  const {db, owner, customer, ownerModules} = await fixture(t);
  const admin = await owner.bootstrap("operations");
  assert.deepEqual(ids(admin),[1,2,3,11,15,16]);
  assert.equal(admin.orders.find(o=>o.orderNumber===3).items.length,2);
  assert.equal(admin.orders.find(o=>o.orderNumber===2).shopLocation,"amsterdam");
  assert.equal(admin.orders.find(o=>o.orderNumber===1).shopLocation,undefined);
  assert.equal(admin.users[0].orderCount,3);
  assert.deepEqual(ids(await owner.bootstrap("stats")),[1,2,3,11,15]);
  const customers = await owner.bootstrap("customers");
  assert.deepEqual(ids(customers),[1,2,3,11,15]);
  assert(customers.recentVisitors.some(v => v.sessionId === "guest-11"));
  assert(!JSON.stringify(customers).includes("test10@example.invalid"));
  assert.deepEqual(plain(customers.reviews),[]);
  const account = await customer.bootstrap();
  assert.deepEqual(plain(account.reviews.map(r=>r.id)).sort(),["review-1","review-11","review-2","review-3"]);
  assert.deepEqual(ids(account),[1,2,3]);
  assert.equal(account.currentUser.orderCount,3);
  for (const n of [4,5,6,7,8,9,10,12,13]) {
    await assert.rejects(owner.updateOrderStatus(id(n),"preparing"),/Order unavailable/);
    await assert.rejects(owner.setInvoiceSent(id(n),true),/Order unavailable/);
    await assert.rejects(owner.setOrderPaid(id(n),false),/Order unavailable/);
    assert.equal(await owner.deleteExpiredOrder(id(n)),false);
    assert.notEqual((await owner.fulfillPaymentByRecord(id(100+n))).status,"paid");
  }
  assert.notEqual((await owner.fulfillPaymentByRecord(id(102))).status,"paid");
  assert.equal((await db.query("SELECT COUNT(*) AS n FROM orders WHERE status <> 'new' OR invoice_sent")).rows[0].n,0);
  assert.equal((await db.query("SELECT COUNT(*) AS n FROM orders")).rows[0].n,17);
  // Two operators can both see the same Amsterdam ticket. Only one transition wins.
  const results = await Promise.allSettled([1,2].map(()=>owner.updateOrderStatus(id(3),"preparing")));
  assert.equal(results.filter(result=>result.status==="fulfilled").length,1);
  assert.equal(results.filter(result=>result.status==="rejected").length,1);
  await db.query("UPDATE payments SET status='canceled' WHERE id=$1",[id(102)]);
  await assert.rejects(owner.updateOrderStatus(id(2),"preparing"),/Order unavailable/);
  assert.equal((await db.query("SELECT status FROM orders WHERE id=$1",[id(2)])).rows[0].status,"new");
  // A paid transaction without the order flag must also be held for review.
  await db.query("UPDATE payments SET status='paid' WHERE id=$1",[id(114)]);
  const operations = await owner.bootstrap("operations");
  const { kitchenOrders } = ownerModules("app/admin/shift.ts");
  const review = kitchenOrders(operations.orders,"restaurant");
  assert.deepEqual(plain(operations.paymentReview).sort((a,b)=>a-b),[2,14]);
  assert(!JSON.stringify(operations.orders).includes("Test Buyer 14"));
  assert(!JSON.stringify(operations.orders).includes("Test Buyer 2\""));
  assert.equal(review.held.length,0);
  assert(!ids({orders:review.ready}).some(n=>n===2||n===14));
  assert(!ids(await owner.bootstrap("stats")).includes(14));
  for (const n of [3,14,17]) {
    await assert.rejects(owner.updateOrderStatus(id(n),"preparing"), /Order unavailable/);
  }
  await assert.rejects(owner.updateOrderStatus(id(3),"delivered"), /Order unavailable/);
  await owner.setInvoiceSent(id(15),true);
  assert.equal((await db.query("SELECT status FROM orders WHERE order_number = 3")).rows[0].status,"preparing");
  assert.equal((await db.query("SELECT invoice_sent FROM orders WHERE order_number = 15")).rows[0].invoice_sent,true);
  const { updateOrderSchema, placeOrderSchema } = ownerModules("app/lib/validation.ts");
  assert(!updateOrderSchema.safeParse({ id:id(3), shopLocation:"utrecht", paid:true }).success);
  assert(!placeOrderSchema.safeParse({ shopLocation:"utrecht" }).success);
});
