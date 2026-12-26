// The check is proved by negative tests: each puts something that must be refused in front of it.
import test from "node:test";
import assert from "node:assert/strict";
import { judge, scan, fingerprint, RESTRICTED_WORDS, RESTRICTED_SEGMENTS } from "./security-check.mjs";

const own = { words: new Set([fingerprint("EXAMPLE_RESTRICTED_NAME")]), segments: new Set([fingerprint("example-restricted-folder")]) };

test("this repository passes", () => { assert.deepEqual(scan(), []); });
test("the lists hold fingerprints only", () => { for (const x of [...RESTRICTED_WORDS, ...RESTRICTED_SEGMENTS]) assert.match(x, /^[0-9a-f]{24}$/); assert.ok(RESTRICTED_WORDS.size > 5); });
test("NEGATIVE: a restricted folder is refused by its name alone", () => {
  assert.equal(judge("src/vendor/example-restricted-folder/x.js", "export const x = 1;", own)[0].kind, "restricted");
});
test("NEGATIVE: a restricted name is refused wherever it is put, and is not printed", () => {
  const f = judge("public/app.js", "const t = EXAMPLE_RESTRICTED_NAME.map((x) => x);", own);
  assert.equal(f[0].kind, "restricted"); assert.ok(!JSON.stringify(f).includes("EXAMPLE"));
  assert.deepEqual(judge("public/app.js", "const t = ordinaryName.map((x) => x);", own), []);
});
test("NEGATIVE: source maps are refused", () => {
  assert.equal(judge("dist/app.js.map", null)[0].kind, "source map");
  assert.equal(judge("dist/app.js", "x();\n//# sourceMapping" + "URL=app.js.map")[0].kind, "source map");
});
test("NEGATIVE: credential-shaped values are refused; placeholders are not", () => {
  assert.equal(judge("config.js", "const k = \"sk_live_" + "a".repeat(24) + "\";")[0].kind, "secret");
  assert.equal(judge("notes.md", "-----BEGIN PRIVATE" + " KEY-----")[0].kind, "secret");
  assert.deepEqual(judge("src/db.js", "const url = `https://${user}:${password}@example.com`;"), []);
});
