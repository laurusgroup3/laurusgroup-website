// The check is proved by negative tests: each puts something that must be refused in front of it.
import test from "node:test";
import assert from "node:assert/strict";
import { judge, scan } from "./security-check.mjs";

test("this repository passes", () => { assert.deepEqual(scan(), []); });
test("NEGATIVE: a script the site does not list is refused, whatever it is called", () => {
  for (const f of ["assets/js/other.js", "src/vendor/x.mjs", "data/tables.sql", "functions/api/a.ts"]) assert.equal(judge(f, "export const x = 1;")[0].kind, "restricted");
  assert.deepEqual(judge("assets/js/main.js", "const x = 1;"), []);
});
test("NEGATIVE: source maps are refused", () => {
  assert.equal(judge("dist/app.js.map", null)[0].kind, "source map");
  assert.equal(judge("assets/js/main.js", "x();\n//# sourceMapping" + "URL=app.js.map")[0].kind, "source map");
});
test("NEGATIVE: credential-shaped values are refused; placeholders are not", () => {
  assert.equal(judge("assets/js/main.js", "const k = \"sk_live_" + "a".repeat(24) + "\";")[0].kind, "secret");
  assert.equal(judge("notes.md", "-----BEGIN PRIVATE" + " KEY-----")[0].kind, "secret");
  assert.deepEqual(judge("assets/js/main.js", "const url = `https://${user}:${password}@example.com`;"), []);
});
