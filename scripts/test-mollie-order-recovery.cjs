/* eslint-disable @typescript-eslint/no-require-imports -- standalone Node test runner */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const app = path.join(__dirname, "..", "app");
function compile(source) {
  return ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
}
function route(file, methods) {
  const exports = {};
  new Function("require", "exports", compile(fs.readFileSync(path.join(app, file), "utf8")))(name =>
    name === "../../../lib/serverStore" ? methods :
    name === "next/server" ? { NextResponse: { json: (body, options) => Response.json(body, options) } } :
    require(name), exports);
  return exports;
}
const file = ts.createSourceFile("serverStore.ts", fs.readFileSync(path.join(app, "lib", "serverStore.ts"), "utf8"), ts.ScriptTarget.Latest, true);
const names = ["fulfillPayment", "fulfillPaymentByRecord", "fulfillPaymentByMollieId", "applyOrderCustomerEffects", "sendPaidOrderConfirmation"];
const source = file.statements.filter(node => ts.isFunctionDeclaration(node) && names.includes(node.name?.text))
  .map(node => node.getText(file).replace(/^export /, "")).join("\n");
function sourceModule(name) {
  const values = {};
  new Function("exports", compile(fs.readFileSync(path.join(app, "lib", name + ".ts"), "utf8")))(values);
  return values;
}
const recordId = "e9cfefff-3332-49e1-a468-07f16c9cd8af";
const mollieId = "tr_fixture";
function fixture({ provider = "paid", local = "paid", linked = true, interrupted = false, changeLink = false, race = false } = {}) {
  const record = { id: recordId, status: local, kind: "order", order_id: "order-fixture", mollie_payment_id: mollieId };
  const order = { id: "order-fixture", orderNumber: 725, userId: "fixture-user", customer_email: "fixture@example.test", pointsUsed: 0, pointsEarned: 4 };
  const state = { providerLookups: 0, effects: 0, mail: 0, paid: false, repaired: 0 };
  let effectsClaimed = false, mailClaimed = false, sent = false;
  let releaseProvider;
  const providerBarrier = new Promise(resolve => { releaseProvider = resolve; });
  const valid = ids => ids[0] === record.id && ids[1] === order.id && ids[2] === record.mollie_payment_id &&
    record.order_id === order.id && record.kind === "order" && record.status === "paid";
  const sql = { query: async (q, args) => {
    if (q.startsWith("SELECT * FROM payments")) return [{ ...record }];
    if (q.startsWith("SELECT order_id FROM payments")) return [{ order_id: record.order_id }];
    if (q.startsWith("SELECT o.id FROM orders")) {
      assert.match(q,/shop_location.*IS NULL/);
      return linked && args[0] === order.id ? [{ id: order.id }] : [];
    }
    if (q.startsWith("SELECT * FROM orders")) return linked && args[0] === order.id ? [{ ...order, paid: state.paid }] : [];
    if (q.startsWith("SELECT * FROM order_items")) return [];
    if (q.startsWith("UPDATE payments SET status = 'paid'")) {
      if (record.status === "paid") return [];
      record.status = "paid"; return [{ ...record }];
    }
    if (q.startsWith("UPDATE orders o SET paid = true")) {
      if (interrupted) { interrupted = false; throw Error("synthetic delivery interruption"); }
      state.paid = true; return [];
    }
    if (q.startsWith("WITH linked AS MATERIALIZED")) {
      assert.match(q, /id = \$1 AND order_id = \$2 AND mollie_payment_id = \$3/);
      assert.match(q, /FOR UPDATE/);
      if (!linked || !valid(args) || state.paid) return [];
      state.repaired++; state.paid = true; return [{ ...order, paid: true }];
    }
    if (q.startsWith("SELECT o.* FROM orders")) {
      return linked && valid(args) && state.paid ? [{ ...order, paid: true }] : [];
    }
    if (q.startsWith("UPDATE orders SET customer_effects_applied")) {
      assert.equal(state.paid, true);
      if (effectsClaimed) return [];
      effectsClaimed = true; return [{ id: order.id }];
    }
    if (q.startsWith("UPDATE users")) { state.effects++; return []; }
    if (q.startsWith("UPDATE orders o SET confirmation_email_claimed_at")) {
      if (mailClaimed || sent || !state.paid || args[0] !== order.id) return [];
      mailClaimed = true; return [{ ...order, paid: true }];
    }
    if (q.startsWith("UPDATE orders SET confirmation_email_sent_at")) {
      sent = true; mailClaimed = false; return [];
    }
    throw Error("Unexpected SQL: " + q);
  } };
  const dependencies = {
    ...sourceModule("amsterdamOrders.server"), ...sourceModule("orderOrigin"),
    sql, ensureReady: async () => {},
    getMolliePayment: async id => { assert.equal(id, mollieId); state.providerLookups++; if (race) { if (state.providerLookups === 2) releaseProvider(); await providerBarrier; } if (changeLink) record.order_id = "different-order"; return { status: provider }; },
    rowToOrder: (row, items) => ({ ...row, items }), rowToOrderItem: item => item,
    paidOrderEmail: () => ({}), siteBase: () => "https://example.test", formatOrderNumber: String,
    sendMail: async ({ idempotencyKey }) => { assert.equal(idempotencyKey, "paid-order-order-fixture"); state.mail++; },
  };
  const methods = new Function(...Object.keys(dependencies), compile(source) + "\nreturn { fulfillPaymentByRecord, fulfillPaymentByMollieId };")(...Object.values(dependencies));
  const { GET } = route("api/mollie/verify/route.ts", methods);
  const { POST } = route("api/mollie/webhook/route.ts", methods);
  return {
    state, record,
    verify: async () => (await GET({ nextUrl: new URL("https://example.test/api/mollie/verify?p=" + recordId) })).json(),
    webhook: () => POST(new Request("https://example.test/api/mollie/webhook", { method: "POST", body: new URLSearchParams({ id: mollieId }) })),
  };
}
test("a paid claim interrupted before the order update is repaired by the customer return route", async () => {
  const f = fixture({ local: "open", interrupted: true });
  assert.equal((await f.webhook()).status, 503);
  assert.equal(f.record.status, "paid");
  assert.equal(f.state.paid, false);
  assert.equal(f.state.mail, 0);
  assert.deepEqual(await f.verify(), { kind: "order", status: "paid", orderNumber: 725 });
  assert.deepEqual(f.state, { providerLookups: 2, effects: 1, mail: 1, paid: true, repaired: 1 });
});
test("local paid does not bypass a pending or failed provider status", async () => {
  for (const provider of ["pending", "failed"]) {
    const f = fixture({ provider });
    assert.deepEqual(await f.verify(), { kind: "order", status: provider });
    assert.deepEqual(f.state, { providerLookups: 1, effects: 0, mail: 0, paid: false, repaired: 0 });
  }
});
test("simultaneous return and webhook, then repetition, repair, credit and send once", async () => {
  const f = fixture({ race: true });
  const [result, webhook] = await Promise.all([f.verify(), f.webhook()]);
  assert.equal(result.status, "paid");
  assert.equal(webhook.status, 200);
  assert.equal((await f.verify()).status, "paid");
  assert.equal(f.state.repaired, 1);
  assert.equal(f.state.effects, 1);
  assert.equal(f.state.mail, 1);
  assert.equal(f.state.providerLookups, 2);
});
test("changed or missing links never mark an unrelated order paid or report successful fulfillment", async () => {
  for (const variation of [{ changeLink: true }, { linked: false }]) {
    const f = fixture(variation);
    assert.deepEqual(await f.verify(), { kind: "order", status: "pending" });
    assert.equal(f.state.paid, false);
    assert.equal(f.state.mail, 0);
    assert.equal(f.state.effects, 0);
  }
});
