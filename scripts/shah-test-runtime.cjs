/* eslint-disable @typescript-eslint/no-require-imports -- Offline contracts stub all external effects. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const plain = value => JSON.parse(JSON.stringify(value));

function modules(stubs = {}, testEnvironment = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const compiled = { exports: {} }; cache.set(file, compiled);
    const resolve = name => {
      if (Object.hasOwn(stubs, name)) return stubs[name];
      if (["@neondatabase/serverless", "./db"].includes(name)) throw new Error("Real database forbidden");
      if (name === "next/server") return { after: () => {}, NextResponse: { json: (body, options = {}) => ({ body, status: options.status ?? 200 }) } };
      if (name === "./email") return { emailEnabled: () => false, sendMail: () => { throw new Error("Email forbidden"); } };
      if (["./spaces", "./tokens"].includes(name)) return {};
      if (!name.startsWith(".")) return require(name);
      const base = path.resolve(path.dirname(file), name);
      const target = [base, `${base}.ts`, `${base}.tsx`].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      if (!target) throw new Error(`Missing import ${name}`);
      return load(target);
    };
    const output = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(output, { module: compiled, exports: compiled.exports, require: resolve, process: { env: { ...testEnvironment } }, Date, Error, Map, Set, URL, Buffer, TextEncoder, AbortController, setTimeout, clearTimeout, console, fetch: () => { throw new Error("Network forbidden"); } }, { filename: file });
    return compiled.exports;
  }
  return load;
}
module.exports = { modules, plain };
