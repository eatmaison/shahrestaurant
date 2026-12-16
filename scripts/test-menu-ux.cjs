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
const search = load("lib/menuSearch.ts");
const { menuCopy, dishCount, indexMenu, menuSearchPath, selectMenu, searchMenu } = load("order/menuDiscovery.ts", {
  "../lib/restaurantRussian": load("lib/restaurantRussian.ts"),
  "../lib/menuSearch": search, "../lib/categoryLabels": load("lib/categoryLabels.ts"),
});
const products = Object.freeze([
  { id: "a", name: "Paneer", category: "Curries", descriptionNl: "linzen en crème", brand: "x", description: "Garlic naan", ingredients: ["Cumin"], allergensNl: ["Melk"], price: 12, isPopular: true },
  { id: "b", name: "Butter naan", category: "Bread", brand: "x", price: 6, isNew: true },
  { id: "c", name: "Naan bites", category: "Bread", brand: "x", price: 6, subcategory: "Snacks" },
  { id: "d", name: "Naan", category: "Bread", brand: "y", price: 4, bogoEnabled: true },
].map(row => Object.freeze(row)));
const index = indexMenu(products, [{ id: "x", name: "Shah" }, { id: "y", name: "Cafe" }]);
const ids = result => result.map(row => row.id).join("");
for (const [query, expected] of [
  ["Naan", "dcba"], ["   NÁÁN  ", "dcba"], ["naan butter", "b"], ["garlic melk", "a"], ["sHaH CuMin", "a"],
  ["brood", "bcd"], ["КАРРИ", "a"], ["хлеб", "bcd"], ["snacks", "c"], ["cafe naan", "d"], ["creme", "a"],
  ["no result", ""], [" ", "abcd"], ["?!", "abcd"], ["garlic broth", ""],
]) assert.equal(ids(searchMenu(index, query)), expected, query);
assert.equal(ids(selectMenu(products, "category")), "abcd");
assert.equal(ids(selectMenu(products, "new")), "b");
assert.equal(ids(selectMenu(products, "offer")), "d");
assert.equal(selectMenu(products, "offer")[0], products[3]);
assert.equal(ids(products), "abcd");
for (const labels of Object.values(menuCopy)) {
  for (const removed of ["all", "popular", "sort"]) assert.ok(!(removed in labels));
}
assert.equal(dishCount(1, "nl"), "1 gerecht");
assert.equal(dishCount(2, "nl"), "2 gerechten");
assert.equal(dishCount(1, "en"), "1 dish");
assert.equal(dishCount(0, "en"), "0 dishes");
assert.deepEqual([1, 2, 5, 11, 21, 24].map(n => dishCount(n, "ru")), ["1 блюдо", "2 блюда", "5 блюд", "11 блюд", "21 блюдо", "24 блюда"]);
for (const lang of ["nl", "ru"]) assert.deepEqual(Object.keys(menuCopy[lang]).sort(), Object.keys(menuCopy.en).sort());
const url = new URL("https://example.test/ru/menu?q=old&cart=1&dish=12&source=menu#foo");
assert.equal(menuSearchPath(url, "  Mango lassi  "), "/ru/menu?q=Mango+lassi&cart=1&dish=12&source=menu#foo");
assert.equal(menuSearchPath(url, ""), "/ru/menu?cart=1&source=menu#foo");
assert.equal(url.searchParams.get("q"), "old");
console.log("PASS menu search ranking, multilingual discovery, catalogue order, promotion flags, plural forms and URL preservation");

const { russianRestaurantCopy } = load("lib/restaurantRussian.ts");
const exact = Object.freeze({id:"ru-test", brand:"tandoor", name:"Chicken Tikka", category:"Grill Dishes", price:14,
  image:"fixture.jpg", allergens:["Milk"], description:"Chicken breast marinated in yogurt and spices, grilled in the tandoor."});
const edited = Object.freeze({...exact,id:"edited",name:"Chicken Tikka Chef Edition",description:"Unknown new copy."});
const foreign = Object.freeze({...exact,id:"foreign",brand:"other"});
const frozen = Object.freeze([exact,edited,foreign]);
const ru = indexMenu(frozen,[], "ru");
const ruName = "\u041a\u0443\u0440\u0438\u0446\u0430 \u0442\u0438\u043a\u043a\u0430";
assert.equal(russianRestaurantCopy(exact).name,ruName);
assert.equal(russianRestaurantCopy(edited).name,edited.name);
assert.equal(russianRestaurantCopy({...exact,description:"Unknown new copy."}).descriptionRu,undefined);
assert.equal(russianRestaurantCopy(foreign).name,foreign.name);
assert.equal(searchMenu(ru,ruName)[0],exact);
assert.equal(searchMenu(ru,"\u043a\u0443\u0440\u0438\u043d\u0430\u044f \u0433\u0440\u0443\u0434\u043a\u0430")[0],exact);
assert.equal(searchMenu(ru,"Chicken Tikka")[0],exact);
assert.deepEqual(searchMenu(indexMenu(frozen,[],"en"),ruName),[]);
assert.equal(exact.price,14);
assert.deepEqual(exact.allergens,["Milk"]);
console.log("PASS Russian source matching, edited-text fallback, search aliases and canonical product data");
