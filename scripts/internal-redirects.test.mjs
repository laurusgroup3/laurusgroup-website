// Regression, 30 December 2026: this site publishes its whole folder, so internal files are sent to the home page.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const root = new URL("..", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
const rules = read("_redirects").split("\n").map((l) => l.trim().split(/\s+/)).filter((r) => r[0]?.startsWith("/") && r[1] === "/" && r[2] === "302").map((r) => r[0]);
const blocked = (p) => rules.some((r) => (r.endsWith("/*") ? p.startsWith(r.slice(0, -1)) || p === r.slice(0, -2) : p === r));
const files = execFileSync("git", ["ls-files", "-z"], { cwd: root }).toString().split("\0").filter(Boolean);
const internal = (f) => /^(docs|tests|scripts|tools|\.github|src|node_modules)\//.test(f) || /\.(md|sql|mjs)$/.test(f) || /^\.|^(deploy-allowlist|security-access|brand-register|security-allow|package)\.json$/.test(f);
const usedByPages = files.filter((f) => f.endsWith(".html")).map(read).join("\n");
test("every internal file is sent away, with and without .md", () => {
  const list = files.filter((f) => internal(f) && !usedByPages.includes(f)); assert.ok(list.length > 3);
  for (const f of list) if (!f.startsWith("src/")) assert.ok(blocked("/" + f), `${f} would be public`);
  assert.ok(blocked("/README"));
});
test("every public page and asset is untouched", () => { for (const f of files.filter((x) => !internal(x))) assert.equal(blocked("/" + f), false, f); });
