/* eslint-disable @typescript-eslint/no-require-imports -- Exercise TypeScript in Node without building or contacting a server. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
function load(file, dependencies = {}) {
  const code = fs.readFileSync(path.resolve(__dirname, "../app", file), "utf8");
  const exports = {};
  const built = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  new Function("require", "exports", built.outputText)(key => {
    assert.ok(Object.hasOwn(dependencies, key), "Unexpected import " + key);
    return dependencies[key];
  }, exports);
  return exports;
}
const data = load("lib/data.ts", {
  "../components/icons/fa6": {}, "./tandoorProducts": { TANDOOR_CATEGORY_ORDER: [] }, "./brandDefaults": {},
});
const { postcodeFeedback, validConfirmationEmail, receiptTime, scheduleLabel } = load("order/checkoutReview.ts", { "../lib/data": data });

for (const value of ["", "  "]) assert.equal(postcodeFeedback(value), "empty");
for (const value of ["1032", "1032 k", "1032  AB", "aaaa 1032", "1032-AB", "1032 11"]) {
  assert.equal(postcodeFeedback(value), "incomplete");
}
for (const value of ["1032 KL", " 1032kl ", "1032 kL"]) assert.equal(postcodeFeedback(value), "inside");
for (const value of ["1111XX", "9999 AA"]) assert.equal(postcodeFeedback(value), "outside");
for (let prefix = 1000; prefix <= 1100; prefix++) {
  for (const suffix of ["", "ab", " kL", " xxx"]) {
    const value = prefix + suffix;
    assert.equal(postcodeFeedback(value) === "inside", data.isValidDutchPostcode(value) && data.isPostcodeInDeliveryArea(value));
  }
}
assert.equal(validConfirmationEmail("guest+1@example.test"), true);
for (const email of ["", "a", "a@b", "a @b.test", "@b.test"]) assert.equal(validConfirmationEmail(email), false);
for (const lang of ["nl", "en", "ru"]) {
  assert.match(receiptTime(Date.UTC(2026, 11, 24, 23, 45), lang), /25.*00:45/);
  assert.match(receiptTime(Date.UTC(2026, 5, 24, 23, 45), lang), /25.*01:45/);
  assert.match(scheduleLabel("2026-03-29", lang), /29.*2026/);
  assert.equal(receiptTime(NaN, lang), "");
  assert.equal(scheduleLabel("", lang), "");
}
console.log("PASS postcode parity, email, Amsterdam dates and winter/summer time in NL/EN/RU");
